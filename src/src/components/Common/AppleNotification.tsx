import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Check, Bell, AlertTriangle, XOctagon, Loader2, GraduationCap } from "lucide-react";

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
          title: "PHIẾU HỌC TẬP",
          message: cleaned || rawMessage,
          type: "success",
          duration: 3500
        }
      : {
          title: payload.title || "PHIẾU HỌC TẬP",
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
 * The Apple Notification Host Component mounted in App.tsx
 * Pure Apple iOS / Dynamic Island Liquid Glass Material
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
          iconBg: "bg-gradient-to-b from-[#34c759] to-[#248a3d]",
          icon: <Check className="w-4 h-4 text-white" strokeWidth={3} />,
          label: "HOÀN TẤT",
          glowColor: "rgba(52, 199, 89, 0.25)",
          progressBar: "bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-300"
        };
      case "loading":
        return {
          iconBg: "bg-gradient-to-b from-[#5856d6] to-[#3634a3]",
          icon: <Loader2 className="w-4 h-4 text-white animate-spin" strokeWidth={2.8} />,
          label: "ĐANG XỬ LÝ",
          glowColor: "rgba(88, 86, 214, 0.25)",
          progressBar: "bg-gradient-to-r from-indigo-500 via-violet-400 to-sky-400"
        };
      case "warning":
        return {
          iconBg: "bg-gradient-to-b from-[#ff9f0a] to-[#d67e00]",
          icon: <AlertTriangle className="w-4 h-4 text-white" strokeWidth={2.6} />,
          label: "CHÚ Ý",
          glowColor: "rgba(255, 159, 10, 0.25)",
          progressBar: "bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-300"
        };
      case "error":
        return {
          iconBg: "bg-gradient-to-b from-[#ff3b30] to-[#c71e14]",
          icon: <XOctagon className="w-4 h-4 text-white" strokeWidth={2.6} />,
          label: "CẢNH BÁO",
          glowColor: "rgba(255, 59, 48, 0.28)",
          progressBar: "bg-gradient-to-r from-rose-500 via-red-400 to-pink-400"
        };
      case "info":
      default:
        return {
          iconBg: "bg-gradient-to-b from-[#007aff] to-[#0051a8]",
          icon: <GraduationCap className="w-4 h-4 text-white" strokeWidth={2.4} />,
          label: "THÔNG BÁO",
          glowColor: "rgba(0, 122, 255, 0.22)",
          progressBar: "bg-gradient-to-r from-blue-500 via-indigo-400 to-sky-300"
        };
    }
  };

  const theme = currentNotif ? getThemeConfig(currentNotif.type) : null;

  return (
    <div className="fixed top-3 sm:top-4 left-1/2 -translate-x-1/2 z-[99999] pointer-events-none w-auto max-w-[min(540px,94vw)] px-2 sm:px-3">
      <AnimatePresence mode="wait">
        {currentNotif && theme && (
          <motion.div
            key={currentNotif.id || currentNotif.message}
            initial={{ opacity: 0, y: -24, scale: 0.88 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.92 }}
            transition={{ type: "spring", stiffness: 420, damping: 30, mass: 0.7 }}
            className="pointer-events-auto relative overflow-hidden rounded-[26px] sm:rounded-[28px] bg-[#12131a]/85 text-white backdrop-blur-3xl border border-white/[0.18] shadow-[0_24px_50px_-10px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.35),inset_0_-1px_1px_rgba(0,0,0,0.45)] select-none"
            style={{
              boxShadow: `0 24px 50px -10px rgba(0,0,0,0.7), 0 0 24px -4px ${theme.glowColor}, inset 0 1px 1px rgba(255,255,255,0.35), inset 0 -1px 1px rgba(0,0,0,0.45)`
            }}
          >
            {/* Top specular hairline - Apple signature glass rim reflection */}
            <div className="absolute inset-x-5 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent pointer-events-none" />

            {/* Apple Dynamic Island Notification Body */}
            <div className="flex items-center gap-3 py-2.5 px-3.5 sm:px-4">
              {/* Apple Squircle App Icon Container */}
              <div
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-[11px] sm:rounded-[12px] ${theme.iconBg} shrink-0 flex items-center justify-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_2px_8px_rgba(0,0,0,0.35)]`}
              >
                {theme.icon}
              </div>

              {/* Text Container: Apple SF Pro hierarchy */}
              <div className="flex-1 min-w-0 pr-1 py-0.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] sm:text-[10.5px] font-black uppercase tracking-[0.06em] text-white/55">
                    {currentNotif.title || currentNotif.subtitle || theme.label}
                  </span>
                  <span className="w-1 h-1 rounded-full bg-white/30 shrink-0" />
                  <span className="text-[10px] font-medium text-white/40 shrink-0">vừa xong</span>
                </div>
                <div className="text-xs sm:text-[13.5px] font-semibold text-white/95 leading-snug tracking-tight mt-0.5 max-w-[440px]">
                  {currentNotif.message}
                </div>
              </div>

              {/* Apple Frosted Glass Close Disc */}
              <button
                type="button"
                onClick={dismiss}
                aria-label="Đóng thông báo"
                className="w-7 h-7 rounded-full bg-white/[0.10] hover:bg-white/[0.20] active:scale-90 text-white/70 hover:text-white flex items-center justify-center transition shrink-0 cursor-pointer ml-1 border border-white/[0.12] shadow-xs"
              >
                <X className="w-3.5 h-3.5" strokeWidth={2.5} />
              </button>
            </div>

            {/* Bottom progress line */}
            {currentNotif.duration && currentNotif.duration > 0 && (
              <motion.div
                initial={{ width: "100%" }}
                animate={{ width: "0%" }}
                transition={{ duration: currentNotif.duration / 1000, ease: "linear" }}
                className={`h-[2px] opacity-75 ${theme.progressBar}`}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

