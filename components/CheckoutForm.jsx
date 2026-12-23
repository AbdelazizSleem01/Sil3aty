"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import axios from "axios";
import {
  Mail,
  User,
  MapPin,
  Phone,
  ShoppingCart,
  Loader2,
  FileText,
  Banknote,
  MessageCircle,
  AlertTriangle,
} from "lucide-react";
import { useCurrency } from "./CurrencyContext";
import { useStoreSettings } from "./StoreSettingsContext";
import { translateColor } from "../lib/colorLabels";
import { calculateShippingFee } from "../lib/storeSettingsShared";
import { useCart } from "./CartContext";

const EGYPT_GOVERNORATES = [
  { ar: "القاهرة", en: "Cairo" },
  { ar: "الجيزة", en: "Giza" },
  { ar: "الإسكندرية", en: "Alexandria" },
  { ar: "الدقهلية", en: "Dakahlia" },
  { ar: "الشرقية", en: "Sharqia" },
  { ar: "القليوبية", en: "Qalyubia" },
  { ar: "الغربية", en: "Gharbia" },
  { ar: "المنوفية", en: "Monufia" },
  { ar: "البحيرة", en: "Beheira" },
  { ar: "كفر الشيخ", en: "Kafr El Sheikh" },
  { ar: "دمياط", en: "Damietta" },
  { ar: "بورسعيد", en: "Port Said" },
  { ar: "الإسماعيلية", en: "Ismailia" },
  { ar: "السويس", en: "Suez" },
  { ar: "الفيوم", en: "Fayoum" },
  { ar: "بني سويف", en: "Beni Suef" },
  { ar: "المنيا", en: "Minya" },
  { ar: "أسيوط", en: "Assiut" },
  { ar: "سوهاج", en: "Sohag" },
  { ar: "قنا", en: "Qena" },
  { ar: "الأقصر", en: "Luxor" },
  { ar: "أسوان", en: "Aswan" },
  { ar: "البحر الأحمر", en: "Red Sea" },
  { ar: "مطروح", en: "Matrouh" },
  { ar: "شمال سيناء", en: "North Sinai" },
  { ar: "جنوب سيناء", en: "South Sinai" },
  { ar: "الوادي الجديد", en: "New Valley" },
];

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "201012105407";

function createIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `ord_${crypto.randomUUID()}`;
  }
  return `ord_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function isValidPhone(phone) {
  const digits = String(phone || "").replace(/[\s\-()]/g, "");
  return /^(?:\+?20|0)?1[0125]\d{8}$/.test(digits) || /^\+?\d{10,15}$/.test(digits);
}

export default function CheckoutForm({
  cartItems = [],
  appliedCoupon = null,
  paymentMethod = "cash_on_delivery",
}) {
  const router = useRouter();
  const { data: session } = useSession();
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const { formatPrice, getProductPrice, currency, baseCurrency, currentCurrency } = useCurrency();
  const { settings } = useStoreSettings();
  const whatsappDigits = settings.whatsappNumber || WHATSAPP_NUMBER;
  const storeName = isRTL ? settings.storeNameAr : settings.storeNameEn;
  const { clearGuestCart, updateCartCount } = useCart();

  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const submittingRef = useRef(false);
  const idempotencyKeyRef = useRef(createIdempotencyKey());

  const [shippingAddress, setShippingAddress] = useState({
    fullName: "",
    phone: "",
    governorate: "",
    city: "",
    address: "",
    note: "",
    email: "",
    country: "EG",
  });

  useEffect(() => {
    if (session?.user) {
      setShippingAddress((prev) => ({
        ...prev,
        fullName: prev.fullName || session.user.name || "",
        email: prev.email || session.user.email || "",
      }));
    }
  }, [session?.user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setShippingAddress((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const activeSubtotal = (cartItems || []).reduce(
    (sum, item) => sum + (item.product ? getProductPrice(item.product, true) * item.quantity : 0),
    0
  );
  const baseSubtotal = (cartItems || []).reduce((sum, item) => {
    if (!item.product) return sum;
    const unit =
      item.product.discountPrice > 0 && item.product.discountPrice < item.product.price
        ? item.product.discountPrice
        : item.product.price || 0;
    return sum + unit * item.quantity;
  }, 0);
  const activeDiscount = appliedCoupon
    ? (appliedCoupon.discountAmount / (baseSubtotal || 1)) * activeSubtotal
    : 0;
  const activeFinalTotal = Math.max(0, activeSubtotal - activeDiscount);
  const rate = currentCurrency?.rate || 1;
  const subtotalInBase = rate > 0 ? activeSubtotal / rate : activeSubtotal;
  const shippingInBase = appliedCoupon?.freeShipping ? 0 : calculateShippingFee(subtotalInBase, settings);
  const activeShipping = shippingInBase * rate;
  const activeGrandTotal = activeFinalTotal + activeShipping;

  const outOfStockItems = (cartItems || []).filter(
    (item) => !item.product || Number(item.product.countInStock ?? 0) < item.quantity
  );

  const validateForm = () => {
    const errs = {};
    if (shippingAddress.fullName.trim().length < 2) {
      errs.fullName = isRTL
        ? "يرجى إدخال الاسم بالكامل (حرفين على الأقل)"
        : "Please enter your full name (at least 2 characters)";
    }
    if (!isValidPhone(shippingAddress.phone)) {
      errs.phone = isRTL
        ? "يرجى إدخال رقم موبايل/واتساب مصري صحيح (مثال: 01012345678)"
        : "Please enter a valid mobile/WhatsApp number (e.g. 01012345678)";
    }
    if (!shippingAddress.governorate.trim()) {
      errs.governorate = isRTL ? "يرجى اختيار المحافظة" : "Please select your governorate";
    }
    if (shippingAddress.address.trim().length < 5) {
      errs.address = isRTL
        ? "يرجى إدخال العنوان بالتفصيل (5 أحرف على الأقل)"
        : "Please enter your detailed address (at least 5 characters)";
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const buildWhatsAppUrl = () => {
    const itemsLines = (cartItems || [])
      .map((item, idx) => {
        const variant = [item.size, translateColor(item.color, isRTL)].filter(Boolean).join(" / ");
        const linePrice = formatPrice(
          getProductPrice(item.product, true) * item.quantity,
          null,
          "price",
          true
        );
        return `${idx + 1}. ${item.product?.name}${variant ? ` (${variant})` : ""} × ${item.quantity} — ${linePrice}`;
      })
      .join("\n");

    const formattedTotal = formatPrice(activeGrandTotal, null, "price", true);
    const lines = isRTL
      ? [
          "مرحباً، أود عمل طلب جديد من متجر سلعتى:",
          "",
          "المنتجات:",
          itemsLines,
          "",
          `الإجمالي: ${formattedTotal}`,
          "طريقة الدفع: الدفع عند الاستلام",
          shippingAddress.fullName ? `الاسم: ${shippingAddress.fullName}` : "",
          shippingAddress.phone ? `الموبايل: ${shippingAddress.phone}` : "",
          shippingAddress.governorate ? `المحافظة: ${shippingAddress.governorate}${shippingAddress.city ? " - " + shippingAddress.city : ""}` : "",
          shippingAddress.address ? `العنوان: ${shippingAddress.address}` : "",
          shippingAddress.note ? `ملاحظات: ${shippingAddress.note}` : "",
        ]
      : [
          `Hello, I'd like to place an order from ${storeName}:`,
          "",
          "Items:",
          itemsLines,
          "",
          `Total: ${formattedTotal}`,
          "Payment: Cash on Delivery",
          shippingAddress.fullName ? `Name: ${shippingAddress.fullName}` : "",
          shippingAddress.phone ? `Phone: ${shippingAddress.phone}` : "",
          shippingAddress.governorate ? `Governorate: ${shippingAddress.governorate}${shippingAddress.city ? " - " + shippingAddress.city : ""}` : "",
          shippingAddress.address ? `Address: ${shippingAddress.address}` : "",
          shippingAddress.note ? `Note: ${shippingAddress.note}` : "",
        ];

    return `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(lines.filter(Boolean).join("\n"))}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current || loading) return;

    if (outOfStockItems.length > 0) {
      toast.error(
        isRTL
          ? "بعض المنتجات غير متوفرة حالياً في المخزون، يرجى تعديل السلة أولاً"
          : "Some items are out of stock. Please update your cart first."
      );
      return;
    }

    if (!validateForm()) {
      toast.error(
        isRTL ? "يرجى مراجعة البيانات المطلوبة أسفل الحقول" : "Please check the highlighted fields"
      );
      return;
    }

    submittingRef.current = true;
    setLoading(true);

    try {
      const nameParts = shippingAddress.fullName.trim().split(/\s+/);
      const res = await axios.post("/api/orders", {
        shippingAddress: {
          fullName: shippingAddress.fullName.trim(),
          firstName: nameParts[0] || shippingAddress.fullName.trim(),
          lastName: nameParts.slice(1).join(" ") || "",
          phone: shippingAddress.phone.trim(),
          governorate: shippingAddress.governorate.trim(),
          city: shippingAddress.city.trim() || shippingAddress.governorate.trim(),
          address: shippingAddress.address.trim(),
          note: shippingAddress.note.trim(),
          email: shippingAddress.email.trim(),
          country: "EG",
        },
        cartItems,
        couponCode: appliedCoupon?.code || undefined,
        paymentMethod,
        idempotencyKey: idempotencyKeyRef.current,
        lang: isRTL ? "ar" : "en",
      });

      const order = res.data;
      const trackingNumber = order?.tracking?.number || order?._id;

      try {
        sessionStorage.setItem(
          "sil3aty_last_order",
          JSON.stringify({
            id: order?._id,
            orderNumber: trackingNumber,
            items: (cartItems || []).map((item) => ({
              name: item.product?.name,
              qty: item.quantity,
              size: item.size,
              color: item.color,
              displayPrice: formatPrice(
                getProductPrice(item.product, true) * item.quantity,
                null,
                "price",
                true
              ),
            })),
            displayTotal: formatPrice(activeGrandTotal, null, "price", true),
            paymentMethod: order?.paymentMethod || paymentMethod,
            shippingAddress: order?.shippingAddress || shippingAddress,
            isGuest: !session?.user?.id,
          })
        );
        sessionStorage.removeItem("sil3aty_applied_coupon");
      } catch {}

      if (!session?.user?.id) {
        clearGuestCart();
      } else {
        await updateCartCount();
      }

      toast.success(
        t("orderPlacedSuccessfully") ||
          (isRTL ? "تم تأكيد طلبك بنجاح!" : "Order placed successfully!")
      );
      router.push(`/order-success?id=${encodeURIComponent(trackingNumber)}`);
    } catch (err) {
      const errMsg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        t("failedToPlaceOrder") ||
        (isRTL ? "فشل إتمام الطلب، حاول مرة أخرى" : "Failed to place order");
      toast.error(errMsg);
      if (err.response?.status && err.response.status >= 400 && err.response.status < 500) {
        idempotencyKeyRef.current = createIdempotencyKey();
      }
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" dir={isRTL ? "rtl" : "ltr"} noValidate>
      <div className="flex items-center gap-3 pb-3 border-b border-gray-100">
        <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
          <MapPin className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-gray-900">
            {t("shippingInformation") || (isRTL ? "بيانات التوصيل" : "Shipping Information")}
          </h2>
          <p className="text-xs text-gray-500">
            {isRTL
              ? "أكمل بياناتك لتأكيد الطلب — لا يلزم إنشاء حساب"
              : "Enter your delivery details — no account required"}
          </p>
        </div>
      </div>

      {outOfStockItems.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 text-sm text-red-700 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            {isRTL
              ? "بعض المنتجات في السلة غير متوفرة حالياً في المخزون، يرجى الرجوع للسلة وتعديلها."
              : "Some items in your cart are out of stock. Please update your cart."}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="form-control sm:col-span-2">
          <label className="label py-1" htmlFor="checkout-fullName">
            <span className="label-text text-xs font-semibold text-gray-700 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-emerald-600" />
              {isRTL ? "الاسم بالكامل *" : "Full Name *"}
            </span>
          </label>
          <input
            id="checkout-fullName"
            type="text"
            name="fullName"
            value={shippingAddress.fullName}
            onChange={handleChange}
            placeholder={isRTL ? "مثال: أحمد محمد" : "e.g. Ahmed Mohamed"}
            className={`input input-bordered w-full rounded-xl h-11 text-sm ${
              fieldErrors.fullName ? "border-red-400 focus:border-red-500" : "focus:border-emerald-500"
            }`}
            required
          />
          {fieldErrors.fullName && (
            <span className="text-xs text-red-600 mt-1">{fieldErrors.fullName}</span>
          )}
        </div>

        <div className="form-control sm:col-span-2">
          <label className="label py-1" htmlFor="checkout-phone">
            <span className="label-text text-xs font-semibold text-gray-700 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-emerald-600" />
              {isRTL ? "رقم الموبايل / واتساب *" : "Mobile / WhatsApp Number *"}
            </span>
          </label>
          <input
            id="checkout-phone"
            type="tel"
            name="phone"
            value={shippingAddress.phone}
            onChange={handleChange}
            placeholder="01012345678"
            className={`input input-bordered w-full rounded-xl h-11 text-sm ${
              fieldErrors.phone ? "border-red-400 focus:border-red-500" : "focus:border-emerald-500"
            }`}
            required
          />
          {fieldErrors.phone && (
            <span className="text-xs text-red-600 mt-1">{fieldErrors.phone}</span>
          )}
        </div>

        <div className="form-control">
          <label className="label py-1" htmlFor="checkout-governorate">
            <span className="label-text text-xs font-semibold text-gray-700 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              {isRTL ? "المحافظة *" : "Governorate *"}
            </span>
          </label>
          <select
            id="checkout-governorate"
            name="governorate"
            value={shippingAddress.governorate}
            onChange={handleChange}
            className={`select select-bordered w-full rounded-xl h-11 min-h-0 text-sm ${
              fieldErrors.governorate ? "border-red-400" : "focus:border-emerald-500"
            }`}
            required
          >
            <option value="">{isRTL ? "اختر المحافظة" : "Select Governorate"}</option>
            {EGYPT_GOVERNORATES.map((g) => (
              <option key={g.en} value={isRTL ? g.ar : g.en}>
                {isRTL ? g.ar : g.en}
              </option>
            ))}
          </select>
          {fieldErrors.governorate && (
            <span className="text-xs text-red-600 mt-1">{fieldErrors.governorate}</span>
          )}
        </div>

        <div className="form-control">
          <label className="label py-1" htmlFor="checkout-city">
            <span className="label-text text-xs font-semibold text-gray-700">
              {isRTL ? "المنطقة / الحي" : "Area / City"}
            </span>
          </label>
          <input
            id="checkout-city"
            type="text"
            name="city"
            value={shippingAddress.city}
            onChange={handleChange}
            placeholder={isRTL ? "مثال: مدينة نصر، المعادي..." : "e.g. Nasr City, Maadi..."}
            className="input input-bordered w-full rounded-xl h-11 text-sm focus:border-emerald-500"
          />
        </div>

        <div className="form-control sm:col-span-2">
          <label className="label py-1" htmlFor="checkout-address">
            <span className="label-text text-xs font-semibold text-gray-700 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              {isRTL ? "العنوان بالتفصيل *" : "Detailed Address *"}
            </span>
          </label>
          <input
            id="checkout-address"
            type="text"
            name="address"
            value={shippingAddress.address}
            onChange={handleChange}
            placeholder={
              isRTL
                ? "اسم الشارع، رقم العمارة، الدور، الشقة، علامة مميزة"
                : "Street, building, floor, apartment, landmark"
            }
            className={`input input-bordered w-full rounded-xl h-11 text-sm ${
              fieldErrors.address ? "border-red-400 focus:border-red-500" : "focus:border-emerald-500"
            }`}
            required
          />
          {fieldErrors.address && (
            <span className="text-xs text-red-600 mt-1">{fieldErrors.address}</span>
          )}
        </div>

        <div className="form-control sm:col-span-2">
          <label className="label py-1" htmlFor="checkout-note">
            <span className="label-text text-xs font-semibold text-gray-700 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-emerald-600" />
              {isRTL ? "ملاحظات إضافية (اختياري)" : "Order Note (Optional)"}
            </span>
          </label>
          <textarea
            id="checkout-note"
            name="note"
            rows={2}
            value={shippingAddress.note}
            onChange={handleChange}
            placeholder={
              isRTL
                ? "مثال: الاتصال قبل الوصول، التوصيل بعد الساعة 5 مساءً..."
                : "e.g. Call before delivery, preferred time..."
            }
            className="textarea textarea-bordered w-full rounded-xl text-sm focus:border-emerald-500 resize-none"
          />
        </div>

        <div className="form-control sm:col-span-2">
          <label className="label py-1" htmlFor="checkout-email">
            <span className="label-text text-xs font-semibold text-gray-700 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-emerald-600" />
              {isRTL ? "البريد الإلكتروني (اختياري)" : "Email (Optional)"}
            </span>
          </label>
          <input
            id="checkout-email"
            type="email"
            name="email"
            value={shippingAddress.email}
            onChange={handleChange}
            placeholder="name@example.com"
            className="input input-bordered w-full rounded-xl h-11 text-sm focus:border-emerald-500"
          />
        </div>
      </div>

      {paymentMethod === "cash_on_delivery" && settings?.codEnabled !== false && (<div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 flex items-center gap-3 text-sm text-emerald-900">
        <Banknote className="w-5 h-5 text-emerald-600 shrink-0" />
        <div>
          <p className="font-bold">
            {isRTL ? "الدفع عند الاستلام (Cash on Delivery)" : "Cash on Delivery (COD)"}
          </p>
          <p className="text-xs text-emerald-700">
            {isRTL
              ? "ادفع نقداً للمندوب عند استلام طلبك ومعاينته"
              : "Pay cash to the courier when your order arrives"}
          </p>
        </div>
      </div>)}
      {currency !== baseCurrency && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
          {isRTL
            ? `ملاحظة: الأسعار المعروضة تقريبية بعملة ${currency}، وتتم المحاسبة الفعلية بالعملة الأساسية للمتجر (${baseCurrency}).`
            : `Note: Displayed prices in ${currency} are estimates. Your order will be charged in the store base currency (${baseCurrency}).`}
        </div>
      )}

      <div className="space-y-3">
        <button
          type="submit"
          disabled={loading || outOfStockItems.length > 0}
          className="btn btn-primary w-full h-12 rounded-xl text-base font-bold shadow-md disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>{isRTL ? "جاري تأكيد الطلب..." : "Placing order..."}</span>
            </>
          ) : (
            <>
              <ShoppingCart className="w-5 h-5" />
              <span>
                {isRTL ? "تأكيد الطلب — " : "Confirm Order — "}
                {formatPrice(activeGrandTotal, null, "price", true)}
              </span>
            </>
          )}
        </button>

        <a
          href={buildWhatsAppUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-outline border-emerald-500 text-emerald-700 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 w-full h-11 rounded-xl text-sm font-semibold flex items-center justify-center gap-2"
        >
          <MessageCircle className="w-4 h-4" />
          <span>{isRTL ? "أو اطلب مباشرة عبر واتساب" : "Or order directly via WhatsApp"}</span>
        </a>
      </div>
    </form>
  );
}