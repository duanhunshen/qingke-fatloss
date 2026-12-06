// ============================================================
// 核心算法模块（纯函数，方便单测与复用）
// ============================================================

// 1 kg 脂肪 ≈ 7700 kcal（经典估算值）
export const KCAL_PER_KG = 7700;

// 活动系数：TDEE = BMR × 系数
export const ACTIVITY_LEVELS = [
  { value: 1.2, label: '久坐', desc: '几乎不运动' },
  { value: 1.375, label: '轻度活动', desc: '每周运动1-3天' },
  { value: 1.55, label: '中度活动', desc: '每周运动3-5天' },
  { value: 1.725, label: '高强度', desc: '每周运动6-7天' },
  { value: 1.9, label: '极高', desc: '体力劳动/专业训练' },
];

// BMI = 体重(kg) / 身高(m)^2
export function calcBMI(weightKg, heightCm) {
  if (!heightCm || heightCm <= 0 || !weightKg) return 0;
  const h = heightCm / 100;
  return weightKg / (h * h);
}

// BMI 分类（WHO 标准，含中国参考的 24/28 切点）
export function bmiCategory(bmi) {
  if (bmi < 18.5) return { label: '偏瘦', colorKey: 'accent', advice: '建议适当增加营养摄入' };
  if (bmi < 24) return { label: '正常', colorKey: 'deficit', advice: '保持得很好，继续加油！' };
  if (bmi < 28) return { label: '超重', colorKey: 'burnt', advice: '制定计划，稳步减重' };
  return { label: '肥胖', colorKey: 'surplus', advice: '建议循序渐进，长期坚持' };
}

// 理想体重：以 BMI 22 为中心（正常范围中位数），并给出健康区间 18.5~24
export function idealWeight(heightCm) {
  const h = heightCm / 100;
  const center = 22 * h * h;
  const min = 18.5 * h * h;
  const max = 24 * h * h;
  return {
    center: round(center, 1),
    min: round(min, 1),
    max: round(max, 1),
  };
}

// 基础代谢率 BMR —— Mifflin-St Jeor 公式
// 男: 10×体重 + 6.25×身高 - 5×年龄 + 5
// 女: 10×体重 + 6.25×身高 - 5×年龄 - 161
export function calcBMR({ gender, weightKg, heightCm, age }) {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return gender === 'female' ? base - 161 : base + 5;
}

// 每日总消耗 TDEE
export function calcTDEE(bmr, activityFactor = 1.2) {
  return bmr * activityFactor;
}

// 基础代谢每秒消耗的热量（用于"实时消耗"估算）
// 把全天 TDEE 均匀摊到每天 86400 秒
export function burnPerSecond(tdee) {
  return tdee / 86400;
}

// 热量差 → 体重变化量(kg)；正=增重，负=减重
export function kcalToWeight(kcal) {
  return kcal / KCAL_PER_KG;
}

// 体重变化量(kg) → 热量差
export function weightToKcal(kg) {
  return kg * KCAL_PER_KG;
}

// 根据累计热量收支估算当前体重
// baselineWeight: 起点体重（最近一次实测/校准值）
// baselineTime: 起点时间戳(ms)
// netIntake: 起点之后"主动摄入 - 主动运动消耗"的累计 kcal
// now: 当前时间戳(ms)
// bmrWeight: 计算 BMR 用哪个体重（用起点体重即可，避免自引用）
export function estimateWeight({ baselineWeight, baselineTime, netIntake, now, bmr, activityFactor = 1.2 }) {
  const elapsedSec = Math.max(0, (now - baselineTime) / 1000);
  const tdee = calcTDEE(bmr, activityFactor);
  const basalBurned = burnPerSecond(tdee) * elapsedSec; // 基础代谢消耗
  const netKcal = netIntake - basalBurned;               // 净热量 = 主动净摄入 - 基础消耗
  const weight = baselineWeight + kcalToWeight(netKcal);
  return {
    weight: Math.max(20, weight), // 防御：体重不会低于 20kg
    netKcal,
    basalBurned,
    tdee,
    elapsedSec,
  };
}

