import { NextResponse } from "next/server";
import dbConnect from "../../../../../lib/dbConnect";
import { requireAdmin, parsePagination } from "../../../../../lib/security";
import Subscription from "../../../../../models/Subscription";

export async function GET(request) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  await dbConnect();

  try {
    const { searchParams } = new URL(request.url);
    const { limit, skip } = parsePagination(searchParams, { defaultLimit: 100, maxLimit: 200 });
    const subscribers = await Subscription.find({})
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();
    return NextResponse.json(subscribers, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Failed to fetch subscribers" }, { status: 500 });
  }
}