import mongoose from "mongoose";
import { VALID_CURRENCIES } from "../lib/storeSettingsShared";

const storeSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "default", unique: true, index: true },
    storeNameAr: { type: String, default: "سلعتى", trim: true },
    storeNameEn: { type: String, default: "Sil3aty", trim: true },
    logoUrl: { type: String, default: "/images/logo2.png", trim: true },
    primaryColor: { type: String, default: "#16a34a", trim: true },
    baseCurrency: {
      type: String,
      enum: VALID_CURRENCIES,
      default: "EGP",
    },
    exchangeRates: {
      EGP: { type: Number, default: 1 },
      SAR: { type: Number, default: 0.075 },
      AED: { type: Number, default: 0.0734 },
    },
    defaultLanguage: {
      type: String,
      enum: ["ar", "en"],
      default: "ar",
    },
    whatsappNumber: { type: String, default: "201012105407", trim: true },
    phoneNumber: { type: String, default: "+20 1012105407", trim: true },
    shippingFee: { type: Number, default: 0, min: 0 },
    freeShippingThreshold: { type: Number, default: 0, min: 0 },
    codEnabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

if (
  mongoose.models.StoreSettings &&
  !mongoose.models.StoreSettings.schema.path("exchangeRates.SAR")
) {
  delete mongoose.models.StoreSettings;
}

export default mongoose.models.StoreSettings ||
  mongoose.model("StoreSettings", storeSettingsSchema);
