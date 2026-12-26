"use client";
import { useState, useRef, useEffect, useMemo } from "react";
import { ChevronDown, Search, Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function CustomSelect({
  value = "",
  onChange,
  options = [],
  placeholder = "",
  searchPlaceholder = "",
  searchable = true,
  size = "md",
  disabled = false,
  className = "",
  buttonClassName = "",
  dir,
}) {
  const { i18n } = useTranslation();
  const isRTL = dir ? dir === "rtl" : (i18n.language || "ar").startsWith("ar");

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  const normalizedOptions = useMemo(
    () =>
      (options || []).map((opt) =>
        typeof opt === "string" || typeof opt === "number"
          ? { value: String(opt), label: String(opt) }
          : { value: String(opt.value ?? ""), label: String(opt.label ?? opt.value ?? "") }
      ),
    [options]
  );

  const selectedOption = normalizedOptions.find(
    (opt) => opt.value === String(value ?? "")
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return normalizedOptions;
    return normalizedOptions.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) || opt.value.toLowerCase().includes(q)
    );
  }, [normalizedOptions, query]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  useEffect(() => {
    if (open && searchable) {
      setTimeout(() => searchInputRef.current?.focus(), 20);
    } else if (!open) {
      setQuery("");
    }
  }, [open, searchable]);

  const handleSelect = (optValue) => {
    if (onChange) onChange(optValue);
    setOpen(false);
  };

  const heightClass = size === "sm" ? "h-9 text-xs px-3" : "h-11 text-sm px-3.5";

  return (
    <div
      ref={containerRef}
      dir={isRTL ? "rtl" : "ltr"}
      className={`relative w-full ${className}`}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full flex items-center justify-between gap-2 rounded-xl border bg-white text-start shadow-2xs transition-all disabled:opacity-60 disabled:cursor-not-allowed ${heightClass} ${
          open
            ? "border-primary ring-2 ring-primary/15"
            : "border-gray-200 hover:border-gray-300"
        } ${buttonClassName}`}
      >
        <span
          className={`truncate ${
            selectedOption ? "text-gray-900 font-medium" : "text-gray-400"
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-gray-400 shrink-0 transition-transform duration-200 ${
            open ? "rotate-180 text-primary" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute start-0 end-0 top-full mt-1.5 z-50 min-w-[180px] rounded-2xl bg-white/95 backdrop-blur-xl border border-gray-200/90 shadow-[0_16px_40px_-10px_rgba(15,23,42,0.2)] overflow-hidden toast-glass-in">
          {searchable && (
            <div className="p-2 border-b border-gray-100 bg-gray-50/70">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    searchPlaceholder || (isRTL ? "ابحث..." : "Search...")
                  }
                  className="w-full h-8 ps-8 pe-7 rounded-lg border border-gray-200 bg-white text-xs text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-primary"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="absolute top-1/2 -translate-y-1/2 end-2 text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          )}

          <ul
            role="listbox"
            className="max-h-52 overflow-y-auto py-1.5 px-1.5 space-y-0.5 admin-sidebar-scroll"
          >
            {filteredOptions.length === 0 ? (
              <li className="py-4 px-3 text-center text-xs text-gray-400">
                {isRTL ? "لا توجد نتائج مطابقة" : "No matching options"}
              </li>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === String(value ?? "");
                return (
                  <li key={opt.value}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelect(opt.value)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm text-start transition-colors ${
                        isSelected
                          ? "bg-primary/10 text-primary font-semibold"
                          : "text-gray-700 hover:bg-gray-100/80"
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected && (
                        <Check className="w-4 h-4 text-primary shrink-0" />
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}