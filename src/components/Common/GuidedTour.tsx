import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  ChevronRight,
  ChevronLeft,
  X,
  Check,
  HelpCircle,
  Play,
  RotateCcw,
  Compass,
  Lightbulb,
  ArrowRight
} from "lucide-react";

export interface TourStep {
  targetId: string; // DOM element ID or CSS selector to highlight
  title: string;
  description: string;
  position?: "top" | "bottom" | "left" | "right" | "center";
  badge?: string;
  actionText?: string;
  onBeforeStep?: () => void;
}

interface GuidedTourProps {
  steps: TourStep[];
  isOpen: boolean;
  onClose: () => void;
  onComplete?: () => void;
  tourKey?: string; // Key for localStorage persistence
  title?: string;
}

export function GuidedTour({
  steps,
  isOpen,
  onClose,
  onComplete,
  tourKey = "teacher_guided_tour_completed",
  title = "Hướng Dẫn Làm Quen Hệ Thống"
}: GuidedTourProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [isMeasuring, setIsMeasuring] = useState(false);

  const [windowSize, setWindowSize] = useState({
    width: typeof window !== "undefined" ? window.innerWidth : 1200,
    height: typeof window !== "undefined" ? window.innerHeight : 800
  });

  const currentStep = steps[currentStepIndex];

  // Update target element bounding box immediately
  const updateTargetBounds = () => {
    if (!isOpen || !currentStep) {
      setTargetRect(null);
      return;
    }

    if (currentStep.targetId === "center" || currentStep.position === "center") {
      setTargetRect(null);
      return;
    }

    const el = document.getElementById(currentStep.targetId) || document.querySelector(currentStep.targetId);
    if (el) {
      const rect = el.getBoundingClientRect();
      const topSafe = window.innerWidth < 1024 ? 68 : 20;
      const bottomSafe = window.innerHeight - (window.innerWidth < 1024 ? 84 : 20);
      const inView = rect.top >= topSafe && rect.bottom <= bottomSafe && rect.left >= 0 && rect.right <= window.innerWidth;
      if (!inView) {
        try {
          el.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
        } catch {}
      }
      setTargetRect(el.getBoundingClientRect());
    } else {
      setTargetRect(null);
    }
  };

  useEffect(() => {
    if (isOpen) {
      if (currentStep?.onBeforeStep) {
        currentStep.onBeforeStep();
      }

      // 1. Immediately update bounds on the very first tick (0ms delay)
      updateTargetBounds();

      // 2. High-performance requestAnimationFrame loop to continuously sync bounding box smoothly
      // with any CSS transition / sidebar animation (60fps/120fps smooth tracking, zero lag)
      let rafId: number;
      const startTime = performance.now();
      const duration = 350; // Continuously track for 350ms during drawer/transition animations

      const syncLoop = (now: number) => {
        updateTargetBounds();
        if (now - startTime < duration) {
          rafId = requestAnimationFrame(syncLoop);
        }
      };
      rafId = requestAnimationFrame(syncLoop);

      const handleResize = () => {
        setWindowSize({
          width: window.innerWidth,
          height: window.innerHeight
        });
        updateTargetBounds();
      };

      window.addEventListener("resize", handleResize, { passive: true });
      window.addEventListener("scroll", updateTargetBounds, { capture: true, passive: true });

      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener("resize", handleResize);
        window.removeEventListener("scroll", updateTargetBounds, true);
      };
    }
  }, [isOpen, currentStepIndex]);

  // Handle keyboard arrow navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleFinishTour();
      } else if (e.key === "ArrowRight") {
        handleNextStep();
      } else if (e.key === "ArrowLeft") {
        handlePrevStep();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, currentStepIndex]);

  const handleNextStep = () => {
    if (currentStepIndex < steps.length - 1) {
      setCurrentStepIndex(prev => prev + 1);
    } else {
      handleFinishTour();
    }
  };

  const handlePrevStep = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(prev => prev - 1);
    }
  };

  const handleFinishTour = () => {
    if (tourKey) {
      localStorage.setItem(tourKey, "true");
    }
    if (onComplete) {
      onComplete();
    } else {
      onClose();
    }
    setCurrentStepIndex(0);
  };

  // Generate SVG path for dark backdrop with 100% transparent cutout for the targeted box
  const getCutoutPath = () => {
    const w = windowSize.width;
    const h = windowSize.height;
    // Outer rect: covers entire screen
    const outer = `M 0 0 L ${w} 0 L ${w} ${h} L 0 ${h} Z`;

    if (!targetRect) {
      return outer;
    }

    const pad = 10;
    const r = 16;
    const x = Math.max(0, targetRect.left - pad);
    const y = Math.max(0, targetRect.top - pad);
    const rw = Math.min(w - x, targetRect.width + pad * 2);
    const rh = Math.min(h - y, targetRect.height + pad * 2);

    // Inner rounded rectangle cutout
    // Using evenodd fill-rule, this inner cutout creates a 100% crystal-clear transparent hole
    // with NO blur and NO dark tint, keeping the target element completely sharp and readable
    const inner = `M ${x + r} ${y} ` +
      `H ${x + rw - r} ` +
      `A ${r} ${r} 0 0 1 ${x + rw} ${y + r} ` +
      `V ${y + rh - r} ` +
      `A ${r} ${r} 0 0 1 ${x + rw - r} ${y + rh} ` +
      `H ${x + r} ` +
      `A ${r} ${r} 0 0 1 ${x} ${y + rh - r} ` +
      `V ${y + r} ` +
      `A ${r} ${r} 0 0 1 ${x + r} ${y} Z`;

    return `${outer} ${inner}`;
  };

  if (!isOpen || !currentStep) return null;

  // Calculate Popover Position
  const getPopoverData = () => {
    if (!targetRect || currentStep.position === "center") {
      return {
        style: {
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          zIndex: 9999,
          maxWidth: "calc(100vw - 24px)",
          width: "380px"
        } as React.CSSProperties,
        arrowPos: "none"
      };
    }

    const padding = 14;
    const isMobile = windowSize.width < 640;
    const isTablet = windowSize.width >= 640 && windowSize.width < 1024;

    if (isMobile) {
      // Mobile Phones: Dock neatly at top or bottom to avoid blocking target element
      const targetCenterY = targetRect.top + targetRect.height / 2;
      const dockAtBottom = targetCenterY < windowSize.height * 0.52;

      return {
        style: {
          position: "fixed",
          left: "12px",
          right: "12px",
          margin: "0 auto",
          maxWidth: "420px",
          ...(dockAtBottom
            ? { bottom: "max(14px, env(safe-area-inset-bottom, 14px))" }
            : { top: "max(14px, env(safe-area-inset-top, 14px))" }),
          zIndex: 9999
        } as React.CSSProperties,
        arrowPos: "none"
      };
    }

    // Tablet & Desktop: Smart directional placement
    const popoverWidth = isTablet ? Math.min(380, windowSize.width - 32) : Math.min(390, windowSize.width - 32);
    let requestedPos = currentStep.position || "bottom";

    // Fallback if horizontal positioning would overflow viewport
    if (requestedPos === "right" && targetRect.right + padding + popoverWidth > windowSize.width - 16) {
      requestedPos = targetRect.bottom + 260 < windowSize.height ? "bottom" : "top";
    }
    if (requestedPos === "left" && targetRect.left - padding - popoverWidth < 16) {
      requestedPos = targetRect.bottom + 260 < windowSize.height ? "bottom" : "top";
    }

    let top = 0;
    let left = 0;

    if (requestedPos === "bottom") {
      top = targetRect.bottom + padding;
      left = Math.max(16, Math.min(targetRect.left + targetRect.width / 2 - popoverWidth / 2, windowSize.width - popoverWidth - 16));
    } else if (requestedPos === "top") {
      top = targetRect.top - 250;
      left = Math.max(16, Math.min(targetRect.left + targetRect.width / 2 - popoverWidth / 2, windowSize.width - popoverWidth - 16));
    } else if (requestedPos === "right") {
      top = Math.max(16, targetRect.top - 6);
      left = Math.min(targetRect.right + padding, windowSize.width - popoverWidth - 16);
    } else if (requestedPos === "left") {
      top = Math.max(16, targetRect.top - 6);
      left = Math.max(16, targetRect.left - popoverWidth - padding);
    }

    // Guard viewport boundaries
    if (top < 16) top = 16;
    if (top > windowSize.height - 270) top = Math.max(16, windowSize.height - 270);

    return {
      style: {
        position: "fixed",
        top: `${top}px`,
        left: `${left}px`,
        width: `${popoverWidth}px`,
        zIndex: 9999
      } as React.CSSProperties,
      arrowPos: requestedPos
    };
  };

  const { style: popoverStyle, arrowPos } = getPopoverData();

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[9990] pointer-events-none overflow-hidden font-sans">
        {/* Dark Backdrop with Crystal-Clear Spotlight Cutout */}
        {/* CRITICAL: Outer container has NO bg-slate-950/70 and NO backdrop-blur so the cutout element stays 100% sharp and un-blurred */}
        <svg
          className="fixed inset-0 w-full h-full pointer-events-auto"
          style={{ zIndex: 9991, willChange: "contents" }}
          shapeRendering="geometricPrecision"
        >
          <path
            d={getCutoutPath()}
            fill={targetRect ? "rgba(15, 23, 42, 0.45)" : "rgba(15, 23, 42, 0.25)"}
            fillRule="evenodd"
            className="cursor-pointer transition-[fill] duration-150 ease-out"
            onClick={handleFinishTour}
          />
        </svg>

        {/* High-Contrast Illuminated Frame around Target Element */}
        {targetRect && (
          <motion.div
            initial={false}
            animate={{
              top: targetRect.top - 10,
              left: targetRect.left - 10,
              width: targetRect.width + 20,
              height: targetRect.height + 20,
              opacity: 1
            }}
            transition={{
              type: "spring",
              stiffness: 480,
              damping: 38,
              mass: 0.5
            }}
            style={{
              position: "fixed",
              pointerEvents: "none",
              zIndex: 9995,
              willChange: "top, left, width, height"
            }}
            className="rounded-2xl border-[3px] border-indigo-500 ring-4 ring-indigo-400/40 shadow-[0_0_35px_rgba(99,102,241,0.7)] transform-gpu"
          >
            {/* Animated Radar Pulse Effect around the target box */}
            <div className="absolute inset-0 rounded-2xl border-2 border-indigo-400 animate-ping opacity-60" />
          </motion.div>
        )}

        {/* Popover Card */}
        <motion.div
          key={currentStepIndex}
          initial={{ opacity: 0, scale: 0.97, y: 5 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97 }}
          transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
          style={{
            ...popoverStyle,
            willChange: "transform, opacity"
          }}
          className="pointer-events-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl p-5 overflow-visible flex flex-col gap-3.5 relative transform-gpu"
        >
          {/* Visual Arrow Pointer pointing towards the highlighted element */}
          {targetRect && arrowPos === "right" && (
            <div className="hidden sm:block absolute -left-2 top-8 w-4 h-4 bg-white dark:bg-slate-900 border-l border-b border-slate-200/80 dark:border-slate-800 rotate-45 shadow-xs" />
          )}
          {targetRect && arrowPos === "left" && (
            <div className="hidden sm:block absolute -right-2 top-8 w-4 h-4 bg-white dark:bg-slate-900 border-r border-t border-slate-200/80 dark:border-slate-800 rotate-45 shadow-xs" />
          )}
          {targetRect && arrowPos === "bottom" && (
            <div className="hidden sm:block absolute -top-2 left-8 w-4 h-4 bg-white dark:bg-slate-900 border-l border-t border-slate-200/80 dark:border-slate-800 rotate-45 shadow-xs" />
          )}
          {targetRect && arrowPos === "top" && (
            <div className="hidden sm:block absolute -bottom-2 left-8 w-4 h-4 bg-white dark:bg-slate-900 border-r border-b border-slate-200/80 dark:border-slate-800 rotate-45 shadow-xs" />
          )}
          {/* Header */}
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 min-w-0">
              <span className="p-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0">
                <Compass className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 truncate">
                {title}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-mono font-bold">
                {currentStepIndex + 1} / {steps.length}
              </span>
              <button
                type="button"
                onClick={handleFinishTour}
                className="w-9 h-9 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer touch-manipulation active:scale-95"
                title="Đóng hướng dẫn"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Body Content */}
          <div className="space-y-1.5">
            {currentStep.badge && (
              <span className="inline-block px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold mb-1">
                {currentStep.badge}
              </span>
            )}
            <h4 className="text-base font-black text-slate-900 dark:text-white tracking-tight leading-snug">
              {currentStep.title}
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {currentStep.description}
            </p>
          </div>

          {/* Step Progress Dots */}
          <div className="flex items-center justify-center gap-1 py-0.5">
            {steps.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentStepIndex(idx)}
                className="h-7 px-1 flex items-center justify-center cursor-pointer touch-manipulation"
                title={`Chuyển tới bước ${idx + 1}`}
              >
                <span
                  className={`h-1.5 rounded-full transition-all block ${
                    idx === currentStepIndex
                      ? "w-6 bg-indigo-600 dark:bg-indigo-400"
                      : "w-1.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300"
                  }`}
                />
              </button>
            ))}
          </div>

          {/* Footer Controls */}
          <div className="flex items-center justify-between pt-1 gap-2">
            <button
              type="button"
              onClick={handleFinishTour}
              className="h-10 px-3 flex items-center justify-center text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer touch-manipulation active:scale-95"
            >
              Bỏ qua
            </button>

            <div className="flex items-center gap-2">
              {currentStepIndex > 0 && (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer touch-manipulation active:scale-95"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Trước</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleNextStep}
                className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black flex items-center gap-1.5 shadow-md shadow-indigo-600/25 transition-all cursor-pointer touch-manipulation active:scale-95"
              >
                <span>{currentStepIndex === steps.length - 1 ? "Hoàn thành" : "Tiếp theo"}</span>
                {currentStepIndex === steps.length - 1 ? (
                  <Check className="w-4 h-4 stroke-[3]" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
