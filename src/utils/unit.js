// 体重单位换算：内部存储一律用 kg，显示层按用户选择的单位换算。
// 斤 = 500g，即 1 kg = 2 斤。

export const WEIGHT_UNITS = [
  { value: 'kg', label: 'kg', factor: 1 },
  { value: 'jin', label: '斤', factor: 2 },
];

export function unitFactor(unit) {
  return unit === 'jin' ? 2 : 1;
}

export function unitLabel(unit) {
  return unit === 'jin' ? '斤' : 'kg';
}

// kg -> 显示值
export function toDisplay(kg, unit) {
  return (Number(kg) || 0) * unitFactor(unit);
}

// 显示值 -> kg（用于用户输入校准/目标）
export function fromDisplay(value, unit) {
  return (Number(value) || 0) / unitFactor(unit);
}

// 格式化 kg 值为指定单位的字符串
export function fmtDisplay(kg, unit, digits = 5) {
  return toDisplay(kg, unit).toFixed(digits);
}
