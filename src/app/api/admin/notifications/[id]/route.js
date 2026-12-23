import { NextResponse } from "next/server";
import dbConnect from "../../../../../../lib/dbConnect";
import Notification from "../../../../../../models/Notification";
import { requireAuth, isValidObjectId } from "../../../../../../lib/security";

export async function DELETE(_, { params }) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid notification ID" }, { status: 400 });
  }

  await dbConnect();

  try {
    const notification = await Notification.findById(id);
    if (!notification) {
      return NextResponse.json({ error: "Notification not found" }, { status: 404 });
    }

    const isRecipient = notification.recipients?.some(
      (r) => String(r) === String(session.user.id)
    );
    if (!session.user.isAdmin && !isRecipient) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (session.user.isAdmin && (notification.recipients?.length || 0) <= 1) {
      await Notification.findByIdAndDelete(id);
    } else {
      await Notification.findByIdAndUpdate(id, {
        $pull: { recipients: session.user.id, readBy: session.user.id },
      });
      await Notification.deleteMany({ _id: id, recipients: { $size: 0 } });
    }

    return NextResponse.json({ message: "Notification deleted successfully" }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
