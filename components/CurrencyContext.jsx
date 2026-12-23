"use client";

import { createContext, useContext } from "react";
import { useTranslation } from "react-i18next";
import { useStoreSettings } from "./StoreSettingsContext";
import { CURRENCY_MAP } from "../lib/storeSettingsShared";

const CurrencyContext = createContext();

// Internal storage unit conversion: existing products store base USD-equivalent = baseAmount / 50
const INTERNAL_BASE_MULTIPLIER = 50;

export function CurrencyProvider({ children }) {
  const { settings } = useStoreSettings();
  const baseCurrency = CURRENCY_MAP[settings?.baseCurrency] ? settings.baseCurrency : "EGP";
  const { i18n } = useTranslation();
  const isRTL = i18n.language === "ar";

  const toBaseAmount = (storedUnitAmount, product = null, isDiscount = false) => {
    if (product) {
      if (baseCurrency === "EGP") {
        const egpField = isDiscount ? "discountPriceEGP" : "priceEGP";
        if (typeof product[egpField] === "number" && product[egpField] > 0) {
          return product[egpField];
        }
      }
      const rawVal = isDiscount
        ? typeof product.discountPrice === "number" && product.discountPrice > 0
          ? product.discountPrice
          : product.price
        : product.price;
      return (Number(rawVal) || 0) * INTERNAL_BASE_MULTIPLIER;
    }
    return (Number(storedUnitAmount) || 0) * INTERNAL_BASE_MULTIPLIER;
  };

  const getProductPrice = (product, isDiscount = false) => {
    if (!product) return 0;
    return toBaseAmount(0, product, isDiscount);
  };

  const formatAmountInCurrency = (amount, code = baseCurrency) => {
    const meta = CURRENCY_MAP[code] || CURRENCY_MAP[baseCurrency];
    const symbol = isRTL ? meta.symbolAr : meta.symbolEn;
    const num = Number(amount) || 0;
    if (["$", "€", "£"].includes(symbol)) {
      return `${symbol}${num.toFixed(2)}`;
    }
    return isRTL ? `${num.toFixed(2)} ${symbol}` : `${symbol} ${num.toFixed(2)}`;
  };

  const formatPrice = (
    storedUnitAmount,
    product = null,
    type = "price",
    isPreConverted = false,
    overrideCurrency = null
  ) => {
    const targetCode = overrideCurrency && CURRENCY_MAP[overrideCurrency] ? overrideCurrency : baseCurrency;
    if (isPreConverted) {
      return formatAmountInCurrency(storedUnitAmount, targetCode);
    }

    let baseAmount = 0;
    if (product) {
      if (type === "price") {
        baseAmount = toBaseAmount(0, product, false);
      } else if (type === "discount") {
        baseAmount = toBaseAmount(0, product, true);
      } else if (type === "diff") {
        baseAmount = Math.max(0, toBaseAmount(0, product, false) - toBaseAmount(0, product, true));
      } else {
        baseAmount = toBaseAmount(storedUnitAmount);
      }
    } else {
      baseAmount = toBaseAmount(storedUnitAmount);
    }

    return formatAmountInCurrency(baseAmount, targetCode);
  };

  const currentCurrency = { ...(CURRENCY_MAP[baseCurrency] || CURRENCY_MAP.EGP), rate: 1 };

  return (
    <CurrencyContext.Provider
      value={{
        currency: baseCurrency,
        baseCurrency,
        changeCurrency: () => {},
        formatPrice,
        formatAmountInCurrency,
        getProductPrice,
        toBaseAmount,
        currencies: CURRENCY_MAP,
        currentCurrency,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error("useCurrency must be used within a CurrencyProvider");
  }
  return context;
}
