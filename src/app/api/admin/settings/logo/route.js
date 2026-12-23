import { NextResponse } from "next/server";
import { revalidateTag, revalidatePath } from "next/cache";
import { requireAdmin } from "../../../../../../lib/security";
import { uploadImages } from "../../../../../../lib/cloudinary";
import dbConnect from "../../../../../../lib/dbConnect";
import StoreSettings from "../../../../../../models/StoreSettings";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(request) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const formData = await request.formData();
    const file = formData.get("logo");
    if (!file || typeof file === "string") {
      return NextResponse.json(
        { error: "يرجى اختيار صورة الشعار أولاً" },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.has((file.type || "").toLowerCase())) {
      return NextResponse.json(
        { error: "نوع الملف غير مدعوم. يُسمح فقط بصور PNG أو JPG أو WebP أو AVIF." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "حجم الشعار يتجاوز الحد الأقصى المسموح به (5 ميجابايت)." },
        { status: 400 }
      );
    }

    const [url] = await uploadImages([file]);
    if (!url) {
      return NextResponse.json(
        { error: "فشل رفع الشعار، حاول مرة أخرى" },
        { status: 500 }
      );
    }

    await dbConnect();
    await StoreSettings.findOneAndUpdate(
      { key: "default" },
      { $set: { key: "default", logoUrl: url } },
      { upsert: true, returnDocument: "after" }
    );

    try { revalidateTag("store-settings", { expire: 0 }); } catch { revalidateTag("store-settings"); }
    revalidatePath("/", "layout");

    return NextResponse.json({ success: true, url });
  } catch (error) {
    console.error("POST /api/admin/settings/logo error:", error);
    return NextResponse.json(
      { error: "تعذر رفع الشعار. تأكد من صحة الصورة وحجمها." },
      { status: 500 }
    );
  }
}
