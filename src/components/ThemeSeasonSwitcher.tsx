import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Palette, X } from 'lucide-react';
import { useStore } from '../store';
import { getEffectiveSeasonConfig, SeasonTheme } from '../utils/themeSeasons';

interface ThemeSeasonSwitcherProps {
  compact?: boolean;
  className?: string;
  showLabel?: boolean;
  dockMode?: boolean;
  placement?: 'top' | 'bottom';
}

export default function ThemeSeasonSwitcher({
  compact = false,
  className = "",
  showLabel = false,
  dockMode = false,
  placement = 'bottom'
}: ThemeSeasonSwitcherProps) {
  const { theme, toggleTheme, seasonTheme, setSeasonTheme, config } = useStore();
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const currentSeason = seasonTheme || 'winter';
  const currentConfig = getEffectiveSeasonConfig(currentSeason, config?.customSeasonColors);

  // Handle outside click & ESC key to close
  useEffect(() => {
    const handleKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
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
    <div className={dockMode ? `flex-1 flex flex-col items-center justify-center relative ${className}` : `relative inline-block ${className}`} ref={popoverRef}>
      {/* Trigger Button */}
      {dockMode ? (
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

      {/* Seasonal & Theme Control Palette Popover */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Mobile backdrop for outside click & elevation */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="sm:hidden fixed inset-0 bg-slate-900/30 backdrop-blur-[2px] z-40"
              onClick={() => setIsOpen(false)}
            />

            <motion.div
              id="theme-season-popover"
              initial={{ opacity: 0, y: placement === 'top' ? 12 : 6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: placement === 'top' ? 10 : 6, scale: 0.97 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className={`fixed sm:absolute z-50 overflow-hidden bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border border-white/60 dark:border-white/15 rounded-3xl shadow-2xl ${
                placement === 'top'
                  ? 'left-3 right-3 sm:left-auto sm:right-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] sm:bottom-full sm:mb-3 w-auto sm:w-80 max-w-[calc(100vw-24px)]'
                  : 'left-3 right-3 sm:left-auto sm:right-0 top-16 sm:top-full mt-0 sm:mt-2 w-auto sm:w-80 max-w-[calc(100vw-24px)]'
              }`}
            >
              {/* Header */}
            <div className="px-4 py-3 border-b border-slate-100/80 dark:border-slate-800/80 flex items-center justify-between bg-slate-50/80 dark:bg-slate-950/40">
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
            <div className="p-3 space-y-3 max-h-[75vh] overflow-y-auto custom-scrollbar">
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
    </AnimatePresence>
    </div>
  );
}
