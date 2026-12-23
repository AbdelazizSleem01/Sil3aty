import { NextResponse } from "next/server";
import { getStoreSettings } from "../../../../lib/storeSettings";

export async function GET() {
  try {
    const settings = await getStoreSettings();
    return NextResponse.json(
      { settings },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
    );
  } catch (error) {
    return NextResponse.json({ error: "Failed to load settings" }, { status: 500 });
  }
}
