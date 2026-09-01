export type SeasonTheme = 'festive_vn' | 'spring' | 'summer' | 'autumn' | 'winter';

export interface SeasonTwoColors {
  primary: string;   // Màu chủ đạo (ví dụ: #DA251D)
  secondary: string; // Màu điểm nhấn (ví dụ: #FFCD00)
  name?: string;     // Tên phối màu (tùy chọn)
}

export type SeasonThemeCustomMap = Record<SeasonTheme, SeasonTwoColors>;

export interface SeasonPresetPair {
  name: string;
  primary: string;
  secondary: string;
}

export interface SeasonConfig {
  id: SeasonTheme;
  name: string;
  subTitle: string;
  emoji: string;
  description: string;
  previewColors: [string, string]; // Đúng 2 màu mỗi mùa
  primaryColor: string;
  secondaryColor: string;
  gradientText: string;
  gradientButton: string;
  gradientButtonHover: string;
  glowColor1Light: string;
  glowColor2Light: string;
  glowColor1Dark: string;
  glowColor2Dark: string;
  accentBorderLight: string;
  accentBorderDark: string;
  accentBgLight: string;
  accentBgDark: string;
  badgeClass: string;
  canvasRgbLight: { r: number; g: number; b: number };
  canvasRgbDark: { r: number; g: number; b: number };
  rippleRgbLight: { r: number; g: number; b: number };
  rippleRgbDark: { r: number; g: number; b: number };
}

export const DEFAULT_SEASON_COLORS: SeasonThemeCustomMap = {
  festive_vn: {
    primary: '#DA251D',
    secondary: '#FFCD00',
    name: 'Cờ Đỏ Sao Vàng & Vàng Kim'
  },
  spring: {
    primary: '#f43f5e',
    secondary: '#10b981',
    name: 'Hoa Đào & Lộc Biếc'
  },
  summer: {
    primary: '#0284c7',
    secondary: '#f59e0b',
    name: 'Biển Xanh & Nắng Vàng'
  },
  autumn: {
    primary: '#d97706',
    secondary: '#ea580c',
    name: 'Lá Phong & Hổ Phách'
  },
  winter: {
    primary: '#4f46e5',
    secondary: '#06b6d4',
    name: 'Hoàng Gia & Băng Tuyết'
  }
};

