import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: false },
    isGuest: { type: Boolean, default: false },
    idempotencyKey: { type: String, unique: true, sparse: true },
    orderItems: [
      {
        name: { type: String, required: true },
        qty: { type: Number, required: true },
        image: { type: String, required: true },
        price: { type: Number, required: true },
        product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
        size: { type: String },
        color: { type: String },
      },
    ],
    totalPrice: { type: Number, required: true },
    subTotal: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    discountCode: { type: String },
    coupon: { type: mongoose.Schema.Types.ObjectId, ref: "Coupon" },
    shippingCost: { type: Number, default: 0 },
    currency: { type: String, default: "EGP" },
    finalTotal: { type: Number, default: 0 },
    paymentResult: {
      id: { type: String },
      status: { type: String },
    },
    tracking: {
      number: { type: String, unique: true },
      carrier: String,
      status: {
        type: String,
        enum: ["processing", "shipped", "in-transit", "delivered", "cancelled"],
        default: "processing",
      },
      estimatedDelivery: Date,
      lastUpdated: Date,
    },
    paymentMethod: { type: String, default: "cash_on_delivery" },
    shippingAddress: {
      firstName: { type: String },
      lastName: { type: String },
      address: { type: String },
      email: { type: String },
      phone: { type: String },
      city: { type: String },
      governorate: { type: String },
      postalCode: { type: String },
      country: { type: String },
      note: { type: String },
    },
    isPaid: { type: Boolean, default: false },
    paidAt: { type: Date },
    status: { type: String, default: "processing" },
    stockRestored: { type: Boolean, default: false },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1, _id: -1 });

if (mongoose.models.Order && (mongoose.models.Order.schema.path("user")?.isRequired || !mongoose.models.Order.schema.path("stockRestored") || !mongoose.models.Order.schema.path("currency"))) { delete mongoose.models.Order; }
export default mongoose.models.Order || mongoose.model("Order", orderSchema);