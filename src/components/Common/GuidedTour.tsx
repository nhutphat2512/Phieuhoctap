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

  const currentStep = steps[currentStepIndex];

  // Update target element bounding box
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
      // Scroll into view if needed
      el.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
      const rect = el.getBoundingClientRect();
      setTargetRect(rect);
    } else {
      setTargetRect(null);
    }
  };

  useEffect(() => {
    if (isOpen) {
      if (currentStep?.onBeforeStep) {
        currentStep.onBeforeStep();
      }

      setIsMeasuring(true);
      const timer = setTimeout(() => {
        updateTargetBounds();
        setIsMeasuring(false);
      }, 150);

      window.addEventListener("resize", updateTargetBounds);
      window.addEventListener("scroll", updateTargetBounds, true);

      return () => {
        clearTimeout(timer);
        window.removeEventListener("resize", updateTargetBounds);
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

  if (!isOpen || !currentStep) return null;

  // Calculate Popover Position
  const getPopoverStyle = (): React.CSSProperties => {
    if (!targetRect || currentStep.position === "center") {
      return {
        position: "fixed",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        zIndex: 9999
      };
    }

    const padding = 16;
    const popoverWidth = Math.min(380, window.innerWidth - 32);
    const pos = currentStep.position || "bottom";

    let top = 0;
    let left = 0;

    if (pos === "bottom") {
      top = targetRect.bottom + padding;
      left = Math.max(16, Math.min(targetRect.left + targetRect.width / 2 - popoverWidth / 2, window.innerWidth - popoverWidth - 16));
    } else if (pos === "top") {
      top = targetRect.top - 240;
      left = Math.max(16, Math.min(targetRect.left + targetRect.width / 2 - popoverWidth / 2, window.innerWidth - popoverWidth - 16));
    } else if (pos === "right") {
      top = Math.max(16, targetRect.top);
      left = Math.min(targetRect.right + padding, window.innerWidth - popoverWidth - 16);
    } else if (pos === "left") {
      top = Math.max(16, targetRect.top);
      left = Math.max(16, targetRect.left - popoverWidth - padding);
    }

    // Guard viewport boundaries
    if (top < 16) top = 16;
    if (top > window.innerHeight - 280) top = window.innerHeight - 280;

    return {
      position: "fixed",
      top: `${top}px`,
      left: `${left}px`,
      width: `${popoverWidth}px`,
      zIndex: 9999
    };
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[9990] pointer-events-auto overflow-hidden font-sans">
        {/* Dark Backdrop with Spotlight Cutout */}
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity duration-300" onClick={handleFinishTour}>
          {targetRect && (
            <svg className="w-full h-full pointer-events-none">
              <defs>
                <mask id="tour-spotlight-mask">
                  <rect x="0" y="0" width="100%" height="100%" fill="white" />
                  <rect
                    x={targetRect.left - 6}
                    y={targetRect.top - 6}
                    width={targetRect.width + 12}
                    height={targetRect.height + 12}
                    rx="14"
                    fill="black"
                  />
                </mask>
              </defs>
              <rect
                x="0"
                y="0"
                width="100%"
                height="100%"
                fill="rgba(15, 23, 42, 0.75)"
                mask="url(#tour-spotlight-mask)"
              />
            </svg>
          )}
        </div>

        {/* Highlight Glowing Ring around Target Element */}
        {targetRect && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2 }}
            style={{
              position: "fixed",
              top: `${targetRect.top - 6}px`,
              left: `${targetRect.left - 6}px`,
              width: `${targetRect.width + 12}px`,
              height: `${targetRect.height + 12}px`,
              pointerEvents: "none",
              zIndex: 9995
            }}
            className="rounded-2xl border-2 border-indigo-400 dark:border-indigo-300 shadow-[0_0_25px_rgba(99,102,241,0.6)] animate-pulse"
          />
        )}

        {/* Popover Card */}
        <motion.div
          key={currentStepIndex}
          initial={{ opacity: 0, y: 8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.2 }}
          style={getPopoverStyle()}
          className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl p-5 overflow-hidden flex flex-col gap-3.5"
        >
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
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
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
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === currentStepIndex
                    ? "w-6 bg-indigo-600 dark:bg-indigo-400"
                    : "w-1.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300"
                }`}
                title={`Chuyển tới bước ${idx + 1}`}
              />
            ))}
          </div>

          {/* Footer Controls */}
          <div className="flex items-center justify-between pt-1 gap-2">
            <button
              type="button"
              onClick={handleFinishTour}
              className="text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer px-2 py-1.5"
            >
              Bỏ qua
            </button>

            <div className="flex items-center gap-2">
              {currentStepIndex > 0 && (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Trước
                </button>
              )}

              <button
                type="button"
                onClick={handleNextStep}
                className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black flex items-center gap-1.5 shadow-md shadow-indigo-600/25 transition-all cursor-pointer active:scale-95"
              >
                <span>{currentStepIndex === steps.length - 1 ? "Hoàn thành" : "Tiếp theo"}</span>
                {currentStepIndex === steps.length - 1 ? (
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