export const SEASON_PRESETS: Record<SeasonTheme, SeasonPresetPair[]> = {
  festive_vn: [
    { name: 'Cờ Đỏ & Sao Vàng (Mặc định)', primary: '#DA251D', secondary: '#FFCD00' },
    { name: 'Hào Khí & Ánh Vàng Rực Rỡ', primary: '#DC2626', secondary: '#F59E0B' },
    { name: 'Đỏ Thắm Lễ Hội & Hổ Phách', primary: '#BE123C', secondary: '#FBBF24' },
    { name: 'Quốc Kỳ & Ngôi Sao Sáng', primary: '#B91C1C', secondary: '#FEF08A' },
  ],
  spring: [
    { name: 'Hoa Đào & Lộc Biếc (Mặc định)', primary: '#f43f5e', secondary: '#10b981' },
    { name: 'Mai Vàng & Chồi Non', primary: '#eab308', secondary: '#22c55e' },
    { name: 'Anh Đào & Tử Đinh Hương', primary: '#ec4899', secondary: '#8b5cf6' },
    { name: 'Hồng Phấn & Bạc Hà', primary: '#fb7185', secondary: '#14b8a6' },
  ],
  summer: [
    { name: 'Biển Xanh & Nắng Vàng (Mặc định)', primary: '#0284c7', secondary: '#f59e0b' },
    { name: 'Đại Dương & Cam San Hô', primary: '#0ea5e9', secondary: '#f97316' },
    { name: 'Xanh Nhiệt Đới & Vàng Chanh', primary: '#059669', secondary: '#eab308' },
    { name: 'Hoàng Hôn Biển & Tím Chiều', primary: '#3b82f6', secondary: '#d946ef' },
  ],
  autumn: [
    { name: 'Lá Phong & Hổ Phách (Mặc định)', primary: '#d97706', secondary: '#ea580c' },
    { name: 'Quế Nâu & Vàng Mật Ong', primary: '#b45309', secondary: '#f59e0b' },
    { name: 'Gỗ Trầm & Đỏ Rượu Vang', primary: '#9a3412', secondary: '#be123c' },
    { name: 'Rừng Chiều & Cát Vàng', primary: '#c2410c', secondary: '#ca8a04' },
  ],
  winter: [
    { name: 'Hoàng Gia & Băng Tuyết (Mặc định)', primary: '#4f46e5', secondary: '#06b6d4' },
    { name: 'Tím Huyền Bí & Xanh Dạ Quang', primary: '#7c3aed', secondary: '#38bdf8' },
    { name: 'Đêm Cực Quang & Ngọc Lục Bảo', primary: '#2563eb', secondary: '#10b981' },
    { name: 'Bão Tuyết & Xám Bạc', primary: '#475569', secondary: '#0ea5e9' },
  ]
};

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const cleanHex = hex.replace('#', '').trim();
  let fullHex = cleanHex;
  if (cleanHex.length === 3) {
    fullHex = cleanHex.split('').map(c => c + c).join('');
  }
  const num = parseInt(fullHex, 16);
  if (isNaN(num) || fullHex.length !== 6) {
    return { r: 218, g: 37, b: 29 }; // Fallback Red VN
  }
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getEffectiveSeasonColors(
  season: SeasonTheme,
  customMap?: Partial<SeasonThemeCustomMap> | null
): SeasonTwoColors {
  const defaultColors = DEFAULT_SEASON_COLORS[season] || DEFAULT_SEASON_COLORS.festive_vn || DEFAULT_SEASON_COLORS.winter;
  if (!customMap || !customMap[season]) {
    return defaultColors;
  }
  const custom = customMap[season]!;
  return {
    primary: custom.primary || defaultColors.primary,
    secondary: custom.secondary || defaultColors.secondary,
    name: custom.name || defaultColors.name
  };
}

