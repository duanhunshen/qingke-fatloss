import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { AppState, Platform } from 'react-native';
import { loadState, saveState, dayKey, makeId, EMPTY_STATE } from '../utils/storage';
import {
  calcBMI,
  calcBMR,
  calcTDEE,
  dailyProgress,
  overallProgress,
  round,
} from '../utils/calculations';
import { computeEstimate } from '../utils/estimate';
import { refreshWidgets } from '../utils/widgetRefresh';
import { evaluateAchievements, groupAchievements, ACHIEVEMENTS } from '../utils/achievements';
import { buildGreeting } from '../utils/greeting';
import { startOfDay } from '../utils/date';
import {
  usageDays as calcUsageDays,
  avgDeficit as calcAvgDeficit,
  predictGoalDate,
  shouldRefreshForecast,
} from '../utils/forecast';

const ACHIEVEMENT_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

const AppContext = createContext(null);

// 兼容旧版本：老用户数据里没有 createdAt，用建档收支起点或第一条实测体重时间兜底
function profileCreatedAt(state) {
  return state.createdAt || state.balanceStart || (state.weighIns && state.weighIns[0] && state.weighIns[0].time) || null;
}

export function AppProvider({ children }) {
  const [state, setState] = useState(EMPTY_STATE);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(Date.now());
  const saveTimer = useRef(null);

  // 首次加载本地数据
  useEffect(() => {
    (async () => {
      const s = await loadState();
      setState(s);
      setReady(true);
    })();
  }, []);

  // 数据变化时防抖持久化（避免频繁写盘）
  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveState(state), 300);
    return () => saveTimer.current && clearTimeout(saveTimer.current);
  }, [state, ready]);

  // 前台数据变化时立即刷新小组件：直接传当前 state，不等 300ms 防抖写盘
  useEffect(() => {
    if (!ready || Platform.OS !== 'android') return;
    refreshWidgets(Date.now(), state).catch((e) => console.warn('refresh widgets failed', e));
  }, [ready, state]);

  // 每秒心跳：驱动实时估算
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // 回到前台时立即刷新时间，问候语按时段/日期重新计算（后台心跳可能已被系统暂停）
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        setNow(Date.now());
        refreshWidgets().catch((e) => console.warn('refresh widgets on resume failed', e));
      }
    });
    return () => sub && sub.remove && sub.remove();
  }, []);

  // 每日快照：每天首次打开时回填过去 7 天已结束日期的真实净收支（供智能预测使用），并记录今日估算体重（供折线图使用）
  // 注意：当天凌晨写入的 netKcal 只有几秒基础代谢，几乎为 0，不能当作全天缺口来预测，因此按「已结束的日期」回填。
  const snapshotDay = useRef(null);
  useEffect(() => {
    if (!ready || !state.profile || !state.baseline) return;
    const today = dayKey(now);
    if (snapshotDay.current === today) return;
    snapshotDay.current = today;

    const p = state.profile;
    const bmr = calcBMR({ gender: p.gender, weightKg: state.baseline.weight, heightCm: p.heightCm, age: p.age });
    const tdeePerSec = calcTDEE(bmr, p.activityFactor || 1.2) / 86400;
    const createdAt = profileCreatedAt(state);
    const createdDay = createdAt ? startOfDay(createdAt) : startOfDay(now);
    const backfill = [];
    for (let i = 1; i <= 7; i++) {
      const ts = now - i * 86400000;
      const dayStart = startOfDay(ts);
      if (dayStart < createdDay) break; // 建档前的数据不回填
      const key = dayKey(ts);
      const activeNet = state.records.filter((r) => r.day === key).reduce((a, r) => a + r.kcal, 0);
      const from = Math.max(dayStart, createdAt || dayStart);
      const basal = tdeePerSec * Math.max(0, (dayStart + 86400000 - from) / 1000);
      backfill.push({ day: key, netKcal: round(activeNet - basal, 2), closed: true });
    }

    const est = computeEstimate(state, now);
    setState((prev) => {
      const list = prev.dailySnapshots.map((s) => ({ ...s }));
      backfill.forEach((b) => {
        const idx = list.findIndex((s) => s.day === b.day);
        if (idx >= 0) {
          // 已结束的日期不再被当天实时值覆盖
          if (!list[idx].closed) list[idx] = { ...list[idx], netKcal: b.netKcal, closed: true };
        } else {
          list.push(b);
        }
      });
      if (!list.some((s) => s.day === today)) {
        list.push({ day: today, weight: round(est.estimatedWeight, 3), netKcal: est.todayBalance.net });
      }
      // 清掉当日旧预测：回填数据后需要用完整的历史缺口重新计算
      return { ...prev, dailySnapshots: list.slice(-90), forecast: null };
    });
  }, [now, ready, state.profile, state.baseline]);

  // 智能预测：使用满 7 天后，每天首次打开时根据过去 7 天平均缺口预测达标日期
  useEffect(() => {
    if (!ready || !state.profile || !state.baseline) return;
    const usedDays = calcUsageDays(profileCreatedAt(state), now);
    if (usedDays < 7) return; // 未满 7 天不开启
    const today = dayKey(now);
    if (!shouldRefreshForecast(state.forecast, today)) return;

    const { avgDeficit: avg, sampleCount, enough } = calcAvgDeficit(state.dailySnapshots, 7, now);
    // 用当前估算体重与目标算还需减的重量
    const est = computeEstimate(state, now);
    const prediction = predictGoalDate(est.estimatedWeight, state.profile.targetWeight, enough ? avg : 0, now);
    setState((prev) => ({
      ...prev,
      forecast: {
        day: today,
        daysNeeded: prediction.valid ? prediction.daysNeeded : null,
        targetDate: prediction.valid ? prediction.targetDate : null,
        avgDeficit: Math.round(avg),
        sampleCount,
        reached: !!prediction.reached,
        valid: prediction.valid,
      },
    }));
  }, [now, ready, state.profile, state.baseline, state.createdAt, state.dailySnapshots, state.forecast]);

  // ---- 派生数据（每次 now 或 state 变化重算）----
  const derived = useMemo(() => {
    if (!state.profile || !state.baseline) {
      return { hasProfile: false };
    }
    const p = state.profile;
    const est = computeEstimate(state, now);
    const bmi = calcBMI(est.estimatedWeight, p.heightCm);
    const ideal = {
      center: round(22 * Math.pow(p.heightCm / 100, 2), 1),
      min: round(18.5 * Math.pow(p.heightCm / 100, 2), 1),
      max: round(24 * Math.pow(p.heightCm / 100, 2), 1),
    };
    const dp = dailyProgress(est.todayBalance.net, p.dailyGoal || 500);
    const op = overallProgress(p.startWeight, est.estimatedWeight, p.targetWeight);

    // 问候语用原始总进度（不封顶），才能区分「刚好 100%」与「已经低于目标体重」
    const totalToLose = p.startWeight - p.targetWeight;
    const progressPercent = totalToLose <= 0
      ? (est.estimatedWeight <= p.targetWeight ? 100 : 0)
      : ((p.startWeight - est.estimatedWeight) / totalToLose) * 100;
    const todayKey = dayKey(now);
    const hasRecordToday = state.records.some((r) => r.day === todayKey || r.time >= startOfDay(now));
    const greeting = buildGreeting({
      now,
      net: est.todayBalance.net,
      hasRecordToday,
      progressPercent,
      records: state.records,
      weighIns: state.weighIns,
      birthDate: p.birthDate,
    });

    // 连续记录天数
    const days = new Set(state.records.map((r) => r.day));
    state.weighIns.forEach((w) => days.add(w.day));
    let streak = 0;
    let cursor = startOfDay(now);
    while (days.has(dayKey(cursor))) {
      streak += 1;
      cursor -= 86400000;
    }

    // 成就：纯函数判定 → 与已解锁表合并出展示列表（含达成时间）
    const metMap = evaluateAchievements({
      profile: p,
      records: state.records,
      weighIns: state.weighIns,
      dailySnapshots: state.dailySnapshots,
      customFoods: state.customFoods || [],
      customExercises: state.customExercises || [],
      counters: state.counters || {},
      unlockedIds: Object.keys(state.achievementMeta || {}),
      usageDays: calcUsageDays(profileCreatedAt(state), now),
      currentNet: est.todayBalance.net,
      now,
    });
    const unlockedMap = state.achievementMeta || {};
    const achievements = Object.keys(metMap).map((id) => {
      const def = ACHIEVEMENT_BY_ID[id];
      return {
        id,
        icon: def ? def.icon : '🏅',
        title: def ? def.title : id,
        desc: def ? def.desc : '',
        group: def ? def.group : 'starter',
        unlocked: !!unlockedMap[id],
        unlockedAt: unlockedMap[id] || null,
        met: !!metMap[id],
      };
    });

    // 单位：kg / 斤（500g），默认 kg
    const weightUnit = p.weightUnit === 'jin' ? 'jin' : 'kg';
    const usedDays = calcUsageDays(profileCreatedAt(state), now);
    // 剩余天数：基于当前目标计划（剩余体重 × 7700 ÷ 每日目标缺口）
    const remainKg = Math.max(0, est.estimatedWeight - p.targetWeight);
    const goalKcal = p.dailyGoal || 500;
    const planRemainDays = remainKg <= 0 ? 0 : Math.ceil((remainKg * 7700) / goalKcal);

    const achievementGroups = groupAchievements(achievements);
    const unlockedCount = achievements.filter((a) => a.unlocked).length;

    return {
      hasProfile: true,
      profile: p,
      bmi,
      ideal,
      ...est,
      daily: dp,
      overall: op,
      greeting,
      streak,
      achievements,
      achievementGroups,
      unlockedCount,
      weightUnit,
      usedDays,
      planRemainDays,
      forecast: state.forecast || null,
      forecastReady: usedDays >= 7,
    };
  }, [state, now]);

  // 成就自动解锁：新满足条件且尚未记录的成就，写入达成时间并弹窗提示
  // 用 met 签名作为依赖，避免每秒心跳重复检测
  const metSignature = derived.achievements
    ? derived.achievements.filter((a) => a.met && !a.unlocked).map((a) => a.id).sort().join(',')
    : '';
  const [toastQueue, setToastQueue] = useState([]);
  useEffect(() => {
    if (!ready || !metSignature) return;
    const ids = metSignature.split(',');
    const ts = Date.now();
    setState((prev) => {
      const meta = { ...(prev.achievementMeta || {}) };
      let changed = false;
      ids.forEach((id) => {
        if (!meta[id]) { meta[id] = ts; changed = true; }
      });
      return changed ? { ...prev, achievementMeta: meta } : prev;
    });
    const defs = ids.map((id) => ACHIEVEMENT_BY_ID[id]).filter(Boolean);
    if (defs.length) setToastQueue((q) => [...q, ...defs]);
  }, [ready, metSignature]);

  const dismissToast = useCallback(() => setToastQueue((q) => q.slice(1)), []);

  // ---- 操作 ----
  const setupProfile = useCallback((profile) => {
    const ts = Date.now();
    setState((prev) => ({
      ...prev,
      profile: { ...profile, weightUnit: profile.weightUnit || 'kg' },
      baseline: { weight: profile.weightKg, time: ts },
      // 新用户今日收支从建档这一刻的 0 开始，不倒扣建档前的基础代谢
      balanceStart: ts,
      createdAt: ts,
      startWeight: profile.weightKg,
      weighIns: [{ id: makeId(), weight: profile.weightKg, time: ts, day: dayKey(ts) }],
    }));
  }, []);

  const updateProfile = useCallback((patch) => {
    setState((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
  }, []);

  // 切换体重显示单位（kg / 斤），仅影响显示，内部数据不变
  // 仅在实际发生切换时计数（供「双面间谍」成就）
  const setWeightUnit = useCallback((unit) => {
    const next = unit === 'jin' ? 'jin' : 'kg';
    setState((prev) => {
      if ((prev.profile?.weightUnit || 'kg') === next) return prev;
      return {
        ...prev,
        profile: { ...prev.profile, weightUnit: next },
        counters: { ...(prev.counters || {}), unitSwitches: ((prev.counters?.unitSwitches) || 0) + 1 },
      };
    });
  }, []);

  // 记录热量事件（food/exercise/custom）
  const addRecord = useCallback((record) => {
    setState((prev) => ({
      ...prev,
      records: [
        ...prev.records,
        {
          id: makeId(),
          time: Date.now(),
          day: dayKey(),
          ...record,
        },
      ],
    }));
  }, []);

  const removeRecord = useCallback((id) => {
    setState((prev) => ({ ...prev, records: prev.records.filter((r) => r.id !== id) }));
  }, []);

  // 修改已记录的热量事件（名称 / 热量），保留原时间与类型
  const updateRecord = useCallback((id, patch) => {
    setState((prev) => ({
      ...prev,
      records: prev.records.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  }, []);

  // 实测体重校准：只重置起点，不清除旧数据
  // 同时检测「破防了」（相邻校准 +0.5kg）与「佛系巅峰」（长期离开后回归且未反弹）
  const addWeighIn = useCallback((weight) => {
    setState((prev) => {
      const ts = Date.now();
      const counters = { ...(prev.counters || {}) };
      counters.manualWeighIns = (counters.manualWeighIns || 0) + 1;

      const last = prev.weighIns.length ? prev.weighIns[prev.weighIns.length - 1] : null;
      if (last && Number(weight) - Number(last.weight) >= 0.5) counters.weighRebound = true;

      const away = prev.appMeta && prev.appMeta.awayReturn;
      if (away && typeof away.leftWeight === 'number' && Number(weight) <= away.leftWeight) {
        counters.buddhaOk = true;
      }
      const appMeta = { ...(prev.appMeta || {}) };
      if (away) appMeta.awayReturn = null; // 已完成本次回归校准，清除待判定标记

      return {
        ...prev,
        baseline: { weight, time: ts },
        weighIns: [...prev.weighIns, { id: makeId(), weight, time: ts, day: dayKey(ts) }],
        counters,
        appMeta,
      };
    });
  }, []);

  const removeWeighIn = useCallback((id) => {
    setState((prev) => {
      const rest = prev.weighIns.filter((w) => w.id !== id);
      // 若删的是起点，回退到最近一条实测
      let baseline = prev.baseline;
      if (rest.length && !rest.some((w) => w.time === prev.baseline.time)) {
        const last = rest[rest.length - 1];
        baseline = { weight: last.weight, time: last.time };
      }
      return { ...prev, weighIns: rest, baseline };
    });
  }, []);

  // 自定义库：把自定义热量记录同步到食物库/运动库，供下次直接选择
  const addCustomItem = useCallback((kind, item) => {
    setState((prev) => {
      const key = kind === 'exercise' ? 'customExercises' : 'customFoods';
      return {
        ...prev,
        [key]: [...(prev[key] || []), { id: makeId(), custom: true, ...item }],
        counters: { ...(prev.counters || {}), customSaves: ((prev.counters?.customSaves) || 0) + 1 },
      };
    });
  }, []);

  const removeCustomItem = useCallback((kind, id) => {
    setState((prev) => {
      const key = kind === 'exercise' ? 'customExercises' : 'customFoods';
      return { ...prev, [key]: (prev[key] || []).filter((x) => x.id !== id) };
    });
  }, []);

  // 修改已存入常用库的自定义项（每份热量 / 量词 / 克数；运动为每分钟消耗）
  const updateCustomItem = useCallback((kind, id, patch) => {
    setState((prev) => {
      const key = kind === 'exercise' ? 'customExercises' : 'customFoods';
      return {
        ...prev,
        [key]: (prev[key] || []).map((x) => (x.id === id ? { ...x, ...patch } : x)),
      };
    });
  }, []);

  // 追踪：打开首页查看实时估算（数学鬼才）
  const recordEstimateView = useCallback(() => {
    setState((prev) => ({
      ...prev,
      counters: { ...(prev.counters || {}), estimateViews: ((prev.counters?.estimateViews) || 0) + 1 },
    }));
  }, []);

  // 追踪：点击折线图数据点（考古学家）
  const recordChartTap = useCallback(() => {
    setState((prev) => ({
      ...prev,
      counters: { ...(prev.counters || {}), chartTaps: ((prev.counters?.chartTaps) || 0) + 1 },
    }));
  }, []);

  // 追踪：首次看到智能预测达标日期（预言家）
  const markForecastSeen = useCallback(() => {
    setState((prev) => {
      if (prev.counters?.forecastSeen) return prev;
      return { ...prev, counters: { ...(prev.counters || {}), forecastSeen: true } };
    });
  }, []);

  // 佛系巅峰：数据加载完成后检测长期未打开（≥30 天）后回归，记下离开时的实测体重待校准
  const awayChecked = useRef(false);
  useEffect(() => {
    if (!ready || awayChecked.current) return;
    awayChecked.current = true;
    setState((prev) => {
      if (!prev.profile) return prev;
      const appMeta = { ...(prev.appMeta || {}) };
      const today = dayKey();
      const last = appMeta.lastOpenDay;
      if (last && last !== today) {
        const gapDays = Math.round((new Date(`${today}T00:00:00`) - new Date(`${last}T00:00:00`)) / 86400000);
        if (gapDays >= 30 && prev.weighIns.length) {
          appMeta.awayReturn = { since: last, leftWeight: Number(prev.weighIns[prev.weighIns.length - 1].weight) };
        }
      }
      appMeta.lastOpenDay = today;
      return { ...prev, appMeta };
    });
  }, [ready]);

  const resetAll = useCallback(async () => {
    setState({ ...EMPTY_STATE });
    snapshotDay.current = null;
    awayChecked.current = false;
    setToastQueue([]);
  }, []);

  const value = useMemo(
    () => ({
      state,
      ready,
      now,
      ...derived,
      setupProfile,
      updateProfile,
      setWeightUnit,
      addRecord,
      removeRecord,
      updateRecord,
      addWeighIn,
      removeWeighIn,
      addCustomItem,
      removeCustomItem,
      updateCustomItem,
      recordEstimateView,
      recordChartTap,
      markForecastSeen,
      toastQueue,
      dismissToast,
      resetAll,
    }),
    [state, ready, now, derived, setupProfile, updateProfile, setWeightUnit, addRecord, removeRecord, updateRecord, addWeighIn, removeWeighIn, addCustomItem, removeCustomItem, updateCustomItem, recordEstimateView, recordChartTap, markForecastSeen, toastQueue, dismissToast, resetAll]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp 必须在 AppProvider 内使用');
  return ctx;
}
