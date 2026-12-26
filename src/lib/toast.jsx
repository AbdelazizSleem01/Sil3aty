"use client";
import { useEffect, useState, useRef } from "react";
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from "lucide-react";

const listeners = new Set();
let toastQueue = [];
let nextId = 1;
const MAX_TOASTS = 4;

function emit() {
  const snapshot = [...toastQueue];
  listeners.forEach((fn) => fn(snapshot));
}

function addToast(type, message, options = {}) {
  if (message === undefined || message === null || message === "") return null;
  const text = typeof message === "string" ? message : String(message);
  const duration =
    typeof options?.autoClose === "number"
      ? options.autoClose
      : options?.autoClose === false
      ? 0
      : 3500;
  const id = options?.toastId ?? `t-${nextId++}`;

  // Avoid exact duplicate spam if same message is already active
  const existing = toastQueue.find((t) => t.id === id || (t.text === text && t.type === type));
  if (existing) {
    toastQueue = [
      ...toastQueue.filter((t) => t.id !== existing.id),
      { ...existing, createdAt: Date.now(), duration },
    ];
    emit();
    return existing.id;
  }

  toastQueue = [
    ...toastQueue.slice(-(MAX_TOASTS - 1)),
    { id, type, text, duration, createdAt: Date.now() },
  ];
  emit();
  return id;
}

function dismissToast(id) {
  if (id === undefined) {
    toastQueue = [];
  } else {
    toastQueue = toastQueue.filter((t) => t.id !== id);
  }
  emit();
}

export function toast(message, options = {}) {
  return addToast(options?.type || "info", message, options);
}

toast.success = (message, options) => addToast("success", message, options);
toast.error = (message, options) => addToast("error", message, options);
toast.info = (message, options) => addToast("info", message, options);
toast.warning = (message, options) => addToast("warning", message, options);
toast.warn = (message, options) => addToast("warning", message, options);
toast.dismiss = dismissToast;
toast.isActive = (id) => toastQueue.some((t) => t.id === id);

const STYLE_MAP = {
  success: {
    Icon: CheckCircle2,
    iconBg: "bg-primary/12 text-primary ring-1 ring-primary/20",
    bar: "bg-primary",
    glow: "from-primary/10 via-transparent to-transparent",
  },
  error: {
    Icon: XCircle,
    iconBg: "bg-red-500/12 text-red-600 ring-1 ring-red-500/20",
    bar: "bg-red-500",
    glow: "from-red-500/10 via-transparent to-transparent",
  },
  warning: {
    Icon: AlertTriangle,
    iconBg: "bg-amber-500/15 text-amber-600 ring-1 ring-amber-500/25",
    bar: "bg-amber-500",
    glow: "from-amber-500/10 via-transparent to-transparent",
  },
  info: {
    Icon: Info,
    iconBg: "bg-sky-500/12 text-sky-600 ring-1 ring-sky-500/20",
    bar: "bg-sky-500",
    glow: "from-sky-500/10 via-transparent to-transparent",
  },
};

function ToastItem({ item, onDismiss }) {
  const [paused, setPaused] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const remainingRef = useRef(item.duration);
  const startedAtRef = useRef(Date.now());

  const triggerClose = () => {
    setLeaving(true);
    setTimeout(() => onDismiss(item.id), 200);
  };

  useEffect(() => {
    if (!item.duration) return;
    if (paused) return;

    startedAtRef.current = Date.now();
    const timer = setTimeout(triggerClose, remainingRef.current);

    return () => {
      clearTimeout(timer);
      const elapsed = Date.now() - startedAtRef.current;
      remainingRef.current = Math.max(0, remainingRef.current - elapsed);
    };
  }, [paused, item.duration, item.createdAt]);

  const variant = STYLE_MAP[item.type] || STYLE_MAP.info;
  const Icon = variant.Icon;

  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`pointer-events-auto relative w-full max-w-[360px] overflow-hidden rounded-2xl bg-white/80 backdrop-blur-xl border border-white/80 shadow-[0_14px_38px_-10px_rgba(15,23,42,0.22)] ring-1 ring-black/[0.06] transition-all duration-200 ${
        leaving
          ? "opacity-0 translate-y-2 scale-95"
          : "opacity-100 translate-y-0 scale-100 toast-glass-in"
      }`}
    >
      {/* Subtle branded glass sheen */}
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${variant.glow}`}
      />

      <div className="relative flex items-center gap-3 px-4 py-3.5">
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${variant.iconBg}`}
        >
          <Icon className="w-[18px] h-[18px]" strokeWidth={2.2} />
        </div>

        <p className="flex-1 min-w-0 text-[13.5px] font-semibold text-gray-800 leading-snug break-words">
          {item.text}
        </p>

        <button
          type="button"
          onClick={triggerClose}
          aria-label="Close notification"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-black/5 transition-colors shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Slim auto-dismiss progress bar */}
      {item.duration > 0 && (
        <div className="relative h-[3px] w-full bg-black/[0.05] overflow-hidden">
          <div
            className={`h-full ${variant.bar} origin-right toast-glass-progress`}
            style={{
              animationDuration: `${item.duration}ms`,
              animationPlayState: paused ? "paused" : "running",
            }}
          />
        </div>
      )}
    </div>
  );
}

export function ToastContainer() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    listeners.add(setItems);
    setItems([...toastQueue]);
    return () => {
      listeners.delete(setItems);
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <div className="pointer-events-none fixed top-20 end-4 sm:end-6 z-[9999] flex flex-col items-end gap-2.5 w-[calc(100vw-2rem)] sm:w-[360px]">
      {items.map((item) => (
        <ToastItem key={item.id} item={item} onDismiss={dismissToast} />
      ))}
    </div>
  );
}

export default ToastContainer;