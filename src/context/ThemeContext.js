import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LIGHT_COLORS, DARK_COLORS } from '../constants/theme';

const KEY = 'qingke_theme_mode';

export const THEME_OPTIONS = [
  { key: 'light', label: '原版', hint: '清新浅色' },
  { key: 'dark', label: '深色', hint: '夜间护眼' },
  { key: 'system', label: '跟随系统', hint: '自动切换' },
];

const ThemeContext = createContext(null);

function systemIsDark() {
  try {
    return Appearance.getColorScheme() === 'dark';
  } catch (e) {
    return false;
  }
}

export function ThemeProvider({ children }) {
  const [mode, setModeState] = useState('light');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(KEY);
        if (alive && (saved === 'light' || saved === 'dark' || saved === 'system')) {
          setModeState(saved);
        }
      } catch (e) {
        // 存储不可用时保持原版
      }
    })();
    return () => { alive = false; };
  }, []);

  const setMode = useCallback((next) => {
    if (!['light', 'dark', 'system'].includes(next)) return;
    setModeState(next);
    AsyncStorage.setItem(KEY, next).catch(() => {});
  }, []);

  // 跟随系统：监听系统外观变化
  const [sysDark, setSysDark] = useState(systemIsDark);
  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setSysDark(colorScheme === 'dark');
    });
    return () => sub && sub.remove && sub.remove();
  }, []);

  const isDark = mode === 'dark' || (mode === 'system' && sysDark);
  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;

  const value = useMemo(() => ({ mode, setMode, isDark, colors }), [mode, setMode, isDark, colors]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme 必须在 ThemeProvider 内使用');
  return ctx;
}

// 样式工厂：配色变化时重新生成 StyleSheet，避免颜色被缓存成旧值
export function useStyles(factory) {
  const { colors } = useTheme();
  return useMemo(() => factory(colors), [colors, factory]);
}
