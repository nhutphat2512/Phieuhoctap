import React from 'react';

/**
 * Checks if the National Day celebratory period is active.
 * Active silently up to September 2nd 23:59:59.
 */
export function isVietnamNationalDayThemeActive(): boolean {
  const now = new Date();
  const month = now.getMonth(); // 7 is August, 8 is September
  const date = now.getDate();

  // Active in late August and through the end of September 2nd
  if (month === 7 && date >= 20) return true;
  if (month === 8 && date <= 2) return true;
  return false;
}

export function VietnamNationalDayTheme() {
  const isActive = isVietnamNationalDayThemeActive();

  if (!isActive) {
    return null;
  }

  // Exact standard ratio 3:2 and mathematically centered 5-pointed star coordinates (center at 150, 100)
  // R_outer = 60, R_inner ≈ 22.92
  return (
    <aside 
      aria-label="Thông điệp chào mừng Quốc Khánh 2/9"
      className="w-full bg-[#DA251D] text-white border-b border-amber-400/40 shadow-xs relative z-50 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 py-1.5 flex items-center justify-center gap-2.5 text-center">
        {/* Vietnamese National Flag - Standard 3:2 ratio with precisely centered star */}
        <div className="w-6 h-4 sm:w-7 sm:h-4.5 rounded-xs overflow-hidden shadow-xs border border-amber-300/50 shrink-0 bg-[#DA251D] flex items-center justify-center">
          <svg viewBox="0 0 300 200" className="w-full h-full block">
            <rect width="300" height="200" fill="#DA251D" />
            <polygon
              fill="#FFCD00"
              points="150,40 163.5,81.5 207,81.5 171.8,107.1 185.3,148.5 150,122.9 114.7,148.5 128.2,107.1 93,81.5 136.5,81.5"
            />
          </svg>
        </div>

        <span className="text-amber-200 tracking-wide font-bold text-xs sm:text-[13px] drop-shadow-xs leading-snug">
          Kỷ niệm 81 năm Quốc khánh nước{" "}
          <br className="sm:hidden" />
          <span className="inline">Cộng hòa Xã hội Chủ nghĩa Việt Nam</span>
        </span>
      </div>
    </aside>
  );
}
