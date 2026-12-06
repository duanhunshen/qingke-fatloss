// ============================================================
// 成就系统（纯函数，无副作用，便于单测）
// 全部判定基于本地存储数据；每个成就只在"首次满足条件"时解锁一次，解锁时间由 Context 记录。
// ============================================================

// 分组顺序即为生涯页展示顺序
export const ACHIEVEMENT_GROUPS = [
  { key: 'starter', name: '入门级', icon: '🏆' },
  { key: 'persist', name: '坚持系', icon: '🔥' },
  { key: 'data', name: '数据狂魔', icon: '📊' },
  { key: 'fun', name: '整活彩蛋', icon: '😂' },
  { key: 'ultimate', name: '终极挑战', icon: '💎' },
];

// 28 个成就定义
// id 稳定不变（存档按 id 记录解锁时间），title/desc 可随时改文案不影响存档
export const ACHIEVEMENTS = [
  // ---- 入门级 6 ----
  { id: 'first_bite', group: 'starter', icon: '🍚', title: '第一口', desc: '你终于对那碗米饭下手了。' },
  { id: 'first_move', group: 'starter', icon: '🏃', title: '动一下', desc: '帕梅拉看了都流泪，你居然动了！' },
  { id: 'honest_scale', group: 'starter', icon: '⚖️', title: '诚实秤砣', desc: '站上去那一刻，手机都颤抖了。' },
  { id: 'who_am_i', group: 'starter', icon: '🪪', title: '我是谁我在哪', desc: '打开了 App，然后发现忘了自己要干嘛。' },
  { id: 'first_deficit', group: 'starter', icon: '📉', title: '零的突破', desc: '今天热量赤字？不可能，绝对不可能。' },
  { id: 'reverse_glutton', group: 'starter', icon: '🍽️', title: '反向突破', desc: '恭喜，你今天成功把自己喂成了饕餮。' },

  // ---- 坚持系 8 ----
  { id: 'streak7', group: 'persist', icon: '🔥', title: '七天之痒', desc: '连续一周没卸载 App，这毅力堪比考研。' },
  { id: 'streak15', group: 'persist', icon: '📅', title: '半月谈', desc: '半个月了，你还在坚持，我哭死。' },
  { id: 'streak30', group: 'persist', icon: '🌙', title: '满月战士', desc: '一个月！你已经超过了 90% 的减肥人。' },
  { id: 'streak60', group: 'persist', icon: '📆', title: '全勤卷王', desc: '一天不落，连姨妈期都在记零食。' },
  { id: 'total100days', group: 'persist', icon: '💯', title: '百日记', desc: '一百天！建议申请吉尼斯「最自律吃货」。' },
  { id: 'no_latenight', group: 'persist', icon: '🌜', title: '夜宵绝缘体', desc: '晚上 10 点后没打开过食物库，奖励一朵小红花。' },
  { id: 'weekend_warrior', group: 'persist', icon: '🏸', title: '周末战神', desc: '周末还去跑步？你是人类吗？' },
  { id: 'burn_gt_intake', group: 'persist', icon: '⚔️', title: '补刀小能手', desc: '吃多了？没事，多练一组 HIIT 就平衡了。' },

  // ---- 数据狂魔 6 ----
  { id: 'big_calorie', group: 'data', icon: '🗡️', title: '卡路里刺客', desc: '你以为它很安全？其实每一口都是暗器。' },
  { id: 'math_genius', group: 'data', icon: '🧮', title: '数学鬼才', desc: '7700 kcal = 1 kg 脂肪，你背得比九九乘法表还熟。' },
  { id: 'prophet', group: 'data', icon: '🔮', title: '预言家', desc: '你的智能预测比天气预报还准（至少不报下雨）。' },
  { id: 'unit_switcher', group: 'data', icon: '🕵️', title: '双面间谍', desc: 'kg ↔ 斤 反复横跳，到底哪个数字好看就用哪个。' },
  { id: 'custom_master', group: 'data', icon: '👨‍🍳', title: '自定义大师', desc: '食堂阿姨的黑暗料理，你亲手写进了食物库。' },
  { id: 'archaeologist', group: 'data', icon: '🏺', title: '考古学家', desc: '翻出14天前的体重数据，原来那时候更胖……哦不，更圆润。' },

  // ---- 整活彩蛋 5 ----
  { id: 'bbq', group: 'fun', icon: '🍢', title: '芭比Q了', desc: '今天的热量缺口，被一顿烧烤彻底干碎。' },
  { id: 'gluttony3', group: 'fun', icon: '😭', title: '绝绝子', desc: '这顿饭好吃到哭，然后真的哭了（因为热量爆炸）。' },
  { id: 'records500', group: 'fun', icon: '🗃️', title: '栓 Q 了', desc: '感谢你为本地存储做出的贡献，数据永不丢失。' },
  { id: 'weigh_rebound', group: 'fun', icon: '💔', title: '破防了', desc: '体重不仅没降，还涨了 0.5 kg，心态崩了呀。' },
  { id: 'lose5_measured', group: 'fun', icon: '😏', title: '反向凡尔赛', desc: '哎呀，一不小心瘦了，真是烦恼呢。' },

  // ---- 终极挑战 3 ----
  { id: 'king', group: 'ultimate', icon: '👑', title: '轻刻之王', desc: '所有成就集齐，你就是天选减肥人。' },
  { id: 'rollercoaster', group: 'ultimate', icon: '🎢', title: '体重过山车', desc: '从80kg到70kg再到75kg，你的人生就是一部戏剧。' },
  { id: 'buddha', group: 'ultimate', icon: '🧘', title: '佛系巅峰', desc: '你已经30天没打开App了，但体重居然没反弹？这不科学。' },
];

