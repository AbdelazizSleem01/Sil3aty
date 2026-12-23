const COLOR_AR_MAP = {
  white: "أبيض",
  black: "أسود",
  navy: "كحلي",
  olive: "زيتي",
  beige: "بيج",
  gray: "رمادي",
  grey: "رمادي",
  brown: "بني",
  blue: "أزرق",
  darkblue: "أزرق داكن",
  skyblue: "سماوي",
  pink: "وردي",
  red: "أحمر",
  yellow: "أصفر",
  green: "أخضر",
  tan: "جملي",
  transparent: "شفاف",
  default: "افتراضي",
};

const COLOR_CSS_MAP = {
  navy: "#1e3a5f",
  olive: "#556b2f",
  beige: "#f5f5dc",
  darkblue: "#1d3557",
  skyblue: "#87ceeb",
  tan: "#d2b48c",
};

export function translateColor(color, isRTL = false) {
  if (!color || typeof color !== "string") return "";
  if (!isRTL) return color;
  const key = color.trim().toLowerCase().replace(/\s+/g, "");
  return COLOR_AR_MAP[key] || color;
}

export function getColorCss(color) {
  if (!color || typeof color !== "string") return "#e5e7eb";
  const key = color.trim().toLowerCase().replace(/\s+/g, "");
  return COLOR_CSS_MAP[key] || color;
}