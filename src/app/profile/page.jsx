"use client";
import { useState, useEffect, useRef } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";
import {
  User as UserIcon,
  Mail,
  Phone,
  MapPin,
  Lock,
  Eye,
  EyeOff,
  Camera,
  Save,
  ShieldCheck,
  ShoppingBag,
  Heart,
  ShoppingCart,
  LayoutDashboard,
  Calendar,
  Trash2,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
} from "lucide-react";
import PageLoader from "../../../components/PageLoader";

const EGYPT_GOVERNORATES = [
  "القاهرة",
  "الجيزة",
  "الإسكندرية",
  "القليوبية",
  "الشرقية",
  "الدقهلية",
  "الغربية",
  "المنوفية",
  "البحيرة",
  "كفر الشيخ",
  "دمياط",
  "بورسعيد",
  "الإسماعيلية",
  "السويس",
  "الفيوم",
  "بني سويف",
  "المنيا",
  "أسيوط",
  "سوهاج",
  "قنا",
  "الأقصر",
  "أسوان",
  "البحر الأحمر",
  "مطروح",
  "شمال سيناء",
  "جنوب سيناء",
  "الوادي الجديد",
];

export default function ProfilePage() {
  const { data: session, status, update } = useSession();
  const { i18n } = useTranslation();
  const isRTL = (i18n.language || "ar").startsWith("ar");
  const router = useRouter();
  const fileInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    governorate: "",
    city: "",
    address: "",
    bio: "",
    profilePicture: "/images/default-avatar.png",
    isAdmin: false,
    createdAt: null,
    ordersCount: 0,
  });

  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }
    if (status !== "authenticated") return;

    const loadProfile = async () => {
      try {
        const res = await fetch("/api/profile");
        if (!res.ok) throw new Error("Failed to load profile");
        const data = await res.json();
        setProfile({
          name: data.name || "",
          email: data.email || "",
          phone: data.phone || "",
          governorate: data.governorate || "",
          city: data.city || "",
          address: data.address || "",
          bio: data.bio || "",
          profilePicture: data.profilePicture || "/images/default-avatar.png",
          isAdmin: Boolean(data.isAdmin),
          createdAt: data.createdAt || null,
          ordersCount: Number(data.ordersCount || 0),
        });
      } catch {
        toast.error(
          isRTL ? "تعذر تحميل بيانات الملف الشخصي" : "Failed to load profile"
        );
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [status, router, isRTL]);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error(isRTL ? "يرجى اختيار ملف صورة صالح" : "Please select a valid image");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error(isRTL ? "الحد الأقصى لحجم الصورة 5 ميجابايت" : "Max image size is 5MB");
      return;
    }

    setUploadingPhoto(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/profile", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");

      const nextUrl = data.url || data.profilePicture;
      setProfile((prev) => ({ ...prev, profilePicture: nextUrl }));
      if (update) {
        await update({ profilePicture: nextUrl, image: nextUrl });
      }
      toast.success(isRTL ? "تم تحديث الصورة الشخصية" : "Profile photo updated");
    } catch (err) {
      toast.error(
        err.message || (isRTL ? "فشل رفع الصورة" : "Failed to upload photo")
      );
    } finally {
      setUploadingPhoto(false);
      if (e.target) e.target.value = "";
    }
  };

  const pwChecks = {
    length: newPassword.length >= 8,
    upper: /[A-Z]/.test(newPassword),
    number: /\d/.test(newPassword),
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!profile.name.trim() || profile.name.trim().length < 2) {
      toast.error(
        isRTL
          ? "يجب أن يكون الاسم حرفين على الأقل"
          : "Name must be at least 2 characters"
      );
      return;
    }

    if (showPasswordSection && (currentPassword || newPassword || confirmPassword)) {
      if (!currentPassword) {
        toast.error(
          isRTL ? "يرجى إدخال كلمة المرور الحالية" : "Please enter your current password"
        );
        return;
      }
      if (!pwChecks.length || !pwChecks.upper || !pwChecks.number) {
        toast.error(
          isRTL
            ? "كلمة المرور الجديدة لا تستوفي جميع الشروط"
            : "New password does not meet requirements"
        );
        return;
      }
      if (newPassword !== confirmPassword) {
        toast.error(
          isRTL ? "كلمة المرور الجديدة وتأكيدها غير متطابقتين" : "Passwords do not match"
        );
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        name: profile.name.trim(),
        email: profile.email.trim(),
        phone: profile.phone.trim(),
        governorate: profile.governorate.trim(),
        city: profile.city.trim(),
        address: profile.address.trim(),
        bio: profile.bio.trim(),
      };

      if (showPasswordSection && newPassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
        payload.confirmPassword = confirmPassword;
      }

      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || (isRTL ? "فشل تحديث الملف الشخصي" : "Failed to update profile")
        );
      }

      setProfile((prev) => ({
        ...prev,
        name: data.name || prev.name,
        email: data.email || prev.email,
        phone: data.phone ?? prev.phone,
        governorate: data.governorate ?? prev.governorate,
        city: data.city ?? prev.city,
        address: data.address ?? prev.address,
        bio: data.bio ?? prev.bio,
      }));

      if (update) {
        await update({ name: data.name, email: data.email });
      }

      if (data.passwordUpdated) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setShowPasswordSection(false);
        toast.success(
          isRTL
            ? "تم تحديث الملف الشخصي وكلمة المرور بنجاح"
            : "Profile and password updated"
        );
      } else {
        toast.success(
          isRTL ? "تم حفظ التعديلات بنجاح" : "Profile updated successfully"
        );
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      const res = await fetch("/api/profile", { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete account");
      toast.success(isRTL ? "تم حذف الحساب بنجاح" : "Account deleted");
      await signOut({ callbackUrl: "/" });
    } catch {
      toast.error(isRTL ? "تعذر حذف الحساب" : "Could not delete account");
      setDeleting(false);
    }
  };

  if (status === "loading" || loading) {
    return (
      <PageLoader
        variant="page"
        label={isRTL ? "جاري تحميل الملف الشخصي..." : "Loading your profile..."}
      />
    );
  }

  const memberSince = profile.createdAt
    ? new Date(profile.createdAt).toLocaleDateString(isRTL ? "ar-EG" : "en-US", {
        year: "numeric",
        month: "long",
      })
    : null;

  const inputClass =
    "w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition";

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#fafaf9] py-8 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
              {isRTL ? "حسابي وإعدادات الملف الشخصي" : "Account & Profile Settings"}
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              {isRTL
                ? "إدارة بياناتك الشخصية، عنوان التوصيل الافتراضي، وأمان حسابك."
                : "Manage your personal details, default shipping address, and account security."}
            </p>
          </div>
          {profile.isAdmin && (
            <Link
              href="/admin/dashboard"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-colors shadow-xs"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>{isRTL ? "لوحة التحكم" : "Admin Dashboard"}</span>
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar Summary Card */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="bg-white rounded-2xl border border-gray-200/80 p-6 shadow-xs text-center space-y-4">
              {/* Avatar */}
              <div className="relative w-24 h-24 mx-auto">
                <img
                  src={profile.profilePicture || "/images/default-avatar.png"}
                  alt={profile.name || "Avatar"}
                  className="w-24 h-24 rounded-full object-cover border-2 border-primary/30 shadow-xs bg-gray-100"
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingPhoto}
                  title={isRTL ? "تغيير الصورة" : "Change photo"}
                  className="absolute bottom-0 end-0 w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center shadow-md hover:bg-primary/90 transition-colors border-2 border-white disabled:opacity-60"
                >
                  {uploadingPhoto ? (
                    <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  ) : (
                    <Camera className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-center gap-2">
                  <h2 className="text-lg font-bold text-gray-900 truncate">
                    {profile.name || session?.user?.name}
                  </h2>
                  {profile.isAdmin && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary">
                      <ShieldCheck className="w-3 h-3" />
                      {isRTL ? "مدير" : "Admin"}
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 truncate" dir="ltr">
                  {profile.email}
                </p>
                {profile.phone && (
                  <p className="text-xs text-gray-500" dir="ltr">
                    {profile.phone}
                  </p>
                )}
              </div>

              {/* Account Stats */}
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-gray-100">
                <div className="rounded-xl bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">
                    {isRTL ? "الطلبات" : "Orders"}
                  </p>
                  <p className="text-lg font-extrabold text-gray-900 mt-0.5">
                    {profile.ordersCount}
                  </p>
                </div>
                <div className="rounded-xl bg-gray-50 p-3">
                  <p className="text-xs text-gray-500 flex items-center justify-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {isRTL ? "عضو منذ" : "Joined"}
                  </p>
                  <p className="text-xs font-bold text-gray-800 mt-1.5 truncate">
                    {memberSince || "—"}
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Links Card */}
            <div className="bg-white rounded-2xl border border-gray-200/80 p-3 shadow-xs space-y-1">
              <Link
                href="/orders"
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-primary transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <ShoppingBag className="w-4 h-4 text-primary" />
                  {isRTL ? "طلباتي" : "My Orders"}
                </span>
                <span className="text-xs font-semibold text-gray-400">
                  {profile.ordersCount}
                </span>
              </Link>
              <Link
                href="/wishlist"
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-primary transition-colors"
              >
                <Heart className="w-4 h-4 text-primary" />
                <span>{isRTL ? "المفضلة" : "Wishlist"}</span>
              </Link>
              <Link
                href="/cart"
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-primary transition-colors"
              >
                <ShoppingCart className="w-4 h-4 text-primary" />
                <span>{isRTL ? "سلة التسوق" : "Shopping Cart"}</span>
              </Link>
            </div>
          </aside>

          {/* Main Form Column */}
          <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-5">
            {/* Personal & Contact Info */}
            <section className="bg-white rounded-2xl border border-gray-200/80 p-5 sm:p-6 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-gray-900 flex items-center gap-2 pb-3 border-b border-gray-100">
                <UserIcon className="w-4 h-4 text-primary" />
                <span>{isRTL ? "المعلومات الشخصية والتواصل" : "Personal & Contact Info"}</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    {isRTL ? "الاسم الكامل" : "Full Name"}{" "}
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-gray-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                    <input
                      type="text"
                      value={profile.name}
                      onChange={(e) =>
                        setProfile({ ...profile, name: e.target.value })
                      }
                      className={`${inputClass} ps-10`}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    {isRTL ? "البريد الإلكتروني" : "Email Address"}{" "}
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                    <input
                      type="email"
                      dir="ltr"
                      value={profile.email}
                      onChange={(e) =>
                        setProfile({ ...profile, email: e.target.value })
                      }
                      className={`${inputClass} ps-10`}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    {isRTL ? "رقم الهاتف / واتساب" : "Phone / WhatsApp"}
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-gray-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                    <input
                      type="tel"
                      dir="ltr"
                      value={profile.phone}
                      onChange={(e) =>
                        setProfile({ ...profile, phone: e.target.value })
                      }
                      placeholder="010xxxxxxxx"
                      className={`${inputClass} ps-10`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    {isRTL ? "نبذة مختصرة" : "Short Bio"}
                  </label>
                  <div className="relative">
                    <FileText className="w-4 h-4 text-gray-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                    <input
                      type="text"
                      value={profile.bio}
                      onChange={(e) =>
                        setProfile({ ...profile, bio: e.target.value })
                      }
                      placeholder={
                        isRTL ? "ملاحظة اختيارية عن حسابك..." : "Optional short note..."
                      }
                      maxLength={200}
                      className={`${inputClass} ps-10`}
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Default Shipping Address */}
            <section className="bg-white rounded-2xl border border-gray-200/80 p-5 sm:p-6 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-gray-900 flex items-center gap-2 pb-3 border-b border-gray-100">
                <MapPin className="w-4 h-4 text-primary" />
                <span>{isRTL ? "عنوان التوصيل الافتراضي" : "Default Shipping Address"}</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    {isRTL ? "المحافظة" : "Governorate"}
                  </label>
                  <select
                    value={profile.governorate}
                    onChange={(e) =>
                      setProfile({ ...profile, governorate: e.target.value })
                    }
                    className={inputClass}
                  >
                    <option value="">
                      {isRTL ? "اختر المحافظة" : "Select governorate"}
                    </option>
                    {EGYPT_GOVERNORATES.map((gov) => (
                      <option key={gov} value={gov}>
                        {gov}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    {isRTL ? "المدينة / المنطقة" : "City / Area"}
                  </label>
                  <input
                    type="text"
                    value={profile.city}
                    onChange={(e) =>
                      setProfile({ ...profile, city: e.target.value })
                    }
                    placeholder={isRTL ? "مثال: المعادي، بنها..." : "e.g. Maadi, Nasr City..."}
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    {isRTL ? "العنوان التفصيلي" : "Detailed Street Address"}
                  </label>
                  <input
                    type="text"
                    value={profile.address}
                    onChange={(e) =>
                      setProfile({ ...profile, address: e.target.value })
                    }
                    placeholder={
                      isRTL
                        ? "اسم الشارع، رقم العمارة، الدور، علامة مميزة..."
                        : "Street, building number, floor, landmark..."
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            {/* Security & Password Section */}
            <section className="bg-white rounded-2xl border border-gray-200/80 p-5 sm:p-6 shadow-xs space-y-4">
              <button
                type="button"
                onClick={() => setShowPasswordSection((v) => !v)}
                className="w-full flex items-center justify-between text-start"
              >
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-primary" />
                  <div>
                    <h3 className="text-base font-bold text-gray-900">
                      {isRTL ? "الأمان وكلمة المرور" : "Security & Password"}
                    </h3>
                    <p className="text-xs text-gray-500">
                      {isRTL
                        ? "اضغط لتغيير كلمة المرور الخاصة بحسابك"
                        : "Click to update your account password"}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition-colors">
                  {showPasswordSection ? (
                    <>
                      {isRTL ? "إغلاق" : "Close"}
                      <ChevronUp className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      {isRTL ? "تغيير" : "Change"}
                      <ChevronDown className="w-3.5 h-3.5" />
                    </>
                  )}
                </span>
              </button>

              {showPasswordSection && (
                <div className="pt-4 border-t border-gray-100 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      {isRTL ? "كلمة المرور الحالية" : "Current Password"}
                    </label>
                    <div className="relative">
                      <input
                        type={showCurrentPw ? "text" : "password"}
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className={`${inputClass} pe-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPw((v) => !v)}
                        className="absolute top-1/2 -translate-y-1/2 end-3 text-gray-400 hover:text-gray-700"
                      >
                        {showCurrentPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        {isRTL ? "كلمة المرور الجديدة" : "New Password"}
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPw ? "text" : "password"}
                          autoComplete="new-password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className={`${inputClass} pe-10`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPw((v) => !v)}
                          className="absolute top-1/2 -translate-y-1/2 end-3 text-gray-400 hover:text-gray-700"
                        >
                          {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        {isRTL ? "تأكيد كلمة المرور الجديدة" : "Confirm New Password"}
                      </label>
                      <div className="relative">
                        <input
                          type={showConfirmPw ? "text" : "password"}
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className={`${inputClass} pe-10`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPw((v) => !v)}
                          className="absolute top-1/2 -translate-y-1/2 end-3 text-gray-400 hover:text-gray-700"
                        >
                          {showConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Live Password Requirements */}
                  <div className="flex flex-wrap gap-3 text-xs pt-1">
                    <span
                      className={`inline-flex items-center gap-1 ${
                        pwChecks.length ? "text-emerald-600 font-semibold" : "text-gray-500"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      {isRTL ? "8 أحرف على الأقل" : "At least 8 characters"}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 ${
                        pwChecks.upper ? "text-emerald-600 font-semibold" : "text-gray-500"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      {isRTL ? "حرف إنجليزي كبير واحد" : "One uppercase letter"}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 ${
                        pwChecks.number ? "text-emerald-600 font-semibold" : "text-gray-500"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      {isRTL ? "رقم واحد على الأقل" : "At least one number"}
                    </span>
                  </div>
                </div>
              )}
            </section>

            {/* Save Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 px-3 py-2 rounded-xl hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isRTL ? "حذف الحساب" : "Delete Account"}</span>
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary/90 disabled:opacity-60 transition-colors shadow-xs min-w-[170px]"
              >
                {saving ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin shrink-0" />
                    <span>{isRTL ? "جاري الحفظ..." : "Saving..."}</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 shrink-0" />
                    <span>{isRTL ? "حفظ التغييرات" : "Save Changes"}</span>
                  </>
                )}
              </button>
            </div>

            {showDeleteConfirm && (
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-red-800 font-medium">
                  {isRTL
                    ? "هل أنت متأكد من حذف حسابك نهائياً؟ لا يمكن التراجع عن هذا الإجراء."
                    : "Are you sure you want to permanently delete your account? This cannot be undone."}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(false)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-gray-700"
                  >
                    {isRTL ? "إلغاء" : "Cancel"}
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    disabled={deleting}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-60"
                  >
                    {deleting && (
                      <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    )}
                    <span>{isRTL ? "تأكيد الحذف" : "Confirm Delete"}</span>
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}