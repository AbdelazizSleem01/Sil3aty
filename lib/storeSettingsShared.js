export const POPULAR_CURRENCIES = [
  { code: "EGP", nameAr: "جنيه مصري", nameEn: "Egyptian Pound", symbolAr: "ج.م", symbolEn: "EGP" },
  { code: "SAR", nameAr: "ريال سعودي", nameEn: "Saudi Riyal", symbolAr: "ر.س", symbolEn: "SAR" },
  { code: "AED", nameAr: "درهم إماراتي", nameEn: "UAE Dirham", symbolAr: "د.إ", symbolEn: "AED" },
  { code: "KWD", nameAr: "دينار كويتي", nameEn: "Kuwaiti Dinar", symbolAr: "د.ك", symbolEn: "KWD" },
  { code: "QAR", nameAr: "ريال قطري", nameEn: "Qatari Riyal", symbolAr: "ر.ق", symbolEn: "QAR" },
  { code: "BHD", nameAr: "دينار بحريني", nameEn: "Bahraini Dinar", symbolAr: "د.ب", symbolEn: "BHD" },
  { code: "OMR", nameAr: "ريال عماني", nameEn: "Omani Rial", symbolAr: "ر.ع", symbolEn: "OMR" },
  { code: "JOD", nameAr: "دينار أردني", nameEn: "Jordanian Dinar", symbolAr: "د.أ", symbolEn: "JOD" },
  { code: "USD", nameAr: "دولار أمريكي", nameEn: "US Dollar", symbolAr: "$", symbolEn: "$" },
  { code: "EUR", nameAr: "يورو", nameEn: "Euro", symbolAr: "€", symbolEn: "€" },
  { code: "GBP", nameAr: "جنيه إسترليني", nameEn: "British Pound", symbolAr: "£", symbolEn: "£" },
];

export const CURRENCY_MAP = Object.fromEntries(POPULAR_CURRENCIES.map((c) => [c.code, c]));
export const VALID_CURRENCIES = POPULAR_CURRENCIES.map((c) => c.code);
export const VALID_LANGUAGES = ["ar", "en"];

export const DEFAULT_STORE_SETTINGS = {
  storeNameAr: "سلعتى",
  storeNameEn: "Sil3aty",
  logoUrl: "/images/logo2.png",
  primaryColor: "#16a34a",
  baseCurrency: "EGP",
  defaultLanguage: "ar",
  whatsappNumber: "201012105407",
  phoneNumber: "+20 1012105407",
  shippingFee: 0,
  freeShippingThreshold: 0,
  codEnabled: true,
};

export const COLOR_PRESETS = [
  { nameAr: "أخضر سلعتى", nameEn: "Sil3aty Green", hex: "#16a34a" },
  { nameAr: "أزرق ملكي", nameEn: "Royal Blue", hex: "#2563eb" },
  { nameAr: "بنفسجي عصري", nameEn: "Modern Purple", hex: "#7c3aed" },
  { nameAr: "عنابي فاخر", nameEn: "Burgundy", hex: "#be123c" },
  { nameAr: "كحلي كلاسيك", nameEn: "Classic Navy", hex: "#1e3a8a" },
  { nameAr: "برتقالي دافئ", nameEn: "Warm Amber", hex: "#c2410c" },
];

export function isValidHexColor(hex) {
  return typeof hex === "string" && /^#[0-9a-fA-F]{6}$/.test(hex.trim());
}

function hexToRgb(hex) {
  const clean = (isValidHexColor(hex) ? hex : DEFAULT_STORE_SETTINGS.primaryColor).slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return "#" + [clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, "0")).join("");
}

function mixColor(hex, targetRgb, weight) {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex(
    r * (1 - weight) + targetRgb.r * weight,
    g * (1 - weight) + targetRgb.g * weight,
    b * (1 - weight) + targetRgb.b * weight
  );
}

export function getContrastRatioWithWhite(hex) {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const lum = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return Number((1.05 / (lum + 0.05)).toFixed(2));
}

export function computeBrandPalette(hex) {
  const primary = isValidHexColor(hex) ? hex.toLowerCase() : DEFAULT_STORE_SETTINGS.primaryColor;
  const black = { r: 0, g: 0, b: 0 };
  const white = { r: 255, g: 255, b: 255 };
  return {
    primary,
    50: mixColor(primary, white, 0.94),
    100: mixColor(primary, white, 0.85),
    200: mixColor(primary, white, 0.7),
    300: mixColor(primary, white, 0.5),
    400: mixColor(primary, white, 0.28),
    500: mixColor(primary, white, 0.12),
    600: primary,
    700: mixColor(primary, black, 0.15),
    800: mixColor(primary, black, 0.3),
    900: mixColor(primary, black, 0.45),
    950: mixColor(primary, black, 0.6),
    hover: mixColor(primary, black, 0.15),
    dark: mixColor(primary, black, 0.3),
    light: mixColor(primary, white, 0.12),
    soft: mixColor(primary, white, 0.94),
    contrastWithWhite: getContrastRatioWithWhite(primary),
  };
}

