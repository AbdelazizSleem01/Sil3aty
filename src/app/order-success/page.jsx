"use client";
import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useTranslation } from "react-i18next";
import { useStoreSettings } from "../../../components/StoreSettingsContext";
import { translateColor } from "../../../lib/colorLabels";
import { CheckCircle2, MessageCircle, ShoppingBag, UserPlus, Banknote } from "lucide-react";

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "201012105407";

function OrderSuccessContent() {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const { settings } = useStoreSettings();
  const storeName = isRTL ? settings.storeNameAr : settings.storeNameEn;
  const whatsappDigits = settings.whatsappNumber || WHATSAPP_NUMBER;
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const queryOrderId = searchParams.get("id");
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    document.title = isRTL ? `${storeName} | تم تأكيد الطلب` : `${storeName} | Order Confirmed`;
    try {
      const raw = sessionStorage.getItem("sil3aty_last_order");
      if (raw) {
        setSummary(JSON.parse(raw));
      }
    } catch {}
  }, [isRTL]);

  const orderNumber = summary?.orderNumber || queryOrderId || "";

  const buildWhatsAppUrl = () => {
    const itemsText = (summary?.items || [])
      .map((item, idx) => {
        const variant = [item.size, translateColor(item.color, isRTL)].filter(Boolean).join(" / ");
        return `${idx + 1}. ${item.name}${variant ? ` (${variant})` : ""} × ${item.qty} — ${item.displayPrice}`;
      })
      .join("\n");

    const lines = isRTL
      ? [
          `مرحباً، تم تأكيد طلبي من متجر ${storeName}`,
          orderNumber ? `رقم الطلب: ${orderNumber}` : "",
          itemsText ? `\nالمنتجات:\n${itemsText}` : "",
          summary?.displayTotal ? `\nالإجمالي: ${summary.displayTotal}` : "",
          "طريقة الدفع: الدفع عند الاستلام",
        ]
      : [
          `Hello, I just placed an order on ${storeName}`,
          orderNumber ? `Order Number: ${orderNumber}` : "",
          itemsText ? `\nItems:\n${itemsText}` : "",
          summary?.displayTotal ? `\nTotal: ${summary.displayTotal}` : "",
          "Payment Method: Cash on Delivery",
        ];

    return `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(lines.filter(Boolean).join("\n"))}`;
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10" dir={isRTL ? "rtl" : "ltr"}>
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
            {t("orderConfirmed") || (isRTL ? "تم تأكيد طلبك بنجاح!" : "Order Confirmed!")}
          </h1>
          <p className="text-sm text-gray-500">
            {t("thankYouForYourPurchase") ||
              (isRTL
                ? `شكراً لطلبك من ${storeName}، سنتواصل معك قريباً لتأكيد التوصيل.`
                : "Thank you for your purchase! We will contact you shortly.")}
          </p>
          {orderNumber && (
            <div className="inline-flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-sm">
              <span className="text-gray-500">{isRTL ? "رقم الطلب:" : "Order Number:"}</span>
              <span className="font-mono font-bold text-gray-900">{orderNumber}</span>
            </div>
          )}
        </div>

        {summary?.items?.length > 0 && (
          <div className="bg-gray-50 rounded-2xl p-4 sm:p-5 space-y-3 border border-gray-100">
            <h2 className="text-sm font-bold text-gray-800">
              {isRTL ? "ملخص الطلب" : "Order Summary"}
            </h2>
            <ul className="divide-y divide-gray-200/70 text-sm">
              {summary.items.map((item, idx) => (
                <li key={idx} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-gray-800 truncate">{item.name}</p>
                    <p className="text-xs text-gray-500">
                      {[item.size, translateColor(item.color, isRTL)].filter(Boolean).join(" / ")} × {item.qty}
                    </p>
                  </div>
                  <span className="font-semibold text-gray-900 shrink-0">{item.displayPrice}</span>
                </li>
              ))}
            </ul>
            <div className="pt-3 border-t border-gray-200 flex items-center justify-between text-base font-bold text-gray-900">
              <span>{isRTL ? "الإجمالي" : "Total"}</span>
              <span className="text-emerald-600">{summary.displayTotal}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2">
              <Banknote className="w-4 h-4 shrink-0" />
              <span>
                {summary.paymentMethod === "stripe"
                  ? isRTL
                    ? "طريقة الدفع: البطاقة البنكية"
                    : "Payment Method: Card (Stripe)"
                  : isRTL
                  ? "طريقة الدفع: الدفع عند الاستلام"
                  : "Payment Method: Cash on Delivery"}
              </span>
            </div>
          </div>
        )}

        <div className="space-y-3">
          <a
            href={buildWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="btn bg-emerald-600 hover:bg-emerald-700 text-white border-0 w-full h-11 rounded-xl font-semibold flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-5 h-5" />
            <span>
              {isRTL ? "إرسال تفاصيل الطلب عبر واتساب" : "Send Order Details via WhatsApp"}
            </span>
          </a>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {session ? (
              <Link href="/orders" className="btn btn-outline rounded-xl">
                {t("viewOrders") || (isRTL ? "عرض طلباتي" : "View My Orders")}
              </Link>
            ) : (
              <Link href="/register" className="btn btn-outline rounded-xl flex items-center gap-2">
                <UserPlus className="w-4 h-4" />
                <span>{isRTL ? "إنشاء حساب (اختياري)" : "Create Account (Optional)"}</span>
              </Link>
            )}
            <Link href="/products" className="btn btn-ghost bg-gray-100 rounded-xl flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" />
              <span>{t("continueShopping") || (isRTL ? "متابعة التسوق" : "Continue Shopping")}</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OrderSuccess() {
  return (
    <Suspense
      fallback={
        <div className="max-w-xl mx-auto px-4 py-16 text-center">
          <div className="loading loading-spinner loading-lg text-primary" />
        </div>
      }
    >
      <OrderSuccessContent />
    </Suspense>
  );
}