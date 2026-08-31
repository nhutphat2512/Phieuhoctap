import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Palette, 
  Sparkles, 
  RotateCcw, 
  Check, 
  Eye, 
  Save, 
  Sliders, 
  Layers, 
  SunMedium, 
  Moon, 
  CheckCircle2,
  Brush
} from 'lucide-react';
import { useStore } from '../../store';
import { 
  SeasonTheme, 
  SeasonTwoColors, 
  DEFAULT_SEASON_COLORS, 
  SEASON_PRESETS, 
  getEffectiveSeasonColors,
  getEffectiveSeasonConfig,
  applySeasonCssVariables,
  SeasonConfig
} from '../../utils/themeSeasons';

interface SeasonTabMeta {
  id: SeasonTheme;
  name: string;
  emoji: string;
  subTitle: string;
  desc: string;
}

const SEASON_TABS: SeasonTabMeta[] = [
  { id: 'festive_vn', name: 'Lễ Hội Việt Nam', emoji: '🇻🇳', subTitle: 'Cờ Đỏ & Sao Vàng', desc: 'Sắc đỏ hào hùng & ánh vàng rạng rỡ không khí lễ hội non sông' },
  { id: 'spring', name: 'Mùa Xuân', emoji: '🌸', subTitle: 'Tươi mới & Năng lượng', desc: 'Sắc xuân phấn chấn, ngập tràn sức sống tươi trẻ' },
  { id: 'summer', name: 'Mùa Hạ', emoji: '☀️', subTitle: 'Rực rỡ & Sôi động', desc: 'Tone màu biển trời & nắng hạ nhiệt huyết, tỏa sáng' },
  { id: 'autumn', name: 'Mùa Thu', emoji: '🍁', subTitle: 'Trầm ấm & Tinh tế', desc: 'Tone màu lá phong cổ điển, êm dịu và sang trọng' },
  { id: 'winter', name: 'Mùa Đông', emoji: '❄️', subTitle: 'Hiện đại & Chuyên nghiệp', desc: 'Tone hoàng gia & băng tuyết thanh lịch, sắc nét' },
];