export function getBrandCssVarMap(hex) {
  const p = computeBrandPalette(hex);
  const shades = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
  const map = {
    "--brand-primary": p.primary,
    "--brand-hover": p.hover,
    "--brand-dark": p.dark,
    "--brand-light": p.light,
    "--brand-soft": p.soft,
    "--color-primary": p.primary,
    "--color-secondary": p.hover,
    "--color-accent": p[500],
    "--color-success": p.primary,
  };
  for (const s of shades) {
    map[`--color-primary-${s}`] = p[s];
    map[`--color-emerald-${s}`] = p[s];
    map[`--color-green-${s}`] = p[s];
    map[`--color-teal-${s}`] = p[s];
  }
  return map;
}

export function buildBrandCssVariables(hex) {
  const entries = Object.entries(getBrandCssVarMap(hex))
    .map(([k, v]) => `  ${k}: ${v};`)
    .join("\n");
  return `:root, [data-theme="Sil3aty"] {\n${entries}\n}`;
}

export function normalizeWhatsAppDigits(input) {
  if (!input) return "";
  let digits = String(input).replace(/[^\d]/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (/^01[0125]\d{8}$/.test(digits)) {
    digits = "20" + digits.slice(1);
  }
  return digits;
}

export function isValidPhoneInput(input) {
  const digits = normalizeWhatsAppDigits(input);
  return /^201[0125]\d{8}$/.test(digits) || /^\d{10,15}$/.test(digits);
}

export function calculateShippingFee(subtotalInBase, settings) {
  const fee = Math.max(0, Number(settings?.shippingFee) || 0);
  if (fee <= 0) return 0;
  const threshold = Math.max(0, Number(settings?.freeShippingThreshold) || 0);
  if (threshold > 0 && Number(subtotalInBase) >= threshold) return 0;
  return fee;
}

export function validateStoreSettings(body) {
  if (!body || typeof body !== "object") {
    return { valid: false, error: "بيانات الإعدادات غير صالحة" };
  }

  const storeNameAr = String(body.storeNameAr ?? "").trim();
  const storeNameEn = String(body.storeNameEn ?? "").trim();
  if (!storeNameAr || storeNameAr.length < 2 || storeNameAr.length > 60) {
    return { valid: false, error: "اسم المتجر بالعربية مطلوب (من 2 إلى 60 حرفاً)" };
  }
  if (!storeNameEn || storeNameEn.length < 2 || storeNameEn.length > 60) {
    return { valid: false, error: "اسم المتجر بالإنجليزية مطلوب (من 2 إلى 60 حرفاً)" };
  }

  const logoUrl = String(body.logoUrl ?? "").trim();
  if (
    logoUrl &&
    !logoUrl.startsWith("/images/") &&
    !logoUrl.startsWith("https://res.cloudinary.com/")
  ) {
    return { valid: false, error: "رابط الشعار غير صالح. يرجى رفع الشعار عبر زر الرفع." };
  }

  const primaryColor = String(body.primaryColor ?? "").trim();
  if (!isValidHexColor(primaryColor)) {
    return { valid: false, error: "كود اللون الرئيسي غير صالح (يجب أن يكون بصيغة مثل #16a34a)" };
  }

  const baseCurrency = String(body.baseCurrency ?? "").trim().toUpperCase();
  if (!VALID_CURRENCIES.includes(baseCurrency)) {
    return { valid: false, error: "العملة الأساسية المختارة غير مدعومة" };
  }

  const defaultLanguage = String(body.defaultLanguage ?? "").trim().toLowerCase();
  if (!VALID_LANGUAGES.includes(defaultLanguage)) {
    return { valid: false, error: "اللغة الافتراضية يجب أن تكون العربية أو الإنجليزية" };
  }

  const phoneNumber = String(body.phoneNumber ?? "").trim();
  if (!phoneNumber || !isValidPhoneInput(phoneNumber)) {
    return {
      valid: false,
      error: "رقم الهاتف غير صالح. أدخل رقماً مصرياً (مثل 01012105407) أو دولياً صحيحاً",
    };
  }

  const whatsappDigits = normalizeWhatsAppDigits(body.whatsappNumber);
  if (!whatsappDigits || !isValidPhoneInput(whatsappDigits)) {
    return {
      valid: false,
      error: "رقم الواتساب غير صالح. أدخل رقماً مصرياً أو دولياً صحيحاً",
    };
  }

  const shippingFee = Number(body.shippingFee);
  if (!Number.isFinite(shippingFee) || shippingFee < 0 || shippingFee > 100000) {
    return { valid: false, error: "قيمة مصاريف الشحن غير صالحة (يجب أن تكون 0 أو أكبر)" };
  }

  const freeShippingThreshold = Number(body.freeShippingThreshold);
  if (
    !Number.isFinite(freeShippingThreshold) ||
    freeShippingThreshold < 0 ||
    freeShippingThreshold > 1000000
  ) {
    return { valid: false, error: "حد الشحن المجاني غير صالح (يجب أن يكون 0 أو أكبر)" };
  }

  if (typeof body.codEnabled !== "boolean") {
    return { valid: false, error: "قيمة تفعيل الدفع عند الاستلام غير صالحة" };
  }

  return {
    valid: true,
    data: {
      storeNameAr,
      storeNameEn,
      logoUrl,
      primaryColor: primaryColor.toLowerCase(),
      baseCurrency,
      defaultLanguage,
      whatsappNumber: whatsappDigits,
      phoneNumber,
      shippingFee: Number(shippingFee.toFixed(2)),
      freeShippingThreshold: Number(freeShippingThreshold.toFixed(2)),
      codEnabled: body.codEnabled,
    },
  };
}
