"use client";
import { useTranslation } from "react-i18next";
import { FileText } from "lucide-react";

export default function TermsPage() {
  const { i18n } = useTranslation();
  const isRTL = i18n.language === "ar";

  const sections = isRTL
    ? [
        { title: "1. استخدام المتجر", body: "باستخدامك لمتجر سلعتى وإتمام أي طلب، فإنك توافق على تقديم بيانات تواصل وعنوان توصيل صحيحة لتسليم الطلب بنجاح." },
        { title: "2. الأسعار وتوفر المخزون", body: "جميع الأسعار معروضة بوضوح بالجنيه المصري (مع إمكانية العرض بعملات أخرى)، وتخضع الطلبات لتوفر الكمية بالمخزون وقت التأكيد." },
        { title: "3. الدفع والشحن", body: "يمكنك اختيار الدفع عند الاستلام أو الدفع الإلكتروني. يتم التواصل معك لتأكيد الطلب قبل الشحن." },
        { title: "4. الاستبدال والاسترجاع", body: "تخضع جميع المشتريات لسياسة الاستبدال والاسترجاع خلال 14 يوماً بشرط سلامة المنتج." },
        { title: "5. الدعم والتواصل", body: "لأي استفسار حول الشروط والأحكام، يرجى التواصل معنا عبر الهاتف أو واتساب على 01012105407." },
      ]
    : [
        { title: "1. Store Usage", body: "By using Sil3aty and placing an order, you agree to provide accurate contact and delivery details so your order can be fulfilled smoothly." },
        { title: "2. Pricing & Availability", body: "All prices are clearly displayed in EGP (with optional multi-currency display), and orders are subject to stock availability at confirmation." },
        { title: "3. Payment & Shipping", body: "You may choose Cash on Delivery or online card payment. Orders are confirmed prior to dispatch." },
        { title: "4. Returns & Exchanges", body: "All purchases are covered by our 14-day return and exchange policy for unused items in original condition." },
        { title: "5. Support & Contact", body: "For any questions regarding these terms, contact us via phone or WhatsApp at +20 1012105407." },
      ];

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 mb-4">
            <FileText className="w-7 h-7" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {isRTL ? "الشروط والأحكام" : "Terms & Conditions"}
          </h1>
          <p className="text-gray-600 text-sm">
            {isRTL ? "الشروط المنظمة لاستخدام متجر سلعتى والطلب منه" : "Terms governing your use of the Sil3aty store"}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
          {sections.map((sec, i) => (
            <section key={i}>
              <h2 className="text-lg font-bold text-gray-900 mb-2">{sec.title}</h2>
              <p className="text-gray-600 leading-relaxed">{sec.body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
