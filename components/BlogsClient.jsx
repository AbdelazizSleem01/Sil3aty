"use client";
import SearchInput from "./SearchInput";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { useTranslation } from "react-i18next";
import {
  Search,
  Calendar,
  Clock,
  ArrowRight,
  Plus,
  BookOpen,
  X,
} from "lucide-react";
import { useStoreSettings } from "./StoreSettingsContext";

export default function BlogsPage() {
  const { data: session } = useSession();
  const { i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const { settings } = useStoreSettings();
  const storeName = isRTL ? settings.storeNameAr : settings.storeNameEn;

  const [blogs, setBlogs] = useState(Array.isArray(initialBlogs) ? initialBlogs : []);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(!Array.isArray(initialBlogs));
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  useEffect(() => {
    document.title = isRTL ? `المدونة | ${storeName}` : `Journal | ${storeName}`;
  }, [isRTL, storeName]);

  useEffect(() => {
    if (Array.isArray(initialBlogs)) return;
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const [blogsRes, catsRes] = await Promise.all([
          fetch("/api/blog"),
          fetch("/api/category"),
        ]);
        const blogsData = blogsRes.ok ? await blogsRes.json() : [];
        const catsData = catsRes.ok ? await catsRes.json() : [];
        if (active) {
          const list = Array.isArray(blogsData) ? blogsData : blogsData.blogs || [];
          setBlogs(list);
          setCategories(Array.isArray(catsData) ? catsData : []);
        }
      } catch {
        if (active) setBlogs([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const filteredBlogs = useMemo(() => {
    let list = [...blogs];
    const q = searchTerm.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (b) =>
          (b.title || "").toLowerCase().includes(q) ||
          (b.excerpt || "").toLowerCase().includes(q) ||
          (b.tags || []).some((tag) => String(tag).toLowerCase().includes(q))
      );
    }
    if (selectedCategory !== "all") {
      list = list.filter((b) =>
        (b.categories || []).some(
          (c) => String(c?._id || c) === String(selectedCategory)
        )
      );
    }
    list.sort((a, b) => {
      const da = new Date(a.publishedAt || a.createdAt || 0).getTime();
      const db = new Date(b.publishedAt || b.createdAt || 0).getTime();
      return sortBy === "oldest" ? da - db : db - da;
    });
    return list;
  }, [blogs, searchTerm, selectedCategory, sortBy]);

  const estimateReadMin = (content = "") => {
    const words = String(content).replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 180));
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleDateString(isRTL ? "ar-EG" : "en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const leadPost = !searchTerm && selectedCategory === "all" && filteredBlogs.length > 0 ? filteredBlogs[0] : null;
  const gridPosts = leadPost ? filteredBlogs.slice(1) : filteredBlogs;

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#fafaf9]">
      {/* Editorial Header */}
      <section className="bg-white border-b border-gray-200/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wider uppercase text-emerald-700">
                <span className="w-6 h-[2px] bg-emerald-600 rounded-full" />
                <span>{isRTL ? `مدونة ${storeName}` : `${storeName} JOURNAL`}</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900">
                {isRTL ? "أدلة التسوق ونصائح الأناقة" : "Style Guides & Care Tips"}
              </h1>
              <p className="text-sm sm:text-base text-gray-500">
                {isRTL
                  ? "مقالات عملية حول اختيار المقاسات، العناية بالملابس القطنية، وتنسيق إطلالاتك اليومية."
                  : "Practical articles on sizing, garment care, and effortless everyday styling."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <SearchInput
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onClear={() => setSearchTerm("")}
                placeholder={isRTL ? "ابحث في المقالات..." : "Search articles..."}
                className="flex-1 md:w-72"
                inputClassName="h-11"
              />

              {session?.user?.isAdmin && (
                <Link
                  href="/blogs/create"
                  className="inline-flex items-center gap-1.5 h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shrink-0 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isRTL ? "مقال جديد" : "New Post"}</span>
                </Link>
              )}
            </div>
          </div>

          {/* Filter Pills & Sort */}
          <div className="mt-6 pt-5 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  selectedCategory === "all"
                    ? "bg-emerald-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {isRTL ? `الكل (${blogs.length})` : `All (${blogs.length})`}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => setSelectedCategory(cat._id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    selectedCategory === cat._id
                      ? "bg-emerald-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {(isRTL && cat.nameAr) || cat.name}
                </button>
              ))}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label={isRTL ? "ترتيب" : "Sort"}
              className="h-9 px-3 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-gray-700 focus:outline-none focus:border-emerald-500"
            >
              <option value="newest">{isRTL ? "الأحدث أولاً" : "Newest first"}</option>
              <option value="oldest">{isRTL ? "الأقدم أولاً" : "Oldest first"}</option>
            </select>
          </div>
        </div>
      </section>

      {/* Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-200/70 overflow-hidden animate-pulse">
                <div className="aspect-[16/10] bg-gray-200" />
                <div className="p-5 space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-1/3" />
                  <div className="h-5 bg-gray-200 rounded w-5/6" />
                  <div className="h-3 bg-gray-200 rounded w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredBlogs.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-200/80 p-12 text-center max-w-lg mx-auto">
            <BookOpen className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-gray-900 mb-1">
              {isRTL ? "لا توجد مقالات مطابقة" : "No matching articles"}
            </h2>
            <p className="text-sm text-gray-500 mb-5">
              {isRTL ? "جرب البحث بكلمة أخرى أو اختر فئة مختلفة." : "Try another keyword or clear your filter."}
            </p>
            {(searchTerm || selectedCategory !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setSelectedCategory("all");
                }}
                className="btn btn-sm bg-emerald-600 hover:bg-emerald-700 text-white border-0 rounded-xl"
              >
                {isRTL ? "عرض كل المقالات" : "Show All Articles"}
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            {/* Lead Featured Article */}
            {leadPost && (
              <Link
                href={`/blogs/${leadPost.slug}`}
                className="group grid lg:grid-cols-12 bg-white rounded-3xl border border-gray-200/80 hover:border-emerald-300 overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300"
              >
                <div className="lg:col-span-6 relative aspect-[16/10] lg:aspect-auto lg:min-h-[320px] bg-gray-100 overflow-hidden">
                  <Image
                    src={leadPost.coverImage || "/images/placeholder.png"}
                    alt={leadPost.title}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-center space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {leadPost.tags?.[0] && (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold">
                        {leadPost.tags[0]}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-gray-500">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDate(leadPost.publishedAt || leadPost.createdAt)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-gray-500">
                      <Clock className="w-3.5 h-3.5" />
                      {estimateReadMin(leadPost.content)} {isRTL ? "دقائق قراءة" : "min read"}
                    </span>
                  </div>

                  <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-gray-900 group-hover:text-emerald-600 transition-colors leading-snug">
                    {leadPost.title}
                  </h2>

                  <p className="text-sm sm:text-base text-gray-600 leading-relaxed line-clamp-3">
                    {leadPost.excerpt}
                  </p>

                  <div className="pt-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-600">
                      <span>{isRTL ? "اقرأ المقال كاملاً" : "Read Full Article"}</span>
                      <ArrowRight
                        className={`w-4 h-4 transition-transform ${
                          isRTL ? "rotate-180 group-hover:-translate-x-1" : "group-hover:translate-x-1"
                        }`}
                      />
                    </span>
                  </div>
                </div>
              </Link>
            )}

            {/* Articles Grid */}
            {gridPosts.length > 0 && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {gridPosts.map((post) => (
                  <Link
                    key={post._id}
                    href={`/blogs/${post.slug}`}
                    className="group bg-white rounded-2xl border border-gray-200/80 hover:border-emerald-300 overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col"
                  >
                    <div className="relative aspect-[16/10] bg-gray-100 overflow-hidden">
                      <Image
                        src={post.coverImage || "/images/placeholder.png"}
                        alt={post.title}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col space-y-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                        {post.tags?.[0] && (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
                            {post.tags[0]}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {estimateReadMin(post.content)} {isRTL ? "دقائق" : "min"}
                        </span>
                      </div>

                      <h3 className="text-base sm:text-lg font-bold text-gray-900 group-hover:text-emerald-600 transition-colors line-clamp-2 leading-snug">
                        {post.title}
                      </h3>

                      <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed flex-1">
                        {post.excerpt}
                      </p>

                      <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                        <span className="text-gray-400">
                          {formatDate(post.publishedAt || post.createdAt)}
                        </span>
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-600">
                          <span>{isRTL ? "اقرأ المزيد" : "Read more"}</span>
                          <ArrowRight className={`w-3.5 h-3.5 ${isRTL ? "rotate-180" : ""}`} />
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
