"use client";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

function persistLang(lang) {
  if (!["en", "ar"].includes(lang)) return;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  try {
    localStorage.setItem("i18nextLng", lang);
  } catch {}
  document.cookie = `i18nextLng=${lang}; path=/; max-age=31536000; SameSite=Lax`;
}

export default function LanguageSync() {
  const { i18n } = useTranslation();

  useEffect(() => {
    const hasCookie = document.cookie.split("; ").some((c) => c.startsWith("i18nextLng="));
    if (!hasCookie) {
      const stored = localStorage.getItem("i18nextLng");
      if (stored && ["en", "ar"].includes(stored) && stored !== i18n.language) {
        i18n.changeLanguage(stored);
      }
    }
    persistLang(i18n.language || "en");

    const onChange = (lng) => persistLang(lng);
    i18n.on("languageChanged", onChange);
    return () => i18n.off("languageChanged", onChange);
  }, [i18n]);

  return null;
}