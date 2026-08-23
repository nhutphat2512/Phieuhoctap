import React from "react";
import { motion } from "motion/react";
import { Loader2, Sparkles } from "lucide-react";

/**
 * Base Shimmer Skeleton Element
 */
export function SkeletonItem({ className = "", ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`animate-pulse bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 dark:from-slate-800 dark:via-slate-700/60 dark:to-slate-800 rounded-lg ${className}`}
      {...props}
    />
  );
}

/**
 * Card Skeleton
 */
export function CardSkeleton({ count = 1 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <SkeletonItem className="w-10 h-10 rounded-xl" />
              <div className="space-y-1.5">
                <SkeletonItem className="w-28 h-4 rounded" />
                <SkeletonItem className="w-16 h-3 rounded" />
              </div>
            </div>
            <SkeletonItem className="w-8 h-8 rounded-lg" />
          </div>
          <div className="space-y-2 pt-2">
            <SkeletonItem className="w-full h-3 rounded" />
            <SkeletonItem className="w-4/5 h-3 rounded" />
            <SkeletonItem className="w-2/3 h-3 rounded" />
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/60">
            <SkeletonItem className="w-20 h-6 rounded-full" />
            <SkeletonItem className="w-24 h-7 rounded-lg" />
          </div>
        </div>
      ))}
    </>
  );
}

/**
 * Table Rows Skeleton
 */
export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="w-full overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md">
      {/* Table Header */}
      <div className="bg-slate-50/80 dark:bg-slate-950/60 px-4 py-3.5 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-4">
        {Array.from({ length: cols }).map((_, c) => (
          <SkeletonItem key={c} className="h-4 flex-1 rounded" />
        ))}
      </div>
      {/* Table Body */}
      <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="px-4 py-3.5 flex items-center justify-between gap-4">
            {Array.from({ length: cols }).map((_, c) => (
              <SkeletonItem
                key={c}
                className={`h-4.5 rounded ${c === 0 ? "w-10 flex-none" : "flex-1"}`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Stats Overview Skeleton
 */
export function StatsOverviewSkeleton() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between">
            <SkeletonItem className="w-20 h-3.5 rounded" />
            <SkeletonItem className="w-9 h-9 rounded-xl" />
          </div>
          <div className="space-y-1">
            <SkeletonItem className="w-24 h-7 rounded" />
            <SkeletonItem className="w-32 h-3 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Full Page Dashboard Loading Skeleton
 */
export function PageLoadingSkeleton({ title = "Đang tải dữ liệu..." }: { title?: string }) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 animate-in fade-in duration-300">
      {/* Top Banner Skeleton */}
      <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="space-y-2">
          <SkeletonItem className="w-48 sm:w-64 h-7 rounded-xl" />
          <SkeletonItem className="w-60 sm:w-96 h-4 rounded" />
        </div>
        <div className="flex items-center gap-3">
          <SkeletonItem className="w-28 h-10 rounded-xl" />
          <SkeletonItem className="w-32 h-10 rounded-xl" />
        </div>
      </div>

      {/* Stats Skeleton */}
      <StatsOverviewSkeleton />

      {/* Content Grid Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <SkeletonItem className="w-36 h-5 rounded" />
            <SkeletonItem className="w-24 h-8 rounded-xl" />
          </div>
          <TableSkeleton rows={5} cols={4} />
        </div>
        <div className="space-y-4">
          <SkeletonItem className="w-32 h-5 rounded" />
          <CardSkeleton count={2} />
        </div>
      </div>
    </div>
  );
}

/**
 * Modern Brand Spinner
 */
export function BrandSpinner({
  size = "md",
  className = "",
  label
}: {
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  label?: string;
}) {
  const sizeMap = {
    sm: "w-4 h-4 border-2",
    md: "w-6 h-6 border-2.5",
    lg: "w-8 h-8 border-3",
    xl: "w-12 h-12 border-4"
  };

  return (
    <div className={`inline-flex flex-col items-center justify-center gap-2.5 ${className}`}>
      <div className="relative flex items-center justify-center">
        {/* Outer Ring */}
        <div
          className={`${sizeMap[size]} rounded-full border-slate-200 dark:border-slate-800 border-t-emerald-500 dark:border-t-emerald-400 border-r-indigo-500 animate-spin`}
        />
        {/* Inner Subtle Glow */}
        <div className="absolute inset-0 bg-emerald-500/10 rounded-full blur-xs pointer-events-none" />
      </div>
      {label && (
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 animate-pulse tracking-wide">
          {label}
        </span>
      )}
    </div>
  );
}

/**
 * Fullscreen / Modal Loading Screen with Logo & Pulse
 */
export function FullscreenLoader({
  message = "Đang kết nối hệ thống...",
  subMessage = "Đang đồng bộ hóa dữ liệu thời gian thực từ đám mây"
}: {
  message?: string;
  subMessage?: string;
}) {
  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-white/85 dark:bg-slate-950/90 backdrop-blur-xl p-4 transition-all duration-300">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center max-w-sm text-center space-y-4"
      >
        {/* Logo Container with Glowing Pulse */}
        <div className="relative group">
          <div className="absolute -inset-2 bg-gradient-to-r from-emerald-500/30 via-teal-500/30 to-indigo-500/30 rounded-full blur-xl animate-pulse" />
          <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-xl flex items-center justify-center p-3">
            <img
              src="/logo.png"
              alt="Logo"
              className="w-full h-full object-contain animate-bounce"
              style={{ animationDuration: "2.5s" }}
              referrerPolicy="no-referrer"
            />
          </div>
        </div>

        {/* Loading Message */}
        <div className="space-y-1 pt-2">
          <div className="flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 animate-spin" />
            <h3 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100">
              {message}
            </h3>
          </div>
          {subMessage && (
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
              {subMessage}
            </p>
          )}
        </div>

        {/* Linear Loading Indicator */}
        <div className="w-48 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 via-teal-400 to-indigo-500 rounded-full animate-indeterminate" />
        </div>
      </motion.div>
    </div>
  );
}
