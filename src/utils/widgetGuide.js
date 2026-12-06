// 桌面小组件省电策略引导：状态检测 + 持久化 + 跳转系统设置
// 只在 Android 生效；MIUI 上需要「省电策略 = 无限制」小组件才能后台自走时。
import { Platform, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PROMPT_KEY = '@qingke_widget_guide_prompt_v1';
const NEVER_KEY = '@qingke_widget_guide_never_v1';
const REPROMPT_MS = 24 * 60 * 60 * 1000; // 稍后再说后，24 小时内不再打扰

let nativeCache;
function nativeModule() {
  if (Platform.OS !== 'android') return null;
  if (nativeCache !== undefined) return nativeCache;
  try {
    // eslint-disable-next-line global-require
    const { requireNativeModule } = require('expo');
    nativeCache = requireNativeModule('ExpoWidgets') || null;
  } catch (e) {
    nativeCache = null;
  }
  return nativeCache;
}

// 是否已把轻刻小组件添加到桌面（4×2 或 2×2 任一）
export function hasQingkeWidget() {
  const m = nativeModule();
  if (!m || typeof m.hasQingkeWidget !== 'function') return false;
  try {
    return !!m.hasQingkeWidget();
  } catch (e) {
    return false;
  }
}

// 系统是否已开启「省电策略 = 无限制」（忽略电池优化）
// 检测不到时返回 true，避免在未知机型上误弹引导
export function isIgnoringBatteryOptimizations() {
  const m = nativeModule();
  if (!m || typeof m.isIgnoringBatteryOptimizations !== 'function') return true;
  try {
    return !!m.isIgnoringBatteryOptimizations();
  } catch (e) {
    return true;
  }
}

export async function isNeverPrompt() {
  try {
    return (await AsyncStorage.getItem(NEVER_KEY)) === '1';
  } catch (e) {
    return false;
  }
}

export async function setNeverPrompt() {
  try {
    await AsyncStorage.setItem(NEVER_KEY, '1');
  } catch (e) {
    // 忽略写入失败
  }
}

export async function shouldPrompt() {
  if (await isNeverPrompt()) return false;
  try {
    const raw = await AsyncStorage.getItem(PROMPT_KEY);
    if (!raw) return true;
    const last = Number(raw);
    if (!last || Number.isNaN(last)) return true;
    return Date.now() - last >= REPROMPT_MS;
  } catch (e) {
    return true;
  }
}

// 弹窗出现时记录一次；「去设置」与「稍后再说」都算一次提示
export async function markPrompted() {
  try {
    await AsyncStorage.setItem(PROMPT_KEY, String(Date.now()));
  } catch (e) {
    // 忽略写入失败
  }
}

// 打开系统「应用详情」设置页（含省电策略入口）
export function openBatterySettings() {
  try {
    Linking.openSettings();
  } catch (e) {
    // 部分机型 openSettings 不可用，静默失败；弹窗内保留文字步骤兜底
  }
}
