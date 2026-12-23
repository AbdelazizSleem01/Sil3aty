"use client";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { HelpCircle, ChevronDown, Phone, MessageCircle } from "lucide-react";
import Link from "next/link";

const FAQ_DATA = {
  ar: [
    { q: "كيف يمكنني إتمام الطلب من المتجر؟", a: "اختر المنتج والمقاس واللون المناسبين، أضفه إلى السلة، ثم انتقل لإتمام الطلب كزائر أو بحسابك واختر الدفع عند الاستلام أو عبر واتساب." },
    { q: "هل أحتاج لإنشاء حساب قبل الطلب؟", a: "لا، يمكنك إتمام الطلب مباشرة كزائر بإدخال الاسم ورقم الهاتف والعنوان فقط." },
    { q: "ما هي طرق الدفع المتاحة؟", a: "نوفر الدفع نقداً عند الاستلام في جميع المحافظات، بالإضافة إلى الدفع الإلكتروني بالبطاقة البنكية." },
    { q: "كم تستغرق مدة التوصيل؟", a: "التوصيل داخل القاهرة والجيزة خلال 1 إلى 3 أيام عمل، ولباقي المحافظات خلال 2 إلى 5 أيام عمل." },
    { q: "هل يمكنني معاينة المنتج أو استبداله؟", a: "نعم، يمكنك الاستبدال أو الاسترجاع خلال 14 يوماً من الاستلام بشرط أن يكون المنتج بحالته الأصلية وبكامل ملحقاته." },
    { q: "كيف أتابع حالة طلبي؟", a: "بعد تأكيد الطلب يظهر لك رقم الطلب مباشرة، ويمكنك التواصل معنا عبر واتساب على 01012105407 أو من صفحة طلباتي إذا كنت مسجلاً." },
  ],
  en: [
    { q: "How do I place an order?", a: "Select your product, size, and color, add it to your cart, then proceed to checkout as a guest or signed-in user with Cash on Delivery or WhatsApp." },
    { q: "Do I need to create an account to order?", a: "No, you can place an order directly as a guest using your name, phone number, and delivery address." },
    { q: "What payment methods are available?", a: "We offer Cash on Delivery across Egypt as well as online card payments." },
    { q: "How long does delivery take?", a: "Delivery takes 1–3 business days inside Cairo & Giza, and 2–5 business days to other governorates." },
    { q: "Can I exchange or return a product?", a: "Yes, exchanges and returns are accepted within 14 days of delivery as long as the item is unused in its original condition." },
    { q: "How can I track my order?", a: "You receive an order number immediately upon confirmation, and you can reach us on WhatsApp at +20 1012105407 or check My Orders if signed in." },
  ],
};

export default function FAQPage() {
  const { i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const items = isRTL ? FAQ_DATA.ar : FAQ_DATA.en;
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 mb-4">
            <HelpCircle className="w-7 h-7" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {isRTL ? "الأسئلة الشائعة" : "Frequently Asked Questions"}
          </h1>
          <p className="text-gray-600">
            {isRTL ? "إجابات سريعة على أكثر الاستفسارات حول الطلب والتوصيل والاستبدال" : "Quick answers about ordering, delivery, and returns"}
          </p>
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => (
            <div key={idx} className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
              <button
                type="button"
                onClick={() => setOpenIdx(openIdx === idx ? -1 : idx)}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-start font-semibold text-gray-900 hover:bg-gray-50"
              >
                <span>{item.q}</span>
                <ChevronDown className={`w-5 h-5 shrink-0 text-emerald-600 transition-transform ${openIdx === idx ? "rotate-180" : ""}`} />
              </button>
              {openIdx === idx && (
                <div className="px-5 pb-4 text-gray-600 leading-relaxed border-t border-gray-100 pt-3">
                  {item.a}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-10 bg-white rounded-2xl border border-emerald-100 p-6 text-center shadow-sm">
          <h2 className="text-lg font-bold text-gray-900 mb-2">
            {isRTL ? "هل لديك سؤال آخر؟" : "Still have a question?"}
          </h2>
          <p className="text-gray-600 text-sm mb-4">
            {isRTL ? "تواصل معنا مباشرة وسنرد عليك في أسرع وقت" : "Reach out to us directly and we will help you right away"}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <a href="https://wa.me/201012105407" target="_blank" rel="noopener noreferrer" className="btn btn-sm bg-emerald-600 hover:bg-emerald-700 text-white border-0 gap-2">
              <MessageCircle className="w-4 h-4" />
              {isRTL ? "واتساب: 01012105407" : "WhatsApp: +20 1012105407"}
            </a>
            <Link href="/contact" className="btn btn-sm btn-outline border-emerald-600 text-emerald-700 gap-2">
              <Phone className="w-4 h-4" />
              {isRTL ? "صفحة اتصل بنا" : "Contact Us"}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
