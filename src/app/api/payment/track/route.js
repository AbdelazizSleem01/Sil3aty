import { NextResponse } from "next/server";
import Order from "../../../../../models/Order";
import dbConnect from "../../../../../lib/dbConnect";
import { requireAuth } from "../../../../../lib/security";

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  await dbConnect();

  try {
    const orders = await Order.find({ user: session.user.id })
      .populate("orderItems.product", "name images price")
      .sort({ createdAt: -1, _id: -1 })
      .limit(50)
      .lean();

    return NextResponse.json(orders, {
      status: 200,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Failed to fetch payment tracking data" }, { status: 500 });
  }
}