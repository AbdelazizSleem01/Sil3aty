import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../../../lib/authOptions";
import dbConnect from "../../../../lib/dbConnect";
import { isValidObjectId } from "../../../../lib/security";
import Order from "../../../../models/Order";
import Cart from "../../../../models/Cart";
import Product from "../../../../models/Product";
import Coupon from "../../../../models/Coupon";
import Notification from "../../../../models/Notification";
import mongoose from "mongoose";
import User from "../../../../models/User";
import { nanoid } from "nanoid";

function calculateEstimatedDelivery() {
  const deliveryDate = new Date();
  deliveryDate.setDate(deliveryDate.getDate() + 3);
  return deliveryDate;
}

function getEffectivePrice(product) {
  const now = new Date();
  const hasDiscount =
    typeof product.discountPrice === "number" &&
    product.discountPrice > 0 &&
    product.discountPrice < product.price &&
    (!product.discountStartDate || new Date(product.discountStartDate) <= now) &&
    (!product.discountEndDate || new Date(product.discountEndDate) >= now);
  return hasDiscount ? product.discountPrice : product.price;
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();
  const orders = await Order.find({ user: session.user.id })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return NextResponse.json(orders, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function POST(request) {
  const session = await getServerSession(authOptions);
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();
  const mongooseSession = await mongoose.startSession();
  let savedOrder;

  try {
    const { shippingAddress, cartItems } = await request.json();

    if (!shippingAddress || !Array.isArray(cartItems) || cartItems.length === 0 || cartItems.length > 50) {
      return NextResponse.json({ error: "Invalid input data" }, { status: 400 });
    }

    const normalizedItems = [];
    for (const item of cartItems) {
      const productId = item?.product?._id || item?.product;
      const qty = Number(item?.quantity);
      if (!isValidObjectId(String(productId)) || !Number.isInteger(qty) || qty < 1 || qty > 100) {
        return NextResponse.json({ error: "Invalid cart item or quantity" }, { status: 400 });
      }
      normalizedItems.push({
        productId: String(productId),
        quantity: qty,
        size: typeof item.size === "string" ? item.size.slice(0, 50) : undefined,
        color: typeof item.color === "string" ? item.color.slice(0, 50) : undefined,
      });
    }

    let isReplicaSet = false;
    try {
      const helloInfo = await mongoose.connection.db.command({ hello: 1 });
      isReplicaSet = !!helloInfo.setName;
    } catch {
      try {
        const isMasterInfo = await mongoose.connection.db.command({ isMaster: 1 });
        isReplicaSet = !!isMasterInfo.setName;
      } catch {}
    }

    const executeOrderActions = async (sessionToUse) => {
      const productIds = [...new Set(normalizedItems.map((i) => i.productId))];
      const dbProducts = await Product.find({ _id: { $in: productIds } }).session(sessionToUse);
      const productMap = new Map(dbProducts.map((p) => [p._id.toString(), p]));

      const verifiedOrderItems = [];
      let subTotal = 0;

      for (const item of normalizedItems) {
        const product = productMap.get(item.productId);
        if (!product) throw new Error(`Product ${item.productId} not found`);
        if (product.countInStock < item.quantity) {
          throw new Error(`Insufficient stock for ${product.name}`);
        }
        const unitPrice = getEffectivePrice(product);
        subTotal += unitPrice * item.quantity;
        verifiedOrderItems.push({
          name: product.name,
          qty: item.quantity,
          image: product.mainImage || product.images?.[0] || "",
          price: unitPrice,
          product: product._id,
          size: item.size,
          color: item.color,
        });
      }

      subTotal = Math.round(subTotal * 100) / 100;

      const cart = await Cart.findOne({ user: session.user.id }).session(sessionToUse);

      let discountAmount = 0;
      let discountCode = null;
      let couponId = null;

      if (cart?.coupon) {
        const coupon = await Coupon.findById(cart.coupon).session(sessionToUse);
        const now = new Date();
        const isValidCoupon =
          coupon &&
          coupon.active !== false &&
          (!coupon.expiryDate || new Date(coupon.expiryDate) >= now) &&
          (coupon.usageLimit == null || (coupon.usedCount || 0) < coupon.usageLimit);

        if (isValidCoupon) {
          discountCode = coupon.code;
          couponId = coupon._id;

          if (coupon.discountType === "percent") {
            discountAmount = Math.round((subTotal * coupon.amount) / 100);
            if (coupon.maxDiscount) {
              discountAmount = Math.min(discountAmount, coupon.maxDiscount);
            }
          } else if (coupon.discountType === "fixed") {
            discountAmount = coupon.amount;
          }
          discountAmount = Math.min(discountAmount, subTotal);
        }
      }

      const finalTotal = Math.max(0, Math.round((subTotal - discountAmount) * 100) / 100);

      for (const item of normalizedItems) {
        const updated = await Product.findOneAndUpdate(
          { _id: item.productId, countInStock: { $gte: item.quantity } },
          { $inc: { countInStock: -item.quantity } },
          { session: sessionToUse }
        );
        if (!updated) {
          throw new Error("Insufficient stock during checkout");
        }
      }

      const order = new Order({
        user: session.user.id,
        orderItems: verifiedOrderItems,
        subTotal,
        totalPrice: finalTotal,
        discountAmount,
        discountCode,
        coupon: couponId,
        finalTotal,
        paymentMethod: "cash_on_delivery",
        shippingAddress: {
          firstName: String(shippingAddress.firstName || "").slice(0, 100),
          lastName: String(shippingAddress.lastName || "").slice(0, 100),
          address: String(shippingAddress.address || "").slice(0, 300),
          email: String(shippingAddress.email || "").slice(0, 150),
          phone: String(shippingAddress.phone || "").slice(0, 30),
          city: String(shippingAddress.city || "").slice(0, 100),
          postalCode: String(shippingAddress.postalCode || "").slice(0, 30),
          country: String(shippingAddress.country || "").slice(0, 100),
        },
        isPaid: false,
        tracking: {
          number: `Sil3aty-${nanoid(8).toUpperCase()}`,
          carrier: "USPS",
          status: "processing",
          estimatedDelivery: calculateEstimatedDelivery(),
          lastUpdated: new Date(),
        },
      });

      savedOrder = await order.save({ session: sessionToUse });

      await Cart.findOneAndDelete({ user: session.user.id }, { session: sessionToUse });

      const admins = await User.find({ isAdmin: true }).select("_id").session(sessionToUse).lean();
      if (admins.length > 0) {
        const notification = new Notification({
          message: `New order placed by ${session.user.name}`,
          link: `/admin/orders/${savedOrder._id}`,
          recipients: admins.map((admin) => admin._id),
          type: "order",
          relatedUser: session.user.id,
        });
        await notification.save({ session: sessionToUse });
      }
    };

    if (isReplicaSet) {
      await mongooseSession.withTransaction(async () => {
        await executeOrderActions(mongooseSession);
      });
    } else {
      await executeOrderActions(null);
    }

    return NextResponse.json(savedOrder);
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to create order" },
      { status: 500 }
    );
  } finally {
    await mongooseSession.endSession();
  }
}