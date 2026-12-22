import { NextResponse } from "next/server";
import dbConnect from "../../../../lib/dbConnect";
import Order from "../../../../models/Order";
import mongoose from "mongoose";

function maskPhone(phone) {
  if (!phone || typeof phone !== "string") return "";
  const clean = phone.trim();
  if (clean.length <= 4) return "****";
  return `${"*".repeat(clean.length - 4)}${clean.slice(-4)}`;
}

function maskEmail(email) {
  if (!email || typeof email !== "string" || !email.includes("@")) return "";
  const [local, domain] = email.split("@");
  return `${local.slice(0, 2)}***@${domain}`;
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const trackingNumber = searchParams.get("number")?.trim().slice(0, 80);

  if (!trackingNumber) {
    return NextResponse.json({ error: "Tracking number is required" }, { status: 400 });
  }

  await dbConnect();

  try {
    const query = { $or: [{ "tracking.number": trackingNumber }] };
    if (mongoose.isValidObjectId(trackingNumber)) {
      query.$or.push({ _id: trackingNumber });
    }

    const order = await Order.findOne(query)
      .populate("user", "name email")
      .populate("orderItems.product", "name images price")
      .lean();

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const history = generateTrackingHistory(order);

    const responseData = {
      order: {
        id: order._id,
        createdAt: order.createdAt,
        status: order.status,
        totalPrice: order.totalPrice,
        shippingAddress: {
          firstName: order.shippingAddress?.firstName || "",
          city: order.shippingAddress?.city || "",
          country: order.shippingAddress?.country || "",
          phone: maskPhone(order.shippingAddress?.phone),
        },
      },
      tracking: {
        number: order.tracking?.number || order._id.toString(),
        carrier: order.tracking?.carrier || "Standard Shipping",
        status: order.tracking?.status || order.status,
        estimatedDelivery:
          order.tracking?.estimatedDelivery || calculateEstimatedDelivery(order.createdAt),
        history,
        url: order.tracking?.url || null,
      },
      items: order.orderItems,
      customer: order.user
        ? { name: order.user.name, email: maskEmail(order.user.email) }
        : null,
    };

    return NextResponse.json(responseData, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Failed to track order" }, { status: 500 });
  }
}

function generateTrackingHistory(order) {
  const created = new Date(order.createdAt);
  const history = [
    {
      date: created,
      status: "Order placed",
      location: "Online store",
      details: "Your order has been received",
    },
  ];

  if (order.status !== "pending") {
    history.push({
      date: order.paidAt || new Date(created.getTime() + 3600000),
      status: "Payment processed",
      location: "Payment system",
      details: "Payment has been confirmed",
    });

    history.push({
      date: order.processedAt || new Date(created.getTime() + 86400000),
      status: "Processing",
      location: "Warehouse",
      details: "Your order is being prepared for shipment",
    });
  }

  if (order.status === "shipped" || order.status === "delivered") {
    history.push({
      date: order.shippedAt || new Date(created.getTime() + 172800000),
      status: "Shipped",
      location: "Distribution center",
      details: `Shipped via ${order.tracking?.carrier || "Standard Shipping"}`,
    });
  }

  if (order.status === "delivered") {
    history.push({
      date: order.deliveredAt || new Date(created.getTime() + 259200000),
      status: "Delivered",
      location: order.shippingAddress?.city || "Destination",
      details: "Package has been delivered",
    });
  }

  return history;
}

function calculateEstimatedDelivery(orderDate) {
  const deliveryDate = new Date(orderDate);
  deliveryDate.setDate(deliveryDate.getDate() + 3);
  return deliveryDate;
}