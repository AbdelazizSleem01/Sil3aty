import { NextResponse } from "next/server";
import dbConnect from "../../../../../lib/dbConnect";
import { requireAdmin, parsePagination } from "../../../../../lib/security";
import Order from "../../../../../models/Order";

export async function GET(request) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  await dbConnect();

  try {
    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams, { defaultLimit: 50, maxLimit: 100 });

    const [orders, total] = await Promise.all([
      Order.find({})
        .populate("orderItems.product", "name images price")
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Order.countDocuments({}),
    ]);

    return NextResponse.json(orders, {
      headers: {
        "Cache-Control": "private, no-store",
        "X-Total-Count": String(total),
        "X-Page": String(page),
        "X-Limit": String(limit),
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}