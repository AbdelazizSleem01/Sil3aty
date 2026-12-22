"use client";

import { useRef } from "react";
import i18n from "../i18n";

export default function I18nProvider({ children, initialLang = "en" }) {
  const initialized = useRef(false);

  if (!initialized.current) {
    initialized.current = true;
    if (initialLang && i18n.language !== initialLang) {
      i18n.changeLanguage(initialLang);
    }
  }

  return children;
}