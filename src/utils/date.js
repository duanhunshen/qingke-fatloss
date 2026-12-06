// 日期工具（本地时区）
export function startOfDay(ts = Date.now()) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function dayKey(ts = Date.now()) {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function dayLabel(ts = Date.now()) {
  const d = new Date(ts);
  const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${d.getMonth() + 1}月${d.getDate()}日 ${week[d.getDay()]}`;
}

export function shortDate(dayKeyStr) {
  if (!dayKeyStr) return '';
  const parts = dayKeyStr.split('-');
  return `${parseInt(parts[1], 10)}/${parseInt(parts[2], 10)}`;
}

export function todayStr() {
  return dayLabel(Date.now());
}

// 最近 N 天的 dayKey 数组（含今天，正序）
export function lastNDays(n, endTs = Date.now()) {
  const out = [];
  const base = startOfDay(endTs);
  for (let i = n - 1; i >= 0; i--) {
    out.push(dayKey(base - i * 86400000));
  }
  return out;
}

// ---- 生日与年龄 ----
export function daysInMonth(year, month) {
  const y = Number(year);
  const m = Number(month);
  if (!y || !m || m < 1 || m > 12) return 31;
  return new Date(y, m, 0).getDate();
}

export function parseBirthDate(value) {
  if (!value) return null;
  const m = String(value).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

export function formatBirthDate({ year, month, day } = {}) {
  if (!year || !month || !day) return '';
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  if (!y || !m || !d || d > daysInMonth(y, m)) return '';
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

// 按本地日期计算周岁；生日未到时减一岁
export function ageFromBirthDate(value, now = Date.now()) {
  const parts = parseBirthDate(value);
  if (!parts) return null;
  const d = new Date(now);
  let age = d.getFullYear() - parts.year;
  const month = d.getMonth() + 1;
  if (month < parts.month || (month === parts.month && d.getDate() < parts.day)) age -= 1;
  return age;
}
