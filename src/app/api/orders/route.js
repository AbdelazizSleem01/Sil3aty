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
import { getStoreSettingsFresh } from "../../../../lib/storeSettings";
import { calculateShippingFee } from "../../../../lib/storeSettingsShared";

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

function isValidEgyptOrIntlPhone(phone) {
  const digits = String(phone || "").replace(/[\s\-()]/g, "");
  return /^(?:\+?20|0)?1[0125]\d{8}$/.test(digits) || /^\+?\d{10,15}$/.test(digits);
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
  await dbConnect();

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "بيانات الطلب غير صالحة" }, { status: 400 });
  }

  const storeSettings = await getStoreSettingsFresh();
  const {
    shippingAddress,
    cartItems,
    couponCode,
    paymentMethod = "cash_on_delivery",
    idempotencyKey,
    lang = "ar",
  } = body;

  const isAr = lang === "ar";
  const msg = (ar, en) => (isAr ? ar : en);

  const normalizedPayment = String(paymentMethod || "cash_on_delivery").toLowerCase();
  const isCOD = normalizedPayment === "cash_on_delivery" || normalizedPayment === "cod";
  if (isCOD && storeSettings.codEnabled === false) {
    return NextResponse.json(
      { error: msg("الدفع عند الاستلام غير متاح حالياً", "Cash on delivery is currently disabled") },
      { status: 400 }
    );
  }

  // Idempotency guard against double-clicking confirm
  const cleanIdemKey =
    typeof idempotencyKey === "string" && idempotencyKey.trim().length >= 8
      ? idempotencyKey.trim().slice(0, 100)
      : null;

  if (cleanIdemKey) {
    const existingOrder = await Order.findOne({ idempotencyKey: cleanIdemKey }).lean();
    if (existingOrder) {
      return NextResponse.json(existingOrder, { status: 200 });
    }
  }

  if (!shippingAddress || !Array.isArray(cartItems) || cartItems.length === 0 || cartItems.length > 50) {
    return NextResponse.json(
      { error: msg("السلة فارغة أو بيانات الشحن غير مكتملة", "Cart is empty or shipping details are missing") },
      { status: 400 }
    );
  }

  const fullName = String(
    shippingAddress.fullName ||
      `${shippingAddress.firstName || ""} ${shippingAddress.lastName || ""}`
  ).trim();
  const phone = String(shippingAddress.phone || "").trim();
  const governorate = String(shippingAddress.governorate || shippingAddress.state || shippingAddress.city || "").trim();
  const address = String(shippingAddress.address || "").trim();

  if (fullName.length < 2) {
    return NextResponse.json(
      { error: msg("يرجى إدخال الاسم بالكامل (حرفين على الأقل)", "Please enter your full name (at least 2 characters)") },
      { status: 400 }
    );
  }

  if (!isValidEgyptOrIntlPhone(phone)) {
    return NextResponse.json(
      { error: msg("يرجى إدخال رقم موبايل/واتساب صحيح (مثال: 01012345678)", "Please enter a valid mobile/WhatsApp number") },
      { status: 400 }
    );
  }

  if (governorate.length < 2) {
    return NextResponse.json(
      { error: msg("يرجى اختيار المحافظة أو المنطقة", "Please select your governorate or area") },
      { status: 400 }
    );
  }

  if (address.length < 5) {
    return NextResponse.json(
      { error: msg("يرجى إدخال العنوان بالتفصيل (5 أحرف على الأقل)", "Please enter a detailed address (at least 5 characters)") },
      { status: 400 }
    );
  }

  const normalizedItems = [];
  for (const item of cartItems) {
    const productId = item?.product?._id || item?.product || item?.productId;
    const qty = Number(item?.quantity ?? item?.qty);
    if (!isValidObjectId(String(productId)) || !Number.isInteger(qty) || qty < 1 || qty > 100) {
      return NextResponse.json(
        { error: msg("بيانات أحد المنتجات أو الكمية غير صالحة", "Invalid cart item or quantity") },
        { status: 400 }
      );
    }
    normalizedItems.push({
      productId: String(productId),
      quantity: qty,
      size: typeof item.size === "string" ? item.size.trim().slice(0, 50) : "",
      color: typeof item.color === "string" ? item.color.trim().slice(0, 50) : "",
    });
  }

  const allowedPaymentMethods = new Set(["cash_on_delivery", "stripe"]);
  const safePaymentMethod = allowedPaymentMethods.has(paymentMethod)
    ? paymentMethod
    : "cash_on_delivery";

  const mongooseSession = await mongoose.startSession();
  let savedOrder;

  try {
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
        if (!product) {
          throw Object.assign(
            new Error(msg("أحد المنتجات غير موجود", "Product not found")),
            { statusCode: 404 }
          );
        }
        if (product.countInStock <= 0) {
          throw Object.assign(
            new Error(msg(`المنتج "${product.name}" غير متوفر حالياً في المخزون`, `"${product.name}" is currently out of stock`)),
            { statusCode: 400 }
          );
        }
        if (product.countInStock < item.quantity) {
          throw Object.assign(
            new Error(msg(`المتوفر من "${product.name}" هو ${product.countInStock} قطعة فقط`, `Only ${product.countInStock} units of "${product.name}" are available`)),
            { statusCode: 400 }
          );
        }
        if (
          Array.isArray(product.sizes) &&
          product.sizes.length > 0 &&
          item.size &&
          !product.sizes.includes(item.size)
        ) {
          throw Object.assign(
            new Error(msg(`المقاس "${item.size}" غير متوفر للمنتج "${product.name}"`, `Size "${item.size}" is not available for "${product.name}"`)),
            { statusCode: 400 }
          );
        }
        if (
          Array.isArray(product.colors) &&
          product.colors.length > 0 &&
          item.color &&
          !product.colors.includes(item.color)
        ) {
          throw Object.assign(
            new Error(msg(`اللون "${item.color}" غير متوفر للمنتج "${product.name}"`, `Color "${item.color}" is not available for "${product.name}"`)),
            { statusCode: 400 }
          );
        }

        const unitPrice = getEffectivePrice(product);
        subTotal += unitPrice * item.quantity;
        verifiedOrderItems.push({
          name: product.name,
          qty: item.quantity,
          image: product.mainImage || product.images?.[0] || "/placeholder.png",
          price: unitPrice,
          product: product._id,
          size: item.size || product.sizes?.[0] || "",
          color: item.color || product.colors?.[0] || "",
        });
      }

      subTotal = Math.round(subTotal * 100) / 100;

      // Resolve coupon from couponCode (guest/signed-in) or Cart (signed-in)
      let coupon = null;
      if (typeof couponCode === "string" && couponCode.trim()) {
        coupon = await Coupon.findOne({
          code: couponCode.trim().toUpperCase(),
          active: true,
        }).session(sessionToUse);
      } else if (session?.user?.id) {
        const cart = await Cart.findOne({ user: session.user.id }).session(sessionToUse);
        if (cart?.coupon) {
          coupon = await Coupon.findById(cart.coupon).session(sessionToUse);
        }
      }

      let discountAmount = 0;
      let discountCode = null;
      let couponId = null;

      if (coupon) {
        const now = new Date();
        const userAllowed =
          !coupon.applicableUsers?.length ||
          (session?.user?.id && coupon.applicableUsers.map(String).includes(String(session.user.id)));
        const isValidCoupon =
          coupon.active !== false &&
          userAllowed &&
          (!coupon.expiryDate || new Date(coupon.expiryDate) >= now) &&
          (coupon.usageLimit == null || (coupon.usedCount || 0) < coupon.usageLimit) &&
          (!coupon.minOrderValue || subTotal >= coupon.minOrderValue);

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
          await Coupon.findByIdAndUpdate(coupon._id, { $inc: { usedCount: 1 } }, { session: sessionToUse });
        }
      }

      const shippingInBase = coupon?.freeShipping ? 0 : calculateShippingFee(subTotal * 50, storeSettings);
      const shippingCost = Math.round((shippingInBase / 50) * 100) / 100;
      const finalTotal = Math.max(0, Math.round((subTotal - discountAmount + shippingCost) * 100) / 100);

      for (const item of normalizedItems) {
        const updated = await Product.findOneAndUpdate(
          { _id: item.productId, countInStock: { $gte: item.quantity } },
          { $inc: { countInStock: -item.quantity } },
          { session: sessionToUse }
        );
        if (!updated) {
          throw Object.assign(
            new Error(msg("نفدت الكمية المطلوبة من المخزون أثناء إتمام الطلب", "Insufficient stock during checkout")),
            { statusCode: 400 }
          );
        }
      }

      const nameParts = fullName.split(/\s+/);
      const firstName = shippingAddress.firstName || nameParts[0] || fullName;
      const lastName = shippingAddress.lastName || nameParts.slice(1).join(" ") || "";

      const orderDoc = {
        ...(session?.user?.id ? { user: session.user.id } : {}),
        isGuest: !session?.user?.id,
        ...(cleanIdemKey ? { idempotencyKey: cleanIdemKey } : {}),
        orderItems: verifiedOrderItems,
        subTotal,
        shippingCost,
        currency: storeSettings.baseCurrency || "EGP",
        totalPrice: finalTotal,
        finalTotal,
        discountAmount,
        discountCode,
        coupon: couponId,
        finalTotal,
        paymentMethod: safePaymentMethod,
        shippingAddress: {
          firstName: String(firstName).slice(0, 100),
          lastName: String(lastName).slice(0, 100),
          address: address.slice(0, 300),
          email: String(shippingAddress.email || session?.user?.email || "").slice(0, 150),
          phone: phone.slice(0, 30),
          city: String(shippingAddress.city || governorate).slice(0, 100),
          governorate: governorate.slice(0, 100),
          postalCode: String(shippingAddress.postalCode || "").slice(0, 30),
          country: String(shippingAddress.country || "EG").slice(0, 100),
          note: String(shippingAddress.note || "").slice(0, 500),
        },
        isPaid: false,
        tracking: {
          number: `Sil3aty-${nanoid(8).toUpperCase()}`,
          carrier: "Local Delivery",
          status: "processing",
          estimatedDelivery: calculateEstimatedDelivery(),
          lastUpdated: new Date(),
        },
      };

      const order = new Order(orderDoc);
      savedOrder = await order.save({ session: sessionToUse });

      if (session?.user?.id) {
        await Cart.findOneAndDelete({ user: session.user.id }, { session: sessionToUse });
      }

      const admins = await User.find({ isAdmin: true }).select("_id").session(sessionToUse).lean();
      if (admins.length > 0) {
        const notification = new Notification({
          message: `New order placed by ${fullName}${!session?.user?.id ? " (Guest)" : ""}`,
          link: `/admin/orders/${savedOrder._id}`,
          recipients: admins.map((admin) => admin._id),
          type: "order",
          ...(session?.user?.id ? { relatedUser: session.user.id } : {}),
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

    return NextResponse.json(savedOrder, { status: 201 });
  } catch (error) {
    // Handle race-condition duplicate idempotencyKey gracefully
    if (error?.code === 11000 && cleanIdemKey) {
      const existing = await Order.findOne({ idempotencyKey: cleanIdemKey }).lean();
      if (existing) return NextResponse.json(existing, { status: 200 });
    }
    const status = error?.statusCode || 500;
    return NextResponse.json(
      { error: error.message || msg("فشل إتمام الطلب", "Failed to create order") },
      { status }
    );
  } finally {
    await mongooseSession.endSession();
  }
}