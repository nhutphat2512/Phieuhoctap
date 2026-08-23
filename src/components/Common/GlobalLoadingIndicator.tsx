import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useLocation } from "react-router-dom";
import { Cloud, CloudOff, RefreshCw, CheckCircle2 } from "lucide-react";
import { useStore } from "../../store";

/**
 * Top Slim Loading Bar (like YouTube / GitHub / NProgress)
 * Triggers on route changes and active background sync operations.
 */
export function TopProgressBar() {
  const location = useLocation();
  const isSyncing = useStore((s) => s.isSyncing);
  const [progress, setProgress] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  // Trigger brief top bar progress animation on route change
  useEffect(() => {
    setIsVisible(true);
    setProgress(30);

    const t1 = setTimeout(() => setProgress(75), 100);
    const t2 = setTimeout(() => setProgress(100), 280);
    const t3 = setTimeout(() => {
      setIsVisible(false);
      setProgress(0);
    }, 450);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [location.pathname, location.search]);

  // Also show top bar if background syncing is happening
  useEffect(() => {
    if (isSyncing) {
      setIsVisible(true);
      setProgress(60);
    } else {
      if (progress > 0) {
        setProgress(100);
        const timer = setTimeout(() => {
          setIsVisible(false);
          setProgress(0);
        }, 300);
        return () => clearTimeout(timer);
      }
    }
  }, [isSyncing]);

  if (!isVisible && progress === 0) return null;

  return (
    <div className="fixed top-0 left-0 right-0 h-[3px] z-[99999] pointer-events-none overflow-hidden">
      <div
        className="h-full bg-gradient-to-r from-teal-500 via-emerald-400 to-indigo-500 transition-all duration-200 ease-out shadow-[0_0_8px_rgba(20,184,166,0.6)]"
        style={{
          width: `${progress}%`,
          opacity: isVisible ? 1 : 0
        }}
      />
    </div>
  );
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
            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-500/95 text-white text-xs font-semibold shadow-lg backdrop-blur-md border border-rose-400/50 select-none"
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
            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/90 dark:bg-slate-800/90 text-teal-400 dark:text-teal-300 text-xs font-semibold shadow-lg backdrop-blur-md border border-slate-700/60 select-none"
          >
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-teal-400" />
            <span>Đang lưu lên đám mây...</span>
          </motion.div>
        ) : justSynced ? (
          <motion.div
            key="synced"
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.9 }}
            onClick={() => syncWithServer(false)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-600/90 text-white text-xs font-semibold shadow-lg backdrop-blur-md border border-emerald-500/50 cursor-pointer hover:bg-emerald-600 transition-all select-none"
            title="Nhấn để làm mới dữ liệu"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-200" />
            <span>Đã đồng bộ đám mây</span>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </aside>
  );
}
