"use client";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useTranslation } from "react-i18next";
import Link from "next/link";
import axios from "axios";
import { loadStripe } from "@stripe/stripe-js";
import { Elements } from "@stripe/react-stripe-js";
import CheckoutForm from "../../../components/CheckoutForm";
import OrderSummary from "../../../components/OrderSummary";
import { toast } from "react-toastify";
import { Loader2, ShoppingBag, Banknote, CreditCard } from "lucide-react";
import { useCart } from "../../../components/CartContext";
import { useStoreSettings } from "../../../components/StoreSettingsContext";

const stripePublishableKey =
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_STRIPE_PUBLIC_KEY ||
  "";
const stripePromise = stripePublishableKey ? loadStripe(stripePublishableKey) : null;

export default function CheckoutPage() {
  const { data: session, status } = useSession();
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const { guestItems, guestLoaded } = useCart();
  const { settings, refreshSettings } = useStoreSettings();
  useEffect(() => { refreshSettings(); }, [refreshSettings]);
  const codEnabled = settings?.codEnabled !== false;
  const storeName = isRTL ? settings.storeNameAr : settings.storeNameEn;

  const [clientSecret, setClientSecret] = useState("");
  const [cartItems, setCartItems] = useState([]);
  const [cart, setCart] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState(codEnabled ? "cash_on_delivery" : "stripe");
  useEffect(() => {
    if (!codEnabled && paymentMethod === "cash_on_delivery") setPaymentMethod("stripe");
  }, [codEnabled, paymentMethod]);

  useEffect(() => {
    document.title = isRTL ? `${storeName} | إتمام الطلب` : `${storeName} | Checkout`;
    try {
      const savedCoupon = sessionStorage.getItem("sil3aty_applied_coupon");
      if (savedCoupon) {
        setAppliedCoupon(JSON.parse(savedCoupon));
      }
    } catch {}
  }, [isRTL]);

  useEffect(() => {
    if (status === "loading") return;

    const loadCheckout = async () => {
      setLoading(true);
      setError("");
      try {
        if (!session) {
          if (!guestLoaded) return;
          const validGuestItems = (guestItems || []).filter((i) => i.product);
          const guestBaseTotal = validGuestItems.reduce((sum, item) => {
            const unit =
              item.product.discountPrice > 0 && item.product.discountPrice < item.product.price
                ? item.product.discountPrice
                : item.product.price || 0;
            return sum + unit * item.quantity;
          }, 0);
          setCartItems(validGuestItems);
          setCart({ items: validGuestItems, total: guestBaseTotal });
          setLoading(false);
          return;
        }

        const { data: cartData } = await axios.get("/api/cart");
        const validItems = (cartData.items || []).filter((i) => i.product);
        setCartItems(validItems);
        setCart({ items: validItems, total: cartData.total || 0 });

        if (stripePromise && validItems.length > 0) {
          axios
            .post("/api/payment/intent")
            .then(({ data }) => {
              if (data?.clientSecret) setClientSecret(data.clientSecret);
            })
            .catch(() => {});
        }
      } catch (err) {
        setError(
          err.response?.data?.error ||
            (isRTL ? "فشل تحميل بيانات السلة" : "Failed to load checkout data")
        );
      } finally {
        setLoading(false);
      }
    };

    loadCheckout();
  }, [session, status, guestItems, guestLoaded, isRTL]);

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    try {
      const response = await axios.post("/api/coupon/apply", {
        code: couponCode.trim().toUpperCase(),
        orderTotal: cart.total,
        productIds: cart.items.map((item) => item.product?._id).filter(Boolean),
      });
      const couponData = response.data.coupon;
      setAppliedCoupon(couponData);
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

  const calculateFinalTotal = () => {
    return appliedCoupon ? appliedCoupon.discountedTotal : cart.total;
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center gap-3 px-4" dir={isRTL ? "rtl" : "ltr"}>
        <Loader2 className="w-7 h-7 text-primary animate-spin" />
        <p className="text-base text-gray-600">{t("loadingCheckout")}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4" dir={isRTL ? "rtl" : "ltr"}>
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 max-w-md w-full text-center space-y-4">
          <p className="text-red-700 font-medium">{error}</p>
          <Link href="/cart" className="btn btn-primary btn-sm rounded-xl">
            {isRTL ? "الرجوع للسلة" : "Back to Cart"}
          </Link>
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
              ? "أضف منتجات إلى سلتك أولاً لإتمام الطلب"
              : "Add some products to your cart before checking out"}
          </p>
          <Link href="/products" className="btn btn-primary rounded-xl px-6">
            {isRTL ? "تصفح المنتجات" : "Browse Products"}
          </Link>
        </div>
      </div>
    );
  }

  const formElement = (
    <CheckoutForm
      cartItems={cartItems}
      appliedCoupon={appliedCoupon}
      calculateFinalTotal={calculateFinalTotal}
      paymentMethod={paymentMethod}
    />
  );

  return (
    <div className="container max-w-6xl mx-auto px-4 py-8 lg:py-10" dir={isRTL ? "rtl" : "ltr"}>
      <div className="text-center mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold mb-1.5 text-gray-900">
          {t("completeYourPurchase") || (isRTL ? "إتمام الطلب" : "Complete Your Order")}
        </h1>
        <p className="text-sm text-gray-500">
          {isRTL
            ? "دفع آمن عند الاستلام أو عبر البطاقة البنكية"
            : "Fast Cash on Delivery or secure card payment"}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        <div className="lg:col-span-7 bg-white p-5 sm:p-7 rounded-2xl shadow-sm border border-gray-100 space-y-6">
          {stripePromise && clientSecret && session && (
            <div className="grid grid-cols-2 gap-3">
              {codEnabled && (<button
                type="button"
                onClick={() => setPaymentMethod("cash_on_delivery")}
                className={`p-3 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  paymentMethod === "cash_on_delivery"
                    ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                    : "border-gray-200 bg-gray-50 text-gray-600"
                }`}
              >
                <Banknote className="w-4 h-4" />
                {isRTL ? "الدفع عند الاستلام" : "Cash on Delivery"}
              </button>)}
              <button
                type="button"
                onClick={() => setPaymentMethod("stripe")}
                className={`p-3 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  paymentMethod === "stripe"
                    ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                    : "border-gray-200 bg-gray-50 text-gray-600"
                }`}
              >
                <CreditCard className="w-4 h-4" />
                {isRTL ? "البطاقة البنكية (Stripe)" : "Card (Stripe)"}
              </button>
            </div>
          )}

          {paymentMethod === "stripe" && stripePromise && clientSecret && session ? (
            <Elements stripe={stripePromise} options={{ clientSecret }}>
              {formElement}
            </Elements>
          ) : codEnabled ? (
            formElement
          ) : (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-6 text-center space-y-4">
              <p className="text-base font-bold text-amber-900">
                {isRTL
                  ? "الدفع عند الاستلام غير متاح حالياً"
                  : "Cash on Delivery is currently unavailable"}
              </p>
              <p className="text-sm text-amber-800">
                {isRTL
                  ? "لا توجد طريقة دفع إلكترونية مفعّلة لهذا الطلب حالياً. يمكنك التواصل معنا مباشرة عبر واتساب لإتمام طلبك."
                  : "No online payment method is currently available for this checkout. Please contact us via WhatsApp to complete your order."}
              </p>
              <a
                href={`https://wa.me/${settings?.whatsappNumber || "201012105407"}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn bg-emerald-600 hover:bg-emerald-700 text-white border-0 rounded-xl"
              >
                {isRTL ? "تواصل عبر واتساب لإتمام الطلب" : "Order via WhatsApp"}
              </a>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-24 self-start">
          <OrderSummary
            cart={cart}
            couponCode={couponCode}
            setCouponCode={setCouponCode}
            appliedCoupon={appliedCoupon}
            setAppliedCoupon={setAppliedCoupon}
            couponLoading={couponLoading}
            applyCoupon={applyCoupon}
            removeCoupon={removeCoupon}
            calculateFinalTotal={calculateFinalTotal}
          />
        </div>
      </div>
    </div>
  );
}