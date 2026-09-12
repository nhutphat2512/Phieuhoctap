import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X } from "lucide-react";

export type AppleNotificationType = "success" | "loading" | "info" | "warning" | "error";

export interface AppleNotificationPayload {
  id?: string;
  title?: string;
  message: string;
  type?: AppleNotificationType;
  duration?: number; // ms, default 3500 (0 means persistent until closed)
  subtitle?: string;
}

// Global Event Name
const APPLE_NOTIF_EVENT = "apple-system-notification";

/**
 * Strips leading emojis and decorative symbols from message strings
 * to keep notifications crisp, professional, and free of redundant icon clutter.
 */
function cleanNotificationMessage(text: string): string {
  if (!text) return "";
  return text
    .replace(/^([\u{1F300}-\u{1FAFF}]|[\u{2600}-\u{27BF}]|[\u{FE00}-\u{FE0F}]|\s|[✓✔✕✖•])+ /u, "")
    .trim();
}

/**
 * Dispatch an Apple-style Dynamic Notification from anywhere in the codebase.
 */
export function showAppleNotification(payload: AppleNotificationPayload | string) {
  if (typeof window === "undefined") return;

  const rawMessage = typeof payload === "string" ? payload : payload.message;
  const cleaned = cleanNotificationMessage(rawMessage);

  const data: AppleNotificationPayload =
    typeof payload === "string"
      ? {
          title: "Hệ Thống",
          message: cleaned || rawMessage,
          type: "success",
          duration: 3500
        }
      : {
          title: payload.title || "Hệ Thống",
          message: cleaned || rawMessage,
          type: payload.type || "success",
          duration: payload.duration !== undefined ? payload.duration : 3500,
          subtitle: payload.subtitle
        };

  window.dispatchEvent(
    new CustomEvent(APPLE_NOTIF_EVENT, {
      detail: { ...data, id: data.id || `apple-notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}` }
    })
  );

  // Play subtle Apple chime
  playAppleChime(data.type);
}

// Attach to window object for emergency/inline usage
if (typeof window !== "undefined") {
  (window as any).showAppleNotification = showAppleNotification;
}

/**
 * Subtle Apple-like synthetic chime via Web Audio API (No audio file download needed)
 */
function playAppleChime(type: AppleNotificationType = "success") {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === "success") {
      // Elegant 2-tone chime (D5 -> A5)
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.setValueAtTime(880, now + 0.08); // A5
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.36);
    } else if (type === "warning" || type === "error") {
      // Soft double tap
      osc.type = "sine";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(330, now + 0.09);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.1, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.32);
    } else {
      // Info / Neutral soft pop
      osc.type = "sine";
      osc.frequency.setValueAtTime(659.25, now); // E5
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.26);
    }
  } catch {
    // Audio contexts may be blocked before first user interaction; ignore silently
  }
}

/**
 * The Apple Notification Host Component to be mounted at the top of App.tsx
 */
