"use client";
import CustomSelect from "./CustomSelect";
import { useEffect, useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "@/lib/toast";
import {
  Package,
  Tag,
  Percent,
  Hash,
  Palette,
  Ruler,
  Star,
  Image as ImageIcon,
  FileText,
  Save,
  Plus,
  Upload,
  ChevronDown,
  ChevronUp,
  Crown,
  Sliders,
  Calendar,
  Layers,
  Trash2,
} from "lucide-react";
import SimpleEditor from "./SimpleEditor";
import PageLoader from "./PageLoader";
import { useStoreSettings } from "./StoreSettingsContext";
import { CURRENCY_MAP } from "../lib/storeSettingsShared";
import axios from "axios";

const QUICK_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const QUICK_COLORS_AR = ["أسود", "أبيض", "كحلي", "بيج", "رمادي", "أزرق", "أحمر", "أخضر"];
const QUICK_COLORS_EN = ["Black", "White", "Navy", "Beige", "Gray", "Blue", "Red", "Green"];

function slugifyName(name) {
  const ascii = String(name || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .substring(0, 50);
  if (ascii) return ascii;
  return `product-${Date.now().toString(36)}`;
}

function parseList(val) {
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  return String(val || "")
    .split(/[،,]/)
    .map((v) => v.trim())
    .filter(Boolean);
}

export default function AdminProductForm({ product, onSuccess, onCancel }) {
  const { i18n } = useTranslation();
  const isRTL = (i18n.language || "ar").startsWith("ar");
  const { settings } = useStoreSettings();
  const currencyCode = settings?.baseCurrency || "EGP";
  const curInfo = CURRENCY_MAP[currencyCode];
  const currencyLabel = isRTL ? curInfo?.symbolAr || currencyCode : curInfo?.symbolEn || currencyCode;

  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(Boolean(product?._id));
  const [images, setImages] = useState(product?.images || []);
  const [mainImage, setMainImage] = useState(product?.mainImage || null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [showAdvancedPricing, setShowAdvancedPricing] = useState(false);
  const [showSlugField, setShowSlugField] = useState(false);
  const fileInputRef = useRef(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
    setValue,
  } = useForm({
    defaultValues: product || {
      name: "",
      slug: "",
      category: "",
      images: [],
      price: "",
      priceEGP: "",
      priceSAR: "",
      priceAED: "",
      discountPrice: "",
      discountPriceEGP: "",
      discountPriceSAR: "",
      discountPriceAED: "",
      discountPercentage: "",
      discountStartDate: "",
      discountEndDate: "",
      brand: "",
      description: "",
      sizes: "",
      colors: "",
      countInStock: 10,
      isFeatured: false,
      isOnSale: false,
      banner: "",
    },
  });

  const watchPrice = watch("price");
  const watchDiscountPrice = watch("discountPrice");
  const watchDiscountPercentage = watch("discountPercentage");
  const watchSizes = watch("sizes");
  const watchColors = watch("colors");
  const watchDescription = watch("description");

  useEffect(() => {
    const price = parseFloat(watchPrice);
    const discountPrice = parseFloat(watchDiscountPrice);
    if (price > 0 && discountPrice > 0 && discountPrice < price) {
      const percentage = Math.round(((price - discountPrice) / price) * 100);
      setValue("discountPercentage", percentage);
      setValue("isOnSale", true);
    } else if (!watchDiscountPrice) {
      setValue("discountPercentage", "");
    }
  }, [watchPrice, watchDiscountPrice, setValue]);

  useEffect(() => {
    const fetchProductDetails = async () => {
      if (product && product._id) {
        try {
          setIsLoading(true);
          const response = await fetch(`/api/products/${product._id}`);
          if (!response.ok) throw new Error("Failed to fetch product details");
          const productData = await response.json();

          Object.entries(productData).forEach(([key, value]) => {
            if (key === "sizes" || key === "colors") {
              setValue(key, Array.isArray(value) ? value.join(", ") : value || "");
            } else {
              setValue(key, value ?? "");
            }
          });

          if (productData.brand && typeof productData.brand === "object") {
            setValue("brand", productData.brand._id);
          }
          if (productData.category && typeof productData.category === "object") {
            setValue("category", productData.category._id);
          }

          if (
            productData.priceEGP ||
            productData.priceSAR ||
            productData.priceAED ||
            productData.discountStartDate ||
            productData.discountEndDate
          ) {
            setShowAdvancedPricing(true);
          }

          setImages(productData.images || []);
        } catch {
          toast.error(
            isRTL ? "تعذر تحميل بيانات المنتج" : "Failed to load product details"
          );
        } finally {
          setIsLoading(false);
        }
      } else {
        setIsLoading(false);
      }
    };

    fetchProductDetails();
  }, [product, setValue, isRTL]);

  useEffect(() => {
    Promise.all([
      fetch("/api/category").then((r) => (r.ok ? r.json() : [])),
      fetch("/api/brands").then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([cats, brs]) => {
        setCategories(Array.isArray(cats) ? cats : []);
        setBrands(Array.isArray(brs) ? brs : []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (images.length > 0 && !mainImage) {
      setMainImage(images[0]);
    }
  }, [images, mainImage]);

  const toggleChip = (fieldName, currentVal, chip) => {
    const list = parseList(currentVal);
    const exists = list.some((item) => item.toLowerCase() === chip.toLowerCase());
    const next = exists
      ? list.filter((item) => item.toLowerCase() !== chip.toLowerCase())
      : [...list, chip];
    setValue(fieldName, next.join(", "));
  };

  const handleFiles = (fileList) => {
    const valid = Array.from(fileList || []).filter((f) =>
      f.type.startsWith("image/")
    );
    if (valid.length > 0) {
      setImages((prev) => [...prev, ...valid]);
    }
  };

  const handleImageChange = (e) => {
    handleFiles(e.target.files);
    e.target.value = "";
  };

  const removeImage = (index) => {
    setImages((prev) => {
      const removed = prev[index];
      const next = prev.filter((_, i) => i !== index);
      if (removed === mainImage) {
        setMainImage(next[0] || null);
      }
      return next;
    });
  };

  const clearDiscount = () => {
    setValue("discountPrice", "");
    setValue("discountPercentage", "");
    setValue("isOnSale", false);
  };

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    try {
      const url = product ? `/api/products/${product._id}` : "/api/products";
      const method = product ? "PUT" : "POST";

      const formData = new FormData();
      const finalSlug = data.slug?.trim() || slugifyName(data.name);

      formData.append("name", data.name.trim());
      formData.append("slug", finalSlug);
      formData.append("category", data.category);
      formData.append("brand", data.brand);
      formData.append("price", String(data.price || 0));
      formData.append("priceEGP", data.priceEGP ? String(data.priceEGP) : "");
      formData.append("priceSAR", data.priceSAR ? String(data.priceSAR) : "");
      formData.append("priceAED", data.priceAED ? String(data.priceAED) : "");
      formData.append("discountPriceEGP", data.discountPriceEGP ? String(data.discountPriceEGP) : "");
      formData.append("discountPriceSAR", data.discountPriceSAR ? String(data.discountPriceSAR) : "");
      formData.append("discountPriceAED", data.discountPriceAED ? String(data.discountPriceAED) : "");
      formData.append("description", data.description || "");
      formData.append("countInStock", String(data.countInStock ?? 0));
      formData.append("isFeatured", String(Boolean(data.isFeatured)));
      formData.append("isOnSale", String(Boolean(data.isOnSale)));
      formData.append("sizes", parseList(data.sizes).join(","));
      formData.append("colors", parseList(data.colors).join(","));
      formData.append("discountPrice", data.discountPrice ? String(data.discountPrice) : "");
      formData.append("discountPercentage", data.discountPercentage ? String(data.discountPercentage) : "");
      if (data.discountStartDate) formData.append("discountStartDate", data.discountStartDate);
      if (data.discountEndDate) formData.append("discountEndDate", data.discountEndDate);

      const existingImages = images.filter((img) => typeof img === "string");
      const newImages = images.filter((img) => img instanceof File);
      if (existingImages.length > 0) {
        formData.append("existingImages", JSON.stringify(existingImages));
      }
      newImages.forEach((file) => formData.append("images", file));
      if (mainImage && typeof mainImage === "string") {
        formData.append("mainImage", mainImage);
      }

      setUploadProgress(0);
      await axios({
        url,
        method,
        data: formData,
        onUploadProgress: (evt) => {
          if (evt.total) setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
        },
      });

      toast.success(
        product
          ? isRTL ? "تم تحديث المنتج بنجاح" : "Product updated successfully"
          : isRTL ? "تم إضافة المنتج بنجاح" : "Product created successfully"
      );
      onSuccess();

      if (!product) {
        reset();
        setImages([]);
        setMainImage(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          error.message ||
          (isRTL ? "فشل حفظ المنتج" : "Failed to save product")
      );
    } finally {
      setIsSubmitting(false);
      setUploadProgress(null);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-8 mb-8">
        <PageLoader
          variant="page"
          fullHeight={false}
          label={isRTL ? "جاري تحميل بيانات المنتج..." : "Loading product details..."}
        />
      </div>
    );
  }

  const inputClass =
    "w-full h-10 px-3.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition";

  const selectedSizes = parseList(watchSizes);
  const selectedColors = parseList(watchColors);
  const quickColors = isRTL ? QUICK_COLORS_AR : QUICK_COLORS_EN;
  return (
    <div
      dir={isRTL ? "rtl" : "ltr"}
      className="mb-8 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
    >
      <form onSubmit={handleSubmit(onSubmit)}>
        {/* Clean Top Action Header */}
        <div className="px-5 sm:px-6 py-4 bg-gray-50/80 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-gray-900">
                {product
                  ? isRTL ? "تعديل المنتج" : "Edit Product"
                  : isRTL ? "إضافة منتج جديد" : "Add New Product"}
              </h2>
              <p className="text-xs text-gray-500">
                {isRTL
                  ? "أدخل الاسم والسعر والصور لإضافة المنتج بسرعة، والخيارات المتقدمة اختيارية."
                  : "Enter title, price, and photos to publish quickly; advanced options are optional."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="h-9 px-3.5 rounded-xl border border-gray-200 bg-white text-gray-700 text-xs font-semibold hover:bg-gray-50 transition-colors"
              >
                {isRTL ? "إلغاء" : "Cancel"}
              </button>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary/90 disabled:opacity-60 transition-colors shadow-xs"
            >
              {isSubmitting ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>{isRTL ? "جاري الحفظ..." : "Saving..."}</span>
                </>
              ) : (
                <>
                  {product ? <Save className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  <span>
                    {product
                      ? isRTL ? "حفظ التغييرات" : "Save Changes"
                      : isRTL ? "نشر المنتج" : "Create Product"}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Upload Progress Bar */}
        {uploadProgress !== null && (
          <div className="px-6 py-2 bg-primary/5 border-b border-primary/10 flex items-center gap-3">
            <div className="flex-1 h-1.5 rounded-full bg-gray-200 overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <span className="text-xs font-bold text-primary">{uploadProgress}%</span>
          </div>
        )}

        {/* Main 2-Column Content */}
        <div className="p-5 sm:p-6 bg-[#fafaf9]/60 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Primary Column (8 cols) */}
          <div className="lg:col-span-8 space-y-5">
            {/* 1. Basic Info & Description */}
            <section className="bg-white rounded-2xl border border-gray-200/80 p-5 space-y-4">
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                <span>{isRTL ? "المعلومات الأساسية" : "Basic Information"}</span>
              </h3>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  {isRTL ? "اسم المنتج" : "Product Name"}{" "}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  {...register("name", {
                    required: isRTL ? "اسم المنتج مطلوب" : "Product name is required",
                  })}
                  placeholder={
                    isRTL
                      ? "مثال: تيشيرت قطن أوفر سايز صيفي"
                      : "e.g. Oversized Cotton Summer T-Shirt"
                  }
                  className={inputClass}
                />
                {errors.name && (
                  <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  {isRTL ? "وصف المنتج" : "Description"}
                </label>
                <SimpleEditor
                  value={watchDescription || ""}
                  onChange={(val) => setValue("description", val)}
                />
              </div>
            </section>

            {/* 2. Pricing & Stock */}
            <section className="bg-white rounded-2xl border border-gray-200/80 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <Tag className="w-4 h-4 text-primary" />
                  <span>{isRTL ? "التسعير والمخزون" : "Pricing & Inventory"}</span>
                </h3>
                {watchDiscountPercentage > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-50 text-red-600 border border-red-100">
                      {isRTL
                        ? `خصم ${watchDiscountPercentage}%`
                        : `${watchDiscountPercentage}% OFF`}
                    </span>
                    <button
                      type="button"
                      onClick={clearDiscount}
                      className="text-xs text-gray-400 hover:text-red-600"
                    >
                      {isRTL ? "إلغاء الخصم" : "Clear"}
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    {isRTL ? `السعر (${currencyLabel})` : `Price (${currencyLabel})`}{" "}
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      dir="ltr"
                      {...register("price", {
                        required: isRTL ? "السعر مطلوب" : "Price is required",
                        min: { value: 0, message: isRTL ? "السعر غير صالح" : "Invalid price" },
                      })}
                      placeholder="0.00"
                      className={`${inputClass} pe-12`}
                    />
                    <span className="absolute top-1/2 -translate-y-1/2 end-3 text-xs font-semibold text-gray-400 pointer-events-none">
                      {currencyLabel}
                    </span>
                  </div>
                  {errors.price && (
                    <p className="text-xs text-red-600 mt-1">{errors.price.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    {isRTL ? "سعر التخفيض (اختياري)" : "Sale Price (optional)"}
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      dir="ltr"
                      {...register("discountPrice")}
                      placeholder="0.00"
                      className={`${inputClass} pe-12`}
                    />
                    <span className="absolute top-1/2 -translate-y-1/2 end-3 text-xs font-semibold text-gray-400 pointer-events-none">
                      {currencyLabel}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    {isRTL ? "كمية المخزون" : "Stock Quantity"}{" "}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    dir="ltr"
                    {...register("countInStock", {
                      required: isRTL ? "المخزون مطلوب" : "Stock is required",
                      min: { value: 0, message: isRTL ? "قيمة غير صالحة" : "Invalid stock" },
                    })}
                    placeholder="10"
                    className={inputClass}
                  />
                  {errors.countInStock && (
                    <p className="text-xs text-red-600 mt-1">
                      {errors.countInStock.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Collapsible Advanced Pricing */}
              <div className="pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowAdvancedPricing((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-primary transition-colors"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>
                    {isRTL
                      ? "خيارات تسعير متقدمة (أسعار عملات مخصصة ومواعيد الخصم)"
                      : "Advanced pricing (custom currency prices & sale schedule)"}
                  </span>
                  {showAdvancedPricing ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>

                {showAdvancedPricing && (
                  <div className="mt-4 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {[
                        { code: "EGP", label: isRTL ? "جنيه مصري (EGP)" : "EGP", p: "priceEGP", d: "discountPriceEGP" },
                        { code: "SAR", label: isRTL ? "ريال سعودي (SAR)" : "SAR", p: "priceSAR", d: "discountPriceSAR" },
                        { code: "AED", label: isRTL ? "درهم إماراتي (AED)" : "AED", p: "priceAED", d: "discountPriceAED" },
                      ].map((cur) => (
                        <div key={cur.code} className="p-3 rounded-xl bg-gray-50 border border-gray-200/70 space-y-2">
                          <p className="text-xs font-bold text-gray-700">{cur.label}</p>
                          <input
                            type="number"
                            step="0.01"
                            dir="ltr"
                            {...register(cur.p)}
                            placeholder={isRTL ? "السعر الأصلي" : "Regular price"}
                            className="w-full h-9 px-2.5 rounded-lg border border-gray-200 bg-white text-xs"
                          />
                          <input
                            type="number"
                            step="0.01"
                            dir="ltr"
                            {...register(cur.d)}
                            placeholder={isRTL ? "سعر الخصم" : "Sale price"}
                            className="w-full h-9 px-2.5 rounded-lg border border-gray-200 bg-white text-xs"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-gray-400" />
                          {isRTL ? "تاريخ بدء الخصم" : "Sale Start Date"}
                        </label>
                        <input type="datetime-local" dir="ltr" {...register("discountStartDate")} className={inputClass} />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-gray-400" />
                          {isRTL ? "تاريخ انتهاء الخصم" : "Sale End Date"}
                        </label>
                        <input type="datetime-local" dir="ltr" {...register("discountEndDate")} className={inputClass} />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* 3. Sizes & Colors with Quick-Pick Chips */}
            <section className="bg-white rounded-2xl border border-gray-200/80 p-5 space-y-4">
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-primary" />
                <span>{isRTL ? "المقاسات والألوان" : "Sizes & Colors"}</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                    <Ruler className="w-3.5 h-3.5 text-gray-400" />
                    {isRTL ? "المقاسات المتاحة" : "Available Sizes"}
                  </label>
                  <input
                    type="text"
                    {...register("sizes")}
                    placeholder={isRTL ? "مثال: S, M, L, XL" : "e.g. S, M, L, XL"}
                    className={inputClass}
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_SIZES.map((sz) => {
                      const active = selectedSizes.some((s) => s.toLowerCase() === sz.toLowerCase());
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => toggleChip("sizes", watchSizes, sz)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                            active
                              ? "bg-primary text-white border-primary"
                              : "bg-gray-50 text-gray-600 border-gray-200 hover:border-primary/50"
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-gray-400" />
                    {isRTL ? "الألوان المتاحة" : "Available Colors"}
                  </label>
                  <input
                    type="text"
                    {...register("colors")}
                    placeholder={isRTL ? "مثال: أسود، أبيض، كحلي" : "e.g. Black, White, Navy"}
                    className={inputClass}
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {quickColors.map((clr) => {
                      const active = selectedColors.some((c) => c.toLowerCase() === clr.toLowerCase());
                      return (
                        <button
                          key={clr}
                          type="button"
                          onClick={() => toggleChip("colors", watchColors, clr)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                            active
                              ? "bg-primary text-white border-primary"
                              : "bg-gray-50 text-gray-600 border-gray-200 hover:border-primary/50"
                          }`}
                        >
                          {clr}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Sidebar Column (4 cols) */}
          <aside className="lg:col-span-4 space-y-5">
            {/* Images Card */}
            <section className="bg-white rounded-2xl border border-gray-200/80 p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-primary" />
                  <span>{isRTL ? "صور المنتج" : "Product Images"}</span>
                </h3>
                <span className="text-xs text-gray-400">{images.length}</span>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />

              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleFiles(e.dataTransfer.files);
                }}
                className={`rounded-xl border-2 border-dashed p-5 text-center cursor-pointer transition-colors ${
                  isDragging
                    ? "border-primary bg-primary/5"
                    : "border-gray-200 hover:border-primary/60 bg-gray-50/70"
                }`}
              >
                <Upload className="w-6 h-6 text-gray-400 mx-auto mb-1.5" />
                <p className="text-xs font-semibold text-gray-700">
                  {isRTL ? "اضغط لاختيار الصور أو اسحبها هنا" : "Click or drag images here"}
                </p>
                <p className="text-[11px] text-gray-400 mt-0.5">PNG, JPG, WEBP</p>
              </div>

              {images.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {images.map((img, index) => {
                    const src = typeof img === "string" ? img : URL.createObjectURL(img);
                    const isMain = img === mainImage || (!mainImage && index === 0);
                    return (
                      <div
                        key={index}
                        className={`relative aspect-square rounded-xl overflow-hidden border-2 group ${
                          isMain ? "border-primary" : "border-gray-200"
                        }`}
                      >
                        <img src={src} alt={`Product ${index + 1}`} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setMainImage(img)}
                            title={isRTL ? "تعيين كصورة رئيسية" : "Set as main"}
                            className="p-1.5 rounded-lg bg-white/90 text-amber-500 hover:bg-white"
                          >
                            <Crown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            title={isRTL ? "حذف" : "Remove"}
                            className="p-1.5 rounded-lg bg-white/90 text-red-600 hover:bg-white"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {isMain && (
                          <span className="absolute bottom-1 inset-x-1 text-center text-[9px] font-bold bg-primary text-white rounded px-1 py-0.5 truncate">
                            {isRTL ? "رئيسية" : "Main"}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Organization & Status Card */}
            <section className="bg-white rounded-2xl border border-gray-200/80 p-5 space-y-4">
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <Tag className="w-4 h-4 text-primary" />
                <span>{isRTL ? "التصنيف والحالة" : "Organization & Status"}</span>
              </h3>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  {isRTL ? "الفئة" : "Category"} <span className="text-red-500">*</span>
                </label>
                <input type="hidden" {...register("category", { required: isRTL ? "اختر الفئة" : "Select a category" })} />
                <CustomSelect
                  value={watch("category") || ""}
                  onChange={(val) => setValue("category", val, { shouldValidate: true })}
                  placeholder={isRTL ? "اختر الفئة" : "Select category"}
                  searchPlaceholder={isRTL ? "ابحث في الفئات..." : "Search categories..."}
                  options={categories.map((cat) => ({ value: cat._id, label: cat.name }))}
                  size="sm"
                  buttonClassName="h-10 text-sm"
                />
                {errors.category && <p className="text-xs text-red-600 mt-1">{errors.category.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  {isRTL ? "العلامة التجارية" : "Brand"} <span className="text-red-500">*</span>
                </label>
                <input type="hidden" {...register("brand", { required: isRTL ? "اختر العلامة التجارية" : "Select a brand" })} />
                <CustomSelect
                  value={watch("brand") || ""}
                  onChange={(val) => setValue("brand", val, { shouldValidate: true })}
                  placeholder={isRTL ? "اختر العلامة التجارية" : "Select brand"}
                  searchPlaceholder={isRTL ? "ابحث في العلامات..." : "Search brands..."}
                  options={brands.map((brand) => ({ value: brand._id, label: brand.name }))}
                  size="sm"
                  buttonClassName="h-10 text-sm"
                />
                {errors.brand && <p className="text-xs text-red-600 mt-1">{errors.brand.message}</p>}
              </div>

              {/* Status Toggles */}
              <div className="space-y-2 pt-2 border-t border-gray-100">
                <label className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 cursor-pointer hover:bg-gray-100/80 transition-colors">
                  <span className="text-xs font-semibold text-gray-700 flex items-center gap-2">
                    <Star className="w-4 h-4 text-amber-500" />
                    {isRTL ? "منتج مميز" : "Featured Product"}
                  </span>
                  <input type="checkbox" {...register("isFeatured")} className="toggle toggle-sm toggle-primary" />
                </label>

                <label className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 cursor-pointer hover:bg-gray-100/80 transition-colors">
                  <span className="text-xs font-semibold text-gray-700 flex items-center gap-2">
                    <Percent className="w-4 h-4 text-red-500" />
                    {isRTL ? "في التخفيض" : "On Sale"}
                  </span>
                  <input type="checkbox" {...register("isOnSale")} className="toggle toggle-sm toggle-primary" />
                </label>
              </div>

              {/* Collapsible Slug */}
              <div className="pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowSlugField((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-primary transition-colors"
                >
                  <Hash className="w-3.5 h-3.5" />
                  <span>{isRTL ? "رابط مخصص (Slug - اختياري)" : "Custom URL Slug (optional)"}</span>
                </button>
                {showSlugField && (
                  <input
                    type="text"
                    dir="ltr"
                    {...register("slug")}
                    placeholder="product-url-slug"
                    className={`${inputClass} mt-2 font-mono text-xs`}
                  />
                )}
              </div>
            </section>
          </aside>
        </div>

        {/* Bottom Submit Footer */}
        <div className="px-5 sm:px-6 py-4 bg-white border-t border-gray-200 flex items-center justify-end gap-2.5">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="h-10 px-4 rounded-xl border border-gray-200 bg-white text-gray-700 text-sm font-semibold hover:bg-gray-50 transition-colors"
            >
              {isRTL ? "إلغاء" : "Cancel"}
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 h-10 px-6 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary/90 disabled:opacity-60 transition-colors shadow-xs"
          >
            {isSubmitting ? (
              <>
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                <span>{isRTL ? "جاري الحفظ..." : "Saving..."}</span>
              </>
            ) : (
              <>
                {product ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                <span>
                  {product
                    ? isRTL ? "حفظ التغييرات" : "Save Changes"
                    : isRTL ? "إنشاء المنتج" : "Create Product"}
                </span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}