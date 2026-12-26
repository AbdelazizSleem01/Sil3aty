"use client";
import { useState } from "react";
import { signIn, getProviders } from "next-auth/react";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import { toast } from "@/lib/toast";

export default function GoogleSignInButton({ callbackUrl = "/" }) {
  const { i18n } = useTranslation();
  const isRTL = (i18n.language || "ar").startsWith("ar");
  const [loading, setLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      const providers = await getProviders();
      if (!providers?.google) {
        toast.warning(
          isRTL
            ? "تسجيل الدخول بجوجل غير مفعّل بعد — يرجى إضافة GOOGLE_CLIENT_ID و GOOGLE_CLIENT_SECRET في إعدادات البيئة."
            : "Google sign-in is not configured yet (missing GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET)."
        );
        setLoading(false);
        return;
      }
      await signIn("google", { callbackUrl });
    } catch {
      toast.error(
        isRTL
          ? "تعذر الاتصال بحساب جوجل، يرجى المحاولة مرة أخرى"
          : "Could not start Google sign-in. Please try again."
      );
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3 mt-4">
      <div className="relative flex items-center justify-center">
        <div className="w-full border-t border-gray-200" />
        <span className="bg-white px-3 text-xs font-medium text-gray-400 shrink-0">
          {isRTL ? "أو" : "OR"}
        </span>
        <div className="w-full border-t border-gray-200" />
      </div>

      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={loading}
        className="w-full h-11 px-4 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 active:scale-[0.99] text-gray-700 font-semibold text-sm flex items-center justify-center gap-2.5 shadow-2xs transition-all disabled:opacity-60"
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin text-gray-500" />
        ) : (
          <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3a7.17 7.17 0 0 1-10.67-3.77H1.39v3.09A12 12 0 0 0 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.39 14.32A7.2 7.2 0 0 1 5.01 12c0-.8.14-1.58.38-2.32V6.59H1.39A12 12 0 0 0 0 12c0 1.94.46 3.77 1.39 5.41l4-3.09Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.39 6.59l4 3.09A7.16 7.16 0 0 1 12 4.75Z"
            />
          </svg>
        )}
        <span>
          {loading
            ? isRTL
              ? "جاري التحويل إلى جوجل..."
              : "Redirecting to Google..."
            : isRTL
            ? "المتابعة باستخدام جوجل"
            : "Continue with Google"}
        </span>
      </button>
    </div>
  );
}