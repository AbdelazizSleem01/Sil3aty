import { NextResponse } from "next/server";
import dbConnect from "../../../../lib/dbConnect";
import { escapeRegex } from "../../../../lib/security";
import Product from "../../../../models/Product";
import Category from "../../../../models/Category";
import Brand from "../../../../models/Brand";

export async function GET(request) {
  await dbConnect();
  const { searchParams } = new URL(request.url);
  const rawQuery = searchParams.get("query");
  const safeQuery = escapeRegex(rawQuery, 100);

  if (!safeQuery) {
    return NextResponse.json({ error: "Query is required" }, { status: 400 });
  }

  try {
    const [categories, brands] = await Promise.all([
      Category.find({
        $or: [
          { name: { $regex: safeQuery, $options: "i" } },
          { slug: { $regex: safeQuery, $options: "i" } },
        ],
      })
        .select("_id")
        .limit(20)
        .lean(),
      Brand.find({
        $or: [
          { name: { $regex: safeQuery, $options: "i" } },
          { slug: { $regex: safeQuery, $options: "i" } },
        ],
      })
        .select("_id")
        .limit(20)
        .lean(),
    ]);

    let products;

    if (categories.length > 0 || brands.length > 0) {
      const categoryIds = categories.map((c) => c._id);
      const brandIds = brands.map((b) => b._id);

      products = await Product.find({
        $or: [
          { category: { $in: categoryIds } },
          { brand: { $in: brandIds } },
          { name: { $regex: safeQuery, $options: "i" } },
        ],
      })
        .populate("category", "name slug")
        .populate("brand", "name logo")
        .limit(50)
        .lean();
    } else {
      products = await Product.find({
        $or: [
          { name: { $regex: safeQuery, $options: "i" } },
          { description: { $regex: safeQuery, $options: "i" } },
        ],
      })
        .populate("category", "name slug")
        .populate("brand", "name logo")
        .limit(50)
        .lean();
    }

    return NextResponse.json({ success: true, results: products }, { status: 200 });
  } catch {
    return NextResponse.json({ success: false, error: "Search failed" }, { status: 500 });
  }
}