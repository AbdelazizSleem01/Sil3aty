"use client";

import { createContext, useContext, useState, useCallback, useEffect } from "react";
import {
  DEFAULT_STORE_SETTINGS,
  getBrandCssVarMap,
} from "../lib/storeSettingsShared";

const StoreSettingsContext = createContext({
  settings: DEFAULT_STORE_SETTINGS,
  updateSettings: () => {},
  refreshSettings: async () => {},
});

function applyBrandVariablesToDom(hex) {
  if (typeof document === "undefined") return;
  const vars = getBrandCssVarMap(hex);
  const root = document.documentElement;
  const body = document.body;
  for (const [k, v] of Object.entries(vars)) {
    root.style.setProperty(k, v);
    if (body) body.style.setProperty(k, v);
  }
}

export function StoreSettingsProvider({ children, initialSettings }) {
  const [settings, setSettings] = useState(
    initialSettings || DEFAULT_STORE_SETTINGS
  );

  useEffect(() => {
    if (initialSettings) setSettings(initialSettings);
  }, [initialSettings]);

  const updateSettings = useCallback((next) => {
    setSettings(next);
    if (next?.primaryColor) {
      applyBrandVariablesToDom(next.primaryColor);
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data?.settings) {
          setSettings(data.settings);
          if (data.settings.primaryColor) applyBrandVariablesToDom(data.settings.primaryColor);
        }
      }
    } catch {}
  }, []);

  return (
    <StoreSettingsContext.Provider value={{ settings, updateSettings, refreshSettings }}>
      {children}
    </StoreSettingsContext.Provider>
  );
}

export function useStoreSettings() {
  return useContext(StoreSettingsContext);
}
