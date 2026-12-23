import { NextResponse } from "next/server";
import dbConnect from "../../../../../lib/dbConnect";
import Product from "../../../../../models/Product";
import "../../../../../models/Brand";
import "../../../../../models/Category";
import Review from "../../../../../models/Review";

export async function GET(request) {
  try {
    await dbConnect();

    const url = new URL(request.url);
    const rawLimit = parseInt(url.searchParams.get("limit") || "20", 10);
    const limit = Math.min(Math.max(Number.isFinite(rawLimit) ? rawLimit : 20, 1), 50);

    const featuredProducts = await Product.find({ isFeatured: true })
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit)
      .populate("category", "name")
      .populate("brand", "name")
      .lean();

    const productIds = featuredProducts.map((p) => p._id);
    const reviewAgg =
      productIds.length > 0
        ? await Review.aggregate([
            { $match: { product: { $in: productIds } } },
            {
              $group: {
                _id: "$product",
                numReviews: { $sum: 1 },
                averageRating: { $avg: "$rating" },
              },
            },
          ])
        : [];

    const reviewMap = new Map(
      reviewAgg.map((r) => [
        String(r._id),
        { numReviews: r.numReviews, averageRating: r.averageRating || 0 },
      ])
    );

    const productsWithReviews = featuredProducts.map((product) => {
      const stats = reviewMap.get(String(product._id)) || {
        numReviews: 0,
        averageRating: 0,
      };
      const hasDiscount =
        product.isOnSale &&
        product.discountPrice &&
        product.discountPrice < product.price;

      const discountPercentage = hasDiscount
        ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
        : 0;

      return {
        ...product,
        isDiscounted: hasDiscount,
        discountPercentage,
        numReviews: stats.numReviews,
        averageRating: stats.averageRating,
      };
    });

    return NextResponse.json(productsWithReviews, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch featured products" },
      { status: 500 }
    );
  }
}
