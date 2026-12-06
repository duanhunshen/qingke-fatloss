// ============================================================
// 首页顶部问候语引擎（纯函数，方便单测与复用）
// 主句 = 时段 × 当日热量状态；副句 = 总体进度里程碑；
// 特殊日子彩蛋优先级：生日 > 连续记录第 7 天 > 节假日 > 周末。
// ============================================================

export const TIME_SLOTS = [
  {
    key: 'morning',
    label: '早安',
    start: 6,
    end: 9,
    lines: {
      deficit: '早起的鸟儿有虫吃，早起的你有赤字吃，真棒！',
      surplus: '早安，昨晚的夜宵还在肚里开会吧？今天争取让它散会。',
      flat: '新的一天，热量账户余额充足，请谨慎消费。',
    },
  },
  {
    key: 'lateMorning',
    label: '上午',
    start: 9,
    end: 12,
    lines: {
      deficit: '热量已经亏了？你怕不是偷偷跑了五公里没告诉我。',
      surplus: '上午就开始攒膘？你是打算冬眠吗？',
      flat: '上午茶时间到，管住手，不然下午只能喝西北风。',
    },
  },
  {
    key: 'noon',
    label: '午间',
    start: 12,
    end: 14,
    lines: {
      deficit: '午饭前就热量赤字了？建议奖励自己一根黄瓜。',
      surplus: '午餐热量已超标，下午请自觉罚站。',
      flat: '午饭吃啥？记住：你不是在吃饭，是在往热量池里投币。',
    },
  },
  {
    key: 'afternoon',
    label: '下午',
    start: 14,
    end: 18,
    lines: {
      deficit: '赤字达成！上午的你已经把 90% 的懒虫甩身后了。下午茶？白开水，安排！',
      surplus: '下午三点，准时犯猪瘾，懂的都懂。',
      flat: '下午容易饿，建议喝三升水把胃撑饱。',
    },
  },
  {
    key: 'evening',
    label: '傍晚',
    start: 18,
    end: 20,
    lines: {
      deficit: '晚餐可以吃，但别把赤字吃成盈余，求你了。',
      surplus: '晚饭前已经爆表？今晚只能看吃播解馋了。',
      flat: '晚餐是道坎，跨过去是瘦子，跨不过去是胖子。',
    },
  },
  {
    key: 'night',
    label: '深夜',
    start: 20,
    end: 24,
    lines: {
      deficit: '深夜还在赤字？狠人，明天请你吃煎饼果子（不加薄脆）。',
      surplus: '深夜放毒？你的脂肪细胞正在开派对。',
      flat: '深夜了，别打开冰箱，里面没有爱情，只有热量。',
    },
  },
  {
    key: 'dawn',
    label: '凌晨',
    start: 0,
    end: 6,
    lines: {
      deficit: '这个点还没睡还赤字？你是修仙还是减肥？',
      surplus: '凌晨偷吃？你的体重秤已经黑化了。',
      flat: '凌晨四点，海棠花未眠，你的胃也未眠。',
    },
  },
];

// 里程碑按 min 升序，命中最高一档；一旦达到更高档就不再回退。
export const MILESTONES = [
  { min: 0, text: "万里长征第一步，稳住，我们能赢。" },
  { min: 25, text: "四分之一了！你离马甲线就差三个四分之一的距离。" },
  { min: 50, text: "半程冠军！现在照镜子已经能看到锁骨了吧？" },
  { min: 75, text: "胜利在望！建议提前买好露脐装。" },
  { min: 100, text: "恭喜通关！以后请叫我‘轻刻·身材管理大师’。" },
  { min: 100.0001, text: "过分了，给其他减肥的人留条活路吧。" },
];

export const SPECIAL_MESSAGES = {
  birthday: '生日快乐！今天你可以多吃一块蛋糕，但记得跑5公里抵消。',
  streak7: '七天之痒已过，你和App正式进入热恋期。',
  holiday: '节日快乐！温馨提示：每逢佳节胖三斤，你看着办。',
  weekend: '休息日，别躺平，你的肥肉也没躺平——它们在疯狂堆积。',
};

// 公历固定节日（元旦 / 劳动节 / 国庆）
const SOLAR_HOLIDAYS = {
  '01-01': '元旦',
  '05-01': '劳动节',
  '10-01': '国庆节',
  '10-02': '国庆节',
  '10-03': '国庆节',
  '10-04': '国庆节',
  '10-05': '国庆节',
  '10-06': '国庆节',
  '10-07': '国庆节',
};

// 农历信息表（1900-2100），用于离线判断春节 / 端午 / 中秋。
// 低 4 位为闰月月份，0x10000 位表示闰月天数（1=30 天，0=29 天），
// 0x10000 >> m 位表示当月天数（1=30 天，0=29 天）。
const LUNAR_INFO = [
  0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2,
  0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977,
  0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970,
  0x06566, 0x0d4a0, 0x0ea50, 0x06e95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950,
  0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557,
  0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5d0, 0x14573, 0x052d0, 0x0a9a8, 0x0e950, 0x06aa0,
  0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0,
  0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b5a0, 0x195a6,
  0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570,
  0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x055c0, 0x0ab60, 0x096d5, 0x092e0,
  0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5,
  0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930,
  0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530,
  0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45,
  0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0,
  0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06b20, 0x1a6c4, 0x0aae0,
  0x0a2e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4,
  0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0,
  0x0b273, 0x06930, 0x07337, 0x06aa0, 0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160,
  0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a2d0, 0x0d150, 0x0f252,
  0x0d520,
];

const LUNAR_BASE = Date.UTC(1900, 0, 31);

