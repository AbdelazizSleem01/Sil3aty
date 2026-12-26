"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import {
  Eye,
  EyeOff,
  User,
  Mail,
  Lock,
  Camera,
  UserPlus,
  Sparkles,
  Check,
  Circle,
} from "lucide-react";
import { toast } from "@/lib/toast";
import GoogleSignInButton from "../../../components/GoogleSignInButton";

export default function RegisterPage() {
  const { t, i18n } = useTranslation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profilePicture, setProfilePicture] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const isRTL = i18n.language === "ar";

  useEffect(() => {
    if (!profilePicture) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(profilePicture);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [profilePicture]);

  const passwordRules = [
    {
      key: "length",
      met: password.length >= 8,
      label: isRTL ? "8 أحرف على الأقل" : "8+ characters",
    },
    {
      key: "upper",
      met: /[A-Z]/.test(password),
      label: isRTL ? "حرف كبير (A-Z)" : "Uppercase (A-Z)",
    },
    {
      key: "lower",
      met: /[a-z]/.test(password),
      label: isRTL ? "حرف صغير (a-z)" : "Lowercase (a-z)",
    },
    {
      key: "number",
      met: /\d/.test(password),
      label: isRTL ? "رقم (0-9)" : "Number (0-9)",
    },
    {
      key: "special",
      met: /[^A-Za-z0-9]/.test(password),
      label: isRTL ? "رمز خاص (@#$!%*?&)" : "Special (@#$!%*?&)",
    },
  ];
  const isPasswordStrong = passwordRules.every((rule) => rule.met);

  useEffect(() => {
    document.title = isRTL ? "Sil3aty - صفحة التسجيل" : "Sil3aty - Register Page";
    document.documentElement.dir = isRTL ? "rtl" : "ltr";
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        "content",
        isRTL
          ? "قم بالتسجيل في Sil3aty وابدأ رحلتك. تعرف على مزيدٍ حول مهمتنا وسبب اعتقادنا بخلق مجتمع من المبدعين."
          : "Register for Sil3aty and start selling your unique and valuable products."
      );
    }
  }, [isRTL, i18n.language]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    if (!name || !email || !password || !confirmPassword) {
      setError(t("allFieldsRequired") || "All fields are required");
      setIsLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setError(t("passwordsDoNotMatch") || "Passwords do not match");
      setIsLoading(false);
      return;
    }

    if (!isPasswordStrong) {
      setError(
        isRTL
          ? "يجب أن تستوفي كلمة المرور جميع الشروط الموضحة أسفل الحقل"
          : "Password must meet all requirements listed below"
      );
      setIsLoading(false);
      return;
    }

    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("email", email.trim().toLowerCase());
      formData.append("password", password.trim());
      if (profilePicture) {
        formData.append("profilePicture", profilePicture);
      }

      const response = await fetch("/api/auth/register", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || t("registrationFailed") || "Registration failed");
      }

      toast.success(t("registrationSuccess") || "Registration completed successfully");
      router.push("/login");
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className={`min-h-[calc(100vh-4.5rem)] bg-gradient-to-br from-emerald-50 via-white to-green-50 flex items-center justify-center px-4 py-6 ${
        isRTL ? "font-arabic" : ""
      }`}
    >
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-xl border border-emerald-100/80 overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Side Brand + Avatar Panel */}
        <div className="md:col-span-5 bg-gradient-to-br from-emerald-600 via-green-600 to-emerald-700 text-white p-6 md:p-8 flex flex-col justify-between">
          <div className="flex items-center gap-3.5">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-sm shrink-0">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl md:text-2xl font-bold tracking-tight leading-tight">{t("joinSil3aty")}</h1>
              <p className="text-emerald-100 text-xs sm:text-sm mt-0.5 leading-relaxed">{t("createAccountAndStart")}</p>
            </div>
          </div>

          {/* Compact Optional Avatar Uploader */}
          <div className="my-6 flex flex-col items-center">
            <label className="relative group cursor-pointer">
              <div className="w-20 h-20 rounded-full bg-white/15 border-2 border-dashed border-white/50 flex items-center justify-center overflow-hidden transition-transform duration-200 group-hover:scale-105">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Profile Preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Camera className="w-7 h-7 text-white/90" />
                )}
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setProfilePicture(e.target.files?.[0] || null)}
                className="sr-only"
              />
            </label>
            <p className="text-xs font-medium text-white mt-2">
              {t("profilePicture")}{" "}
              <span className="text-emerald-200 font-normal">({t("optional")})</span>
            </p>
          </div>

          {/* Sign in link */}
          <div className="pt-4 border-t border-white/15 text-sm text-emerald-100 flex flex-wrap items-center gap-1.5">
            <span>{t("alreadyHaveAnAccount")}</span>
            <Link
              href="/login"
              className="font-semibold text-white underline underline-offset-4 hover:text-emerald-200 transition-colors"
            >
              {t("signInHere")}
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
            {/* Row 1: Full Name + Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="form-control group">
                <label className="label py-1" htmlFor="name">
                  <span className="label-text text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-emerald-600" />
                    {t("fullName")}
                  </span>
                </label>
                <div className="relative">
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={`input input-bordered w-full h-11 text-sm ${
                      isRTL ? "pr-10 pl-3" : "pl-10 pr-3"
                    } border-gray-200 focus:border-emerald-500 focus:outline-none rounded-xl bg-gray-50 focus:bg-white`}
                    placeholder={t("enterYourFullName")}
                    required
                  />
                  <User
                    className={`absolute ${
                      isRTL ? "right-3.5" : "left-3.5"
                    } top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-emerald-600`}
                  />
                </div>
              </div>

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
            </div>

            {/* Row 2: Password + Confirm Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="form-control group">
                <label className="label py-1" htmlFor="password">
                  <span className="label-text text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-emerald-600" />
                    {t("password")}
                  </span>
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`input input-bordered w-full h-11 text-sm ${
                      isRTL ? "pr-10 pl-10" : "pl-10 pr-10"
                    } border-gray-200 focus:border-emerald-500 focus:outline-none rounded-xl bg-gray-50 focus:bg-white`}
                    placeholder={t("createPassword")}
                    required
                    minLength={8}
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

              <div className="form-control group">
                <label className="label py-1" htmlFor="confirmPassword">
                  <span className="label-text text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-emerald-600" />
                    {t("confirmPassword")}
                  </span>
                </label>
                <div className="relative">
                  <input
                    id="confirmPassword"
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`input input-bordered w-full h-11 text-sm ${
                      isRTL ? "pr-10 pl-3" : "pl-10 pr-3"
                    } border-gray-200 focus:border-emerald-500 focus:outline-none rounded-xl bg-gray-50 focus:bg-white`}
                    placeholder={t("confirmYourPassword")}
                    required
                    minLength={8}
                  />
                  <Lock
                    className={`absolute ${
                      isRTL ? "right-3.5" : "left-3.5"
                    } top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-emerald-600`}
                  />
                </div>
              </div>
            </div>

            {/* Compact 2-column Password Requirements */}
            <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-xl bg-gray-50 border border-gray-100 p-3 text-xs">
              {passwordRules.map((rule) => (
                <li
                  key={rule.key}
                  className={`flex items-center gap-1.5 transition-colors ${
                    rule.met ? "text-emerald-600 font-medium" : "text-gray-500"
                  }`}
                >
                  {rule.met ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 text-gray-300 shrink-0" />
                  )}
                  <span>{rule.label}</span>
                </li>
              ))}
            </ul>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="btn w-full h-11 min-h-0 text-sm font-semibold text-white bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 border-0 rounded-xl shadow-md hover:shadow-lg transition-all disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <span className="loading loading-spinner loading-sm" />
                  {t("creatingAccount")}
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  {t("createAccount")}
                </>
              )}
            </button>
            <GoogleSignInButton callbackUrl="/" />
          </form>
        </div>
      </div>
    </div>
  );
}