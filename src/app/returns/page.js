"use client";
import { useTranslation } from "react-i18next";
import { RotateCcw, CheckCircle2, MessageCircle } from "lucide-react";

export default function ReturnsPage() {
  const { i18n } = useTranslation();
  const isRTL = i18n.language === "ar";

  const rules = isRTL
    ? [
        "يمكنك طلب الاستبدال أو الاسترجاع خلال 14 يوماً من تاريخ الاستلام.",
        "يشترط أن يكون المنتج غير مستخدم، وبحالته الأصلية، مع وجود التيكت والتغليف الأصلي.",
        "في حالة وجود عيب صناعة أو خطأ في المقاس أو اللون من طرفنا، نتحمل كامل مصاريف الاستبدال.",
        "في حالة تغيير الرغبة أو استبدال المقاس برغبة العميل، يتحمل العميل مصاريف الشحن فقط.",
        "يتم رد المبلغ أو إرسال البديل خلال 3 إلى 5 أيام عمل بعد فحص المرتجع.",
      ]
    : [
        "You may request a return or exchange within 14 days of delivery.",
        "Items must be unused, in original condition, with original tags and packaging intact.",
        "If an item arrives defective or incorrect, we cover all return/exchange shipping fees.",
        "For size exchanges or change-of-mind returns, standard shipping fees apply.",
        "Refunds or replacements are processed within 3–5 business days after inspection.",
      ];

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 mb-4">
            <RotateCcw className="w-7 h-7" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {isRTL ? "سياسة الاستبدال والاسترجاع" : "Returns & Exchanges Policy"}
          </h1>
          <p className="text-gray-600">
            {isRTL ? "تجربة تسوق مطمئنة مع شروط واضحة وبسيطة" : "Clear and simple return and exchange terms"}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-4">
          {rules.map((rule, i) => (
            <div key={i} className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <p className="text-gray-700 leading-relaxed">{rule}</p>
            </div>
          ))}

          <div className="pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-gray-600">
              {isRTL ? "لطلب استبدال أو استرجاع أرسل لنا رقم الطلب على واتساب:" : "To request a return or exchange, send your order number on WhatsApp:"}
            </p>
            <a href="https://wa.me/201012105407" target="_blank" rel="noopener noreferrer" className="btn btn-sm bg-emerald-600 hover:bg-emerald-700 text-white border-0 gap-2">
              <MessageCircle className="w-4 h-4" />
              01012105407
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
