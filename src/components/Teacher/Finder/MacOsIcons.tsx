import React from 'react';
import { FileType } from '../../../types/resource';

export const MacOsFolderGraphic: React.FC<{ color?: string; size?: number; className?: string }> = ({
  color = 'sky',
  size = 76,
  className = ''
}) => {
  let backStart = '#38bdf8';
  let backEnd = '#0284c7';
  let frontStart = '#60a5fa';
  let frontEnd = '#2563eb';

  if (color === 'emerald') {
    backStart = '#34d399'; backEnd = '#059669'; frontStart = '#4ade80'; frontEnd = '#16a34a';
  } else if (color === 'amber') {
    backStart = '#fbbf24'; backEnd = '#d97706'; frontStart = '#fcd34d'; frontEnd = '#f59e0b';
  } else if (color === 'purple') {
    backStart = '#c084fc'; backEnd = '#7e22ce'; frontStart = '#d8b4fe'; frontEnd = '#9333ea';
  } else if (color === 'rose') {
    backStart = '#fb7185'; backEnd = '#e11d48'; frontStart = '#fda4af'; frontEnd = '#f43f5e';
  }

  const gradId = `mac_f_${color}_${size}`;

  return (
    <div 
      className={`relative flex items-center justify-center select-none transition-transform duration-200 group-hover:scale-105 shrink-0 ${className}`} 
      style={{ width: size, height: Math.round(size * 0.82) }}
    >
      <svg viewBox="0 0 68 56" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-[0_4px_8px_rgba(0,0,0,0.14)]">
        <defs>
          <linearGradient id={`${gradId}_back`} x1="34" y1="2" x2="34" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={backStart} />
            <stop offset="100%" stopColor={backEnd} />
          </linearGradient>
          <linearGradient id={`${gradId}_front`} x1="34" y1="16" x2="34" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={frontStart} />
            <stop offset="100%" stopColor={frontEnd} />
          </linearGradient>
          <linearGradient id={`${gradId}_sheen`} x1="4" y1="18" x2="64" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        {/* Back tab with Apple curved corner */}
        <path d="M4 11C4 7.68629 6.68629 5 10 5H24.2C26.1 5 27.8 6.1 28.7 7.7L31.2 12H58C61.3137 12 64 14.6863 64 18V45C64 48.3137 61.3137 51 58 51H10C6.68629 51 4 48.3137 4 45V11Z" fill={`url(#${gradId}_back)`} />
        {/* Inner papers peek */}
        <rect x="11" y="9" width="46" height="15" rx="3" fill="#ffffff" fillOpacity="0.9" />
        <rect x="15" y="13" width="18" height="2" rx="1" fill="#94a3b8" />
        <rect x="15" y="17" width="28" height="1.8" rx="0.9" fill="#cbd5e1" />
        {/* Front pocket with smooth rounded bevel */}
        <path d="M3 18C3 14.6863 5.68629 12 9 12H59C62.3137 12 65 14.6863 65 18V46C65 49.3137 62.3137 52 59 52H9C5.68629 52 3 49.3137 3 46V18Z" fill={`url(#${gradId}_front)`} />
        {/* Front top bevel highlight */}
        <path d="M5 14H63" stroke={`url(#${gradId}_sheen)`} strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    </div>
  );
};

export const MacOsFileGraphic: React.FC<{ fileType?: FileType; size?: number; className?: string }> = ({
  fileType = 'docx',
  size = 64,
  className = ''
}) => {
  let badgeColor = '#2563eb';
  let badgeText = 'DOC';
  if (fileType === 'pdf') { badgeColor = '#dc2626'; badgeText = 'PDF'; }
  else if (fileType === 'pptx') { badgeColor = '#ea580c'; badgeText = 'PPT'; }
  else if (fileType === 'xlsx') { badgeColor = '#16a34a'; badgeText = 'XLS'; }
  else if (fileType === 'image') { badgeColor = '#9333ea'; badgeText = 'IMG'; }
  else if (fileType === 'zip') { badgeColor = '#475569'; badgeText = 'ZIP'; }

  return (
    <div 
      className={`relative flex items-center justify-center select-none transition-transform duration-200 group-hover:scale-105 shrink-0 ${className}`} 
      style={{ width: size, height: Math.round(size * 1.18) }}
    >
      <svg viewBox="0 0 52 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-[0_4px_7px_rgba(0,0,0,0.12)]">
        {/* Main Document Body */}
        <path d="M6 5C6 2.23858 8.23858 0 11 0H35L48 13V59C48 61.7614 45.7614 64 43 64H11C8.23858 64 6 61.7614 6 59V5Z" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.2" />
        {/* Folded Corner */}
        <path d="M35 0V13H48L35 0Z" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1.2" />
        {/* Document Content Simulation */}
        <rect x="13" y="24" width="22" height="2.5" rx="1" fill="#cbd5e1" />
        <rect x="13" y="31" width="26" height="2" rx="1" fill="#e2e8f0" />
        <rect x="13" y="37" width="20" height="2" rx="1" fill="#e2e8f0" />
      </svg>
      {/* File Type Pill Badge */}
      <span
        className="absolute bottom-1 right-0.5 px-1.5 py-0.5 rounded-[4px] text-[8.5px] font-black text-white shadow-xs tracking-wider uppercase border border-white/50"
        style={{ backgroundColor: badgeColor }}
      >
        {badgeText}
      </span>
    </div>
  );
};
