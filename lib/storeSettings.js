import { unstable_cache } from "next/cache";
import dbConnect from "./dbConnect";
import StoreSettings from "../models/StoreSettings";
import { DEFAULT_STORE_SETTINGS } from "./storeSettingsShared";

function serializeSettings(doc) {
  if (!doc) return { ...DEFAULT_STORE_SETTINGS };
  return {
    storeNameAr: doc.storeNameAr || DEFAULT_STORE_SETTINGS.storeNameAr,
    storeNameEn: doc.storeNameEn || DEFAULT_STORE_SETTINGS.storeNameEn,
    logoUrl: typeof doc.logoUrl === "string" ? doc.logoUrl : DEFAULT_STORE_SETTINGS.logoUrl,
    primaryColor: doc.primaryColor || DEFAULT_STORE_SETTINGS.primaryColor,
    baseCurrency: doc.baseCurrency || DEFAULT_STORE_SETTINGS.baseCurrency,
    exchangeRates: {
      EGP: Number(doc.exchangeRates?.EGP) || DEFAULT_STORE_SETTINGS.exchangeRates.EGP,
      SAR: Number(doc.exchangeRates?.SAR) || DEFAULT_STORE_SETTINGS.exchangeRates.SAR,
      AED: Number(doc.exchangeRates?.AED) || DEFAULT_STORE_SETTINGS.exchangeRates.AED,
    },
    defaultLanguage: doc.defaultLanguage || DEFAULT_STORE_SETTINGS.defaultLanguage,
    whatsappNumber: doc.whatsappNumber || DEFAULT_STORE_SETTINGS.whatsappNumber,
    phoneNumber: doc.phoneNumber || DEFAULT_STORE_SETTINGS.phoneNumber,
    shippingFee: typeof doc.shippingFee === "number" ? doc.shippingFee : DEFAULT_STORE_SETTINGS.shippingFee,
    freeShippingThreshold:
      typeof doc.freeShippingThreshold === "number"
        ? doc.freeShippingThreshold
        : DEFAULT_STORE_SETTINGS.freeShippingThreshold,
    codEnabled: typeof doc.codEnabled === "boolean" ? doc.codEnabled : DEFAULT_STORE_SETTINGS.codEnabled,
  };
}

const fetchCachedStoreSettings = unstable_cache(
  async () => {
    try {
      await dbConnect();
      const doc = await StoreSettings.findOne({ key: "default" }).lean();
      return serializeSettings(doc);
    } catch (err) {
      console.error("Failed to load StoreSettings, using defaults:", err?.message || err);
      return { ...DEFAULT_STORE_SETTINGS };
    }
  },
  ["store-settings-v2"],
  { tags: ["store-settings"], revalidate: 300 }
);

export async function getStoreSettings() {
  return fetchCachedStoreSettings();
}

export async function getStoreSettingsFresh() {
  await dbConnect();
  const doc = await StoreSettings.findOne({ key: "default" }).lean();
  return serializeSettings(doc);
}