export const SEASON_THEMES: Record<SeasonTheme, SeasonConfig> = {
  festive_vn: {
    id: 'festive_vn',
    name: 'Lễ Hội Việt Nam',
    subTitle: 'Cờ Đỏ & Sao Vàng',
    emoji: '🇻🇳',
    description: 'Sắc đỏ cờ Tổ quốc hào hùng hòa cùng ánh sao vàng rạng rỡ, mang đậm không khí lễ hội non sông và niềm tự hào Việt Nam.',
    previewColors: ['#DA251D', '#FFCD00'],
    primaryColor: '#DA251D',
    secondaryColor: '#FFCD00',
    gradientText: 'from-red-600 via-rose-600 to-amber-500 dark:from-red-400 dark:via-rose-300 dark:to-amber-300',
    gradientButton: 'from-red-600 to-amber-500',
    gradientButtonHover: 'from-red-700 to-amber-600',
    glowColor1Light: 'rgba(218, 37, 29, 0.16)',
    glowColor2Light: 'rgba(255, 205, 0, 0.14)',
    glowColor1Dark: 'rgba(218, 37, 29, 0.24)',
    glowColor2Dark: 'rgba(255, 205, 0, 0.18)',
    accentBorderLight: 'border-red-200/90',
    accentBorderDark: 'dark:border-red-800/60',
    accentBgLight: 'bg-red-50/80',
    accentBgDark: 'dark:bg-red-950/40',
    badgeClass: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/60',
    canvasRgbLight: { r: 218, g: 37, b: 29 },
    canvasRgbDark: { r: 239, g: 68, b: 68 },
    rippleRgbLight: { r: 218, g: 37, b: 29 },
    rippleRgbDark: { r: 255, g: 205, b: 0 },
  },
  spring: {
    id: 'spring',
    name: 'Mùa Xuân',
    subTitle: 'Hoa Đào & Lộc Biếc',
    emoji: '🌸',
    description: 'Sắc hồng hoa anh đào kết hợp lộc biếc mùa xuân tươi mới, dịu mát và tràn đầy năng lượng tích cực.',
    previewColors: ['#f43f5e', '#10b981'],
    primaryColor: '#f43f5e',
    secondaryColor: '#10b981',
    gradientText: 'from-rose-500 to-emerald-500 dark:from-rose-400 dark:to-emerald-400',
    gradientButton: 'from-rose-600 to-emerald-600',
    gradientButtonHover: 'from-rose-700 to-emerald-700',
    glowColor1Light: 'rgba(244, 63, 94, 0.14)',
    glowColor2Light: 'rgba(16, 185, 129, 0.12)',
    glowColor1Dark: 'rgba(244, 63, 94, 0.20)',
    glowColor2Dark: 'rgba(16, 185, 129, 0.15)',
    accentBorderLight: 'border-rose-200/80',
    accentBorderDark: 'dark:border-rose-800/60',
    accentBgLight: 'bg-rose-50/80',
    accentBgDark: 'dark:bg-rose-950/40',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60',
    canvasRgbLight: { r: 244, g: 63, b: 94 },
    canvasRgbDark: { r: 251, g: 113, b: 133 },
    rippleRgbLight: { r: 244, g: 63, b: 94 },
    rippleRgbDark: { r: 251, g: 113, b: 133 },
  },
  summer: {
    id: 'summer',
    name: 'Mùa Hạ',
    subTitle: 'Biển Xanh & Nắng Vàng',
    emoji: '☀️',
    description: 'Sắc xanh dương đại dương mát lành hòa quyện cùng ánh nắng vàng nhiệt đới năng động, rực rỡ.',
    previewColors: ['#0284c7', '#f59e0b'],
    primaryColor: '#0284c7',
    secondaryColor: '#f59e0b',
    gradientText: 'from-sky-500 to-amber-500 dark:from-sky-400 dark:to-amber-400',
    gradientButton: 'from-sky-600 to-amber-500',
    gradientButtonHover: 'from-sky-700 to-amber-600',
    glowColor1Light: 'rgba(2, 132, 199, 0.14)',
    glowColor2Light: 'rgba(245, 158, 11, 0.12)',
    glowColor1Dark: 'rgba(2, 132, 199, 0.22)',
    glowColor2Dark: 'rgba(245, 158, 11, 0.15)',
    accentBorderLight: 'border-sky-200/80',
    accentBorderDark: 'dark:border-sky-800/60',
    accentBgLight: 'bg-sky-50/80',
    accentBgDark: 'dark:bg-sky-950/40',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/60',
    canvasRgbLight: { r: 2, g: 132, b: 199 },
    canvasRgbDark: { r: 56, g: 189, b: 248 },
    rippleRgbLight: { r: 2, g: 132, b: 199 },
    rippleRgbDark: { r: 56, g: 189, b: 248 },
  },
  autumn: {
    id: 'autumn',
    name: 'Mùa Thu',
    subTitle: 'Lá Phong & Hổ Phách',
    emoji: '🍁',
    description: 'Sắc lá phong vàng cam ấm áp, êm dịu, mang đậm phong thái trầm ấm, sâu lắng và tinh tế.',
    previewColors: ['#d97706', '#ea580c'],
    primaryColor: '#d97706',
    secondaryColor: '#ea580c',
    gradientText: 'from-amber-600 to-orange-500 dark:from-amber-400 dark:to-orange-400',
    gradientButton: 'from-amber-600 to-orange-600',
    gradientButtonHover: 'from-amber-700 to-orange-700',
    glowColor1Light: 'rgba(217, 119, 6, 0.15)',
    glowColor2Light: 'rgba(234, 88, 12, 0.12)',
    glowColor1Dark: 'rgba(217, 119, 6, 0.22)',
    glowColor2Dark: 'rgba(234, 88, 12, 0.16)',
    accentBorderLight: 'border-amber-200/80',
    accentBorderDark: 'dark:border-amber-800/60',
    accentBgLight: 'bg-amber-50/80',
    accentBgDark: 'dark:bg-amber-950/40',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60',
    canvasRgbLight: { r: 217, g: 119, b: 6 },
    canvasRgbDark: { r: 251, g: 146, b: 60 },
    rippleRgbLight: { r: 217, g: 119, b: 6 },
    rippleRgbDark: { r: 251, g: 146, b: 60 },
  },
  winter: {
    id: 'winter',
    name: 'Mùa Đông',
    subTitle: 'Hoàng Gia & Băng Tuyết',
    emoji: '❄️',
    description: 'Sắc xanh chàm hoàng gia & băng tuyết thanh lịch, huyền bí và cực kỳ hiện đại, chuyên nghiệp.',
    previewColors: ['#4f46e5', '#06b6d4'],
    primaryColor: '#4f46e5',
    secondaryColor: '#06b6d4',
    gradientText: 'from-indigo-600 to-cyan-600 dark:from-indigo-400 dark:to-cyan-400',
    gradientButton: 'from-indigo-600 to-cyan-600',
    gradientButtonHover: 'from-indigo-700 to-cyan-700',
    glowColor1Light: 'rgba(79, 70, 229, 0.14)',
    glowColor2Light: 'rgba(6, 182, 212, 0.12)',
    glowColor1Dark: 'rgba(99, 102, 241, 0.22)',
    glowColor2Dark: 'rgba(6, 182, 212, 0.15)',
    accentBorderLight: 'border-indigo-200/80',
    accentBorderDark: 'dark:border-indigo-800/60',
    accentBgLight: 'bg-indigo-50/80',
    accentBgDark: 'dark:bg-indigo-950/40',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60',
    canvasRgbLight: { r: 79, g: 70, b: 229 },
    canvasRgbDark: { r: 129, g: 140, b: 248 },
    rippleRgbLight: { r: 79, g: 70, b: 229 },
    rippleRgbDark: { r: 129, g: 140, b: 248 },
  },
};

