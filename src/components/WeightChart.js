import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Line, Path, Circle, Rect, Text as SvgText } from 'react-native-svg';
import { RADIUS, SPACE, SHADOW, SIZE } from '../constants/theme';
import { useTheme, useStyles } from '../context/ThemeContext';
import { shortDate } from '../utils/date';
import { toDisplay, unitLabel } from '../utils/unit';

const WIDTH = Dimensions.get('window').width - 56;
const HEIGHT = 210;
const PAD = { left: 38, right: 12, top: 16, bottom: 28 };

// 双折线图：实测线（绿实线）+ 系统估算线（灰虚线）
// series: [{ day, measured:number|null, estimated:number|null }]
// 由父组件保证 series 按日期正序
export default function WeightChart({ series = [], currentWeight, unit = 'kg', onPointPress }) {
  const [selected, setSelected] = useState(null);
  const { colors: C } = useTheme();
  const styles = useStyles(makeStyles);
  const uLabel = unitLabel(unit);
  const disp = (kg) => toDisplay(kg, unit);

  const chart = useMemo(() => {
    const valid = series.filter((s) => s.measured != null || s.estimated != null);
    if (!valid.length) return null;

    const allY = [];
    valid.forEach((s) => {
      if (s.measured != null) allY.push(s.measured);
      if (s.estimated != null) allY.push(s.estimated);
    });
    if (currentWeight != null) allY.push(currentWeight);

    let minY = Math.min(...allY);
    let maxY = Math.max(...allY);
    const range = Math.max(0.6, maxY - minY);
    minY = minY - range * 0.15;
    maxY = maxY + range * 0.15;

    const innerW = WIDTH - PAD.left - PAD.right;
    const innerH = HEIGHT - PAD.top - PAD.bottom;
    const n = valid.length;
    const xFor = (i) => PAD.left + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
    const yFor = (v) => PAD.top + innerH - ((v - minY) / (maxY - minY)) * innerH;

    const pts = (key) => valid.map((s, i) => (s[key] != null ? { x: xFor(i), y: yFor(s[key]), v: s[key], day: s.day } : null)).filter(Boolean);
    const measured = pts('measured');
    const estimated = pts('estimated');

    return {
      valid,
      minY,
      maxY,
      innerW,
      innerH,
      xFor,
      yFor,
      measured,
      estimated,
      pathOf: (arr) => arr.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
    };
  }, [series, currentWeight]);

  const gridLines = useMemo(() => {
    if (!chart) return [];
    const out = [];
    for (let i = 0; i <= 3; i++) {
      const v = chart.minY + ((chart.maxY - chart.minY) * i) / 3;
      out.push({ y: chart.yFor(v), v });
    }
    return out;
  }, [chart]);

  if (!chart) {
    return (
      <View style={[styles.card, styles.emptyChart]}>
        <Text style={{ fontSize: 30 }}>📉</Text>
        <Text style={styles.emptyText}>还没有体重数据，记录几次实测体重后即可看到变化曲线</Text>
      </View>
    );
  }

  const selPoint = selected != null && chart.valid[selected] ? chart.valid[selected] : null;

  return (
    <View style={styles.card}>
      {/* 图例 */}
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendLine, { backgroundColor: C.chartMeasured }]} />
          <Text style={styles.legendText}>实测体重</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendLineDash]} />
          <Text style={styles.legendText}>系统估算</Text>
        </View>
      </View>

      <Svg width={WIDTH} height={HEIGHT}>
        {/* Y 轴网格线与刻度 */}
        {gridLines.map((g, i) => (
          <React.Fragment key={i}>
            <Line x1={PAD.left} y1={g.y} x2={WIDTH - PAD.right} y2={g.y} stroke={C.border} strokeWidth={1} strokeDasharray="3 4" />
            <SvgText x={PAD.left - 6} y={g.y + 4} fontSize={10} fill={C.textMuted} textAnchor="end">
              {disp(g.v).toFixed(unit === 'jin' ? 0 : 1)}
            </SvgText>
          </React.Fragment>
        ))}

        {/* 估算线（灰虚线） */}
        {chart.estimated.length >= 2 && (
          <Path
            d={chart.pathOf(chart.estimated)}
            fill="none"
            stroke={C.chartEstimate}
            strokeWidth={2}
            strokeDasharray="6 4"
          />
        )}

        {/* 实测线（绿实线 + 浅色填充） */}
        {chart.measured.length >= 2 && (
          <Path d={chart.pathOf(chart.measured)} fill="none" stroke={C.chartMeasured} strokeWidth={2.6} />
        )}

        {/* 数据点 + 触摸热区 */}
        {chart.valid.map((s, i) => {
          const mx = s.measured != null ? chart.yFor(s.measured) : null;
          const ex = s.estimated != null ? chart.yFor(s.estimated) : null;
          return (
            <React.Fragment key={s.day}>
              {ex != null && <Circle cx={chart.xFor(i)} cy={ex} r={3} fill={C.chartEstimate} />}
              {mx != null && (
                <>
                  {/* 透明大圆作为触摸热区 */}
                  <Circle
                    cx={chart.xFor(i)}
                    cy={mx}
                    r={14}
                    fill="transparent"
                    onPress={() => { setSelected(i); onPointPress?.(); }}
                  />
                  <Circle cx={chart.xFor(i)} cy={mx} r={4.5} fill={C.surface} stroke={C.chartMeasured} strokeWidth={2.4} />
                </>
              )}
              {(i % Math.max(1, Math.ceil(chart.valid.length / 6)) === 0 || i === chart.valid.length - 1) && (
                <SvgText x={chart.xFor(i)} y={HEIGHT - 8} fontSize={10} fill={C.textMuted} textAnchor="middle">
                  {shortDate(s.day)}
                </SvgText>
              )}
            </React.Fragment>
          );
        })}
      </Svg>

      {/* 点击点位提示 */}
      {selPoint && (
        <View style={styles.tooltip}>
          <Text style={styles.tooltipDay}>{selPoint.day}</Text>
          {selPoint.measured != null && <Text style={[styles.tooltipVal, { color: C.chartMeasured }]}>实测 {disp(selPoint.measured).toFixed(3)} {uLabel}</Text>}
          {selPoint.estimated != null && <Text style={[styles.tooltipVal, { color: C.textSub }]}>估算 {disp(selPoint.estimated).toFixed(3)} {uLabel}</Text>}
        </View>
      )}
    </View>
  );
}

const makeStyles = (C) => ({
  card: {
    backgroundColor: C.surface,
    borderRadius: RADIUS.lg,
    padding: SPACE.md,
    marginBottom: SPACE.md,
    ...SHADOW,
  },
  emptyChart: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { fontSize: SIZE.sm, color: C.textSub, marginTop: 8, textAlign: 'center', maxWidth: 240 },
  legendRow: { flexDirection: 'row', marginBottom: 6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', marginRight: 18 },
  legendLine: { width: 18, height: 3, borderRadius: 2, marginRight: 6 },
  legendLineDash: { width: 18, height: 0, borderTopWidth: 2, borderTopColor: C.chartEstimate, borderStyle: 'dashed', marginRight: 6 },
  legendText: { fontSize: SIZE.xs, color: C.textSub },
  hotspot: { position: 'absolute', width: 28, height: 28 },
  tooltip: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    backgroundColor: C.surface2,
    borderRadius: RADIUS.sm,
    padding: 10,
  },
  tooltipDay: { fontSize: SIZE.sm, fontWeight: '700', color: C.text, marginRight: 12 },
  tooltipVal: { fontSize: SIZE.sm, marginRight: 12 },
});
