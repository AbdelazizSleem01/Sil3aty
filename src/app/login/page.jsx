"use client";
import { useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import {
  Eye,
  EyeOff,
  Loader2,
  Mail,
  Lock,
  LogIn,
  UserPlus,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { toast } from "@/lib/toast";
import GoogleSignInButton from "../../../components/GoogleSignInButton";

export default function LoginPage() {
  const { t, i18n } = useTranslation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const isRTL = i18n.language === "ar";

  useEffect(() => {
    document.title = isRTL ? "Sil3aty | دخول" : "Sil3aty | Login";
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        "content",
        isRTL
          ? "قم بتسجيل الدخول إلى حسابك في Sil3aty."
          : "Login to your Sil3aty account."
      );
    }
  }, [isRTL]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await signIn("credentials", {
        redirect: false,
        email: email.trim().toLowerCase(),
        password: password.trim(),
        callbackUrl: "/",
      });

      if (result?.error) {
        throw new Error(result.error);
      }

      setLoading(false);
      toast.success(t("loginSuccess") || "Login Successfully");
      router.push("/");
    } catch (err) {
      setError(err.message);
      toast.error(t("invalidCredentials") || "Email not exist or password not true");
      setLoading(false);
    }
  };

  return (
    <div
      className={`min-h-[calc(100vh-4.5rem)] bg-gradient-to-br from-emerald-50 via-white to-green-50 flex items-center justify-center px-4 py-6 ${
        isRTL ? "font-arabic" : ""
      }`}
    >
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-xl border border-emerald-100/80 overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Side Brand Panel */}
        <div className="md:col-span-5 bg-gradient-to-br from-emerald-600 via-green-600 to-emerald-700 text-white p-6 md:p-8 flex flex-col justify-between">
          <div className="flex items-center gap-3.5">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-sm shrink-0">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl md:text-2xl font-bold tracking-tight leading-tight">{t("welcomeBack")}</h1>
              <p className="text-emerald-100 text-xs sm:text-sm mt-0.5 leading-relaxed">{t("signInToYourAccount")}</p>
            </div>
          </div>

          <div className="my-6 flex items-center gap-3 rounded-2xl bg-white/10 border border-white/15 p-3.5 text-xs text-emerald-50">
            <ShieldCheck className="w-5 h-5 text-white shrink-0" />
            <span>
              {isRTL
                ? "تسجيل دخول آمن ومشفّر لحماية حسابك وطلباتك"
                : "Secure, encrypted sign-in protecting your account and orders"}
            </span>
          </div>

          <div className="pt-4 border-t border-white/15 text-sm text-emerald-100 flex flex-wrap items-center gap-1.5">
            <span>{t("dontHaveAccount")}</span>
            <Link
              href="/register"
              className="inline-flex items-center gap-1 font-semibold text-white underline underline-offset-4 hover:text-emerald-200 transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              {t("createAccount")}
            </Link>
          </div>
        </div>

        {/* Form Panel */}
        <div className="md:col-span-7 p-6 md:p-8 flex flex-col justify-center">
          {error && (
            <div className="alert alert-error py-2.5 px-3.5 text-sm mb-4 rounded-xl">
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="form-control group">
              <label className="label py-1" htmlFor="email">
                <span className="label-text text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-emerald-600" />
                  {t("emailAddress")}
                </span>
              </label>
              <div className="relative">
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`input input-bordered w-full h-11 text-sm ${
                    isRTL ? "pr-10 pl-3" : "pl-10 pr-3"
                  } border-gray-200 focus:border-emerald-500 focus:outline-none rounded-xl bg-gray-50 focus:bg-white`}
                  placeholder={t("enterYourEmail")}
                  required
                />
                <Mail
                  className={`absolute ${
                    isRTL ? "right-3.5" : "left-3.5"
                  } top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-emerald-600`}
                />
              </div>
            </div>

            <div className="form-control group">
              <label className="label py-1" htmlFor="pass">
                <span className="label-text text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-emerald-600" />
                  {t("password")}
                </span>
              </label>
              <div className="relative">
                <input
                  id="pass"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`input input-bordered w-full h-11 text-sm ${
                    isRTL ? "pr-10 pl-10" : "pl-10 pr-10"
                  } border-gray-200 focus:border-emerald-500 focus:outline-none rounded-xl bg-gray-50 focus:bg-white`}
                  placeholder={t("enterYourPassword")}
                  required
                />
                <Lock
                  className={`absolute ${
                    isRTL ? "right-3.5" : "left-3.5"
                  } top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-emerald-600`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className={`absolute ${
                    isRTL ? "left-3" : "right-3"
                  } top-1/2 -translate-y-1/2 text-gray-400 hover:text-emerald-600`}
                  aria-label={showPassword ? t("hidePassword") : t("showPassword")}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn w-full h-11 min-h-0 text-sm font-semibold text-white bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 border-0 rounded-xl shadow-md hover:shadow-lg transition-all disabled:opacity-50 mt-2"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin text-white" />
              ) : (
                <LogIn className="w-4 h-4" />
              )}
              {loading ? t("signingIn") : t("signIn")}
            </button>
            <GoogleSignInButton callbackUrl="/" />
          </form>
        </div>
      </div>
    </div>
  );
}