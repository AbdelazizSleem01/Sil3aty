"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import SearchInput from "./SearchInput";

export default function SearchBar() {
  const router = useRouter();
  const { i18n } = useTranslation();
  const isRTL = (i18n.language || "ar").startsWith("ar");
  const [query, setQuery] = useState("");

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/search?query=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <form onSubmit={handleSearch} className="w-full max-w-md">
      <SearchInput
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={
          isRTL
            ? "ابحث عن المنتجات، الفئات، العلامات التجارية..."
            : "Search products, categories, brands..."
        }
        size="md"
      />
    </form>
  );
}