// 计算"今日热量收支"
// records: [{ type:'food'|'exercise'|'custom', kcal, time }]（带符号，摄入为正，消耗为负）
// basalBurnedToday: 今日截至 now 的基础代谢消耗（正值）
export function dailyBalance(records, basalBurnedToday) {
  let intake = 0;   // 摄入
  let burn = 0;     // 主动消耗（取正值显示）
  for (const r of records) {
    if (r.kcal >= 0) intake += r.kcal;
    else burn += -r.kcal;
  }
  const activeNet = intake - burn;
  const net = activeNet - basalBurnedToday; // 净收支 = 主动净摄入 - 基础代谢消耗
  return {
    intake: round(intake, 0),
    burn: round(burn, 0),
    basal: round(basalBurnedToday, 0),
    activeNet: round(activeNet, 2),
    net: round(net, 2), // 负数=赤字（减脂），正数=盈余；保留 2 位小数用于实时显示
  };
}

// 运动消耗：MET × 体重(kg) × 时长(h)（Compendium / 中国成年人身体活动能量消耗参考值）
// 1 MET = 1 kcal/kg/h；65kg 时每分钟 1 MET ≈ 1.0833 kcal。
// 内置运动用 met + weightAlpha 区分体重敏感度：
//   alpha=1 负重移动（走路/跑步/爬楼梯/跳跃），完全随体重线性变化；
//   0<alpha<1 自重支撑或混合做功（俯卧撑/平板/器械），部分随体重变化；
//   alpha=0 固定阻力/核心/柔韧（固定骑行/划船/卷腹/拉伸），基本不随体重变化。
// 兼容旧数据：传数字按 65kg 基准速率、alpha=1 处理；对象缺 weightAlpha 时同样按 alpha=1。
export const REF_WEIGHT_KG = 65;
export const KCAL_PER_MET_MIN_AT_65 = REF_WEIGHT_KG / 60; // 1 MET = 1 kcal/kg/h

export function exerciseKcal(source, minutes, weightKg = 65) {
  const mins = Math.max(0, Number(minutes) || 0);
  const kg = Math.max(20, Math.min(400, Number(weightKg) || REF_WEIGHT_KG));
  const ratio = Math.max(0.4, Math.min(2.5, kg / REF_WEIGHT_KG));

  // 旧格式：每分钟 kcal（65kg 基准），体重完全线性折算
  if (typeof source === 'number') {
    return Math.round((Number(source) || 0) * mins * ratio);
  }
  if (!source || typeof source !== 'object') return 0;

  const alphaRaw = source.weightAlpha == null ? 1 : Number(source.weightAlpha);
  const alpha = Math.max(0, Math.min(1, Number.isFinite(alphaRaw) ? alphaRaw : 1));
  const weightFactor = Math.pow(ratio, alpha);
  const met = Number(source.met);

  if (Number.isFinite(met) && met > 0) {
    return Math.round(KCAL_PER_MET_MIN_AT_65 * met * weightFactor * mins);
  }
  return Math.round((Number(source.rate) || 0) * weightFactor * mins);
}

// 轻体计划：根据当前体重与目标体重，推荐合理达成天数与每日热量缺口
// 安全减重速度约 0.5 kg/周（≈550 kcal/天）；最少 14 天，最多 180 天
export function recommendPlanDays(currentWeight, targetWeight) {
  const diffKg = Math.max(0, currentWeight - targetWeight);
  if (diffKg <= 0) return 14;
  const days = Math.ceil((diffKg / 0.5) * 7);
  return Math.max(14, Math.min(180, days));
}

// 每日缺口上限：1500 kcal ≈ 每天 0.2kg，属激进但短期的可行上限。
// 之前设为 1000 会让"短天数"档位全部触顶、数字不再变化；这里放宽并配合动态天数档位解决。
export const MAX_DAILY_DEFICIT = 1500;
export const MIN_DAILY_DEFICIT = 100;

// 由计划天数反推每日缺口；限制在 100~上限 的安全区间
export function planDailyDeficit(currentWeight, targetWeight, days) {
  const diffKg = Math.max(0, currentWeight - targetWeight);
  const d = Math.max(1, Number(days) || 14);
  const raw = weightToKcal(diffKg) / d;
  return Math.max(MIN_DAILY_DEFICIT, Math.min(MAX_DAILY_DEFICIT, Math.round(raw / 10) * 10));
}

