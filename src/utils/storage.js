// 本地持久化封装（AsyncStorage）
// 数据结构：
// {
//   profile: { gender, heightCm, age, birthDate, weightKg, activityFactor, targetWeight, startWeight, planDays, dailyGoal },
//   baseline: { weight, time },      // 最近一次实测体重（校准起点）
//   balanceStart: timestamp,          // 今日热量收支起算时间（新用户建档时刻，保证从 0 开始）
//   records: [                        // 热量事件
//     { id, type:'food'|'exercise'|'custom', name, kcal, time, day }
//   ],
//   weighIns: [ { id, weight, time, day } ],
//   dailySnapshots: [ { day, weight, netKcal } ], // 每日快照（折线图估算线 + 智能预测）
//   createdAt: timestamp,                         // 建档时刻（用于判断使用是否满 7 天）
//   forecast: { day, daysNeeded, targetDate, avgDeficit, reached }  // 当日智能预测缓存（每天更新一次）
//   customFoods: [ {id, name, unit, kcal, cat, emoji} ],    // 用户自定义入库的食物
//   customExercises: [ {id, name, unit, rate, cat, emoji} ],// 用户自定义入库的运动
//   achievementMeta: { [id]: timestamp },  // 每个成就首次达成时间
//   counters: {                            // 成就用累计计数器（不随数据删除回退）
//     estimateViews, unitSwitches, customSaves, chartTaps, manualWeighIns,
//     forecastSeen, buddhaOk, weighRebound
//   },
//   appMeta: { lastOpenDay, awayReturn },  // 佛系巅峰：上次打开日 / 长期离开回归待校准
// }

import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@fatloss_app_state_v1';

export const EMPTY_STATE = {
  profile: null,
  baseline: null,
  balanceStart: null,
  records: [],
  weighIns: [],
  dailySnapshots: [],
  createdAt: null,
  forecast: null,
  customFoods: [],
  customExercises: [],
  achievementMeta: {},
  counters: {
    estimateViews: 0,
    unitSwitches: 0,
    customSaves: 0,
    chartTaps: 0,
    manualWeighIns: 0,
    forecastSeen: false,
    buddhaOk: false,
    weighRebound: false,
  },
  appMeta: { lastOpenDay: null, awayReturn: null },
};

export async function loadState() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return { ...EMPTY_STATE };
    const parsed = JSON.parse(raw);
    return { ...EMPTY_STATE, ...parsed };
  } catch (e) {
    console.warn('loadState error', e);
    return { ...EMPTY_STATE };
  }
}

export async function saveState(state) {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('saveState error', e);
  }
}

export async function clearState() {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch (e) {
    console.warn('clearState error', e);
  }
}

// 日期 key：YYYY-MM-DD（本地时区）
export function dayKey(ts = Date.now()) {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// 生成唯一 id
export function makeId() {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}
