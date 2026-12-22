import { NextResponse } from "next/server";
import dbConnect from "../../../../../lib/dbConnect";
import { requireAdmin } from "../../../../../lib/security";
import User from "../../../../../models/User";
import Order from "../../../../../models/Order";
import Product from "../../../../../models/Product";
import Subscription from "../../../../../models/Subscription";
import Contact from "../../../../../models/Contact";

export async function GET() {
  try {
    const { errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    await dbConnect();

    const [usersCount, orderAgg, productsCount, subscriptionsCount, messagesCount] =
      await Promise.all([
        User.countDocuments(),
        Order.aggregate([
          {
            $group: {
              _id: null,
              totalOrders: { $sum: 1 },
              totalRevenue: { $sum: { $ifNull: ["$totalPrice", 0] } },
              completedOrders: {
                $sum: {
                  $cond: [{ $in: ["$status", ["completed", "delivered", "shipped"]] }, 1, 0],
                },
              },
              completedRevenue: {
                $sum: {
                  $cond: [
                    { $in: ["$status", ["completed", "delivered", "shipped"]] },
                    { $ifNull: ["$totalPrice", 0] },
                    0,
                  ],
                },
              },
            },
          },
        ]),
        Product.countDocuments(),
        Subscription.countDocuments(),
        Contact.countDocuments(),
      ]);

    const agg = orderAgg[0] || {
      totalOrders: 0,
      totalRevenue: 0,
      completedOrders: 0,
      completedRevenue: 0,
    };

    const averageOrderValue = agg.totalOrders > 0 ? agg.totalRevenue / agg.totalOrders : 0;

    return NextResponse.json(
      {
        users: usersCount,
        orders: agg.totalOrders,
        products: productsCount,
        revenue: agg.totalRevenue,
        completedRevenue: agg.completedRevenue,
        subscriptions: subscriptionsCount,
        messages: messagesCount,
        completedOrders: agg.completedOrders,
        averageOrderValue,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to fetch dashboard stats" }, { status: 500 });
  }
}