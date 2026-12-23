"use client";

import { createContext, useContext, useEffect, useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useStoreSettings } from "./StoreSettingsContext";
import { CURRENCY_MAP } from "../lib/storeSettingsShared";

const CurrencyContext = createContext();

const INTERNAL_BASE_MULTIPLIER = 50;

export function CurrencyProvider({ children }) {
  const { settings } = useStoreSettings();
  const baseCurrency = CURRENCY_MAP[settings?.baseCurrency] ? settings.baseCurrency : "EGP";
  const exchangeRates = settings?.exchangeRates || { EGP: 1, SAR: 0.075, AED: 0.0734 };

  const [currency, setCurrency] = useState(baseCurrency);
  const { i18n } = useTranslation();
  const isRTL = i18n.language === "ar";

  useEffect(() => {
    try {
      const saved = localStorage.getItem("selectedCurrency");
      if (saved && CURRENCY_MAP[saved]) {
        setCurrency(saved);
      } else {
        setCurrency(baseCurrency);
      }
    } catch {
      setCurrency(baseCurrency);
    }
  }, [baseCurrency]);

  const changeCurrency = (code) => {
    if (CURRENCY_MAP[code]) {
      setCurrency(code);
      try {
        localStorage.setItem("selectedCurrency", code);
      } catch {}
    }
  };

  const getRateFor = (targetCode) => {
    if (targetCode === baseCurrency) return 1;
    const r = Number(exchangeRates?.[targetCode]);
    return Number.isFinite(r) && r > 0 ? r : 1;
  };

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

  const getProductPrice = (product, isDiscount = false, targetCode = currency) => {
    if (!product) return 0;
    const baseAmount = toBaseAmount(0, product, isDiscount);
    return baseAmount * getRateFor(targetCode);
  };

  const formatAmountInCurrency = (amount, code = currency) => {
    const meta = CURRENCY_MAP[code] || CURRENCY_MAP[baseCurrency];
    const symbol = isRTL ? meta.symbolAr : meta.symbolEn;
    const num = Number(amount) || 0;
    return isRTL ? `${num.toFixed(2)} ${symbol}` : `${symbol} ${num.toFixed(2)}`;
  };

  const formatPrice = (
    storedUnitAmount,
    product = null,
    type = "price",
    isPreConverted = false,
    overrideCurrency = null
  ) => {
    const targetCode = overrideCurrency && CURRENCY_MAP[overrideCurrency] ? overrideCurrency : currency;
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

    const finalAmount = overrideCurrency ? baseAmount : baseAmount * getRateFor(targetCode);
    return formatAmountInCurrency(finalAmount, targetCode);
  };

  const currencies = useMemo(() => {
    const out = {};
    for (const [code, meta] of Object.entries(CURRENCY_MAP)) {
      out[code] = { ...meta, rate: getRateFor(code) };
    }
    return out;
  }, [baseCurrency, exchangeRates]);

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        baseCurrency,
        exchangeRates,
        changeCurrency,
        formatPrice,
        formatAmountInCurrency,
        getProductPrice,
        toBaseAmount,
        currencies,
        currentCurrency: currencies[currency] || currencies[baseCurrency],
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
