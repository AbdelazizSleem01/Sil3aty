import { NextResponse } from "next/server";
import Notification from "../../../../../models/Notification";
import dbConnect from "../../../../../lib/dbConnect";
import { requireAuth, isValidObjectId } from "../../../../../lib/security";

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  await dbConnect();

  try {
    const notifications = await Notification.find({ recipients: session.user.id })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate("relatedUser", "name profilePicture")
      .populate("relatedAdmin", "name profilePicture")
      .populate("createdBy", "name profilePicture")
      .lean();

    return NextResponse.json(notifications);
  } catch {
    return NextResponse.json({ error: "Failed to fetch notifications" }, { status: 500 });
  }
}

export async function POST(req) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const { notificationId } = await req.json();
  if (!isValidObjectId(notificationId)) {
    return NextResponse.json({ error: "Invalid notification ID" }, { status: 400 });
  }

  await dbConnect();

  try {
    await Notification.findOneAndUpdate(
      { _id: notificationId, recipients: session.user.id },
      { $addToSet: { readBy: session.user.id } }
    );

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to mark notification as read" }, { status: 500 });
  }
}

export async function DELETE() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  await dbConnect();

  try {
    await Notification.updateMany(
      { recipients: session.user.id },
      { $pull: { recipients: session.user.id, readBy: session.user.id } }
    );
    await Notification.deleteMany({ recipients: { $size: 0 } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete notifications" }, { status: 500 });
  }
}
