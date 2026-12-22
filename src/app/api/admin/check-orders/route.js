import { NextResponse } from "next/server";
import dbConnect from "../../../../../lib/dbConnect";
import { requireAdmin } from "../../../../../lib/security";
import Order from "../../../../../models/Order";

export async function GET() {
  try {
    const { errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    await dbConnect();

    const orders = await Order.find({}).select("status totalPrice").limit(10).lean();

    const statusCount = {};
    let totalRevenue = 0;

    orders.forEach((order) => {
      statusCount[order.status] = (statusCount[order.status] || 0) + 1;
      if (order.totalPrice) totalRevenue += order.totalPrice;
    });

    return NextResponse.json(
      { ordersSample: orders, statusCount, totalRevenue, totalOrders: orders.length },
      { status: 200 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to check orders" }, { status: 500 });
  }
}