export function getEffectiveSeasonConfig(
  season: SeasonTheme,
  customMap?: Partial<SeasonThemeCustomMap> | null
): SeasonConfig {
  const baseConfig = SEASON_THEMES[season] || SEASON_THEMES.festive_vn || SEASON_THEMES.winter;
  const colors = getEffectiveSeasonColors(season, customMap);
  const primaryRgb = hexToRgb(colors.primary);
  const secondaryRgb = hexToRgb(colors.secondary);

  return {
    ...baseConfig,
    name: colors.name || baseConfig.name,
    subTitle: colors.name || baseConfig.subTitle,
    previewColors: [colors.primary, colors.secondary],
    primaryColor: colors.primary,
    secondaryColor: colors.secondary,
    glowColor1Light: `rgba(${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}, 0.14)`,
    glowColor2Light: `rgba(${secondaryRgb.r}, ${secondaryRgb.g}, ${secondaryRgb.b}, 0.12)`,
    glowColor1Dark: `rgba(${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}, 0.22)`,
    glowColor2Dark: `rgba(${secondaryRgb.r}, ${secondaryRgb.g}, ${secondaryRgb.b}, 0.16)`,
    canvasRgbLight: primaryRgb,
    canvasRgbDark: primaryRgb,
    rippleRgbLight: primaryRgb,
    rippleRgbDark: primaryRgb,
  };
}

export function applySeasonCssVariables(
  season: SeasonTheme,
  customMap?: Partial<SeasonThemeCustomMap> | null
) {
  if (typeof document === 'undefined') return;
  const colors = getEffectiveSeasonColors(season, customMap);
  const primaryRgb = hexToRgb(colors.primary);
  const secondaryRgb = hexToRgb(colors.secondary);
  const root = document.documentElement;

  root.style.setProperty('--season-primary', colors.primary);
  root.style.setProperty('--season-secondary', colors.secondary);
  root.style.setProperty('--season-primary-rgb', `${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}`);
  root.style.setProperty('--season-secondary-rgb', `${secondaryRgb.r}, ${secondaryRgb.g}, ${secondaryRgb.b}`);
  root.style.setProperty('--season-glow-1', `rgba(${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}, 0.14)`);
  root.style.setProperty('--season-glow-2', `rgba(${secondaryRgb.r}, ${secondaryRgb.g}, ${secondaryRgb.b}, 0.12)`);
}

