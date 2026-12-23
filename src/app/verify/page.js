"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";

export default function VerifyPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const token = searchParams.get("token");
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const verifyEmail = async () => {
      if (!token) {
        setError(isRTL ? "رابط التفعيل غير صالح. يرجى مراجعة بريدك الإلكتروني." : "Invalid verification link. Please check your email for the correct link.");
        setIsLoading(false);
        return;
      }
      try {
        const response = await fetch(`/api/verify?token=${token}`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || (isRTL ? "فشل في تفعيل البريد الإلكتروني. حاول مرة أخرى." : "Failed to verify email. Please try again."));
        }
        setVerified(true);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };
    verifyEmail();
  }, [token, isRTL]);

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen flex items-center justify-center bg-gradient-to-r from-emerald-500 to-green-500 p-4">
      <div className="bg-white p-8 rounded-lg shadow-lg w-full max-w-md text-center">
        <svg className="w-16 h-16 mx-auto my-5 text-green-500 border rounded-full p-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
        </svg>
        <h1 className="text-3xl font-bold mb-6 text-gray-800">
          {isRTL ? "تأكيد البريد الإلكتروني" : "Email Verification"}
        </h1>
        {isLoading ? (
          <div className="flex flex-col items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500 mb-4" />
            <p className="text-gray-600">{isRTL ? "جاري تأكيد بريدك الإلكتروني..." : "Verifying your email..."}</p>
          </div>
        ) : error ? (
          <div className="text-center">
            <p className="text-red-500 text-lg font-semibold mb-4">{error}</p>
            <button onClick={() => router.push("/")} className="mt-4 bg-emerald-500 text-white px-6 py-2 rounded-md hover:bg-emerald-600 transition-all">
              {isRTL ? "العودة للرئيسية" : "Go to Homepage"}
            </button>
          </div>
        ) : verified ? (
          <div className="text-center">
            <p className="text-green-600 text-lg font-semibold mb-4">
              {isRTL ? "تم تأكيد بريدك الإلكتروني بنجاح! أهلاً بك في سلعتى." : "Your email has been successfully verified! Welcome to Sil3aty!"}
            </p>
            <button onClick={() => router.push("/")} className="btn mt-4 bg-emerald-500 text-white px-6 py-2 rounded-md hover:bg-emerald-600 transition-all">
              {isRTL ? "العودة للرئيسية" : "Go to Homepage"}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
