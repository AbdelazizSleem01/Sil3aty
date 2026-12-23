"use client";
import { useTranslation } from "react-i18next";
import { Truck, Clock, MapPin, Banknote, MessageCircle } from "lucide-react";

export default function ShippingPage() {
  const { i18n } = useTranslation();
  const isRTL = i18n.language === "ar";

  const cards = isRTL
    ? [
        { icon: MapPin, title: "القاهرة والجيزة", desc: "التوصيل خلال 1 إلى 3 أيام عمل حتى باب المنزل." },
        { icon: Truck, title: "الدلتا والإسكندرية والقناة", desc: "التوصيل خلال 2 إلى 4 أيام عمل عبر شركات الشحن المعتمدة." },
        { icon: Clock, title: "الصعيد والمحافظات الحدودية", desc: "التوصيل خلال 3 إلى 5 أيام عمل مع متابعة مستمرة للشحنة." },
        { icon: Banknote, title: "الدفع عند الاستلام", desc: "ادفع نقداً عند استلام طلبك بكل سهولة وأمان." },
      ]
    : [
        { icon: MapPin, title: "Cairo & Giza", desc: "Doorstep delivery within 1–3 business days." },
        { icon: Truck, title: "Delta, Alexandria & Canal", desc: "Delivery within 2–4 business days via trusted couriers." },
        { icon: Clock, title: "Upper Egypt & Other Governorates", desc: "Delivery within 3–5 business days with order updates." },
        { icon: Banknote, title: "Cash on Delivery", desc: "Pay in cash upon receiving your order safely." },
      ];

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 mb-4">
            <Truck className="w-7 h-7" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {isRTL ? "سياسة الشحن والتوصيل" : "Shipping & Delivery Policy"}
          </h1>
          <p className="text-gray-600">
            {isRTL ? "نوصل طلباتك لجميع محافظات مصر بسرعة ووضوح" : "Fast and reliable delivery across all Egyptian governorates"}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-5 mb-8">
          {cards.map((c, i) => {
            const Icon = c.icon;
            return (
              <div key={i} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-bold text-gray-900 mb-1">{c.title}</h2>
                <p className="text-gray-600 text-sm leading-relaxed">{c.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-3 text-gray-700 text-sm leading-relaxed">
          <h3 className="text-lg font-bold text-gray-900">
            {isRTL ? "ملاحظات هامة حول التوصيل" : "Important Delivery Notes"}
          </h3>
          <ul className="list-disc ps-5 space-y-2">
            <li>{isRTL ? "يتم تجهيز الطلب وتأكيده هاتفياً أو عبر واتساب خلال ساعات العمل." : "Orders are prepared and confirmed by phone or WhatsApp during business hours."}</li>
            <li>{isRTL ? "يرجى التأكد من كتابة رقم الهاتف والعنوان والمحافظة بشكل دقيق لتفادي أي تأخير." : "Please provide an accurate phone number, governorate, and address to avoid delays."}</li>
            <li>{isRTL ? "للاستفسار عن شحنتك تواصل معنا عبر واتساب: 01012105407." : "For shipment inquiries, message us on WhatsApp at +20 1012105407."}</li>
          </ul>
          <div className="pt-2">
            <a href="https://wa.me/201012105407" target="_blank" rel="noopener noreferrer" className="btn btn-sm bg-emerald-600 hover:bg-emerald-700 text-white border-0 gap-2">
              <MessageCircle className="w-4 h-4" />
              {isRTL ? "تواصل عبر واتساب" : "Chat on WhatsApp"}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
