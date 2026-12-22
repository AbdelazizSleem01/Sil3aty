import { NextResponse } from "next/server";
import AboutUs from "../../../../../models/AboutUs";
import dbConnect from "../../../../../lib/dbConnect";
import { requireAdmin } from "../../../../../lib/security";

export async function GET() {
  try {
    await dbConnect();
    const aboutUs = await AboutUs.findOne({ isActive: true }).lean();

    if (!aboutUs) {
      const defaultAboutUs = new AboutUs();
      await defaultAboutUs.save();
      return NextResponse.json(defaultAboutUs);
    }

    return NextResponse.json(aboutUs, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    });
  } catch {
    return NextResponse.json({ error: "Failed to fetch about us content" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { session, errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    await dbConnect();
    const body = await request.json();

    const aboutUs = new AboutUs({
      ...body,
      lastUpdatedBy: session.user.id,
    });

    await aboutUs.save();
    return NextResponse.json(aboutUs, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create about us content" }, { status: 500 });
  }
}