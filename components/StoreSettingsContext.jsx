"use client";

import { createContext, useContext, useState, useCallback, useEffect } from "react";
import {
  DEFAULT_STORE_SETTINGS,
  getBrandCssVarMap,
} from "../lib/storeSettingsShared";

const StoreSettingsContext = createContext({
  settings: DEFAULT_STORE_SETTINGS,
  updateSettings: () => {},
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

  return (
    <StoreSettingsContext.Provider value={{ settings, updateSettings }}>
      {children}
    </StoreSettingsContext.Provider>
  );
}

export function useStoreSettings() {
  return useContext(StoreSettingsContext);
}