export default function AdminThemeCustomizer() {
  const { 
    config, 
    seasonTheme, 
    setSeasonTheme, 
    setSeasonCustomColors, 
    resetSeasonCustomColors,
    theme,
    toggleTheme 
  } = useStore();

  const [activeSeason, setActiveSeason] = useState<SeasonTheme>(seasonTheme || 'festive_vn');
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Local draft state for the current seasons
  const customMap = config?.customSeasonColors || {};
  
  const [colorDrafts, setColorDrafts] = useState<Record<SeasonTheme, SeasonTwoColors>>({
    festive_vn: { ...getEffectiveSeasonColors('festive_vn', customMap) },
    spring: { ...getEffectiveSeasonColors('spring', customMap) },
    summer: { ...getEffectiveSeasonColors('summer', customMap) },
    autumn: { ...getEffectiveSeasonColors('autumn', customMap) },
    winter: { ...getEffectiveSeasonColors('winter', customMap) },
  });

  const currentDraft = colorDrafts[activeSeason];
  const defaultColors = DEFAULT_SEASON_COLORS[activeSeason];

  const handleColorChange = (key: 'primary' | 'secondary', value: string) => {
    setColorDrafts(prev => ({
      ...prev,
      [activeSeason]: {
        ...prev[activeSeason],
        [key]: value
      }
    }));
  };

  const handleNameChange = (name: string) => {
    setColorDrafts(prev => ({
      ...prev,
      [activeSeason]: {
        ...prev[activeSeason],
        name
      }
    }));
  };

  const handleSelectPreset = (preset: { name: string; primary: string; secondary: string }) => {
    setColorDrafts(prev => ({
      ...prev,
      [activeSeason]: {
        primary: preset.primary,
        secondary: preset.secondary,
        name: preset.name
      }
    }));
  };

  const handleSaveSeason = () => {
    setSeasonCustomColors({
      [activeSeason]: currentDraft
    });
    applySeasonCssVariables(activeSeason, {
      ...customMap,
      [activeSeason]: currentDraft
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleResetSeason = () => {
    if (window.confirm(`Khôi phục cài đặt 2 màu mặc định cho ${SEASON_TABS.find(s => s.id === activeSeason)?.name}?`)) {
      setColorDrafts(prev => ({
        ...prev,
        [activeSeason]: { ...DEFAULT_SEASON_COLORS[activeSeason] }
      }));
      resetSeasonCustomColors(activeSeason);
      applySeasonCssVariables(activeSeason);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2000);
    }
  };

  const handleApplyAsActiveSeason = () => {
    setSeasonTheme(activeSeason);
    applySeasonCssVariables(activeSeason, colorDrafts);
  };

  const isCurrentActiveSeason = seasonTheme === activeSeason;
  const presets = SEASON_PRESETS[activeSeason] || [];

  return (
    <div id="admin-theme-customizer" className="space-y-8 max-w-6xl mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-xs uppercase tracking-wider mb-1">
            <Palette className="w-4 h-4" />
            <span>Hệ Thống Giao Diện Đa Sắc</span>
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Tùy Chỉnh Tone Màu 4 Mùa <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-500 via-amber-500 to-indigo-500">(2 Màu / Mùa)</span>
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-3xl">
            Tùy biến bảng phối màu 2 màu tinh gọn (Màu chủ đạo & Màu điểm nhấn) cho từng mùa theo phong cách riêng. Tự động tương thích và cân bằng hoàn hảo giữa Light Mode và Dark Mode.
          </p>
        </div>

        {/* Quick Theme Switcher Trigger & Active indicator */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            id="toggle-mode-btn"
            onClick={toggleTheme}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer border border-slate-200 dark:border-slate-700"
            title="Chuyển chế độ Sáng / Tối để kiểm tra độ tương phản"
          >
            {theme === 'dark' ? (
              <>
                <SunMedium className="w-4 h-4 text-amber-400" />
                <span>Chế độ: Tối (Dark)</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-indigo-600" />
                <span>Chế độ: Sáng (Light)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Season Navigation Tabs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {SEASON_TABS.map((season) => {
          const isSelected = activeSeason === season.id;
          const seasonColors = colorDrafts[season.id];
          const isGlobalActive = seasonTheme === season.id;

          return (
            <button
              key={season.id}
              id={`tab-season-${season.id}`}
              onClick={() => setActiveSeason(season.id)}
              className={`relative p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? 'bg-white dark:bg-slate-850 border-indigo-500 dark:border-indigo-400 shadow-md ring-2 ring-indigo-500/20'
                  : 'bg-slate-50/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-850 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-2xl leading-none">{season.emoji}</span>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white leading-tight">
                      {season.name}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                      {seasonColors.name || season.subTitle}
                    </p>
                  </div>
                </div>

                {isGlobalActive && (
                  <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300/60 shrink-0">
                    Đang dùng
                  </span>
                )}
              </div>

              {/* 2 Color Swatches Indicator */}
              <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1.5">
                  <div 
                    className="w-4 h-4 rounded-full border border-black/15 dark:border-white/20 shadow-xs" 
                    style={{ backgroundColor: seasonColors.primary }} 
                    title={`Màu chính: ${seasonColors.primary}`}
                  />
                  <div 
                    className="w-4 h-4 rounded-full border border-black/15 dark:border-white/20 shadow-xs" 
                    style={{ backgroundColor: seasonColors.secondary }} 
                    title={`Màu phụ: ${seasonColors.secondary}`}
                  />
                </div>
                <span className="text-[10px] font-semibold text-slate-400">2 màu</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Editing Card & Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: 2 Color Pickers & Presets (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-6">
            
            {/* Active Season Title & Status */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">{SEASON_TABS.find(s => s.id === activeSeason)?.emoji}</span>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                    Cấu Hình Bảng Màu: {SEASON_TABS.find(s => s.id === activeSeason)?.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Mỗi mùa chỉ gồm đúng 2 thông số màu để giữ giao diện tối giản, sang trọng và chuẩn thẩm mỹ.
                  </p>
                </div>
              </div>

              <button
                id="reset-season-btn"
                onClick={handleResetSeason}
                className="flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 font-bold px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Khôi phục 2 màu mặc định ban đầu"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Mặc định</span>
              </button>
            </div>

            {/* Custom Name input */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                Tên phong cách phối màu
              </label>
              <input
                id="season-palette-name-input"
                type="text"
                value={currentDraft.name || ''}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="VD: Hoa Đào & Lộc Biếc"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* The 2 Color Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Color 1: Primary */}
              <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: currentDraft.primary }} />
                    Màu 1: Chủ Đạo (Primary)
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400">Nút bấm & Tiêu đề</span>
                </div>

                <div className="flex items-center gap-3">
                  {/* Visual Color Well Box */}
                  <label className="relative w-12 h-12 rounded-xl cursor-pointer overflow-hidden border-2 border-white dark:border-slate-800 shadow-sm shrink-0 flex items-center justify-center">
                    <input
                      id="color-picker-primary"
                      type="color"
                      value={currentDraft.primary}
                      onChange={(e) => handleColorChange('primary', e.target.value)}
                      className="absolute -top-4 -left-4 w-20 h-20 cursor-pointer opacity-0"
                    />
                    <div 
                      className="w-full h-full" 
                      style={{ backgroundColor: currentDraft.primary }} 
                    />
                  </label>

                  <div className="flex-1">
                    <input
                      id="color-hex-primary"
                      type="text"
                      value={currentDraft.primary}
                      onChange={(e) => handleColorChange('primary', e.target.value)}
                      placeholder="#f43f5e"
                      className="w-full font-mono font-bold text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 uppercase"
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Mặc định: {defaultColors.primary}
                    </span>
                  </div>
                </div>
              </div>

              {/* Color 2: Secondary */}
              <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: currentDraft.secondary }} />
                    Màu 2: Điểm Nhấn (Secondary)
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400">Gradient & Badge</span>
                </div>

                <div className="flex items-center gap-3">
                  {/* Visual Color Well Box */}
                  <label className="relative w-12 h-12 rounded-xl cursor-pointer overflow-hidden border-2 border-white dark:border-slate-800 shadow-sm shrink-0 flex items-center justify-center">
                    <input
                      id="color-picker-secondary"
                      type="color"
                      value={currentDraft.secondary}
                      onChange={(e) => handleColorChange('secondary', e.target.value)}
                      className="absolute -top-4 -left-4 w-20 h-20 cursor-pointer opacity-0"
                    />
                    <div 
                      className="w-full h-full" 
                      style={{ backgroundColor: currentDraft.secondary }} 
                    />
                  </label>

                  <div className="flex-1">
                    <input
                      id="color-hex-secondary"
                      type="text"
                      value={currentDraft.secondary}
                      onChange={(e) => handleColorChange('secondary', e.target.value)}
                      placeholder="#10b981"
                      className="w-full font-mono font-bold text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 uppercase"
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Mặc định: {defaultColors.secondary}
                    </span>
                  </div>
                </div>
              </div>

            </div>

            {/* Presets Selection */}
            <div>
              <div className="flex items-center gap-1.5 mb-2.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Gợi ý phối 2 màu chuẩn thẩm mỹ ({SEASON_TABS.find(s => s.id === activeSeason)?.name})
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {presets.map((preset, idx) => {
                  const isMatch = currentDraft.primary.toLowerCase() === preset.primary.toLowerCase() && 
                                 currentDraft.secondary.toLowerCase() === preset.secondary.toLowerCase();

                  return (
                    <button
                      key={idx}
                      id={`preset-btn-${activeSeason}-${idx}`}
                      onClick={() => handleSelectPreset(preset)}
                      className={`flex items-center justify-between p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isMatch
                          ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-500 text-indigo-950 dark:text-indigo-200 ring-1 ring-indigo-500'
                          : 'bg-slate-50/50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div className="flex items-center -space-x-1">
                          <span 
                            className="w-4 h-4 rounded-full border border-black/10 dark:border-white/20 shadow-2xs z-10" 
                            style={{ backgroundColor: preset.primary }} 
                          />
                          <span 
                            className="w-4 h-4 rounded-full border border-black/10 dark:border-white/20 shadow-2xs z-0" 
                            style={{ backgroundColor: preset.secondary }} 
                          />
                        </div>
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          {preset.name}
                        </span>
                      </div>

                      {isMatch && <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                id="save-season-theme-btn"
                onClick={handleSaveSeason}
                className="w-full sm:flex-1 flex items-center justify-center gap-2 py-3 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm shadow-md transition-all active:scale-[0.98] cursor-pointer"
              >
                {savedSuccess ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 animate-bounce" />
                    <span>ĐÃ LƯU THÀNH CÔNG!</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>LƯU CẤU HÌNH {SEASON_TABS.find(s => s.id === activeSeason)?.name.toUpperCase()}</span>
                  </>
                )}
              </button>

              <button
                id="apply-season-now-btn"
                onClick={handleApplyAsActiveSeason}
                className={`w-full sm:w-auto flex items-center justify-center gap-2 py-3 px-4 rounded-2xl border font-bold text-xs transition-all cursor-pointer ${
                  isCurrentActiveSeason
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Eye className="w-4 h-4" />
                <span>{isCurrentActiveSeason ? 'Mùa đang hiển thị' : 'Xem hiệu ứng ngay'}</span>
              </button>
            </div>

          </div>
        </div>

        {/* Right Column: Live Interactive Preview Card (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-indigo-500" />
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
                  Xem Trước Trực Quan (Live Preview)
                </h3>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
              </span>
            </div>

            {/* Preview Card Component */}
            <div 
              className="p-5 rounded-2xl border transition-all duration-300 relative overflow-hidden"
              style={{
                borderColor: currentDraft.primary + '40',
                background: theme === 'dark' 
                  ? `linear-gradient(135deg, rgba(15, 23, 42, 0.95), ${currentDraft.primary}12)`
                  : `linear-gradient(135deg, rgba(255, 255, 255, 0.95), ${currentDraft.primary}08)`,
                boxShadow: `0 10px 25px -5px ${currentDraft.primary}18`
              }}
            >
              {/* Top Row with Badge & Emoji */}
              <div className="flex items-center justify-between mb-4">
                <span 
                  className="text-xs font-black uppercase px-3 py-1 rounded-full border shadow-2xs"
                  style={{
                    backgroundColor: currentDraft.secondary + (theme === 'dark' ? '25' : '15'),
                    color: currentDraft.secondary,
                    borderColor: currentDraft.secondary + '50'
                  }}
                >
                  {SEASON_TABS.find(s => s.id === activeSeason)?.emoji} {currentDraft.name || SEASON_TABS.find(s => s.id === activeSeason)?.name}
                </span>

                <span className="text-xs font-mono font-bold text-slate-400">
                  {currentDraft.primary} • {currentDraft.secondary}
                </span>
              </div>

              {/* Title with Gradient between the 2 colors */}
              <h4 
                className="text-xl font-black mb-2 tracking-tight"
                style={{
                  background: `linear-gradient(to right, ${currentDraft.primary}, ${currentDraft.secondary})`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent'
                }}
              >
                Phiếu Học Tập & Báo Điểm Tự Động
              </h4>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-5">
                Giao diện quản lý học tập thông minh chuẩn GDPT 2026. Tự động áp dụng cặp màu hài hòa trên toàn bộ các bảng điều khiển, thẻ thống kê và hiệu ứng chuyển động.
              </p>

              {/* Sample Action Button */}
              <div className="space-y-3">
                <button
                  className="w-full py-3 px-4 rounded-xl text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                  style={{
                    background: `linear-gradient(135deg, ${currentDraft.primary}, ${currentDraft.secondary})`,
                    boxShadow: `0 4px 14px 0 ${currentDraft.primary}40`
                  }}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>XUẤT PHIẾU BÁO ĐIỂM (MẪU NÚT BẤM)</span>
                </button>

                <div className="flex items-center justify-between gap-2 pt-2">
                  {/* Outline Mini Button */}
                  <button
                    className="flex-1 py-2 px-3 rounded-lg border font-bold text-[11px] transition-all text-center"
                    style={{
                      borderColor: currentDraft.primary,
                      color: currentDraft.primary,
                      backgroundColor: currentDraft.primary + '10'
                    }}
                  >
                    Xem Chi Tiết
                  </button>

                  <button
                    className="flex-1 py-2 px-3 rounded-lg border font-bold text-[11px] transition-all text-center"
                    style={{
                      borderColor: currentDraft.secondary,
                      color: currentDraft.secondary,
                      backgroundColor: currentDraft.secondary + '10'
                    }}
                  >
                    Tải Về PDF
                  </button>
                </div>
              </div>
            </div>

            {/* Color Specifications Guide */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs space-y-2 text-slate-600 dark:text-slate-400">
              <div className="font-bold text-slate-850 dark:text-white flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-indigo-500" />
                <span>Quy chuẩn 2 màu hệ thống:</span>
              </div>
              <ul className="list-disc list-inside space-y-1 pl-1 text-[11px] leading-relaxed">
                <li><strong className="text-slate-800 dark:text-slate-200">Màu 1 (Chủ đạo):</strong> Dùng cho tiêu đề chính, các nút bấm trung tâm, viền nổi bật và hiệu ứng ánh sáng nền canvas.</li>
                <li><strong className="text-slate-800 dark:text-slate-200">Màu 2 (Điểm nhấn):</strong> Dùng cho đuôi dải gradient, thẻ trạng thái badge, thông số tiến độ và chi tiết phụ.</li>
              </ul>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
