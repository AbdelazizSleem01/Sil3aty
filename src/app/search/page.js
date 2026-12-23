"use client";
import { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import axios from "axios";
import Link from "next/link";
import Image from "next/image";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";
import { Star, ShoppingCart, Search, SlidersHorizontal, X } from "lucide-react";
import { useCurrency } from "../../../components/CurrencyContext";
import { useCart } from "../../../components/CartContext";

export default function SearchResultsPage() {
  const { i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const { formatPrice, getProductPrice } = useCurrency();
  const { addToCart } = useCart();
  const searchParams = useSearchParams();
  const query = searchParams.get("query") || "";

  const [results, setResults] = useState([]);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeBrand, setActiveBrand] = useState("");
  const [activeCategory, setActiveCategory] = useState("");
  const [sortBy, setSortBy] = useState("relevance");
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const fetchResults = async () => {
      if (!query.trim()) {
        setResults([]);
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const { data } = await axios.get(`/api/search?query=${encodeURIComponent(query)}`);
        const list = data?.results || [];
        setResults(list);
        setBrands(list.map((p) => p.brand).filter((b, i, a) => b && a.findIndex((x) => x?._id === b._id) === i));
        setCategories(list.map((p) => p.category).filter((c, i, a) => c && a.findIndex((x) => x?._id === c._id) === i));
        setError("");
      } catch (err) {
        setError(err.response?.data?.error || (isRTL ? "حدث خطأ أثناء البحث" : "Search failed"));
        setResults([]);
      } finally {
        setLoading(false);
      }
    };
    fetchResults();
  }, [query, isRTL]);

  const filtered = useMemo(() => {
    let list = [...results];
    if (activeBrand) list = list.filter((p) => p.brand?._id === activeBrand);
    if (activeCategory) list = list.filter((p) => p.category?._id === activeCategory);
    if (sortBy === "price-asc") list.sort((a, b) => getProductPrice(a) - getProductPrice(b));
    if (sortBy === "price-desc") list.sort((a, b) => getProductPrice(b) - getProductPrice(a));
    if (sortBy === "rating") list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    return list;
  }, [results, activeBrand, activeCategory, sortBy, getProductPrice]);

  const handleAdd = async (product) => {
    if ((product.countInStock || 0) <= 0) {
      toast.error(isRTL ? "هذا المنتج غير متوفر حالياً" : "This product is out of stock");
      return;
    }
    try {
      await addToCart(product._id, 1, product.colors?.[0] || "", product.sizes?.[0] || "", product);
      toast.success(isRTL ? "تمت إضافة المنتج إلى السلة" : "Added to cart");
    } catch {
      toast.error(isRTL ? "تعذر إضافة المنتج إلى السلة" : "Could not add to cart");
    }
  };

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
              {isRTL ? `نتائج البحث عن: "${query}"` : `Search results for: "${query}"`}
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              {isRTL ? `تم العثور على ${filtered.length} منتج` : `Found ${filtered.length} products`}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className="btn btn-sm btn-outline gap-2"
            >
              <SlidersHorizontal className="w-4 h-4" />
              {isRTL ? "تصفية" : "Filters"}
            </button>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="select select-bordered select-sm bg-white"
            >
              <option value="relevance">{isRTL ? "الأكثر صلة" : "Relevance"}</option>
              <option value="price-asc">{isRTL ? "السعر: من الأقل للأعلى" : "Price: Low to High"}</option>
              <option value="price-desc">{isRTL ? "السعر: من الأعلى للأقل" : "Price: High to Low"}</option>
              <option value="rating">{isRTL ? "الأعلى تقييماً" : "Top Rated"}</option>
            </select>
          </div>
        </div>

        {showFilters && (
          <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 flex flex-wrap items-center gap-4">
            <select value={activeCategory} onChange={(e) => setActiveCategory(e.target.value)} className="select select-bordered select-sm">
              <option value="">{isRTL ? "كل الفئات" : "All Categories"}</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{(isRTL && c.nameAr) || c.name}</option>
              ))}
            </select>
            <select value={activeBrand} onChange={(e) => setActiveBrand(e.target.value)} className="select select-bordered select-sm">
              <option value="">{isRTL ? "كل العلامات التجارية" : "All Brands"}</option>
              {brands.map((b) => (
                <option key={b._id} value={b._id}>{b.name}</option>
              ))}
            </select>
            {(activeCategory || activeBrand) && (
              <button type="button" onClick={() => { setActiveCategory(""); setActiveBrand(""); }} className="btn btn-ghost btn-sm text-red-600 gap-1">
                <X className="w-4 h-4" />
                {isRTL ? "مسح الفلاتر" : "Clear Filters"}
              </button>
            )}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl p-4 shadow-sm animate-pulse">
                <div className="h-52 bg-gray-200 rounded-xl mb-3" />
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
                <div className="h-4 bg-gray-200 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-red-100">
            <p className="text-red-600 font-semibold">{error}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-gray-200">
            <Search className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h2 className="text-xl font-bold text-gray-800 mb-2">
              {isRTL ? "لا توجد منتجات مطابقة لبحثك" : "No matching products found"}
            </h2>
            <p className="text-gray-500 mb-6">
              {isRTL ? "جرب كلمات بحث أخرى أو تصفح كل المنتجات" : "Try different keywords or browse all products"}
            </p>
            <Link href="/product" className="btn bg-emerald-600 hover:bg-emerald-700 text-white border-0">
              {isRTL ? "تصفح جميع المنتجات" : "Browse All Products"}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filtered.map((product) => {
              const outOfStock = (product.countInStock || 0) <= 0;
              const title = (isRTL && product.nameAr) || product.name;
              const hasDiscount = product.discountPrice && product.discountPrice < product.price;
              return (
                <div key={product._id} className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col">
                  <Link href={`/product/${product._id}`} className="relative h-56 bg-gray-100 block">
                    <Image
                      src={product.images?.[0] || "/images/placeholder.png"}
                      alt={title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover"
                    />
                    {outOfStock && (
                      <span className="absolute top-3 start-3 badge badge-error text-white font-semibold">
                        {isRTL ? "نفذت الكمية" : "Out of Stock"}
                      </span>
                    )}
                  </Link>
                  <div className="p-4 flex-1 flex flex-col">
                    <Link href={`/product/${product._id}`} className="font-bold text-gray-900 hover:text-emerald-600 line-clamp-2 mb-2">
                      {title}
                    </Link>
                    <div className="flex items-center gap-1 text-amber-500 text-xs mb-2">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span className="text-gray-600">{(product.rating || 0).toFixed(1)}</span>
                    </div>
                    <div className="mt-auto pt-2 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-emerald-700">
                          {formatPrice(hasDiscount ? product.discountPrice : product.price, product, hasDiscount ? "discount" : "price")}
                        </span>
                        {hasDiscount && (
                          <span className="text-xs text-gray-400 line-through ms-2">
                            {formatPrice(product.price, product, "price")}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => handleAdd(product)}
                        className="btn btn-sm bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white border-0 gap-1"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        {isRTL ? "أضف" : "Add"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
