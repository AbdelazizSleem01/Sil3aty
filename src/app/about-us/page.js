"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useTranslation } from "react-i18next";
import {
  ShoppingBag,
  ShieldCheck,
  Truck,
  RotateCcw,
  MessageCircle,
  Sparkles,
  Heart,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { useStoreSettings } from "../../../components/StoreSettingsContext";

export default function AboutPage() {
  const { i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const { settings } = useStoreSettings();
  const storeName = isRTL ? settings.storeNameAr : settings.storeNameEn;
  const whatsappDigits = settings.whatsappNumber || "201012105407";

  const [aboutData, setAboutData] = useState(null);

  useEffect(() => {
    document.title = isRTL ? `من نحن | ${storeName}` : `About Us | ${storeName}`;
    fetch("/api/admin/about-us")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && !data.error) setAboutData(data);
      })
      .catch(() => {});
  }, [isRTL, storeName]);

  const pillars = isRTL
    ? [
        {
          icon: ShieldCheck,
          title: "الدفع عند الاستلام",
          desc: "اطلب بثقة وادفع نقداً عند استلام طلبك ومعاينته بدون أي تعقيد.",
        },
        {
          icon: Truck,
          title: "توصيل لجميع المحافظات",
          desc: "شحن سريع ومنتظم للقاهرة والجيزة والدلتا والإسكندرية والصعيد.",
        },
        {
          icon: RotateCcw,
          title: "استبدال خلال 14 يوماً",
          desc: "سياسة استبدال واسترجاع واضحة ومريحة لو حبيت تغيّر المقاس أو اللون.",
        },
        {
          icon: MessageCircle,
          title: "دعم مباشر عبر واتساب",
          desc: "تواصل معنا في أي وقت للاستفسار عن المقاسات أو متابعة حالة طلبك.",
        },
      ]
    : [
        {
          icon: ShieldCheck,
          title: "Cash on Delivery",
          desc: "Order with confidence and pay in cash when your order arrives at your door.",
        },
        {
          icon: Truck,
          title: "Nationwide Delivery",
          desc: "Fast, reliable shipping across Cairo, Giza, Alexandria, Delta, and Upper Egypt.",
        },
        {
          icon: RotateCcw,
          title: "14-Day Exchange",
          desc: "Simple, clear exchange and return policy if you need a different size or color.",
        },
        {
          icon: MessageCircle,
          title: "Direct WhatsApp Support",
          desc: "Reach us directly on WhatsApp for sizing help or quick order updates.",
        },
      ];

  const customValues = aboutData?.values?.items?.length > 0 ? aboutData.values.items : null;
  const customTeam = aboutData?.team?.members?.length > 0 ? aboutData.team.members : null;
  const customTimeline = aboutData?.timeline?.items?.length > 0 ? aboutData.timeline.items : null;

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#fafaf9]">
      {/* Editorial Hero */}
      <section className="bg-white border-b border-gray-200/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wider uppercase text-emerald-700">
                <span className="w-6 h-[2px] bg-emerald-600 rounded-full" />
                <span>{isRTL ? `عن ${storeName}` : `ABOUT ${storeName}`}</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 leading-tight">
                {isRTL
                  ? `تجربة تسوق بسيطة، خامات حقيقية، وأسعار واضحة`
                  : `Simple Shopping, Honest Quality, Fair Prices`}
              </h1>

              <p className="text-gray-600 text-base sm:text-lg leading-relaxed">
                {isRTL
                  ? `في ${storeName} نهتم بتقديم ملابس يومية وعملية لكل أفراد العائلة بخامات مريحة وتفاصيل دقيقة، مع تجربة طلب سهلة كزائر أو بحسابك والدفع عند الاستلام.`
                  : `At ${storeName}, we focus on comfortable everyday apparel with reliable sizing, transparent pricing, and a friction-free shopping experience with Cash on Delivery.`}
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/product"
                  className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-6 py-3 rounded-xl shadow-xs transition-colors"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{isRTL ? "تصفح المنتجات" : "Browse Products"}</span>
                </Link>
                <a
                  href={`https://wa.me/${whatsappDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-white hover:bg-gray-100 text-gray-800 font-semibold text-sm px-6 py-3 rounded-xl border border-gray-300 transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                  <span>{isRTL ? "تواصل عبر واتساب" : "Chat on WhatsApp"}</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-[280px] sm:h-[360px] rounded-2xl overflow-hidden bg-gray-100 border border-gray-200/70 shadow-sm">
                <Image
                  src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1000&q=80"
                  alt={storeName}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why Shop With Us */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mb-2">
            {isRTL ? `لماذا تتسوق من ${storeName}؟` : `Why Shop With ${storeName}?`}
          </h2>
          <p className="text-sm sm:text-base text-gray-500">
            {isRTL
              ? "مزايا عملية وواضحة تضمن لك تجربة شراء مريحة من أول تصفح حتى الاستلام"
              : "Practical, transparent policies designed to make every order easy"}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {pillars.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-gray-200/80 p-6 shadow-xs hover:shadow-md transition-shadow"
              >
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Optional Admin-Managed Custom Values */}
      {customValues && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
          <h2 className="text-2xl font-extrabold text-gray-900 text-center mb-8">
            {aboutData.values.title || (isRTL ? "قيمنا" : "Our Values")}
          </h2>
          <div className="grid md:grid-cols-3 gap-5">
            {customValues.map((v, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-200/80 p-6">
                <div className="flex items-center gap-2 text-emerald-600 font-bold mb-2">
                  <Sparkles className="w-4 h-4" />
                  <h3>{v.title}</h3>
                </div>
                <p className="text-sm text-gray-600 leading-relaxed">{v.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Optional Admin-Managed Timeline */}
      {customTimeline && (
        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
          <h2 className="text-2xl font-extrabold text-gray-900 text-center mb-8">
            {aboutData.timeline.title || (isRTL ? "رحلتنا" : "Our Journey")}
          </h2>
          <div className="space-y-4">
            {customTimeline.map((tItem, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-200/80 p-5 flex items-start gap-4">
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold shrink-0">
                  {tItem.year}
                </span>
                <div>
                  <h3 className="font-bold text-gray-900 mb-1">{tItem.title}</h3>
                  <p className="text-sm text-gray-600 leading-relaxed">{tItem.content}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Optional Admin-Managed Team */}
      {customTeam && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
          <h2 className="text-2xl font-extrabold text-gray-900 text-center mb-8">
            {aboutData.team.title || (isRTL ? "فريقنا" : "Our Team")}
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {customTeam.map((m, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-200/80 p-6 text-center">
                {m.image && (
                  <img
                    src={m.image}
                    alt={m.name}
                    className="w-20 h-20 rounded-full object-cover mx-auto mb-3 border border-gray-200"
                  />
                )}
                <h3 className="font-bold text-gray-900">{m.name}</h3>
                <p className="text-xs font-semibold text-emerald-600 mb-2">{m.position}</p>
                <p className="text-sm text-gray-600">{m.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Bottom CTA */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="bg-white rounded-3xl border border-gray-200/80 p-8 sm:p-10 text-center shadow-xs">
          <Heart className="w-8 h-8 text-emerald-600 mx-auto mb-3" />
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mb-2">
            {isRTL ? "جاهز لاكتشاف تشكيلتنا؟" : "Ready to Explore Our Collection?"}
          </h2>
          <p className="text-sm sm:text-base text-gray-500 max-w-xl mx-auto mb-6">
            {isRTL
              ? "اختر مقاسك ولونك وأتمم طلبك في ثوانٍ بدون الحاجة لإنشاء حساب."
              : "Pick your size and color and place your order in seconds — no account required."}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/product"
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-6 py-3 rounded-xl transition-colors"
            >
              <span>{isRTL ? "تسوق الآن" : "Shop Now"}</span>
              <ArrowRight className={`w-4 h-4 ${isRTL ? "rotate-180" : ""}`} />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold text-sm px-6 py-3 rounded-xl transition-colors"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{isRTL ? "تواصل معنا" : "Contact Us"}</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
