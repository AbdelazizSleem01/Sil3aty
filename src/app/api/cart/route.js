import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import dbConnect from "../../../../lib/dbConnect";
import { authOptions } from "../../../../lib/authOptions";
import Cart from "../../../../models/Cart";
import Product from "../../../../models/Product";

export async function GET() {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await dbConnect();

  try {
    const cart = await Cart.findOne({ user: session.user.id }).populate("items.product");
    if (!cart) {
      return NextResponse.json({ items: [], total: 0 }, { status: 200 });
    }

    const validItems = cart.items.filter((item) => item.product);
    const total = validItems.reduce((acc, item) => {
      const unit =
        item.product?.discountPrice > 0 && item.product.discountPrice < item.product.price
          ? item.product.discountPrice
          : item.product?.price || 0;
      return acc + unit * item.quantity;
    }, 0);

    return NextResponse.json({ items: validItems, total }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch cart", details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  await dbConnect();
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const { productId, quantity = 1, size, color } = await req.json();

    if (!productId || !Number.isInteger(Number(quantity)) || Number(quantity) <= 0) {
      return NextResponse.json({ message: "بيانات المنتج أو الكمية غير صالحة" }, { status: 400 });
    }

    const qty = Number(quantity);
    const product = await Product.findById(productId);
    if (!product) {
      return NextResponse.json({ message: "المنتج غير موجود" }, { status: 404 });
    }

    if (product.countInStock <= 0) {
      return NextResponse.json(
        { message: "عذراً، هذا المنتج غير متوفر حالياً في المخزون", maxQuantity: 0 },
        { status: 400 }
      );
    }

    const resolvedSize =
      size && (!product.sizes?.length || product.sizes.includes(size))
        ? size
        : product.sizes?.[0] || "One Size";
    const resolvedColor =
      color && (!product.colors?.length || product.colors.includes(color))
        ? color
        : product.colors?.[0] || "Default";

    let cart = await Cart.findOne({ user: session.user.id });
    if (!cart) {
      cart = new Cart({ user: session.user.id, items: [] });
    }

    const existingItem = cart.items.find(
      (item) =>
        item.product.toString() === productId &&
        item.size === resolvedSize &&
        item.color === resolvedColor
    );

    const targetQty = (existingItem ? existingItem.quantity : 0) + qty;
    if (targetQty > product.countInStock) {
      return NextResponse.json(
        {
          message: `المتوفر في المخزون ${product.countInStock} قطعة فقط`,
          maxQuantity: product.countInStock,
        },
        { status: 400 }
      );
    }

    if (existingItem) {
      existingItem.quantity = targetQty;
    } else {
      cart.items.push({
        product: productId,
        quantity: qty,
        size: resolvedSize,
        color: resolvedColor,
      });
    }

    await cart.save();

    const populatedCart = await Cart.findById(cart._id).populate({
      path: "items.product",
      model: Product,
    });

    const total = populatedCart.items.reduce((acc, item) => {
      if (!item.product) return acc;
      const unit =
        item.product.discountPrice > 0 && item.product.discountPrice < item.product.price
          ? item.product.discountPrice
          : item.product.price;
      return acc + unit * item.quantity;
    }, 0);

    return NextResponse.json({ items: populatedCart.items, total }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { message: "Error adding to cart", error: error.message },
      { status: 500 }
    );
  }
}