import { NextResponse } from "next/server";
import dbConnect from "../../../../../lib/dbConnect";
import { requireAdmin, parsePagination } from "../../../../../lib/security";
import User from "../../../../../models/User";

export async function GET(request) {
  try {
    const { errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    await dbConnect();

    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams, { defaultLimit: 50, maxLimit: 100 });

    const [users, total] = await Promise.all([
      User.find({}, "name email isAdmin status profilePicture createdAt")
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments({}),
    ]);

    return NextResponse.json(
      { users, total, page, limit },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}