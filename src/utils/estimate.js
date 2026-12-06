// 估算核心：根据本地 state 与当前时间推算体重、热量收支
// 独立成模块，供 UI（AppContext）与后台任务共用，避免循环依赖

import {
  calcBMR,
  calcTDEE,
  burnPerSecond,
  estimateWeight,
  dailyBalance,
  round,
} from './calculations';
import { startOfDay } from './date';

export function computeEstimate(state, now) {
  const p = state.profile;
  const baseline = state.baseline;

  // 起点之后的“主动热量”累计：摄入为正，消耗为负
  let netIntake = 0;
  for (const r of state.records) {
    if (r.time > baseline.time) netIntake += r.kcal;
  }

  const bmr = calcBMR({
    gender: p.gender,
    weightKg: baseline.weight,
    heightCm: p.heightCm,
    age: p.age,
  });

  const est = estimateWeight({
    baselineWeight: baseline.weight,
    baselineTime: baseline.time,
    netIntake,
    now,
    bmr,
    activityFactor: p.activityFactor || 1.2,
  });

  // 今日起算点：新用户从建档时刻开始，跨天后自动回到当日零点
  const todayStart = startOfDay(now);
  const effectiveStart = Math.max(todayStart, state.balanceStart || todayStart);
  const todayRecords = state.records.filter((r) => r.time >= effectiveStart && r.time <= now);
  const tdee = calcTDEE(bmr, p.activityFactor || 1.2);
  const basalToday = burnPerSecond(tdee) * Math.max(0, (now - effectiveStart) / 1000);
  const balance = dailyBalance(todayRecords, basalToday);

  return {
    estimatedWeight: est.weight,
    netKcal: est.netKcal,
    basalBurned: est.basalBurned,
    bmr: round(bmr, 0),
    tdee: round(tdee, 0),
    todayBalance: balance,
    seriesSeries: null,
  };
}
