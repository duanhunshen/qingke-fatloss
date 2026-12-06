// 智能预测模块（纯函数）：根据过去 N 天的平均热量缺口预测达标日期。
import { KCAL_PER_KG } from './calculations';
import { startOfDay, dayKey } from './date';

// 应用已使用天数：从建档时刻算起（含今天）
export function usageDays(createdAt, now = Date.now()) {
  if (!createdAt) return 0;
  const start = startOfDay(createdAt);
  const today = startOfDay(now);
  return Math.floor((today - start) / 86400000) + 1;
}

// 计算过去 windowDays 天（不含今天，今天尚未结束）的平均每日热量缺口（kcal，正数=赤字）
// snapshots: [{ day, weight, netKcal, closed }]，netKcal 为当天净收支（负=赤字）
// closed=true 表示当天已结束后的完整统计，优先采用
// 返回 { avgDeficit, sampleCount, enough }，enough 表示是否有足够样本
export function avgDeficit(snapshots, windowDays = 7, now = Date.now()) {
  const today = startOfDay(now);
  const keys = new Set();
  for (let i = 1; i <= windowDays; i++) {
    keys.add(dayKey(today - i * 86400000));
  }
  const byDay = new Map();
  snapshots.forEach((s) => {
    if (!keys.has(s.day) || typeof s.netKcal !== 'number') return;
    const prev = byDay.get(s.day);
    if (!prev || (s.closed && !prev.closed)) byDay.set(s.day, s);
  });
  const vals = [...byDay.values()].map((s) => -s.netKcal);
  if (!vals.length) return { avgDeficit: 0, sampleCount: 0, enough: false };
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  return { avgDeficit: avg, sampleCount: vals.length, enough: true };
}

// 根据平均缺口预测达标日期
// currentWeight/targetWeight 单位 kg，avgDeficitKcal 正数=每日赤字
// 返回 { daysNeeded, targetDate(ms), valid }；缺口<=0 时无效（无法预测）
export function predictGoalDate(currentWeight, targetWeight, avgDeficitKcal, now = Date.now()) {
  const remainKg = Math.max(0, currentWeight - targetWeight);
  if (remainKg <= 0) {
    return { daysNeeded: 0, targetDate: now, valid: true, reached: true };
  }
  if (!(avgDeficitKcal > 0)) {
    return { daysNeeded: Infinity, targetDate: null, valid: false, reached: false };
  }
  const needKcal = remainKg * KCAL_PER_KG;
  const daysNeeded = Math.ceil(needKcal / avgDeficitKcal);
  const targetDate = startOfDay(now) + daysNeeded * 86400000;
  return { daysNeeded, targetDate, valid: true, reached: false };
}

// 判断是否应该更新预测（每天首次打开时更新一次）
export function shouldRefreshForecast(forecast, todayKey) {
  return !forecast || forecast.day !== todayKey;
}
