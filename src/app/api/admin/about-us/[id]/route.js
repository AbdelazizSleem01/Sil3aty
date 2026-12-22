import { NextResponse } from "next/server";
import dbConnect from "../../../../../../lib/dbConnect";
import AboutUs from "../../../../../../models/AboutUs";
import { requireAdmin, isValidObjectId } from "../../../../../../lib/security";

export async function PUT(request, { params }) {
  try {
    const { session, errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    await dbConnect();
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
    }

    const body = await request.json();

    const aboutUs = await AboutUs.findByIdAndUpdate(
      id,
      { ...body, lastUpdatedBy: session.user.id },
      { new: true, runValidators: true }
    );

    if (!aboutUs) {
      return NextResponse.json({ error: "About us content not found" }, { status: 404 });
    }

    return NextResponse.json(aboutUs);
  } catch {
    return NextResponse.json({ error: "Failed to update about us content" }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const { errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    await dbConnect();
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
    }

    const aboutUs = await AboutUs.findByIdAndDelete(id);

    if (!aboutUs) {
      return NextResponse.json({ error: "About us content not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "About us content deleted successfully" });
  } catch {
    return NextResponse.json({ error: "Failed to delete about us content" }, { status: 500 });
  }
}