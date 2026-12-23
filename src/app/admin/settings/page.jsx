"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import {
  Settings,
  Upload,
  Trash2,
  Palette,
  AlertTriangle,
  Globe,
  Phone,
  Truck,
  Save,
  Loader2,
  CheckCircle2,
  ShoppingCart,
  RotateCcw,
} from "lucide-react";
import AdminPageHeader from "../../../../components/AdminPageHeader";
import { useStoreSettings } from "../../../../components/StoreSettingsContext";
import {
  DEFAULT_STORE_SETTINGS,
  COLOR_PRESETS,
  computeBrandPalette,
  normalizeWhatsAppDigits,
  isValidHexColor,
  POPULAR_CURRENCIES,
  CURRENCY_MAP,
} from "../../../../lib/storeSettingsShared";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const MAX_LOGO_BYTES = 5 * 1024 * 1024;

export default function AdminStoreSettingsPage() {
  const { i18n } = useTranslation();
  const router = useRouter();
  const isRTL = i18n.language === "ar";
  const { settings: ctxSettings, updateSettings } = useStoreSettings();

  const [form, setForm] = useState(ctxSettings || DEFAULT_STORE_SETTINGS);
  const [initialBaseCurrency, setInitialBaseCurrency] = useState(
    ctxSettings?.baseCurrency || "EGP"
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch("/api/admin/settings", { cache: "no-store" });
        const data = await res.json();
        if (active && res.ok && data.settings) {
          setForm(data.settings);
          setInitialBaseCurrency(data.settings.baseCurrency || "EGP");
        }
      } catch {
        toast.error(isRTL ? "تعذر تحميل الإعدادات" : "Failed to load settings");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [isRTL]);

  const palette = computeBrandPalette(form.primaryColor);
  const poorContrast = palette.contrastWithWhite < 4.5;
  const baseCurrencyChanged = form.baseCurrency !== initialBaseCurrency;
  const waPreviewDigits = normalizeWhatsAppDigits(form.whatsappNumber);

  const handleField = (key, value) => {
    setErrorMsg("");
    setSavedMsg("");
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleRateChange = (code, val) => {
    setErrorMsg("");
    setSavedMsg("");
    setForm((prev) => ({
      ...prev,
    }));
  };

  const handleBaseCurrencyChange = (nextCode) => {
    setErrorMsg("");
    setSavedMsg("");
    setForm((prev) => ({
      ...prev,
      baseCurrency: nextCode,
      exchangeRates: {
        ...(prev.exchangeRates || DEFAULT_STORE_SETTINGS.exchangeRates),
        [nextCode]: 1,
      },
    }));
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has((file.type || "").toLowerCase())) {
      const msg = isRTL
        ? "نوع الملف غير مدعوم. يُسمح فقط بصور PNG أو JPG أو WebP أو AVIF."
        : "Unsupported file type. Only PNG, JPG, WebP, or AVIF allowed.";
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      const msg = isRTL
        ? "حجم الشعار يتجاوز الحد الأقصى المسموح به (5 ميجابايت)."
        : "Logo file exceeds the 5MB limit.";
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    try {
      setUploadingLogo(true);
      setErrorMsg("");
      const fd = new FormData();
      fd.append("logo", file);
      const res = await fetch("/api/admin/settings/logo", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || (isRTL ? "فشل رفع الشعار" : "Logo upload failed"));
      }
      const nextForm = { ...form, logoUrl: data.url };
      setForm(nextForm);
      updateSettings(nextForm);
      router.refresh();
      toast.success(isRTL ? "تم رفع وحفظ الشعار بنجاح" : "Logo uploaded and saved");
    } catch (err) {
      setErrorMsg(err.message);
      toast.error(err.message);
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");
    setSavedMsg("");
    try {
      const payload = {
        ...form,
        shippingFee: Number(form.shippingFee) || 0,
        freeShippingThreshold: Number(form.freeShippingThreshold) || 0,
        exchangeRates: {
          EGP: form.baseCurrency === "EGP" ? 1 : Number(form.exchangeRates?.EGP),
          SAR: form.baseCurrency === "SAR" ? 1 : Number(form.exchangeRates?.SAR),
          AED: form.baseCurrency === "AED" ? 1 : Number(form.exchangeRates?.AED),
        },
      };
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || (isRTL ? "تعذر حفظ الإعدادات" : "Failed to save settings"));
      }
      setForm(data.settings);
      setInitialBaseCurrency(data.settings.baseCurrency);
      updateSettings(data.settings);
      router.refresh();
      const okText = isRTL
        ? "تم حفظ إعدادات المتجر بنجاح وسيتم تطبيقها فوراً على المتجر"
        : "Store settings saved and applied immediately";
      setSavedMsg(okText);
      toast.success(okText);
    } catch (err) {
      setErrorMsg(err.message);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-gray-50 p-4 sm:p-6">
      <div className="max-w-5xl mx-auto">
        <AdminPageHeader
          icon={Settings}
          title={isRTL ? "إعدادات هوية المتجر" : "Store Identity & Settings"}
          subtitle={
            isRTL
              ? "تحكم في اسم المتجر، الشعار، اللون الرئيسي، العملة، التواصل، والشحن بدون أي تعديل برمجي"
              : "Control store name, logo, brand color, currency, contact info, and shipping"
          }
        />

        {errorMsg && (
          <div className="alert alert-error mb-5 text-white font-medium rounded-xl">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {savedMsg && (
          <div className="alert alert-success mb-5 text-white font-medium rounded-xl">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{savedMsg}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          {/* 1. Store Name & Logo */}
          <section className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-sm space-y-5">
            <h2 className="text-lg font-bold text-gray-900">
              {isRTL ? "1. اسم المتجر والشعار" : "1. Store Name & Logo"}
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label text-sm font-semibold text-gray-700">
                  {isRTL ? "اسم المتجر (بالعربية)" : "Store Name (Arabic)"}
                </label>
                <input
                  type="text"
                  required
                  value={form.storeNameAr}
                  onChange={(e) => handleField("storeNameAr", e.target.value)}
                  className="input input-bordered w-full"
                  placeholder="سلعتى"
                />
              </div>
              <div>
                <label className="label text-sm font-semibold text-gray-700">
                  {isRTL ? "اسم المتجر (بالإنجليزية)" : "Store Name (English)"}
                </label>
                <input
                  type="text"
                  required
                  value={form.storeNameEn}
                  onChange={(e) => handleField("storeNameEn", e.target.value)}
                  className="input input-bordered w-full"
                  placeholder="Sil3aty"
                />
              </div>
            </div>

            <div className="border-t border-gray-100 pt-5">
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-bold text-gray-800">
                  {isRTL ? "شعار المتجر (Logo)" : "Store Logo"}
                </label>
                <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
                  form.logoUrl
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-gray-100 text-gray-600 border border-gray-200"
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${form.logoUrl ? "bg-emerald-600" : "bg-gray-400"}`} />
                  {!form.logoUrl
                    ? isRTL ? "الوضع النصي" : "Text Fallback"
                    : form.logoUrl === DEFAULT_STORE_SETTINGS.logoUrl
                    ? isRTL ? "الشعار الافتراضي" : "Default Logo"
                    : isRTL ? "شعار مخصص" : "Custom Logo"}
                </span>
              </div>

              <div className="rounded-2xl border border-gray-200 bg-gray-50/80 p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-5">
                <div className="w-28 h-28 sm:w-32 sm:h-28 shrink-0 rounded-2xl bg-white border border-gray-200 shadow-sm flex items-center justify-center p-3 overflow-hidden">
                  {form.logoUrl ? (
                    <img
                      src={form.logoUrl}
                      alt={form.storeNameAr}
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <span
                      className="text-xl font-extrabold text-center leading-tight line-clamp-2"
                      style={{ color: palette.primary }}
                    >
                      {isRTL ? form.storeNameAr : form.storeNameEn}
                    </span>
                  )}
                </div>

                <div className="flex-1 w-full text-center sm:text-start space-y-3">
                  <div>
                    <p className="text-sm font-bold text-gray-900">
                      {isRTL ? "صورة الهوية البصرية للمتجر" : "Store Brand Visual"}
                    </p>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                      {isRTL
                        ? "يظهر الشعار في الهيدر والفوتر ولوحة التحكم. يدعم PNG و JPG و WebP بحد أقصى 5 ميجابايت، وعند إزالته يظهر اسم المتجر كنص."
                        : "Displayed in the header, footer, and admin sidebar. Supports PNG, JPG, or WebP up to 5MB; removing it falls back to store name text."}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                    <label className="btn btn-sm h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white border-0 gap-2 cursor-pointer shadow-sm">
                      {uploadingLogo ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Upload className="w-4 h-4" />
                      )}
                      {uploadingLogo
                        ? isRTL ? "جاري الرفع..." : "Uploading..."
                        : form.logoUrl
                        ? isRTL ? "تغيير الشعار" : "Change Logo"
                        : isRTL ? "رفع شعار جديد" : "Upload Logo"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/avif"
                        onChange={handleLogoUpload}
                        className="hidden"
                        disabled={uploadingLogo}
                      />
                    </label>

                    {(form.logoUrl || "").trim() !== DEFAULT_STORE_SETTINGS.logoUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          const ok = window.confirm(
                            isRTL
                              ? "هل تريد استعادة الشعار الافتراضي للمتجر؟"
                              : "Are you sure you want to restore the default store logo?"
                          );
                          if (!ok) return;
                          handleField("logoUrl", DEFAULT_STORE_SETTINGS.logoUrl);
                          toast.info(isRTL ? "تمت استعادة الشعار الافتراضي — اضغط حفظ للتأكيد" : "Default logo restored — click Save to apply");
                        }}
                        className="btn btn-sm h-10 px-4 rounded-xl bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 gap-1.5"
                      >
                        <RotateCcw className="w-4 h-4" />
                        {isRTL ? "استعادة الشعار الافتراضي" : "Restore Default Logo"}
                      </button>
                    )}

                    {form.logoUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          const ok = window.confirm(
                            isRTL
                              ? "هل أنت متأكد من إزالة الشعار والاعتماد على اسم المتجر كنص؟"
                              : "Are you sure you want to remove the logo and fall back to store name text?"
                          );
                          if (ok) handleField("logoUrl", "");
                        }}
                        className="btn btn-sm h-10 px-4 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 gap-1.5"
                      >
                        <Trash2 className="w-4 h-4" />
                        {isRTL ? "إزالة (استخدام النص)" : "Remove (Use Text)"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Primary Brand Color + Live Preview */}
          <section className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2">
              <Palette className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-gray-900">
                {isRTL ? "2. اللون الرئيسي للهوية" : "2. Primary Brand Color"}
              </h2>
            </div>

            <div className="grid md:grid-cols-2 gap-6 items-start">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={isValidHexColor(form.primaryColor) ? form.primaryColor : "#16a34a"}
                    onChange={(e) => handleField("primaryColor", e.target.value)}
                    className="w-12 h-11 rounded-lg border border-gray-300 cursor-pointer p-1 bg-white"
                  />
                  <input
                    type="text"
                    value={form.primaryColor}
                    onChange={(e) => handleField("primaryColor", e.target.value)}
                    className="input input-bordered w-36 font-mono text-sm"
                    placeholder="#16a34a"
                  />
                  <span className="text-xs text-gray-500">
                    {isRTL
                      ? `تباين مع الأبيض: ${palette.contrastWithWhite}:1`
                      : `White contrast: ${palette.contrastWithWhite}:1`}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() => handleField("primaryColor", preset.hex)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all ${
                        form.primaryColor?.toLowerCase() === preset.hex
                          ? "border-gray-900 ring-2 ring-gray-900/10"
                          : "border-gray-200 hover:border-gray-400"
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/10"
                        style={{ backgroundColor: preset.hex }}
                      />
                      {isRTL ? preset.nameAr : preset.nameEn}
                    </button>
                  ))}
                </div>

                {poorContrast && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                    <span>
                      {isRTL
                        ? `تنبيه: هذا اللون فاتح وتباينه مع النص الأبيض ضعيف (${palette.contrastWithWhite}:1، يُفضل 4.5:1 أو أعلى) مما قد يجعل الأزرار صعبة القراءة.`
                        : `Warning: This color has low contrast with white text (${palette.contrastWithWhite}:1; 4.5:1+ recommended), which may make buttons hard to read.`}
                    </span>
                  </div>
                )}
              </div>

              {/* Live Preview Card */}
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-3">
                <p className="text-xs font-semibold text-gray-500">
                  {isRTL ? "معاينة فورية قبل الحفظ" : "Live Preview Before Saving"}
                </p>
                <div className="bg-white rounded-xl p-3 border border-gray-200 flex items-center justify-between gap-2">
                  <span className="font-bold text-sm" style={{ color: palette.primary }}>
                    {isRTL ? form.storeNameAr : form.storeNameEn}
                  </span>
                  <span
                    className="px-3 py-1 rounded-lg text-white text-xs font-bold"
                    style={{ backgroundColor: palette.primary }}
                  >
                    {isRTL ? "تسجيل الدخول" : "Sign In"}
                  </span>
                </div>
                <div className="bg-white rounded-xl p-3 border border-gray-200 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-gray-500">{isRTL ? "تيشيرت قطن مصري" : "Egyptian Cotton T-Shirt"}</p>
                    <p className="font-extrabold text-base" style={{ color: palette.primary }}>
                      390.00 {isRTL ? (CURRENCY_MAP[form.baseCurrency]?.symbolAr || "ج.م") : (CURRENCY_MAP[form.baseCurrency]?.symbolEn || "EGP")}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="px-3.5 py-2 rounded-xl text-white text-xs font-bold flex items-center gap-1.5"
                    style={{ backgroundColor: palette.primary }}
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    {isRTL ? "أضف للسلة" : "Add to Cart"}
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Currency, Exchange Rates & Default Language */}
          <section className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-gray-900">
                {isRTL ? "3. العملة واللغة الافتراضية" : "3. Store Currency & Default Language"}
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label text-sm font-semibold text-gray-700">
                  {isRTL ? "العملة الأساسية للمتجر" : "Base Currency"}
                </label>
                <select
                  value={form.baseCurrency}
                  onChange={(e) => handleBaseCurrencyChange(e.target.value)}
                  className="select select-bordered w-full"
                >
                  {POPULAR_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {isRTL ? `${c.nameAr} (${c.code})` : `${c.nameEn} (${c.code})`}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-amber-700 mt-1.5 leading-relaxed">
                  {isRTL
                    ? "تنبيه: تغيير العملة الأساسية لا يعيد تسعير المنتجات الحالية ولا يغيّر عملة الطلبات السابقة تلقائياً — يرجى مراجعة الأسعار يدوياً."
                    : "Note: Changing the base currency does not automatically reprice existing products or past orders — review prices manually."}
                </p>
              </div>
              <div>
                <label className="label text-sm font-semibold text-gray-700">
                  {isRTL ? "اللغة الافتراضية للزوار الجدد" : "Default Storefront Language"}
                </label>
                <select
                  value={form.defaultLanguage}
                  onChange={(e) => handleField("defaultLanguage", e.target.value)}
                  className="select select-bordered w-full"
                >
                  <option value="ar">{isRTL ? "العربية (RTL)" : "Arabic (RTL)"}</option>
                  <option value="en">{isRTL ? "الإنجليزية (LTR)" : "English (LTR)"}</option>
                </select>
              </div>
            </div>

            {baseCurrencyChanged && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-sm flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
                <div>
                  <p className="font-bold">
                    {isRTL ? "تنبيه هام قبل تغيير العملة الأساسية" : "Important Notice Before Changing Base Currency"}
                  </p>
                  <p className="text-xs mt-1 leading-relaxed">
                    {isRTL
                      ? "تغيير العملة الأساسية لا يعيد تسعير المنتجات الحالية تلقائياً ولا يغيّر عملة أو إجماليات الطلبات السابقة (كل طلب سابق يحتفظ بعملته وإجماليه). "
                      : "Changing the base currency does NOT silently reprice existing products or alter past orders (past orders keep their original currency and totals). "}
                  </p>
                </div>
              </div>
            )}
            <div>
              <p className="text-sm font-semibold text-gray-700 mb-2">
                {isRTL
                  ? `أسعار الصرف اليدوية (قيمة 1 ${form.baseCurrency} مقابل باقي العملات للعرض للزائر)`
                  : `Manual Exchange Rates (1 ${form.baseCurrency} equals for visitor display):`}
              </p>
              <div className="grid sm:grid-cols-3 gap-3">
                {["EGP", "SAR", "AED"].map((code) => (
                  <div key={code} className="bg-gray-50 p-3 rounded-xl border border-gray-200">
                    <label className="text-xs font-bold text-gray-600 block mb-1">
                      1 {form.baseCurrency} → {code}
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      min="0.0001"
                      disabled={code === form.baseCurrency}
                      value={code === form.baseCurrency ? 1 : form.exchangeRates?.[code] ?? ""}
                      onChange={(e) => handleRateChange(code, e.target.value)}
                      className="input input-bordered input-sm w-full bg-white disabled:bg-gray-100"
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 4. Contact Info */}
          <section className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Phone className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-gray-900">
                {isRTL ? "4. بيانات التواصل والواتساب" : "4. Contact & WhatsApp"}
              </h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label text-sm font-semibold text-gray-700">
                  {isRTL ? "رقم الهاتف (يظهر في الفوتر)" : "Phone Number (Footer)"}
                </label>
                <input
                  type="text"
                  required
                  value={form.phoneNumber}
                  onChange={(e) => handleField("phoneNumber", e.target.value)}
                  className="input input-bordered w-full"
                  placeholder="+20 1012105407"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="label text-sm font-semibold text-gray-700">
                  {isRTL ? "رقم واتساب الطلبات" : "WhatsApp Order Number"}
                </label>
                <input
                  type="text"
                  required
                  value={form.whatsappNumber}
                  onChange={(e) => handleField("whatsappNumber", e.target.value)}
                  className="input input-bordered w-full"
                  placeholder="01012105407 or 201012105407"
                  dir="ltr"
                />
                {waPreviewDigits && (
                  <p className="text-xs text-gray-500 mt-1" dir="ltr">
                    wa.me/{waPreviewDigits}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* 5. Shipping & COD */}
          <section className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Truck className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-gray-900">
                {isRTL ? "5. الشحن والدفع عند الاستلام" : "5. Shipping & Cash on Delivery"}
              </h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label text-sm font-semibold text-gray-700">
                  {isRTL
                    ? `مصاريف الشحن الثابتة (${form.baseCurrency})`
                    : `Flat Shipping Fee (${form.baseCurrency})`}
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.shippingFee}
                  onChange={(e) => handleField("shippingFee", e.target.value)}
                  className="input input-bordered w-full"
                />
                <p className="text-xs text-gray-500 mt-1">
                  {isRTL ? "0 = الشحن مجاني دائماً" : "0 = always free shipping"}
                </p>
              </div>
              <div>
                <label className="label text-sm font-semibold text-gray-700">
                  {isRTL
                    ? `حد الشحن المجاني (${form.baseCurrency})`
                    : `Free Shipping Threshold (${form.baseCurrency})`}
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.freeShippingThreshold}
                  onChange={(e) => handleField("freeShippingThreshold", e.target.value)}
                  className="input input-bordered w-full"
                />
                <p className="text-xs text-gray-500 mt-1">
                  {isRTL
                    ? "الطلبات التي تساوي أو تتجاوز هذا المبلغ تحصل على شحن مجاني (0 = بدون حد)"
                    : "Orders at or above this subtotal get free shipping (0 = no threshold)"}
                </p>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between gap-4 bg-gray-50 p-4 rounded-xl border border-gray-200">
              <div>
                <p className="font-semibold text-gray-900">
                  {isRTL ? "تفعيل الدفع عند الاستلام (COD)" : "Enable Cash on Delivery (COD)"}
                </p>
                <p className="text-xs text-gray-500">
                  {isRTL
                    ? "عند إيقاف هذا الخيار يتم إخفاء الدفع عند الاستلام من صفحة إتمام الطلب"
                    : "Turning this off hides Cash on Delivery at checkout"}
                </p>
              </div>
              <input
                type="checkbox"
                checked={!!form.codEnabled}
                onChange={(e) => handleField("codEnabled", e.target.checked)}
                className="toggle toggle-success"
              />
            </div>
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="btn bg-emerald-600 hover:bg-emerald-700 text-white border-0 px-8 h-12 rounded-xl font-bold gap-2 shadow-md"
            >
              {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
              {saving
                ? isRTL
                  ? "جاري الحفظ..."
                  : "Saving..."
                : isRTL
                ? "حفظ الإعدادات"
                : "Save Settings"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
