import { NextResponse } from "next/server";
import dbConnect from "../../../../../../lib/dbConnect";
import { requireAdmin, isValidObjectId } from "../../../../../../lib/security";
import Subscription from "../../../../../../models/Subscription";

export async function DELETE(request, { params }) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  await dbConnect();

  const { id } = await params;

  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid subscriber ID" }, { status: 400 });
  }

  try {
    const deletedSubscriber = await Subscription.findByIdAndDelete(id);

    if (!deletedSubscriber) {
      return NextResponse.json({ error: "Subscriber not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Subscriber deleted successfully!" }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Failed to delete subscriber" }, { status: 500 });
  }
}