// 动态生成"轻体计划达成天数"档位：
// 过滤掉会让缺口触顶（过快、不现实）的过短天数，也过滤掉缺口过低（<100）的过长天数，
// 保证每个档位都对应一个不同的每日缺口，用户调整天数时数字会真实变化。
export function buildDayOptions(currentWeight, targetWeight) {
  const diffKg = Math.max(0, currentWeight - targetWeight);
  const rec = recommendPlanDays(currentWeight, targetWeight);
  if (diffKg <= 0) return [14, 21, 28, 42, 56, 70, 90, 120];

  const kcal = weightToKcal(diffKg);
  // 不触顶的最短天数，对齐到 7 天
  const shortest = Math.max(14, Math.ceil(kcal / MAX_DAILY_DEFICIT / 7) * 7);
  // 缺口不低于下限的最长天数，对齐到 7 天，且不超过 180 天
  const longest = Math.min(180, Math.max(shortest, Math.floor(kcal / MIN_DAILY_DEFICIT / 7) * 7));

  const span = longest - shortest;
  const step = Math.max(7, Math.ceil(span / 8 / 7) * 7);
  const set = new Set();
  for (let d = shortest; d <= longest; d += step) set.add(d);
  set.add(longest);
  if (rec >= shortest && rec <= longest) set.add(rec);
  return [...set].sort((a, b) => a - b);
}

// 每日进度：以"热量赤字"为达成目标
export function dailyProgress(netKcal, goalKcal = 500) {
  const deficit = -netKcal; // 赤字为正
  return {
    deficit: round(deficit, 0),
    goal: goalKcal,
    ratio: goalKcal > 0 ? Math.max(0, Math.min(1, deficit / goalKcal)) : 0,
  };
}

// 总进度：从起始体重到目标体重
export function overallProgress(startWeight, currentWeight, targetWeight) {
  const total = startWeight - targetWeight;
  if (Math.abs(total) < 0.0001) return { ratio: currentWeight <= targetWeight ? 1 : 0, lost: round(startWeight - currentWeight, 3) };
  const lost = startWeight - currentWeight;
  return { ratio: Math.max(0, Math.min(1, lost / total)), lost: round(lost, 3) };
}

// 四舍五入到指定小数位
export function round(n, digits = 2) {
  const p = Math.pow(10, digits);
  return Math.round((n + Number.EPSILON) * p) / p;
}

// 格式化体重：保留 5 位小数
export function fmtWeight(n) {
  return (n || 0).toFixed(5);
}

// 数字加符号，用于热量收支显示
export function fmtSigned(n, digits = 0) {
  const v = Number(n) || 0;
  const s = v > 0 ? '+' : '';
  return s + v.toFixed(digits);
}

// 生成成就列表
export function buildAchievements({ startWeight, currentWeight, targetWeight, bmi, recordCount, weighInCount, streakDays }) {
  const lost = startWeight - currentWeight;
  const list = [
    { id: 'first', icon: '🌱', title: '启程', desc: '完成初始设置，开始你的减脂之旅', unlocked: true },
    { id: 'lose1', icon: '🎯', title: '减重 1 公斤', desc: '累计减掉 1kg', unlocked: lost >= 1 },
    { id: 'lose3', icon: '🏅', title: '减重 3 公斤', desc: '累计减掉 3kg', unlocked: lost >= 3 },
    { id: 'lose5', icon: '🏆', title: '减重 5 公斤', desc: '累计减掉 5kg', unlocked: lost >= 5 },
    { id: 'bmiNormal', icon: '💚', title: 'BMI 达标', desc: 'BMI 进入正常范围', unlocked: bmi >= 18.5 && bmi < 24 },
    { id: 'goal', icon: '👑', title: '达成目标', desc: '体重达到目标值', unlocked: currentWeight <= targetWeight },
    { id: 'streak7', icon: '🔥', title: '连续 7 天', desc: '连续 7 天记录热量', unlocked: streakDays >= 7 },
    { id: 'record20', icon: '📝', title: '记录达人', desc: '累计记录 20 次', unlocked: recordCount >= 20 },
    { id: 'weigh5', icon: '⚖️', title: '勤于校准', desc: '实测体重 5 次', unlocked: weighInCount >= 5 },
  ];
  return list;
}
