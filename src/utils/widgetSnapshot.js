// 构造小组件快照：App 前台与后台任务共用，保证两边算法一致

import { loadState } from './storage';
import { computeEstimate } from './estimate';
import { dailyProgress, KCAL_PER_KG } from './calculations';
import { toDisplay, unitLabel } from './unit';
import { dayLabel } from './date';

const EMPTY_PROPS = {
  empty: true,
  ratio: 0,
  ratioText: '0%',
  net: '0 kcal',
  isDeficit: true,
  goalText: '0 / 500',
  weight: '-- kg',
  delta: '0.00 kg',
  deltaDown: true,
  daysText: '距离目标约 -- 天',
  updatedAt: '--:--',
};

function timeLabel(now) {
  const d = new Date(now);
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export async function buildWidgetProps(now = Date.now(), stateOverride = null) {
  const state = stateOverride || (await loadState());
  const p = state.profile;
  const b = state.baseline;
  if (!p || !b) return EMPTY_PROPS;

  const est = computeEstimate(state, now);
  const daily = dailyProgress(est.todayBalance.net, p.dailyGoal || 500);
  const unit = p.weightUnit === 'jin' ? 'jin' : 'kg';
  const label = unitLabel(unit);

  const ratio = Math.max(0, Math.min(1, daily.ratio || 0));
  const ratioText = daily.deficit >= daily.goal ? '✓' : `${Math.round(ratio * 100)}%`;

  const netValue = Math.round(est.todayBalance.net);
  const net = `${netValue > 0 ? '+' : ''}${netValue} kcal`;
  const isDeficit = est.todayBalance.net <= 0;

  const deltaKg = est.estimatedWeight - p.startWeight;
  const delta = `${deltaKg <= 0 ? '↓' : '↑'} ${Math.abs(toDisplay(deltaKg, unit)).toFixed(2)} ${label}`;

  const remainKg = Math.max(0, est.estimatedWeight - p.targetWeight);
  const goalKcal = p.dailyGoal || 500;
  const remainDays = remainKg <= 0 ? 0 : Math.ceil((remainKg * KCAL_PER_KG) / goalKcal);
  const forecast = state.forecast;
  const daysText = remainKg <= 0
    ? '已达成目标 🎉'
    : forecast && forecast.valid && forecast.targetDate
      ? `预计 ${dayLabel(forecast.targetDate)} 达成`
      : `距离目标约 ${remainDays} 天`;

  // 次日零点：跨天后「今日」基数失效，原生侧据此停止插值，等 App 打开重新校准
  const d = new Date(now);
  const nextMidnight = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();

  return {
    empty: false,
    ratio,
    ratioText,
    net,
    isDeficit,
    goalText: `${daily.deficit} / ${daily.goal}`,
    weight: `${toDisplay(est.estimatedWeight, unit).toFixed(2)} ${label}`,
    delta,
    deltaDown: deltaKg <= 0,
    daysText,
    updatedAt: timeLabel(now),
    // 线性自走时参数：原生定时器在 App 关闭后按当前时间插值刷新，不启动 RN 进程
    linear: {
      baseMs: now,
      netAtBase: est.todayBalance.net,
      slope: est.tdee / 86400, // kcal/s，基础代谢消耗速率
      kcalPerKg: KCAL_PER_KG,
      weightAtBaseKg: est.estimatedWeight,
      startWeightKg: p.startWeight,
      targetWeightKg: p.targetWeight,
      goalKcal,
      unit,
      label,
      resetAtMs: nextMidnight,
      daysMode: forecast && forecast.valid && forecast.targetDate ? 'static' : 'countdown',
      daysStaticText: daysText,
    },
  };
}