export function AppleNotificationHost() {
  const [currentNotif, setCurrentNotif] = useState<AppleNotificationPayload | null>(null);
  const timerRef = useRef<any>(null);

  useEffect(() => {
    const handleEvent = (e: Event) => {
      const customEvent = e as CustomEvent<AppleNotificationPayload>;
      if (!customEvent.detail) return;

      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }

      setCurrentNotif(customEvent.detail);

      const dur = customEvent.detail.duration !== undefined ? customEvent.detail.duration : 3500;
      if (dur > 0) {
        timerRef.current = setTimeout(() => {
          setCurrentNotif(null);
        }, dur);
      }
    };

    window.addEventListener(APPLE_NOTIF_EVENT, handleEvent);
    return () => {
      window.removeEventListener(APPLE_NOTIF_EVENT, handleEvent);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const dismiss = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setCurrentNotif(null);
  };

  const getThemeConfig = (type: AppleNotificationType = "success") => {
    switch (type) {
      case "success":
        return {
          dotBg: "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]",
          label: "HOÀN TẤT TÁC VỤ",
          glowColor: "rgba(52, 199, 89, 0.12)",
          progressBar: "bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-300"
        };
      case "loading":
        return {
          dotBg: "bg-sky-400 animate-pulse shadow-[0_0_8px_rgba(56,189,248,0.85)]",
          label: "ĐANG XỬ LÝ",
          glowColor: "rgba(14, 165, 233, 0.15)",
          progressBar: "bg-gradient-to-r from-sky-500 via-blue-400 to-indigo-400"
        };
      case "warning":
        return {
          dotBg: "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.85)]",
          label: "CHÚ Ý HỆ THỐNG",
          glowColor: "rgba(245, 158, 11, 0.15)",
          progressBar: "bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-300"
        };
      case "error":
        return {
          dotBg: "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.85)]",
          label: "CẢNH BÁO",
          glowColor: "rgba(244, 63, 94, 0.18)",
          progressBar: "bg-gradient-to-r from-rose-500 via-red-400 to-pink-400"
        };
      case "info":
      default:
        return {
          dotBg: "bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.85)]",
          label: "THÔNG BÁO",
          glowColor: "rgba(99, 102, 241, 0.12)",
          progressBar: "bg-gradient-to-r from-indigo-500 via-indigo-400 to-sky-300"
        };
    }
  };

  const theme = currentNotif ? getThemeConfig(currentNotif.type) : null;

  return (
    <div className="fixed top-3.5 sm:top-5 left-1/2 -translate-x-1/2 z-[99999] pointer-events-none w-auto max-w-[min(560px,94vw)] px-2 sm:px-3">
      <AnimatePresence mode="wait">
        {currentNotif && theme && (
          <motion.div
            key={currentNotif.id || currentNotif.message}
            initial={{ opacity: 0, y: -20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 480, damping: 34 }}
            className="pointer-events-auto relative overflow-hidden rounded-[20px] sm:rounded-[22px] bg-[#0d0d10]/95 text-white backdrop-blur-2xl border border-white/[0.12] shadow-[0_16px_40px_rgba(0,0,0,0.55),0_2px_8px_rgba(0,0,0,0.3)] select-none"
            style={{
              boxShadow: `0 16px 40px rgba(0,0,0,0.55), 0 0 20px ${theme.glowColor}`
            }}
          >
            {/* Top specular hairline - Apple signature glass rim */}
            <div className="absolute inset-x-4 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

            {/* Notification Body: Clean, Sleek, No bulky icon badge */}
            <div className="flex items-center gap-3 py-2.5 px-4 sm:px-4.5">
              {/* Minimalist Micro Status Jewel Indicator */}
              <div className="shrink-0 flex items-center justify-center">
                <span className={`w-2 h-2 rounded-full ${theme.dotBg} inline-block`} />
              </div>

              {/* Text Container: Full read without premature truncating */}
              <div className="flex-1 min-w-0 pr-1 py-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-white/55">
                    {currentNotif.title || currentNotif.subtitle || theme.label}
                  </span>
                  <span className="w-1 h-1 rounded-full bg-white/25 shrink-0" />
                  <span className="text-[10px] font-medium text-white/40 shrink-0">Vừa xong</span>
                </div>
                <div className="text-xs sm:text-[13px] font-medium text-white/95 leading-snug tracking-tight mt-0.5 max-w-[460px]">
                  {currentNotif.message}
                </div>
              </div>

              {/* Minimalist Close Action */}
              <button
                type="button"
                onClick={dismiss}
                aria-label="Đóng thông báo"
                className="w-6 h-6 rounded-full bg-white/[0.08] hover:bg-white/[0.18] active:scale-95 text-white/50 hover:text-white flex items-center justify-center transition shrink-0 cursor-pointer ml-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Subtle bottom progress line */}
            {currentNotif.duration && currentNotif.duration > 0 && (
              <motion.div
                initial={{ width: "100%" }}
                animate={{ width: "0%" }}
                transition={{ duration: currentNotif.duration / 1000, ease: "linear" }}
                className={`h-[2px] ${theme.progressBar}`}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