function lunarInfo(year) {
  return LUNAR_INFO[year - 1900] || 0;
}

function leapMonth(year) {
  return lunarInfo(year) & 0xf;
}

function leapDays(year) {
  return leapMonth(year) ? ((lunarInfo(year) & 0x10000) ? 30 : 29) : 0;
}

function lunarMonthDays(year, month) {
  return (lunarInfo(year) & (0x10000 >> month)) ? 30 : 29;
}

function lunarYearDays(year) {
  let days = 0;
  for (let m = 1; m <= 12; m += 1) days += lunarMonthDays(year, m);
  return days + leapDays(year);
}

// 公历日期 → 农历 { year, month, day, leap }；超出 1900-2100 返回 null
export function solarToLunar(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  let offset = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - LUNAR_BASE) / 86400000);
  if (offset < 0) return null;
  let year = 1900;
  while (year <= 2100 && offset >= lunarYearDays(year)) {
    offset -= lunarYearDays(year);
    year += 1;
  }
  if (year > 2100 || !lunarInfo(year)) return null;

  const leap = leapMonth(year);
  const months = [];
  for (let m = 1; m <= 12; m += 1) {
    months.push({ month: m, leap: false, days: lunarMonthDays(year, m) });
    if (leap === m) months.push({ month: m, leap: true, days: leapDays(year) });
  }
  for (const item of months) {
    if (offset < item.days) {
      return { year, month: item.month, day: offset + 1, leap: item.leap };
    }
    offset -= item.days;
  }
  return null;
}

// 清明节：21 世纪常用近似公式（4 月 4 日 / 5 日）
function qingmingDay(year) {
  if (year < 2000 || year >= 2100) return 5;
  const y = year % 100;
  return Math.floor(4.81 + y * 0.2422 - Math.floor(y / 4));
}

// 返回节日名称，非节假日返回 null（离线可用）
export function holidayName(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const key = `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  if (SOLAR_HOLIDAYS[key]) return SOLAR_HOLIDAYS[key];
  if (month === 4 && day === qingmingDay(d.getFullYear())) return '清明节';
  const lunar = solarToLunar(d);
  if (lunar && !lunar.leap) {
    if (lunar.month === 1 && lunar.day === 1) return '春节';
    if (lunar.month === 5 && lunar.day === 5) return '端午节';
    if (lunar.month === 8 && lunar.day === 15) return '中秋节';
  }
  return null;
}

function dayKeyOf(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function startOfDayOf(ts) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

// 从「最近一次有记录的日期」往前统计连续日历天数（热量记录 + 实测体重）
export function countRecordStreak({ records = [], weighIns = [], now = Date.now() } = {}) {
  const days = new Set();
  const todayKey = dayKeyOf(now);
  (records || []).forEach((r) => {
    if (r && r.day && r.day <= todayKey) days.add(r.day);
  });
  (weighIns || []).forEach((w) => {
    if (w && w.day && w.day <= todayKey) days.add(w.day);
  });
  if (!days.size) return 0;
  let cursor = startOfDayOf(now);
  const sorted = [...days].sort();
  cursor = new Date(`${sorted[sorted.length - 1]}T00:00:00`).getTime();
  if (Number.isNaN(cursor)) return 0;
  let streak = 0;
  while (days.has(dayKeyOf(cursor))) {
    streak += 1;
    cursor -= 86400000;
  }
  return streak;
}

function isBirthday(birthDate, now) {
  if (!birthDate) return false;
  const s = String(birthDate).trim();
  const m = s.match(/^(?:(\d{4})[-/.])?(\d{1,2})[-/.](\d{1,2})$/);
  if (!m) return false;
  return Number(m[2]) === now.getMonth() + 1 && Number(m[3]) === now.getDate();
}

export function getTimeSlot(hour) {
  const h = Math.max(0, Math.min(23, Math.floor(Number(hour) || 0)));
  return TIME_SLOTS.find((slot) => h >= slot.start && h < slot.end) || TIME_SLOTS[TIME_SLOTS.length - 1];
}

// 今日尚未有任何主动记录时，即使基础代谢已累计出微小赤字，也按「刚开张」处理。
export function getBalanceState(net, hasRecordToday) {
  if (!hasRecordToday) return 'flat';
  const value = Number(net) || 0;
  if (value < 0) return 'deficit';
  if (value > 0) return 'surplus';
  return 'flat';
}

export function getMilestone(progressPercent) {
  const value = Number(progressPercent) || 0;
  let hit = MILESTONES[0];
  for (const item of MILESTONES) {
    if (value >= item.min) hit = item;
  }
  return hit;
}

export function buildGreeting({
  now = Date.now(),
  net = 0,
  hasRecordToday = false,
  progressPercent = 0,
  records = [],
  weighIns = [],
  birthDate = null,
} = {}) {
  const date = new Date(now);
  const slot = getTimeSlot(date.getHours());
  const status = getBalanceState(net, hasRecordToday);

  const streak = countRecordStreak({ records, weighIns, now });
  const holiday = holidayName(date);
  let special = null;
  if (isBirthday(birthDate, date)) special = 'birthday';
  else if (streak === 7) special = 'streak7';
  else if (holiday) special = 'holiday';
  else if (date.getDay() === 0 || date.getDay() === 6) special = 'weekend';

  const main = special ? SPECIAL_MESSAGES[special] : slot.lines[status];
  const milestone = getMilestone(progressPercent);
  const sub = milestone ? milestone.text : '';

  return {
    main,
    sub,
    text: [main, sub].filter(Boolean).join('\n'),
    slot: slot.label,
    status,
    special,
    holiday,
    streak,
    milestone: milestone ? milestone.min : 0,
  };
}
