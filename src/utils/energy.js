// 能量与份量换算工具
// 1 kcal = 4.184 kJ；食物库每份热量统一以「大卡(kcal)」存储
export const KJ_PER_KCAL = 4.184;

export function toKcal(value, energyUnit) {
  const v = Number(value);
  if (!Number.isFinite(v)) return 0;
  return energyUnit === 'kj' ? v / KJ_PER_KCAL : v;
}

export function fromKcal(kcal, energyUnit) {
  const v = Number(kcal);
  if (!Number.isFinite(v)) return 0;
  return energyUnit === 'kj' ? v * KJ_PER_KCAL : v;
}

export function formatEnergy(value, digits = 0) {
  const v = Number(value) || 0;
  return v.toFixed(digits);
}

// 从日常份量描述里提取参考克数，如「1碗(约200g)」→ 200，「1片(约30g)」→ 30
export function parseGrams(unit) {
  if (!unit) return 0;
  const m = String(unit).match(/约\s*(\d+(?:\.\d+)?)\s*(?:g|ml)/i);
  return m ? Number(m[1]) : 0;
}

// 每克热量：优先用每份热量 ÷ 份量克数；没有克数信息时返回 null（该食物不支持按克记录）
export function kcalPerGram(item) {
  if (!item) return null;
  const grams = parseGrams(item.unit);
  const kcal = Number(item.kcal) || 0;
  if (grams <= 0 || kcal <= 0) return null;
  return kcal / grams;
}
