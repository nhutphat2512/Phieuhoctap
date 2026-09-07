import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Palette, X, Sun, Moon } from 'lucide-react';
import { useStore } from '../store';
import { getEffectiveSeasonConfig, SeasonTheme } from '../utils/themeSeasons';

interface ThemeSeasonSwitcherProps {
  compact?: boolean;
  className?: string;
  showLabel?: boolean;
  dockMode?: boolean;
  sidebarMode?: boolean;
  isSidebarCollapsed?: boolean;
  placement?: 'top' | 'bottom';
}

export default function ThemeSeasonSwitcher({
  compact = false,
  className = "",
  showLabel = false,
  dockMode = false,
  sidebarMode = false,
  isSidebarCollapsed = false,
  placement = 'bottom'
}: ThemeSeasonSwitcherProps) {
  const { theme, toggleTheme, seasonTheme, setSeasonTheme, config } = useStore();
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const [coords, setCoords] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);

  const currentSeason = seasonTheme || 'winter';
  const currentConfig = getEffectiveSeasonConfig(currentSeason, config?.customSeasonColors);

  const calculatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    if (sidebarMode) {
      if (vw >= 1024) {
        // Desktop sidebar (left docked): fly out cleanly to the right of the sidebar!
        const left = rect.right + 12;
        const desiredBottom = vh - rect.bottom;
        const bottom = Math.max(16, Math.min(desiredBottom, vh - 400));
        const maxHeight = Math.min(520, vh - 32);
        setCoords({ left, bottom, width: 310, maxHeight });
      } else {
        // Mobile / tablet drawer: open above button
        const width = Math.min(310, vw - 24);
        const left = Math.max(12, Math.min(rect.left, vw - width - 12));
        const bottom = Math.max(16, vh - rect.top + 8);
        const maxHeight = Math.min(460, rect.top - 20);
        setCoords({ left, bottom, width, maxHeight });
      }
    } else if (dockMode) {
      const width = Math.min(310, vw - 24);
      const left = Math.max(12, Math.min(rect.left + rect.width / 2 - width / 2, vw - width - 12));
      const bottom = Math.max(16, vh - rect.top + 8);
      const maxHeight = Math.min(460, rect.top - 20);
      setCoords({ left, bottom, width, maxHeight });
    } else {
      const width = 310;
      const left = Math.max(12, Math.min(rect.right - width, vw - width - 12));
      if (placement === 'top') {
        const bottom = Math.max(16, vh - rect.top + 8);
        const maxHeight = Math.min(480, rect.top - 20);
        setCoords({ left, bottom, width, maxHeight });
      } else {
        const top = rect.bottom + 8;
        const maxHeight = Math.min(480, vh - top - 16);
        setCoords({ left, top, width, maxHeight });
      }
    }
  };

  useEffect(() => {
    if (isOpen) {
      calculatePosition();
      const onResizeOrScroll = () => calculatePosition();
      window.addEventListener('resize', onResizeOrScroll);
      window.addEventListener('scroll', onResizeOrScroll, true);
      return () => {
        window.removeEventListener('resize', onResizeOrScroll);
        window.removeEventListener('scroll', onResizeOrScroll, true);
      };
    }
  }, [isOpen, sidebarMode, dockMode, isSidebarCollapsed, placement]);

  // Handle outside click & ESC key to close
  useEffect(() => {
    const handleKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeydown);
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('keydown', handleKeydown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const seasonsList: SeasonTheme[] = ['festive_vn', 'spring', 'summer', 'autumn', 'winter'];

  return (
    <div
      ref={triggerRef}
      className={
        dockMode
          ? `flex-1 flex flex-col items-center justify-center relative ${className}`
          : sidebarMode
          ? `w-full relative ${className}`
          : `relative inline-block ${className}`
      }
    >
      {/* Trigger Button */}
      {sidebarMode ? (
        isSidebarCollapsed ? (
          <button
            type="button"
            id="theme-season-switcher-button"
            onClick={() => setIsOpen(!isOpen)}
            className={`w-full flex items-center justify-center p-3 rounded-2xl cursor-pointer text-slate-600 dark:text-slate-350 hover:bg-white/80 dark:hover:bg-slate-800/80 border border-transparent hover:border-white/60 dark:hover:border-white/10 hover:shadow-xs active:scale-95 transition-all relative ${
              isOpen ? 'bg-indigo-50 dark:bg-indigo-950/60 ring-2 ring-indigo-500/30' : ''
            }`}
            title={`Giao diện ${theme === 'dark' ? 'Tối' : 'Sáng'} & Theme ${currentConfig.name} (Bấm để chọn)`}
          >
            {theme === 'dark' ? (
              <Sun className="w-5 h-5 shrink-0 text-amber-500" />
            ) : (
              <Moon className="w-5 h-5 shrink-0 text-slate-500 dark:text-slate-400" />
            )}
            <span className="absolute bottom-1 right-1 w-2 h-2 rounded-full bg-indigo-500 border border-white dark:border-slate-900" />
          </button>
        ) : (
          <div className={`w-full flex items-center justify-between rounded-2xl p-1.5 transition-all duration-300 border border-transparent hover:border-white/60 dark:hover:border-white/10 hover:shadow-xs hover:bg-white/80 dark:hover:bg-slate-800/80 ${
            isOpen ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-200/80 dark:border-indigo-800/80 ring-2 ring-indigo-500/20' : ''
          }`}>
            <button
              type="button"
              id="theme-season-switcher-button"
              onClick={() => setIsOpen(!isOpen)}
              className="flex-1 flex items-center gap-2.5 text-left cursor-pointer min-w-0 px-2 py-1 rounded-xl hover:bg-slate-100/70 dark:hover:bg-slate-700/50 transition-colors"
              title="Tùy chỉnh Giao diện Sáng/Tối & Tone màu 4 Mùa"
            >
              <div className="shrink-0">
                {theme === 'dark' ? (
                  <Sun className="w-5 h-5 text-amber-500 transition-transform" />
                ) : (
                  <Moon className="w-5 h-5 text-slate-500 dark:text-slate-400 transition-transform" />
                )}
              </div>
              <div className="flex flex-col min-w-0 flex-1">
                <span className="truncate text-xs font-black text-slate-700 dark:text-slate-200 leading-tight">
                  {theme === 'dark' ? 'Giao diện tối' : 'Giao diện sáng'}
                </span>
                <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 truncate flex items-center gap-1 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
                  {currentConfig.name}
                </span>
              </div>
            </button>

            {/* Quick 1-click Light/Dark Toggle */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleTheme();
              }}
              className="p-2 rounded-xl hover:bg-slate-200/70 dark:hover:bg-slate-700/60 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer transition-all active:scale-90 shrink-0"
              title={theme === 'dark' ? 'Đổi nhanh sang Sáng' : 'Đổi nhanh sang Tối'}
            >
              <Palette className="w-4 h-4" />
            </button>
          </div>
        )
      ) : dockMode ? (
        <button
          type="button"
          id="theme-season-switcher-button"
          onClick={() => setIsOpen(!isOpen)}
          className={`w-full flex flex-col items-center justify-center py-1 px-1 rounded-2xl transition-all duration-200 cursor-pointer active:scale-90 relative ${
            isOpen
              ? "text-indigo-600 dark:text-indigo-400 font-black"
              : "text-slate-500 dark:text-slate-400 font-medium hover:text-slate-800 dark:hover:text-slate-200"
          }`}
          title="Tùy chỉnh Giao diện Sáng/Tối & Tone màu 4 Mùa"
        >
          <div className={`p-1.5 rounded-xl transition-all duration-300 ${
            isOpen
              ? 'bg-indigo-600 text-white shadow-[0_4px_12px_rgba(79,70,229,0.35)] scale-105'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}>
            <Palette className={`w-4.5 h-4.5 ${isOpen ? 'text-white' : 'text-purple-500 dark:text-purple-400'}`} />
          </div>
          <span className="text-[10px] mt-0.5 tracking-tight leading-none font-bold">Theme</span>
        </button>
      ) : (
        <button
          type="button"
          id="theme-season-switcher-button"
          onClick={() => setIsOpen(!isOpen)}
          className={`group flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl transition-all cursor-pointer border active:scale-95 shadow-xs shrink-0 ${
            isOpen
              ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white ring-2 ring-indigo-500/20'
              : 'bg-white/80 dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-800/80'
          }`}
          title="Tùy chỉnh Giao diện & Tone màu 4 Mùa"
        >
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap">
            {currentConfig.name}
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0 hidden sm:inline-block">
            {theme === 'dark' ? 'Tối' : 'Sáng'}
          </span>
        </button>
      )}

      {/* Seasonal & Theme Control Palette Popover rendered via Portal */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isOpen && coords && (
              <>
                {/* Backdrop for outside click */}
                <div
                  className="fixed inset-0 z-[9998] bg-slate-900/20 dark:bg-slate-950/40 backdrop-blur-[1px]"
                  onClick={() => setIsOpen(false)}
                />

                <motion.div
                  id="theme-season-popover"
                  ref={popoverRef}
                  initial={{ opacity: 0, scale: 0.96, y: coords.top !== undefined ? -6 : 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: coords.top !== undefined ? -6 : 6 }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                  style={{
                    position: 'fixed',
                    left: `${coords.left}px`,
                    width: `${coords.width}px`,
                    ...(coords.top !== undefined ? { top: `${coords.top}px` } : {}),
                    ...(coords.bottom !== undefined ? { bottom: `${coords.bottom}px` } : {}),
                    maxHeight: `${coords.maxHeight}px`,
                  }}
                  className="z-[9999] overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col"
                >
                  {/* Header */}
                  <div className="px-4 py-3 border-b border-slate-100/80 dark:border-slate-800/80 flex items-center justify-between bg-slate-50/80 dark:bg-slate-950/40 shrink-0">
                    <div className="flex items-center gap-2">
                      <Palette className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      <span className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
                        Tùy chỉnh giao diện
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      className="p-1 text-slate-400 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 rounded-full hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      title="Đóng"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Body */}
                  <div className="p-3 space-y-3 overflow-y-auto custom-scrollbar flex-1">
                    {/* 1. Light / Dark Switcher */}
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400">
                        Chế độ hiển thị
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200/60 dark:border-slate-700/60">
                        <button
                          type="button"
                          id="theme-select-light"
                          onClick={() => theme !== 'light' && toggleTheme()}
                          className={`py-1.5 px-2 rounded-md text-[11px] font-bold transition-all cursor-pointer text-center ${
                            theme === 'light'
                              ? 'bg-white text-slate-900 shadow-xs border border-slate-200/80'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          Sáng
                        </button>

                        <button
                          type="button"
                          id="theme-select-dark"
                          onClick={() => theme !== 'dark' && toggleTheme()}
                          className={`py-1.5 px-2 rounded-md text-[11px] font-bold transition-all cursor-pointer text-center ${
                            theme === 'dark'
                              ? 'bg-slate-900 text-white shadow-xs border border-slate-700'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          Tối
                        </button>
                      </div>
                    </div>

                    {/* 2. 4 Seasons Palettes */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400">
                          Tone màu 4 Mùa
                        </span>
                        <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                          {currentConfig.name}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        {seasonsList.map((sId) => {
                          const season = getEffectiveSeasonConfig(sId, config?.customSeasonColors);
                          const isSelected = currentSeason === sId;

                          return (
                            <button
                              type="button"
                              key={sId}
                              id={`season-card-${sId}`}
                              onClick={() => setSeasonTheme(sId)}
                              className={`px-3 py-2.5 rounded-lg border transition-all cursor-pointer select-none text-left flex items-center justify-between gap-1.5 ${
                                isSelected
                                  ? 'border-indigo-500 dark:border-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/40 ring-1 ring-indigo-500/30 text-indigo-900 dark:text-indigo-200'
                                  : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/20 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-800 dark:text-slate-200'
                              }`}
                            >
                              <span className="text-xs font-bold truncate">
                                {season.name}
                              </span>
                              {isSelected && (
                                <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
