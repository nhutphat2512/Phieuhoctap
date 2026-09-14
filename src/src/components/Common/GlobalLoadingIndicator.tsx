import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useLocation } from "react-router-dom";
import { Cloud, CloudOff, RefreshCw, CheckCircle2 } from "lucide-react";
import { useStore } from "../../store";

/**
 * Top Slim Loading Bar (disabled per user preference)
 */
export function TopProgressBar() {
  return null;
}

/**
 * Realtime Firestore Cloud Sync Status Floating Pill
 */
export function CloudSyncIndicator() {
  const isSyncing = useStore((s) => s.isSyncing);
  const syncWithServer = useStore((s) => s.syncWithServer);
  const currentUser = useStore((s) => s.currentUser);
  const [justSynced, setJustSynced] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  // Monitor network status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Show brief "Đã lưu đám mây" badge when sync completes
  useEffect(() => {
    if (!isSyncing && isOnline) {
      setJustSynced(true);
      const timer = setTimeout(() => {
        setJustSynced(false);
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [isSyncing, isOnline]);

  if (!currentUser) return null;

  return (
    <aside aria-label="Trạng thái kết nối máy chủ" className="fixed bottom-4 right-4 z-40 pointer-events-auto">
      <AnimatePresence>
        {!isOnline ? (
          <motion.div
            key="offline"
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.9 }}
            className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-rose-500/90 text-white text-xs font-semibold shadow-[0_8px_25px_rgba(244,63,94,0.35)] backdrop-blur-2xl border border-white/20 select-none"
          >
            <CloudOff className="w-3.5 h-3.5" />
            <span>Mất kết nối mạng (Lưu tạm ngoại tuyến)</span>
          </motion.div>
        ) : isSyncing ? (
          <motion.div
            key="syncing"
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.9 }}
            className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-black/85 dark:bg-[#1c1c1e]/90 text-white text-xs font-semibold shadow-[0_8px_25px_rgba(0,0,0,0.35)] backdrop-blur-2xl border border-white/15 select-none"
          >
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#0071e3]" />
            <span>Đang lưu lên đám mây...</span>
          </motion.div>
        ) : justSynced ? (
          <motion.div
            key="synced"
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.9 }}
            onClick={() => syncWithServer(false)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-black/85 dark:bg-[#1c1c1e]/90 text-white text-xs font-semibold shadow-[0_8px_25px_rgba(0,0,0,0.35)] backdrop-blur-2xl border border-white/15 cursor-pointer hover:bg-black transition-all select-none"
            title="Nhấn để làm mới dữ liệu"
          >
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-slate-300">Đã đồng bộ</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </aside>
  );
}
