"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { useTranslation } from "react-i18next";
import useSWR from "swr";

const GUEST_CART_KEY = "sil3aty_guest_cart";
const CartContext = createContext();

function readGuestCart() {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {}
}

export function CartProvider({ children }) {
  const { data: session, status } = useSession();
  const { i18n } = useTranslation();
  const [isLoading, setIsLoading] = useState(false);
  const [guestItems, setGuestItems] = useState([]);
  const [guestLoaded, setGuestLoaded] = useState(false);
  const mergingRef = useRef(false);

  const { data: cartCountData, mutate: mutateCartCount } = useSWR(
    session ? "/api/cart/count" : null
  );

  // Hydrate guest cart from localStorage on client mount
  useEffect(() => {
    setGuestItems(readGuestCart());
    setGuestLoaded(true);
  }, []);

  // Auto-merge guest cart into signed-in account cart when user logs in
  useEffect(() => {
    if (status !== "authenticated" || !session?.user?.id || !guestLoaded || mergingRef.current) {
      return;
    }
    const stored = readGuestCart();
    if (stored.length === 0) return;

    mergingRef.current = true;
    (async () => {
      try {
        for (const item of stored) {
          const pid = item?.product?._id || item?.productId;
          if (!pid) continue;
          await fetch("/api/cart", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              productId: pid,
              quantity: Math.max(1, Number(item.quantity) || 1),
              size: item.size || "",
              color: item.color || "",
            }),
          }).catch(() => {});
        }
        writeGuestCart([]);
        setGuestItems([]);
        await mutateCartCount();
      } finally {
        mergingRef.current = false;
      }
    })();
  }, [status, session?.user?.id, guestLoaded, mutateCartCount]);

  const guestCount = guestItems.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const cartItemsCount = session ? cartCountData?.count || 0 : guestCount;

  const updateCartCount = useCallback(async () => {
    if (session) {
      await mutateCartCount();
    } else {
      setGuestItems(readGuestCart());
    }
  }, [session, mutateCartCount]);

  const addToCart = useCallback(
    async ({ productId, product = null, quantity = 1, size = "", color = "" }) => {
      const isAr = i18n.language === "ar";
      const msg = (ar, en) => (isAr ? ar : en);

      try {
        let resolvedProduct = product;
        const pid = productId || product?._id;
        if (!pid) {
          throw new Error(msg("بيانات المنتج غير صالحة", "Invalid product"));
        }

        // Fetch product if not provided so we can check stock & real variants
        if (!resolvedProduct || typeof resolvedProduct.countInStock !== "number") {
          const res = await fetch(`/api/products/${pid}`);
          if (!res.ok) {
            throw new Error(msg("المنتج غير موجود", "Product not found"));
          }
          resolvedProduct = await res.json();
        }

        const stock = Number(resolvedProduct.countInStock ?? 0);
        if (stock <= 0) {
          throw new Error(
            msg("عذراً، هذا المنتج غير متوفر حالياً في المخزون", "Sorry, this product is currently out of stock")
          );
        }

        const safeQty = Math.max(1, Number(quantity) || 1);
        if (safeQty > stock) {
          throw new Error(
            msg(`المتوفر في المخزون ${stock} قطعة فقط`, `Only ${stock} items available in stock`)
          );
        }

        const sizes = Array.isArray(resolvedProduct.sizes) ? resolvedProduct.sizes : [];
        const colors = Array.isArray(resolvedProduct.colors) ? resolvedProduct.colors : [];
        const resolvedSize =
          size && (sizes.length === 0 || sizes.includes(size))
            ? size
            : sizes[0] || "One Size";
        const resolvedColor =
          color && (colors.length === 0 || colors.includes(color))
            ? color
            : colors[0] || "Default";

        if (session?.user?.id) {
          const response = await fetch("/api/cart", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              productId: pid,
              quantity: safeQty,
              size: resolvedSize,
              color: resolvedColor,
            }),
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) {
            throw new Error(
              data.message || data.error || msg("فشل إضافة المنتج إلى السلة", "Failed to add product to cart")
            );
          }
          await mutateCartCount();
          return { ok: true, data };
        }

        // Guest cart in localStorage
        const current = readGuestCart();
        const key = `guest_${pid}_${resolvedSize}_${resolvedColor}`;
        const existingIdx = current.findIndex((i) => i._id === key);

        if (existingIdx >= 0) {
          const nextQty = (Number(current[existingIdx].quantity) || 0) + safeQty;
          if (nextQty > stock) {
            throw new Error(
              msg(`المتوفر في المخزون ${stock} قطعة فقط`, `Only ${stock} items available in stock`)
            );
          }
          current[existingIdx] = {
            ...current[existingIdx],
            quantity: nextQty,
            product: resolvedProduct,
          };
        } else {
          current.push({
            _id: key,
            productId: pid,
            product: {
              _id: resolvedProduct._id,
              name: resolvedProduct.name,
              price: resolvedProduct.price,
              discountPrice: resolvedProduct.discountPrice,
              priceEGP: resolvedProduct.priceEGP,
              discountPriceEGP: resolvedProduct.discountPriceEGP,
              priceSAR: resolvedProduct.priceSAR,
              discountPriceSAR: resolvedProduct.discountPriceSAR,
              priceAED: resolvedProduct.priceAED,
              discountPriceAED: resolvedProduct.discountPriceAED,
              images: resolvedProduct.images || [],
              mainImage: resolvedProduct.mainImage || null,
              countInStock: stock,
              sizes,
              colors,
            },
            quantity: safeQty,
            size: resolvedSize,
            color: resolvedColor,
          });
        }

        writeGuestCart(current);
        setGuestItems([...current]);
        return { ok: true, items: current };
      } catch (error) {
        return { ok: false, error: error.message };
      }
    },
    [session?.user?.id, i18n.language, mutateCartCount]
  );

  const updateGuestItem = useCallback((itemId, updates) => {
    const current = readGuestCart();
    const next = current.map((item) =>
      item._id === itemId ? { ...item, ...updates } : item
    );
    writeGuestCart(next);
    setGuestItems(next);
    return next;
  }, []);

  const removeGuestItem = useCallback((itemId) => {
    const current = readGuestCart();
    const next = current.filter((item) => item._id !== itemId);
    writeGuestCart(next);
    setGuestItems(next);
    return next;
  }, []);

  const clearGuestCart = useCallback(() => {
    writeGuestCart([]);
    setGuestItems([]);
  }, []);

  const value = {
    cartItemsCount,
    guestItems,
    guestLoaded,
    addToCart,
    updateGuestItem,
    removeGuestItem,
    clearGuestCart,
    updateCartCount,
    isLoading,
    setIsLoading,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}