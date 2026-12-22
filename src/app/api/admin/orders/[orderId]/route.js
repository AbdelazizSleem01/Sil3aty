import dbConnect from "../../../../../../lib/dbConnect";
import { requireAdmin, isValidObjectId } from "../../../../../../lib/security";
import Order from "../../../../../../models/Order";
import Product from "../../../../../../models/Product";
import { NextResponse } from "next/server";

async function restoreOrderStock(orderItems = []) {
  for (const item of orderItems) {
    const productId = item?.product?._id || item?.product;
    const qty = Number(item?.qty || item?.quantity || 0);
    if (productId && qty > 0) {
      await Product.findByIdAndUpdate(productId, { $inc: { countInStock: qty } });
    }
  }
}

export async function GET(request, { params }) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    await dbConnect();
    const { orderId } = await params;

    if (!isValidObjectId(orderId)) {
      return NextResponse.json({ error: "Invalid orderId" }, { status: 400 });
    }

    const order = await Order.findById(orderId)
      .populate("user", "name email profilePicture")
      .populate("orderItems.product")
      .lean();

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json(order);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to retrieve order", details: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  await dbConnect();

  try {
    const { orderId } = await params;
    if (!isValidObjectId(orderId)) {
      return NextResponse.json({ error: "Invalid orderId" }, { status: 400 });
    }

    const updateData = await request.json();
    const allowedUpdates = ["status", "isPaid"];
    const updates = {};

    Object.keys(updateData).forEach((key) => {
      if (allowedUpdates.includes(key)) {
        updates[key] = updateData[key];
      }
    });

    if (updates.isPaid === true) {
      updates.paidAt = new Date();
    } else if (updates.isPaid === false) {
      updates.paidAt = null;
    }

    if (updates.status) {
      updates["tracking.status"] = updates.status;
      updates["tracking.lastUpdated"] = new Date();
    }

    // Idempotent stock restoration when cancelling an order
    if (updates.status === "cancelled") {
      const claimed = await Order.findOneAndUpdate(
        { _id: orderId, stockRestored: { $ne: true } },
        { $set: { ...updates, stockRestored: true } },
        { returnDocument: "after", runValidators: true }
      );

      if (claimed) {
        await restoreOrderStock(claimed.orderItems);
        return NextResponse.json({ ...claimed.toObject(), stockRestoredNow: true });
      }
    }

    const order = await Order.findByIdAndUpdate(
      orderId,
      { $set: updates },
      { returnDocument: "after", runValidators: true }
    );

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({ ...order.toObject(), stockRestoredNow: false });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to update order", details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  await dbConnect();

  try {
    const { orderId } = await params;
    if (!isValidObjectId(orderId)) {
      return NextResponse.json({ error: "Invalid orderId" }, { status: 400 });
    }

    const order = await Order.findByIdAndDelete(orderId);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Restore stock exactly once if it was not already restored on cancellation
    let stockRestoredNow = false;
    if (!order.stockRestored && order.status !== "cancelled") {
      await restoreOrderStock(order.orderItems);
      stockRestoredNow = true;
    }

    return NextResponse.json({ deleted: true, orderId, stockRestoredNow });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to delete order", details: error.message },
      { status: 500 }
    );
  }
}