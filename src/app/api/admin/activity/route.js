import { NextResponse } from "next/server";
import dbConnect from "../../../../../lib/dbConnect";
import { requireAdmin } from "../../../../../lib/security";
import User from "../../../../../models/User";
import Order from "../../../../../models/Order";
import Contact from "../../../../../models/Contact";

export async function GET() {
  try {
    const { errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    await dbConnect();

    const [recentUsers, recentOrders, recentMessages] = await Promise.all([
      User.find().sort({ createdAt: -1 }).limit(5).select("name email createdAt").lean(),
      Order.find().sort({ createdAt: -1 }).limit(5).select("_id totalPrice status createdAt").lean(),
      Contact.find().sort({ createdAt: -1 }).limit(5).select("name email subject createdAt").lean(),
    ]);

    return NextResponse.json(
      { users: recentUsers, orders: recentOrders, messages: recentMessages },
      { status: 200 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to fetch activity data" }, { status: 500 });
  }
}