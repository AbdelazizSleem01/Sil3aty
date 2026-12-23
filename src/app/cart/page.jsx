"use client";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useTranslation } from "react-i18next";
import axios from "axios";
import Image from "next/image";
import Link from "next/link";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";
import { Trash2, ShoppingBag, Tag, Check, X, Loader2, AlertTriangle } from "lucide-react";
import { useCurrency } from "../../../components/CurrencyContext";
import { useStoreSettings } from "../../../components/StoreSettingsContext";
import { calculateShippingFee } from "../../../lib/storeSettingsShared";
import { useCart } from "../../../components/CartContext";
import { translateColor } from "../../../lib/colorLabels";

export default function CartPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const { formatPrice, getProductPrice, currentCurrency } = useCurrency();
  const { settings, refreshSettings } = useStoreSettings();
  useEffect(() => { refreshSettings(); }, [refreshSettings]);
  const storeName = isRTL ? settings.storeNameAr : settings.storeNameEn;
  const {
    guestItems,
    guestLoaded,
    updateGuestItem,
    removeGuestItem,
    updateCartCount,
  } = useCart();

  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);

  useEffect(() => {
    document.title = isRTL ? `${storeName} | سلة التسوق` : `${storeName} | Shopping Cart`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        "content",
        "Shopping cart with your favorite products. Add, remove, or update items in your cart."
      );
    }
  }, [isRTL]);

  useEffect(() => {
    if (status === "loading") return;

    if (!session) {
      if (!guestLoaded) return;
      setCartItems(guestItems);
      setError(null);
      setLoading(false);
      return;
    }

    const fetchCart = async () => {
      setLoading(true);
      try {
        const { data } = await axios.get("/api/cart");
        if (data && Array.isArray(data.items)) {
          setCartItems(data.items.filter((i) => i.product));
          setError(null);
        } else {
          setCartItems([]);
        }
      } catch (err) {
        setError(
          err.response?.data?.error ||
            (isRTL ? "فشل تحميل السلة. حاول مرة أخرى." : "Failed to load cart. Please try again.")
        );
      } finally {
        setLoading(false);
      }
    };

    fetchCart();
  }, [session, status, guestItems, guestLoaded, isRTL]);

  const updateCartItem = async (itemId, updates) => {
    const target = cartItems.find((i) => i._id === itemId);
    const maxStock = Number(target?.product?.countInStock ?? 99);
    if (updates.quantity && updates.quantity > maxStock) {
      toast.error(
        isRTL
          ? `المتوفر في المخزون ${maxStock} قطعة فقط`
          : `Only ${maxStock} items available in stock`
      );
      return;
    }

    if (!session) {
      const updated = updateGuestItem(itemId, updates);
      setCartItems(updated);
      return;
    }

    try {
      await axios.put(`/api/cart/${itemId}`, updates);
      setCartItems((items) =>
        items.map((item) => (item._id === itemId ? { ...item, ...updates } : item))
      );
      await updateCartCount();
    } catch (err) {
      toast.error(err.response?.data?.message || t("failedToUpdateCart"));
    }
  };

  const removeItem = async (itemId) => {
    const result = await Swal.fire({
      title: t("areYouSure"),
      text: t("youWontBeAbleToRevertThis"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#16a34a",
      cancelButtonColor: "#d33",
      confirmButtonText: t("yesRemoveIt"),
      cancelButtonText: t("common.cancel") || (isRTL ? "إلغاء" : "Cancel"),
    });

    if (!result.isConfirmed) return;

    if (!session) {
      const updated = removeGuestItem(itemId);
      setCartItems(updated);
      toast.success(t("itemRemoved"));
      return;
    }

    try {
      await axios.delete(`/api/cart/${itemId}`);
      setCartItems((items) => items.filter((item) => item._id !== itemId));
      await updateCartCount();
      toast.success(t("itemRemoved"));
    } catch (err) {
      toast.error(err.response?.data?.message || t("failedToRemoveItem"));
    }
  };

  const baseTotal = cartItems.reduce((acc, item) => {
    if (!item.product) return acc;
    const unit =
      item.product.discountPrice > 0 && item.product.discountPrice < item.product.price
        ? item.product.discountPrice
        : item.product.price || 0;
    return acc + unit * item.quantity;
  }, 0);

  const displaySubtotal = cartItems.reduce((acc, item) => {
    if (!item.product) return acc;
    return acc + getProductPrice(item.product, true) * item.quantity;
  }, 0);

  const displayDiscount = appliedCoupon
    ? (appliedCoupon.discountAmount / (baseTotal || 1)) * displaySubtotal
    : 0;
  const displayFinalTotal = Math.max(0, displaySubtotal - displayDiscount);
  const rate = currentCurrency?.rate || 1;
  const subtotalInBase = rate > 0 ? displaySubtotal / rate : displaySubtotal;
  const shippingInBase = appliedCoupon?.freeShipping ? 0 : calculateShippingFee(subtotalInBase, settings);
  const displayShipping = shippingInBase * rate;
  const displayGrandTotal = displayFinalTotal + displayShipping;

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    try {
      const res = await axios.post("/api/coupon/apply", {
        code: couponCode.trim().toUpperCase(),
        orderTotal: baseTotal,
        productIds: cartItems.map((i) => i.product?._id).filter(Boolean),
      });
      const couponData = res.data.coupon;
      setAppliedCoupon(couponData);
      try {
        sessionStorage.setItem("sil3aty_applied_coupon", JSON.stringify(couponData));
      } catch {}
      toast.success(couponData.message);
      setCouponCode("");
    } catch (err) {
      toast.error(err.response?.data?.error || t("failedToApplyCoupon"));
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    try {
      sessionStorage.removeItem("sil3aty_applied_coupon");
    } catch {}
  };

  const outOfStockItems = cartItems.filter(
    (item) => !item.product || Number(item.product.countInStock ?? 0) < item.quantity
  );

  const handleCheckout = () => {
    if (cartItems.length === 0) return;
    if (outOfStockItems.length > 0) {
      toast.error(
        isRTL
          ? "بعض المنتجات في السلة غير متوفرة حالياً أو تجاوزت الكمية المتاحة، يرجى تعديلها قبل إتمام الطلب"
          : "Some items in your cart are out of stock or exceed available stock. Please update them before checkout."
      );
      return;
    }
    router.push("/checkout");
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-10 text-gray-700" dir={isRTL ? "rtl" : "ltr"}>
        <h1 className="text-2xl sm:text-3xl font-bold mb-8">{t("shoppingCart")}</h1>
        <div className="text-center py-12 flex items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 text-primary animate-spin" />
          <p className="text-lg">{t("loadingYourCart")}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-10" dir={isRTL ? "rtl" : "ltr"}>
        <h1 className="text-2xl sm:text-3xl font-bold mb-6">{t("shoppingCart")}</h1>
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center space-y-4">
          <p className="text-red-600 font-medium">{error}</p>
          <button onClick={() => window.location.reload()} className="btn btn-primary btn-sm">
            {t("common.retry") || (isRTL ? "إعادة المحاولة" : "Retry")}
          </button>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center" dir={isRTL ? "rtl" : "ltr"}>
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-10 space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-gray-800">{t("yourCartIsEmpty")}</h1>
          <p className="text-sm text-gray-500">
            {isRTL
              ? "أضف منتجاتك المفضلة إلى السلة وأتمم طلبك بسهولة الدفع عند الاستلام"
              : "Add your favorite products to the cart and place your order easily"}
          </p>
          <Link href="/products" className="btn btn-primary rounded-xl px-6">
            {t("continueShopping")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8" dir={isRTL ? "rtl" : "ltr"}>
      <h1 className="text-2xl sm:text-3xl font-bold mb-6 text-gray-800">
        {t("shoppingCart")} ({cartItems.reduce((s, i) => s + i.quantity, 0)})
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          {cartItems.map((item) => {
            const stock = Number(item.product?.countInStock ?? 0);
            const isOutOfStock = stock <= 0 || item.quantity > stock;
            const imgSrc = item.product?.mainImage || item.product?.images?.[0];

            return (
              <div
                key={item._id}
                className={`bg-white rounded-2xl border shadow-sm p-4 flex flex-col sm:flex-row gap-4 ${
                  isOutOfStock ? "border-red-200 bg-red-50/30" : "border-gray-100"
                }`}
              >
                <div className="w-full sm:w-28 h-36 sm:h-28 relative rounded-xl overflow-hidden bg-gray-50 shrink-0">
                  {imgSrc ? (
                    <Image
                      src={imgSrc}
                      alt={item.product?.name || "Product"}
                      fill
                      sizes="112px"
                      className="object-contain p-2"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                      No Image
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/product/${item.product?._id}`}
                        className="font-bold text-gray-900 hover:text-primary line-clamp-2"
                      >
                        {item.product?.name}
                      </Link>
                      <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-gray-500">
                        {item.size && (
                          <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 font-medium">
                            {item.size}
                          </span>
                        )}
                        {item.color && (
                          <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 font-medium">
                            {translateColor(item.color, isRTL)}
                          </span>
                        )}
                      </div>
                      {isOutOfStock && (
                        <p className="mt-2 text-xs font-semibold text-red-600 flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          {stock <= 0
                            ? isRTL
                              ? "هذا المنتج غير متوفر حالياً في المخزون"
                              : "This product is currently out of stock"
                            : isRTL
                            ? `المتوفر في المخزون ${stock} قطعة فقط`
                            : `Only ${stock} available in stock`}
                        </p>
                      )}
                    </div>

                    <button
                      onClick={() => removeItem(item._id)}
                      className="btn btn-ghost btn-sm btn-square text-red-500 hover:bg-red-50 shrink-0"
                      aria-label={t("common.delete") || "Remove"}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartItem(item._id, { quantity: Math.max(1, item.quantity - 1) })
                        }
                        disabled={item.quantity <= 1}
                        className="btn btn-xs btn-outline rounded-lg w-8 h-8"
                      >
                        -
                      </button>
                      <span className="w-8 text-center font-semibold text-sm">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartItem(item._id, { quantity: item.quantity + 1 })}
                        disabled={stock <= item.quantity}
                        className="btn btn-xs btn-outline rounded-lg w-8 h-8"
                      >
                        +
                      </button>
                    </div>

                    <span className="font-bold text-primary text-base">
                      {formatPrice(
                        getProductPrice(item.product, true) * item.quantity,
                        null,
                        "price",
                        true
                      )}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary + Coupon Box */}
        <div className="lg:sticky lg:top-24 self-start bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
          <h2 className="text-lg font-bold text-gray-900">{t("orderSummary")}</h2>

          {/* Coupon Input */}
          {!appliedCoupon ? (
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-600 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-primary" />
                {t("haveCoupon") || (isRTL ? "هل لديك كود خصم؟" : "Have a coupon?")}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === "Enter" && applyCoupon()}
                  placeholder={t("enterCouponCode") || (isRTL ? "أدخل الكود" : "Coupon code")}
                  className="input input-bordered input-sm flex-1 font-mono rounded-xl"
                  disabled={couponLoading}
                />
                <button
                  type="button"
                  onClick={applyCoupon}
                  disabled={couponLoading || !couponCode.trim()}
                  className="btn btn-primary btn-sm rounded-xl"
                >
                  {couponLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      {t("apply") || (isRTL ? "تطبيق" : "Apply")}
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center justify-between gap-2">
              <div className="text-xs text-emerald-800">
                <p className="font-bold">{appliedCoupon.code}</p>
                <p>{appliedCoupon.message}</p>
              </div>
              <button
                type="button"
                onClick={removeCoupon}
                className="btn btn-ghost btn-xs text-emerald-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="space-y-2.5 text-sm border-t border-gray-100 pt-4">
            <div className="flex justify-between text-gray-600">
              <span>{t("subtotal")}</span>
              <span className="font-semibold text-gray-900">
                {formatPrice(displaySubtotal, null, "price", true)}
              </span>
            </div>
            {appliedCoupon && displayDiscount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>{t("discount") || (isRTL ? "الخصم" : "Discount")}</span>
                <span className="font-semibold">
                  -{formatPrice(displayDiscount, null, "price", true)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-gray-600">
              <span>{t("shipping") || (isRTL ? "الشحن" : "Shipping")}</span>
              <span className="font-semibold text-gray-900">
                {displayShipping <= 0 ? (t("free") || (isRTL ? "مجاني" : "Free")) : formatPrice(displayShipping, null, "price", true)}
              </span>
            </div>
            {settings.shippingFee > 0 && settings.freeShippingThreshold > 0 && displayShipping > 0 && (
              <p className="text-xs text-emerald-700 bg-emerald-50 rounded-lg px-2.5 py-1.5">
                {isRTL
                  ? `شحن مجاني للطلبات فوق ${formatPrice(settings.freeShippingThreshold * rate, null, "price", true)}`
                  : `Free shipping on orders above ${formatPrice(settings.freeShippingThreshold * rate, null, "price", true)}`}
              </p>
            )}
            <div className="flex justify-between text-base font-bold text-gray-900 border-t border-gray-100 pt-3">
              <span>{t("total") || (isRTL ? "الإجمالي" : "Total")}</span>
              <span className="text-primary">
                {formatPrice(displayGrandTotal, null, "price", true)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCheckout}
            disabled={outOfStockItems.length > 0}
            className="btn btn-primary w-full rounded-xl h-12 text-base font-bold shadow-md disabled:opacity-50"
          >
            {t("proceedToCheckout") || (isRTL ? "إتمام الطلب" : "Proceed to Checkout")}
          </button>

          <Link
            href="/products"
            className="block text-center text-xs font-medium text-gray-500 hover:text-primary"
          >
            {t("continueShopping")}
          </Link>
        </div>
      </div>
    </div>
  );
}