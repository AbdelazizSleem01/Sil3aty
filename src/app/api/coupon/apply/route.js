import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../../../lib/authOptions";
import dbConnect from "../../../../../lib/dbConnect";
import Coupon from "../../../../../models/Coupon";
import Cart from "../../../../../models/Cart";

export async function POST(request) {
  try {
    await dbConnect();

    const session = await getServerSession(authOptions);
    const { code, orderTotal, shippingCost = 0, productIds = [] } = await request.json();

    if (!code || typeof code !== "string") {
      return NextResponse.json({ error: "كود الكوبون مطلوب" }, { status: 400 });
    }

    if (!orderTotal || typeof orderTotal !== "number" || orderTotal <= 0) {
      return NextResponse.json({ error: "إجمالي الطلب غير صحيح" }, { status: 400 });
    }

    const coupon = await Coupon.findOne({
      code: code.trim().toUpperCase(),
      active: true,
    });

    if (!coupon) {
      return NextResponse.json({ error: "كود الكوبون غير صحيح" }, { status: 400 });
    }

    if (new Date(coupon.expiryDate) <= new Date()) {
      return NextResponse.json({ error: "انتهت صلاحية الكوبون" }, { status: 400 });
    }

    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      return NextResponse.json({ error: "تم تجاوز حد استخدام الكوبون" }, { status: 400 });
    }

    if (orderTotal < coupon.minOrderValue) {
      return NextResponse.json(
        { error: `الحد الأدنى للطلب هو ${coupon.minOrderValue}` },
        { status: 400 }
      );
    }

    if (coupon.applicableUsers?.length > 0) {
      if (
        !session?.user?.id ||
        !coupon.applicableUsers.map(String).includes(String(session.user.id))
      ) {
        return NextResponse.json({ error: "هذا الكوبون غير متاح لك" }, { status: 400 });
      }
    }

    if (coupon.applicableProducts?.length > 0) {
      const valid = productIds.some((id) =>
        coupon.applicableProducts.map(String).includes(String(id))
      );
      if (!valid) {
        return NextResponse.json(
          { error: "هذا الكوبون لا ينطبق على المنتجات المحددة" },
          { status: 400 }
        );
      }
    }

    let discountAmount = 0;
    if (coupon.discountType === "percent") {
      discountAmount = (orderTotal * coupon.amount) / 100;
      if (coupon.maxDiscount) {
        discountAmount = Math.min(discountAmount, coupon.maxDiscount);
      }
    } else if (coupon.discountType === "fixed") {
      discountAmount = coupon.amount;
    } else if (coupon.discountType === "shipping" || coupon.discountType === "free-shipping") {
      discountAmount = shippingCost;
    }

    discountAmount = Math.min(discountAmount, orderTotal);
    const discountedTotal = Math.max(0, orderTotal - discountAmount);

    if (session?.user?.id) {
      await Cart.findOneAndUpdate(
        { user: session.user.id },
        { coupon: coupon._id },
        { returnDocument: "after" }
      );
    }

    const isFreeShipping =
      coupon.discountType === "shipping" || coupon.discountType === "free-shipping";

    return NextResponse.json({
      success: true,
      coupon: {
        id: coupon._id,
        code: coupon.code,
        discountType: coupon.discountType,
        amount: coupon.amount,
        discountAmount,
        discountedTotal,
        freeShipping: isFreeShipping,
        message: isFreeShipping
          ? "تم تطبيق كوبون الشحن المجاني"
          : coupon.discountType === "percent"
          ? `تم تطبيق خصم ${coupon.amount}%`
          : `تم تطبيق خصم ${coupon.amount}`,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "فشل تطبيق الكوبون" },
      { status: 500 }
    );
  }
}