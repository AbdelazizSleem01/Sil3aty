import { NextResponse } from "next/server";
import { revalidateTag, revalidatePath } from "next/cache";
import dbConnect from "../../../../../lib/dbConnect";
import { requireAdmin } from "../../../../../lib/security";
import StoreSettings from "../../../../../models/StoreSettings";
import { getStoreSettingsFresh } from "../../../../../lib/storeSettings";
import { validateStoreSettings } from "../../../../../lib/storeSettingsShared";

export async function GET() {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const settings = await getStoreSettingsFresh();
    return NextResponse.json(
      { settings },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("GET /api/admin/settings error:", error);
    return NextResponse.json(
      { error: "تعذر تحميل إعدادات المتجر" },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json().catch(() => null);
    const validation = validateStoreSettings(body);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    await dbConnect();
    await StoreSettings.findOneAndUpdate(
      { key: "default" },
      { $set: { key: "default", ...validation.data } },
      { upsert: true, returnDocument: "after", runValidators: true }
    );

    try { revalidateTag("store-settings", { expire: 0 }); } catch { revalidateTag("store-settings"); }
    revalidatePath("/", "layout");

    return NextResponse.json({
      success: true,
      message: "تم حفظ إعدادات المتجر بنجاح",
      settings: validation.data,
    });
  } catch (error) {
    console.error("PUT /api/admin/settings error:", error);
    return NextResponse.json(
      { error: "حدث خطأ أثناء حفظ إعدادات المتجر" },
      { status: 500 }
    );
  }
}
