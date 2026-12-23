"use client";
import { Search, X } from "lucide-react";

export default function SearchInput({
  value = "",
  onChange,
  onClear,
  placeholder = "",
  size = "md",
  className = "",
  inputClassName = "",
  ariaLabel,
  ...rest
}) {
  const sizeClasses =
    size === "sm"
      ? "h-9 text-xs ps-9 pe-8 rounded-xl"
      : size === "lg"
      ? "h-12 text-sm ps-11 pe-10 rounded-2xl"
      : "h-10 text-sm ps-10 pe-9 rounded-xl";

  const iconClasses =
    size === "sm"
      ? "w-3.5 h-3.5 start-3"
      : size === "lg"
      ? "w-4.5 h-4.5 start-3.5"
      : "w-4 h-4 start-3";

  const handleClear = () => {
    if (onClear) {
      onClear();
    } else if (onChange) {
      onChange({ target: { value: "" } });
    }
  };

  return (
    <div className={`relative w-full ${className}`}>
      <Search
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-gray-400 ${iconClasses}`}
      />
      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        aria-label={ariaLabel || placeholder}
        className={`w-full bg-white border border-gray-200 text-gray-800 placeholder:text-gray-400 shadow-2xs hover:border-gray-300 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all ${sizeClasses} ${inputClassName}`}
        {...rest}
      />
      {value ? (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="absolute top-1/2 -translate-y-1/2 end-2.5 w-5 h-5 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      ) : null}
    </div>
  );
}