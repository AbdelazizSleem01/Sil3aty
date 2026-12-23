import { NextResponse } from "next/server";
import { getStoreSettingsFresh } from "../../../../lib/storeSettings";

export async function GET() {
  try {
    const settings = await getStoreSettingsFresh();
    return NextResponse.json(
      { settings },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    return NextResponse.json({ error: "Failed to load settings" }, { status: 500 });
  }
}
