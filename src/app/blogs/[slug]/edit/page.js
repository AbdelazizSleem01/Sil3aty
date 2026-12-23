"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useTranslation } from "react-i18next";
import {
  FiArrowRight,
  FiArrowLeft,
  FiSave,
  FiImage,
  FiUploadCloud,
  FiTrash2,
  FiRotateCcw,
  FiLink2,
  FiTag,
  FiAlertCircle,
  FiCheckCircle,
  FiClock,
  FiFileText,
  FiEye,
} from "react-icons/fi";
import SimpleEditor from "../../../../../components/SimpleEditor";
import TagInput from "../../../../../components/TagInput";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function sanitizeSlug(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .substring(0, 60);
}

function countWords(html) {
  if (!html) return 0;
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export default function EditBlog() {
  const { i18n } = useTranslation();
  const isRTL = (i18n.language || "ar").startsWith("ar");
  const { slug } = useParams();
  const { data: session, status } = useSession();
  const router = useRouter();
  const fileInputRef = useRef(null);

  const [blog, setBlog] = useState(null);
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [coverImage, setCoverImage] = useState(null);
  const [existingImage, setExistingImage] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [removeCoverImage, setRemoveCoverImage] = useState(false);
  const [tags, setTags] = useState([]);
  const [useCustomSlug, setUseCustomSlug] = useState(false);
  const [customSlug, setCustomSlug] = useState("");

  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "loading") return;
    if (!session) {
      setLoading(false);
      return;
    }

    const fetchBlog = async () => {
      try {
        const response = await fetch(`/api/blog/${slug}`);
        if (!response.ok) {
          throw new Error(
            isRTL ? "تعذر تحميل بيانات المقال" : "Failed to fetch article"
          );
        }
        const data = await response.json();

        if (data.author?._id !== session?.user?.id && !session?.user?.isAdmin) {
          router.push("/blogs");
          return;
        }

        setBlog(data);
        setTitle(data.title || "");
        setContent(data.content || "");
        setExcerpt(data.excerpt || "");
        setExistingImage(data.coverImage || "");
        setImagePreview(data.coverImage || "");
        setTags(Array.isArray(data.tags) ? data.tags : []);
        setCustomSlug(data.slug || "");
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (slug) fetchBlog();
  }, [slug, session, status, router, isRTL]);

  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const applySelectedFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError(
        isRTL
          ? "يرجى اختيار ملف صورة صالح (PNG, JPG, WEBP)."
          : "Please choose a valid image file (PNG, JPG, WEBP)."
      );
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError(
        isRTL
          ? "حجم الصورة يتجاوز الحد الأقصى المسموح به (5 ميجابايت)."
          : "Image exceeds the 5MB size limit."
      );
      return;
    }
    setError("");
    if (imagePreview && imagePreview.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }
    setCoverImage(file);
    setRemoveCoverImage(false);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleImageChange = (e) => {
    applySelectedFile(e.target.files?.[0]);
    if (e.target) e.target.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    applySelectedFile(e.dataTransfer.files?.[0]);
  };

  const handleResetImage = () => {
    if (imagePreview && imagePreview.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }
    setCoverImage(null);
    setRemoveCoverImage(false);
    setImagePreview(existingImage);
  };

  const handleRemoveImage = () => {
    if (imagePreview && imagePreview.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }
    setCoverImage(null);
    setRemoveCoverImage(true);
    setImagePreview("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!session) {
      setError(
        isRTL
          ? "يجب تسجيل الدخول لتعديل المقال"
          : "You must be signed in to edit this article"
      );
      return;
    }

    if (!title.trim() || !excerpt.trim() || !content.trim()) {
      setError(
        isRTL
          ? "يرجى ملء العنوان والوصف المختصر ومحتوى المقال"
          : "Please fill in the title, short description, and article content"
      );
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("excerpt", excerpt.trim());
      formData.append("content", content);
      formData.append("tags", JSON.stringify(tags));
      formData.append(
        "authorAvatar",
        session.user.profilePicture || "/images/default-avatar.png"
      );

      if (coverImage) {
        formData.append("coverImage", coverImage);
      } else if (removeCoverImage) {
        formData.append("removeCoverImage", "true");
      }

      if (useCustomSlug && sanitizeSlug(customSlug)) {
        formData.append("slug", sanitizeSlug(customSlug));
      }

      const response = await fetch(`/api/blog/${slug}`, {
        method: "PUT",
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.message ||
            (isRTL ? "فشل تحديث المقال" : "Failed to update article")
        );
      }

      const nextSlug = data?.blog?.slug || slug;
      router.push(`/blogs/${nextSlug}`);
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const words = countWords(content);
  const readMinutes = Math.max(1, Math.ceil(words / 200));
  const previewSlug =
    useCustomSlug && sanitizeSlug(customSlug)
      ? sanitizeSlug(customSlug)
      : blog?.slug || slug;
  const BackArrow = isRTL ? FiArrowRight : FiArrowLeft;

  if (loading) {
    return (
      <div
        dir={isRTL ? "rtl" : "ltr"}
        className="min-h-screen bg-[#fafaf9] py-10 px-4"
      >
        <div className="max-w-6xl mx-auto space-y-6 animate-pulse">
          <div className="h-14 bg-white rounded-2xl border border-gray-200" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-6">
              <div className="h-52 bg-white rounded-2xl border border-gray-200" />
              <div className="h-96 bg-white rounded-2xl border border-gray-200" />
            </div>
            <div className="lg:col-span-4 space-y-6">
              <div className="h-64 bg-white rounded-2xl border border-gray-200" />
              <div className="h-44 bg-white rounded-2xl border border-gray-200" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!blog) {
    return (
      <div
        dir={isRTL ? "rtl" : "ltr"}
        className="min-h-[70vh] bg-[#fafaf9] flex items-center justify-center px-4"
      >
        <div className="bg-white border border-gray-200 rounded-2xl p-8 max-w-md w-full text-center shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
            <FiAlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">
            {isRTL ? "غير مصرح بالتعديل" : "Access Denied"}
          </h2>
          <p className="text-sm text-gray-600 mb-6">
            {isRTL
              ? "المقال غير موجود أو لا تملك صلاحية تعديله."
              : "Article not found or you do not have permission to edit it."}
          </p>
          <Link
            href="/blogs"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-colors"
          >
            <BackArrow className="w-4 h-4" />
            {isRTL ? "العودة للمدونة" : "Back to Journal"}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#fafaf9] pb-16">
      <form onSubmit={handleSubmit}>
        {/* Sticky Top Action Bar */}
        <div className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-gray-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href={`/blogs/${slug}`}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors shrink-0"
              >
                <BackArrow className="w-4 h-4" />
                <span className="hidden sm:inline">
                  {isRTL ? "العودة للمقال" : "Back to article"}
                </span>
              </Link>
              <span className="text-gray-300">/</span>
              <h1 className="text-base sm:text-lg font-bold text-gray-900 truncate">
                {isRTL ? "تعديل المقال" : "Edit Article"}
              </h1>
              <span className="hidden md:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                {blog.published !== false
                  ? isRTL
                    ? "منشور"
                    : "Published"
                  : isRTL
                  ? "مسودة"
                  : "Draft"}
              </span>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href={`/blogs/${slug}`}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 bg-white text-gray-700 text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                <FiEye className="w-4 h-4" />
                {isRTL ? "معاينة" : "View"}
              </Link>
              <button
                type="button"
                onClick={() => router.push(`/blogs/${slug}`)}
                className="px-3.5 py-2 rounded-xl border border-gray-200 bg-white text-gray-700 text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                {isRTL ? "إلغاء" : "Cancel"}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary/90 disabled:opacity-60 transition-colors shadow-xs"
              >
                {isSubmitting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    <span>{isRTL ? "جاري الحفظ..." : "Saving..."}</span>
                  </>
                ) : (
                  <>
                    <FiSave className="w-4 h-4" />
                    <span>{isRTL ? "حفظ التغييرات" : "Save Changes"}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
          {error && (
            <div className="mb-6 flex items-start gap-3 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm">
              <FiAlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  {isRTL ? "تعذر حفظ التعديلات" : "Could not save changes"}
                </p>
                <p className="text-red-700 mt-0.5">{error}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Primary Writing Column */}
            <div className="lg:col-span-8 space-y-6">
              {/* Title & Excerpt Card */}
              <section className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 space-y-5 shadow-xs">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="blog-title"
                      className="text-sm font-semibold text-gray-800"
                    >
                      {isRTL ? "عنوان المقال" : "Article Title"}{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <span className="text-xs text-gray-400">
                      {title.length} {isRTL ? "حرف" : "chars"}
                    </span>
                  </div>
                  <input
                    id="blog-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={
                      isRTL
                        ? "اكتب عنواناً واضحاً وجذاباً للمقال..."
                        : "Write a clear, engaging article title..."
                    }
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-gray-900 text-lg font-semibold placeholder:font-normal placeholder:text-gray-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition"
                    required
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="blog-excerpt"
                      className="text-sm font-semibold text-gray-800"
                    >
                      {isRTL ? "الوصف المختصر" : "Short Summary"}{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <span
                      className={`text-xs ${
                        excerpt.length > 200
                          ? "text-amber-600 font-medium"
                          : "text-gray-400"
                      }`}
                    >
                      {excerpt.length} / 240
                    </span>
                  </div>
                  <textarea
                    id="blog-excerpt"
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    maxLength={240}
                    rows={3}
                    placeholder={
                      isRTL
                        ? "ملخص سريع يظهر في بطاقة المقال ونتائج البحث..."
                        : "A short summary shown on article cards and search results..."
                    }
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-gray-800 text-sm leading-relaxed placeholder:text-gray-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 resize-none transition"
                    required
                  />
                </div>
              </section>

              {/* Content Editor Card */}
              <section className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs">
                <div className="px-5 sm:px-6 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FiFileText className="w-4 h-4 text-primary" />
                    <span className="text-sm font-semibold text-gray-800">
                      {isRTL ? "محتوى المقال" : "Article Content"}{" "}
                      <span className="text-red-500">*</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <span>
                      {words} {isRTL ? "كلمة" : "words"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <FiClock className="w-3.5 h-3.5" />
                      {readMinutes} {isRTL ? "دقيقة قراءة" : "min read"}
                    </span>
                  </div>
                </div>
                <div className="p-4 sm:p-5">
                  <SimpleEditor
                    value={content}
                    onChange={setContent}
                    height={460}
                  />
                </div>
              </section>
            </div>

            {/* Secondary Settings Sidebar */}
            <aside className="lg:col-span-4 space-y-6">
              {/* Cover Image Card */}
              <section className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                    <FiImage className="w-4 h-4 text-primary" />
                    {isRTL ? "صورة الغلاف" : "Cover Image"}
                  </h2>
                  {imagePreview && (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                      {coverImage
                        ? isRTL
                          ? "صورة جديدة"
                          : "New"
                        : isRTL
                        ? "الصورة الحالية"
                        : "Current"}
                    </span>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={handleImageChange}
                  className="hidden"
                  accept="image/*"
                />

                {imagePreview ? (
                  <div className="space-y-3">
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
                      <img
                        src={imagePreview}
                        alt={title || "Cover preview"}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-700 text-xs font-semibold hover:bg-gray-50 transition-colors"
                      >
                        <FiUploadCloud className="w-3.5 h-3.5" />
                        {isRTL ? "تغيير الصورة" : "Replace"}
                      </button>
                      {coverImage && existingImage && (
                        <button
                          type="button"
                          onClick={handleResetImage}
                          className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-600 text-xs font-medium hover:bg-gray-50 transition-colors"
                          title={
                            isRTL ? "استعادة الصورة الأصلية" : "Reset to original"
                          }
                        >
                          <FiRotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-red-200 bg-red-50 text-red-600 text-xs font-semibold hover:bg-red-100 transition-colors"
                        title={isRTL ? "إزالة الصورة" : "Remove image"}
                      >
                        <FiTrash2 className="w-3.5 h-3.5" />
                        {isRTL ? "إزالة" : "Remove"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                    }}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition-colors ${
                      isDragging
                        ? "border-primary bg-primary/5"
                        : "border-gray-200 hover:border-primary/60 bg-gray-50/70"
                    }`}
                  >
                    <FiUploadCloud className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-gray-700">
                      {isRTL
                        ? "اضغط لرفع صورة أو اسحبها هنا"
                        : "Click to upload or drag & drop"}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      PNG, JPG, WEBP —{" "}
                      {isRTL ? "بحد أقصى 5 ميجابايت" : "Max 5MB"}
                    </p>
                    {existingImage && removeCoverImage && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleResetImage();
                        }}
                        className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                      >
                        <FiRotateCcw className="w-3.5 h-3.5" />
                        {isRTL
                          ? "استعادة الصورة الأصلية"
                          : "Restore original image"}
                      </button>
                    )}
                  </div>
                )}
              </section>

              {/* Tags Card */}
              <section className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3 shadow-xs">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                    <FiTag className="w-4 h-4 text-primary" />
                    {isRTL ? "الوسوم" : "Tags"}
                  </h2>
                  <span className="text-xs text-gray-400">
                    {tags.length} / 10
                  </span>
                </div>
                <TagInput
                  tags={tags}
                  setTags={setTags}
                  placeholder={
                    isRTL
                      ? "اكتب وسماً واضغط Enter"
                      : "Type a tag and press Enter"
                  }
                  maxTags={10}
                />
                <p className="text-xs text-gray-500">
                  {isRTL
                    ? "تساعد الوسوم القراء في العثور على المقالات المشابهة."
                    : "Tags help readers discover related articles."}
                </p>
              </section>

              {/* URL Slug Card */}
              <section className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3 shadow-xs">
                <h2 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                  <FiLink2 className="w-4 h-4 text-primary" />
                  {isRTL ? "رابط المقال (Slug)" : "URL Slug"}
                </h2>

                <div
                  dir="ltr"
                  className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs font-mono text-gray-600 truncate"
                >
                  /blogs/
                  <span className="text-gray-900 font-semibold">
                    {previewSlug}
                  </span>
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={useCustomSlug}
                    onChange={(e) => setUseCustomSlug(e.target.checked)}
                    className="checkbox checkbox-sm checkbox-primary rounded"
                  />
                  <span className="text-xs font-medium text-gray-700">
                    {isRTL ? "تعديل الرابط يدوياً" : "Customize URL slug"}
                  </span>
                </label>

                {useCustomSlug && (
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      dir="ltr"
                      value={customSlug}
                      onChange={(e) => setCustomSlug(e.target.value)}
                      placeholder="custom-article-slug"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm font-mono text-gray-800 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                    />
                    {sanitizeSlug(customSlug) && (
                      <p className="text-xs text-emerald-700 flex items-center gap-1">
                        <FiCheckCircle className="w-3.5 h-3.5" />
                        {isRTL
                          ? "يُفضّل استخدام حروف إنجليزية وشرطات فقط."
                          : "Lowercase letters, numbers, and hyphens only."}
                      </p>
                    )}
                  </div>
                )}
              </section>
            </aside>
          </div>
        </div>
      </form>
    </div>
  );
}