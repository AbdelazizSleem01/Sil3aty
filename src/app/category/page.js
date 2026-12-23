"use client";
import { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";
import { FaBox, FaArrowRight, FaFolderOpen, FaLayerGroup } from "react-icons/fa";
import useSWR from "swr";

export default function CategoriesPage() {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";

  const { data: categoriesData, error: categoriesError } = useSWR("/api/category");
  const categories = Array.isArray(categoriesData) ? categoriesData : [];
  const loading = !categoriesData && !categoriesError;

  useEffect(() => {
    if (categoriesError) {
      toast.error(isRTL ? "تعذر تحميل الفئات" : `Error: ${categoriesError.message}`);
    }
  }, [categoriesError, isRTL]);

  return (
    <section dir={isRTL ? "rtl" : "ltr"} className="bg-white py-14 sm:py-16">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10 sm:mb-12">
          <div className="inline-flex items-center justify-center gap-2.5 mb-3">
            <FaLayerGroup className="text-2xl sm:text-3xl text-emerald-600" />
            <h2 className="text-2xl sm:text-4xl font-extrabold text-gray-900">
              {t("exploreCollections")}
            </h2>
          </div>
          <p className="text-sm sm:text-base text-gray-500 max-w-xl mx-auto">
            {t("discoverCuratedCategories")}
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="rounded-2xl border border-gray-100 bg-gray-50 overflow-hidden animate-pulse">
                <div className="aspect-[4/3] bg-gray-200" />
                <div className="p-4 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-2/3 mx-auto" />
                  <div className="h-3 bg-gray-200 rounded w-1/3 mx-auto" />
                </div>
              </div>
            ))}
          </div>
        ) : categories.length > 0 ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {categories.map((category) => {
              const title = (isRTL && category.nameAr) || category.name;
              return (
                <Link
                  key={category._id}
                  href={`/product?category=${category.slug}`}
                  className="group bg-white rounded-2xl border border-gray-200/80 hover:border-emerald-300 shadow-xs hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-[4/3] w-full bg-gray-100 overflow-hidden">
                    {category.image ? (
                      <Image
                        loading="lazy"
                        src={category.image}
                        alt={title}
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-300">
                        <FaBox className="w-10 h-10" />
                      </div>
                    )}
                  </div>

                  <div className="p-3.5 sm:p-4 text-center flex-1 flex flex-col justify-between gap-2">
                    <h3 className="text-sm sm:text-base font-bold text-gray-900 group-hover:text-emerald-600 transition-colors">
                      {title}
                    </h3>
                    <span className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-600">
                      <span>{t("viewCollection")}</span>
                      <FaArrowRight
                        className={`text-[10px] transition-transform duration-300 ${
                          isRTL
                            ? "rotate-180 group-hover:-translate-x-1"
                            : "group-hover:translate-x-1"
                        }`}
                      />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12 text-gray-500">
            <FaFolderOpen className="text-4xl text-gray-300 mx-auto mb-3" />
            <p className="text-sm">{t("noCategoriesAvailable")}</p>
          </div>
        )}
      </div>
    </section>
  );
}
