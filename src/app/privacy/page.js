"use client";
import { useTranslation } from "react-i18next";
import { Shield } from "lucide-react";

export default function PrivacyPage() {
  const { i18n } = useTranslation();
  const isRTL = i18n.language === "ar";

  const sections = isRTL
    ? [
        { title: "1. البيانات التي نجمعها", body: "نجمع فقط البيانات اللازمة لتنفيذ وتوصيل طلبك مثل الاسم، رقم الهاتف، العنوان، المحافظة، والبريد الإلكتروني عند التسجيل." },
        { title: "2. كيف نستخدم بياناتك", body: "تُستخدم بياناتك لتأكيد الطلبات، تنسيق الشحن مع شركة التوصيل، وتقديم خدمة العملاء. لا نبيع أو نشارك بياناتك مع جهات تسويقية." },
        { title: "3. أمان البيانات", body: "نحمي كلمات المرور بالتشفير ونؤمّن جلسات الدخول والاتصال بالموقع وفق أفضل الممارسات." },
        { title: "4. حقوقك والتواصل", body: "يمكنك طلب تعديل أو حذف بيانات حسابك في أي وقت عبر صفحة الملف الشخصي أو بالتواصل معنا على 01012105407." },
      ]
    : [
        { title: "1. Information We Collect", body: "We collect only the details needed to process and deliver your orders, such as your name, phone number, governorate, address, and optional email." },
        { title: "2. How We Use Your Information", body: "Your data is used solely to confirm orders, coordinate courier delivery, and provide customer support. We never sell your personal information." },
        { title: "3. Data Security", body: "Passwords are securely hashed and sessions and connections are protected following standard security practices." },
        { title: "4. Your Rights & Contact", body: "You may update or delete your account information at any time from your profile page or by contacting us at +20 1012105407." },
      ];

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 mb-4">
            <Shield className="w-7 h-7" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {isRTL ? "سياسة الخصوصية" : "Privacy Policy"}
          </h1>
          <p className="text-gray-600 text-sm">
            {isRTL ? "نلتزم بحماية خصوصية بياناتك الشخصية" : "We are committed to protecting your personal privacy"}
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