export const ACHIEVEMENT_IDS = ACHIEVEMENTS.map((a) => a.id);

// ---- 日期小工具（本地时区，dayKey 形如 YYYY-MM-DD）----
function dayStr(ts) {
  const d = new Date(ts);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}
function parseDay(s) {
  if (!s || typeof s !== 'string') return null;
  const [y, m, d] = s.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d).getTime();
}

// 连续活跃天数：从今天（若今日未活跃则从昨天）往前数，只要当天有任意饮食/运动记录即算活跃
function consecutiveStreak(activeDays, now) {
  if (!activeDays.size) return 0;
  let cursor = new Date(now);
  cursor.setHours(0, 0, 0, 0);
  if (!activeDays.has(dayStr(cursor.getTime()))) cursor.setTime(cursor.getTime() - 86400000);
  let streak = 0;
  while (activeDays.has(dayStr(cursor.getTime()))) {
    streak += 1;
    cursor.setTime(cursor.getTime() - 86400000);
  }
  return streak;
}

// ============================================================
// 主判定函数
// 入参全部为普通数据，返回 { [成就id]: boolean }
// ============================================================
export function evaluateAchievements(input) {
  const {
    profile = null,
    records = [],
    weighIns = [],
    dailySnapshots = [],
    customFoods = [],
    customExercises = [],
    counters = {},
    unlockedIds = [],
    usageDays = 0,
    currentNet = 0,
    now = Date.now(),
  } = input || {};

  const met = {};
  const set = (id, ok) => { met[id] = !!ok; };

  // 记录按类型拆分
  const foodRecords = records.filter((r) => (r.type === 'food') || (r.type === 'custom' && Number(r.kcal) > 0));
  const exerciseRecords = records.filter((r) => (r.type === 'exercise') || (r.type === 'custom' && Number(r.kcal) < 0));

  // 活跃日（任意饮食或运动记录）
  const activeDays = new Set();
  records.forEach((r) => { if (r.day) activeDays.add(r.day); else if (r.time) activeDays.add(dayStr(r.time)); });
  const streak = consecutiveStreak(activeDays, now);

  // 按天聚合摄入/消耗
  const byDay = {};
  records.forEach((r) => {
    const k = r.day || (r.time ? dayStr(r.time) : null);
    if (!k) return;
    if (!byDay[k]) byDay[k] = { intake: 0, burn: 0 };
    const kcal = Number(r.kcal) || 0;
    if (kcal >= 0) byDay[k].intake += kcal; else byDay[k].burn += -kcal;
  });

  // 饕餮记录（cat 字段优先，老数据用名称兜底）
  const isFeast = (r) => r.cat === '饕餮' || /饕餮/.test(r.name || '');
  const feastDays = new Set();
  records.forEach((r) => { if (isFeast(r)) feastDays.add(r.day || (r.time ? dayStr(r.time) : '')); });

  // 净收支快照（已结束日为完整值，今日为实时值）
  const netVals = dailySnapshots
    .filter((s) => typeof s.netKcal === 'number')
    .map((s) => s.netKcal);

  // ---- 入门级 ----
  set('first_bite', foodRecords.length > 0);
  set('first_move', exerciseRecords.length > 0);
  // 建档时会写入一条初始体重，故 >=2 表示至少手动校准过一次；counters 兜底老数据
  set('honest_scale', weighIns.length >= 2 || (counters.manualWeighIns || 0) > 0);
  set('who_am_i', !!profile);
  // 需有记录，避免建档瞬间基础代谢造成的微小负数直接解锁
  set('first_deficit', records.length > 0 && (netVals.some((v) => v < 0) || currentNet < 0));
  set('reverse_glutton', feastDays.size > 0);

  // ---- 坚持系 ----
  set('streak7', streak >= 7);
  set('streak15', streak >= 15);
  set('streak30', streak >= 30);
  set('streak60', streak >= 60);
  set('total100days', activeDays.size >= 100);

  // 夜宵绝缘体：使用满 7 天且有过饮食记录，最近 7 个自然日无 22:00 之后的饮食
  let noLateNight = false;
  if (usageDays >= 7 && foodRecords.length > 0) {
    const today0 = new Date(now); today0.setHours(0, 0, 0, 0);
    let ok = true;
    for (let i = 0; i < 7; i++) {
      const key = dayStr(today0.getTime() - i * 86400000);
      const hit = foodRecords.some((r) => {
        const dk = r.day || (r.time ? dayStr(r.time) : null);
        if (dk !== key) return false;
        const h = r.time ? new Date(r.time).getHours() : 0; // 老数据无 time 视为白天
        return h >= 22;
      });
      if (hit) { ok = false; break; }
    }
    noLateNight = ok;
  }
  set('no_latenight', noLateNight);

  // 周末战神：同一个周末的周六与周日都有运动记录（只需存在一次这样的周末）
  let weekendWarrior = false;
  const exerciseDays = new Set();
  exerciseRecords.forEach((r) => {
    const dk = r.day || (r.time ? dayStr(r.time) : null);
    if (dk) exerciseDays.add(dk);
  });
  for (const dk of exerciseDays) {
    const ts = parseDay(dk);
    if (ts == null) continue;
    const dow = new Date(ts).getDay();
    if (dow === 6) { // 周六，检查紧随的周日
      const sun = dayStr(ts + 86400000);
      if (exerciseDays.has(sun)) { weekendWarrior = true; break; }
    }
  }
  set('weekend_warrior', weekendWarrior);

  set('burn_gt_intake', Object.values(byDay).some((d) => d.burn > 0 && d.burn > d.intake));

  // ---- 数据狂魔 ----
  set('big_calorie', foodRecords.some((r) => Number(r.kcal) > 800));
  set('math_genius', (counters.estimateViews || 0) >= 50);
  set('prophet', !!counters.forecastSeen);
  set('unit_switcher', (counters.unitSwitches || 0) >= 3);
  set('custom_master', (counters.customSaves || 0) >= 5 || (customFoods.length + customExercises.length) >= 5);
  set('archaeologist', (counters.chartTaps || 0) >= 1);

  // ---- 整活彩蛋 ----
  set('bbq', netVals.some((v) => v > 1500) || currentNet > 1500);
  // 绝绝子：连续 3 天都有饕餮记录
  let gluttony3 = false;
  if (feastDays.size >= 3) {
    for (const dk of feastDays) {
      const ts = parseDay(dk);
      if (ts == null) continue;
      if (feastDays.has(dayStr(ts + 86400000)) && feastDays.has(dayStr(ts + 2 * 86400000))) {
        gluttony3 = true; break;
      }
    }
  }
  set('gluttony3', gluttony3);
  set('records500', records.length >= 500);

  // 破防了：相邻两次校准，后者比前者增加 >= 0.5kg
  let rebound = false;
  for (let i = 1; i < weighIns.length; i++) {
    const prev = Number(weighIns[i - 1].weight);
    const cur = Number(weighIns[i].weight);
    if (Number.isFinite(prev) && Number.isFinite(cur) && cur - prev >= 0.5) { rebound = true; break; }
  }
  set('weigh_rebound', rebound || !!counters.weighRebound);

  // 反向凡尔赛：实测体重曾比起始体重减少 >= 5kg
  const startW = Number(profile && profile.startWeight);
  const minMeasured = weighIns.length ? Math.min(...weighIns.map((w) => Number(w.weight)).filter(Number.isFinite)) : null;
  set('lose5_measured', Number.isFinite(startW) && minMeasured != null && startW - minMeasured >= 5);

  // ---- 终极挑战 ----
  // 体重过山车：所有实测体重极差 >= 10kg
  const weights = weighIns.map((w) => Number(w.weight)).filter(Number.isFinite);
  const spread = weights.length >= 2 ? Math.max(...weights) - Math.min(...weights) : 0;
  set('rollercoaster', spread >= 10);

  // 佛系巅峰：长期离开后回归并完成一次不反弹的校准（由 Context 在 addWeighIn 时打标）
  set('buddha', !!counters.buddhaOk);

  // 轻刻之王：其余 27 个全部解锁（以已持久化的解锁记录为准）
  const unlocked = new Set(unlockedIds);
  set('king', ACHIEVEMENT_IDS.every((id) => id === 'king' || unlocked.has(id)));

  return met;
}

// 按分组整理成就（供生涯页渲染）
export function groupAchievements(achievements) {
  return ACHIEVEMENT_GROUPS.map((g) => ({
    ...g,
    items: achievements.filter((a) => a.group === g.key),
  }));
}
