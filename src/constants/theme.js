// 全局主题：颜色 / 尺寸 / 字体
// 设计基调：清爽、有活力；支持原版（浅色）、深色模式与跟随系统

import { Platform, StatusBar } from 'react-native';

// 顶部安全留白：避开状态栏、刘海与挖孔摄像头，不依赖额外原生库
export const SAFE_TOP = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 44;

// 原版（浅色）
export const LIGHT_COLORS = {
  primary: '#16A34A',
  primaryDark: '#15803D',
  primaryLight: '#DCFCE7',
  accent: '#F59E0B',
  burnt: '#EA580C',
  bg: '#F5F7F6',
  surface: '#FFFFFF',
  surface2: '#F0F4F1',
  text: '#1A2B23',
  textSub: '#6B7C72',
  textMuted: '#9AA8A0',
  tabIdle: '#8C9A91',
  border: '#E4EBE6',
  deficit: '#16A34A',
  surplus: '#DC2626',
  weightDown: '#16A34A',
  weightUp: '#DC2626',
  weightFlat: '#6B7C72',
  chartEstimate: '#94A3B8',
  chartMeasured: '#16A34A',
  white: '#FFFFFF',
  black: '#0F172A',
  overlay: 'rgba(15,23,42,0.45)',
  warmSoft: '#FFF3E0',
  warnSoft: '#FFF7ED',
  dangerSoft: '#FEE2E2',
  dangerTint: '#FEF2F2',
  shadow: '#0F172A',
  onPrimary: '#FFFFFF',
};

// 深色模式：纯黑与微信风格的中间值，近黑深灰，兼顾省电与层次；仅保留必要的品牌强调色
export const DARK_COLORS = {
  primary: '#4ADE80',
  primaryDark: '#86EFAC',
  primaryLight: 'rgba(74,222,128,0.14)',
  accent: '#FBBF24',
  burnt: '#FB923C',
  bg: '#0D0D0D',
  surface: '#1A1A1A',
  surface2: '#242424',
  text: '#FFFFFF',
  textSub: '#B4B4B4',
  textMuted: '#848484',
  tabIdle: '#848484',
  border: '#333333',
  deficit: '#4ADE80',
  surplus: '#F87171',
  weightDown: '#4ADE80',
  weightUp: '#F87171',
  weightFlat: '#B4B4B4',
  chartEstimate: '#7A7A7A',
  chartMeasured: '#4ADE80',
  white: '#FFFFFF',
  black: '#0F172A',
  overlay: 'rgba(0,0,0,0.74)',
  warmSoft: 'rgba(251,191,36,0.12)',
  warnSoft: 'rgba(251,146,60,0.12)',
  dangerSoft: 'rgba(248,113,113,0.14)',
  dangerTint: 'rgba(248,113,113,0.08)',
  shadow: '#000000',
  onPrimary: '#111111',
};

// 兼容旧引用；新代码请使用 useTheme().colors
export const COLORS = LIGHT_COLORS;

export const SIZE = {
  xs: 11,
  sm: 13,
  base: 15,
  lg: 18,
  xl: 24,
  xxl: 34,
  hero: 52,
};

export const RADIUS = {
  sm: 8,
  md: 14,
  lg: 20,
  pill: 999,
};

export const SPACE = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
};

// 通用卡片阴影
export const SHADOW = {
  shadowColor: '#0F172A',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.06,
  shadowRadius: 10,
  elevation: 3,
};
