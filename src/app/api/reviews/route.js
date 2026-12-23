import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import dbConnect from "../../../../lib/dbConnect";
import Review from "../../../../models/Review";
import Product from "../../../../models/Product";
import { authOptions } from "../../../../lib/authOptions";
import User from "../../../../models/User";

export async function GET(req) {
  await dbConnect();
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const user = await User.findById(session.user.id);
  if (!user?.isAdmin) {
    return NextResponse.json({ message: "Admin access required" }, { status: 403 });
  }

  try {
    const url = new URL(req.url);
    const page = Math.max(parseInt(url.searchParams.get("page") || "1", 10) || 1, 1);
    const rawLimit = parseInt(url.searchParams.get("limit") || "50", 10) || 50;
    const limit = Math.min(Math.max(rawLimit, 1), 100);
    const reviews = await Review.find()
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("user", "name email profilePicture")
      .populate("product", "name")
      .lean();

    return NextResponse.json(reviews, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { message: "Error fetching reviews", error: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(req) {
  await dbConnect();
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const reviewId = searchParams.get('id');
    
    if (!reviewId) {
      return NextResponse.json({ message: "Review ID is required" }, { status: 400 });
    }
    
    const review = await Review.findById(reviewId);
    if (!review) {
      return NextResponse.json({ message: "Review not found" }, { status: 404 });
    }

    const user = await User.findById(session.user.id);
    const isAdmin = user?.isAdmin;

    if (review.user.toString() !== session.user.id && !isAdmin) {
      return NextResponse.json(
        { message: "You can only delete your own reviews" },
        { status: 403 }
      );
    }

    const productId = review.product;

    await Review.findByIdAndDelete(reviewId);

    const reviews = await Review.find({ product: productId });
    const product = await Product.findById(productId);

    if (reviews.length > 0) {
      product.numReviews = reviews.length;
      product.averageRating =
        reviews.reduce((acc, item) => item.rating + acc, 0) / reviews.length;
    } else {
      product.numReviews = 0;
      product.averageRating = 0;
    }

    await product.save();

    return NextResponse.json(
      { message: "Review deleted successfully" },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      { message: "Error deleting review", error: error.message },
      { status: 500 }
    );
  }
}