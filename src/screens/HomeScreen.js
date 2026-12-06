import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useApp } from '../context/AppContext';
import { SIZE, RADIUS, SPACE, SHADOW } from '../constants/theme';
import { useTheme, useStyles } from '../context/ThemeContext';
import { Card, SectionTitle, Chip } from '../components/ui';
import AnimatedNumber from '../components/AnimatedNumber';
import { bmiCategory } from '../utils/calculations';
import { toDisplay, unitLabel } from '../utils/unit';
import { todayStr, dayLabel } from '../utils/date';

export default function HomeScreen({ onOpenSheet, onOpenRecords }) {
  const app = useApp();
  const { colors: C } = useTheme();
  const styles = useStyles(makeStyles);
  const {
    hasProfile, profile, estimatedWeight, bmi, ideal,
    todayBalance, daily, overall, greeting,
    weightUnit, planRemainDays, forecast, forecastReady, usedDays,
  } = app;
  const [detailOpen, setDetailOpen] = useState(false);
  const viewedRef = useRef(false);

  // 每次进入首页计一次"查看实时估算"（数学鬼才：累计 50 次）
  useEffect(() => {
    if (hasProfile && !viewedRef.current) {
      viewedRef.current = true;
      app.recordEstimateView?.();
    }
  }, [hasProfile]);

  // 首次看到有效的智能预测达标日期（预言家）
  useEffect(() => {
    if (forecastReady && forecast && forecast.valid && forecast.targetDate) {
      app.markForecastSeen?.();
    }
  }, [forecastReady, forecast]);

  if (!hasProfile) return null;

  const cat = bmiCategory(bmi);
  const balance = todayBalance.net;
  const isDeficit = balance <= 0;
  const balanceColor = isDeficit ? C.deficit : C.surplus;
  const uLabel = unitLabel(weightUnit);
  const disp = (kg) => toDisplay(kg, weightUnit);
  const delta = estimatedWeight - profile.startWeight;
  const weightColor = delta < -0.0005 ? C.weightDown : delta > 0.0005 ? C.weightUp : C.text;

  const showForecast = forecastReady && forecast;
  const remainDays = showForecast && forecast.reached ? 0 : planRemainDays;

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {/* 动态问候：主句（时段 × 当日收支）+ 副句（总体进度里程碑） */}
      <View style={styles.header}>
        <View style={styles.greetingBlock}>
          <Text style={styles.greeting} allowFontScaling={false}>{greeting.main}</Text>
          {!!greeting.sub && (
            <Text style={styles.greetingSub} allowFontScaling={false}>{greeting.sub}</Text>
          )}
          <Text style={styles.dateSmall} allowFontScaling={false}>{todayStr()}</Text>
        </View>
      </View>

      {/* 主卡：当前预估体重 */}
      <Card style={styles.heroCard}>
        <View style={styles.heroTop}>
          <Text style={styles.heroLabel}>当前预估体重</Text>
          <TouchableOpacity style={styles.weighBtn} onPress={() => onOpenSheet('weighin')}>
            <Text style={styles.weighBtnText}>⚖ 记体重</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.heroValueRow}>
          <AnimatedNumber
            value={disp(estimatedWeight)}
            decimals={5}
            duration={950}
            style={[styles.heroValue, { color: weightColor }]}
          />
          <Text style={styles.heroUnit}>{uLabel}</Text>
        </View>
        <Text style={[styles.heroDelta, { color: weightColor }]}>
          {delta <= 0 ? '↓' : '↑'} {Math.abs(disp(delta)).toFixed(5)} {uLabel} · 较起始 {disp(profile.startWeight).toFixed(1)}
        </Text>

        <View style={styles.metricsRow}>
          <View style={styles.metric}>
            <Text style={styles.metricLabel}>BMI</Text>
            <Text style={[styles.metricValue, { color: C[cat.colorKey] || C.text }]}>{bmi.toFixed(1)}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.metric}>
            <Text style={styles.metricLabel}>理想体重</Text>
            <Text style={styles.metricValue}>{disp(ideal.center).toFixed(1)}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.metric}>
            <Text style={styles.metricLabel}>距目标</Text>
            <Text style={styles.metricValue}>{disp(Math.max(0, estimatedWeight - profile.targetWeight)).toFixed(2)}</Text>
          </View>
        </View>

        {/* 剩余天数：详情默认折叠 */}
        <View style={styles.remainBox}>
          <View style={styles.remainRow}>
            <Text style={styles.remainIcon}>⏳</Text>
            <View style={styles.remainInfo}>
              <Text style={styles.remainLabel}>距离达成目标</Text>
              <Text style={styles.remainValue}>
                {remainDays <= 0 ? '已达成 🎉' : `约 ${remainDays} 天`}
              </Text>
            </View>
            <Chip color={showForecast ? C.burnt : C.textSub} bg={showForecast ? C.warnSoft : C.surface2}>
              {showForecast ? '智能预测' : '计划估算'}
            </Chip>
          </View>
          {showForecast && (
            <TouchableOpacity onPress={() => setDetailOpen((v) => !v)} activeOpacity={0.8}>
              <Text style={styles.forecastSummary}>
                {forecast.valid
                  ? `近 7 天缺口 ${forecast.avgDeficit} kcal · ${dayLabel(forecast.targetDate)} 达成`
                  : '近 7 天仍为盈余，稳定缺口后可预测'}
                <Text style={styles.moreText}>  {detailOpen ? '收起' : '详情'}</Text>
              </Text>
            </TouchableOpacity>
          )}
          {showForecast && detailOpen && (
            <Text style={styles.forecastDetail}>
              基于最近 7 个已结束自然日（{forecast.sampleCount} 天数据），每天首次打开自动更新。
            </Text>
          )}
          {!showForecast && (
            <Text style={styles.remainHint}>
              将在 {Math.max(1, 7 - (usedDays || 0))} 天后开启智能预测
            </Text>
          )}
        </View>
      </Card>

      {/* 热量卡：三大快捷入口 */}
      <Card style={styles.balanceCard}>
        <SectionTitle>今日热量收支</SectionTitle>
        <View style={styles.balanceMain}>
          <AnimatedNumber
            value={balance}
            decimals={2}
            prefix={balance > 0 ? '+' : ''}
            duration={600}
            style={[styles.balanceValue, { color: balanceColor }]}
          />
          <Text style={styles.balanceUnit}>kcal</Text>
          <View style={[styles.balanceTag, { backgroundColor: isDeficit ? C.primaryLight : C.dangerSoft }]}>
            <Text style={[styles.balanceTagText, { color: balanceColor }]}>
              {isDeficit ? '减脂中' : '有盈余'}
            </Text>
          </View>
        </View>
        <View style={styles.balanceDetail}>
          <View style={styles.detailItem}>
            <Text style={styles.detailIcon}>🍽</Text>
            <Text style={styles.detailLabel}>摄入</Text>
            <Text style={[styles.detailValue, { color: C.accent }]}>{todayBalance.intake}</Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailIcon}>🔥</Text>
            <Text style={styles.detailLabel}>运动</Text>
            <Text style={[styles.detailValue, { color: C.deficit }]}>{todayBalance.burn}</Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailIcon}>🫀</Text>
            <Text style={styles.detailLabel}>基础消耗</Text>
            <Text style={[styles.detailValue, { color: C.textSub }]}>{todayBalance.basal}</Text>
          </View>
        </View>
        <View style={styles.quickGrid}>
          <QuickPill emoji="🍽" label="记饮食" onPress={() => onOpenSheet('food')} styles={styles} />
          <QuickPill emoji="🏃" label="记运动" onPress={() => onOpenSheet('exercise')} styles={styles} />
          <QuickPill emoji="📋" label="记录" onPress={onOpenRecords} styles={styles} />
        </View>
      </Card>

      {/* 合并进度卡：双环形 */}
      <Card>
        <SectionTitle>我的进度</SectionTitle>
        <View style={styles.progressGrid}>
          <ProgressRing
            label="今日"
            percent={daily.ratio}
            sub={`${Math.round(daily.deficit)} / ${daily.goal} kcal`}
            C={C}
            styles={styles}
          />
          <ProgressRing
            label="减脂总进度"
            percent={overall.ratio}
            sub={`已减 ${disp(overall.lost).toFixed(1)} ${uLabel}`}
            C={C}
            styles={styles}
          />
        </View>
        <Text style={styles.progressHint}>
          {daily.ratio >= 1 ? '🎉 今日目标已达成' : `再创造 ${Math.max(0, daily.goal - daily.deficit)} kcal 缺口即可达成今日目标`}
        </Text>
      </Card>

      <Text style={styles.disclaimer}>
        估算基于热量差模型（7700 kcal ≈ 1 kg），仅供趋势参考，实际体重受水分、代谢等多因素影响。
      </Text>
    </ScrollView>
  );
}

function QuickPill({ emoji, label, onPress, styles }) {
  return (
    <TouchableOpacity style={styles.pill} onPress={onPress} activeOpacity={0.75}>
      <Text style={styles.pillEmoji}>{emoji}</Text>
      <Text style={styles.pillLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

// 环形进度：灰色底轨 + 主题色填充；完成时显示对勾
function ProgressRing({ label, percent, sub, size = 104, stroke = 10, C, styles }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const done = percent >= 0.999;
  const pct = Math.max(0, Math.min(1, percent || 0));
  return (
    <View style={styles.ringItem}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={C.surface2} strokeWidth={stroke} fill="none" />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={C.primary}
            strokeWidth={stroke}
            fill="none"
            strokeDasharray={`${c * pct} ${c}`}
            strokeLinecap="round"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </Svg>
        <View style={styles.ringCenter}>
          <Text style={[styles.ringPct, done && styles.ringDone]}>{done ? '✓' : `${Math.round(pct * 100)}%`}</Text>
        </View>
      </View>
      <Text style={styles.ringLabel}>{label}</Text>
      <Text style={styles.ringSub}>{sub}</Text>
    </View>
  );
}

const makeStyles = (C) => ({
  scroll: { flex: 1, backgroundColor: C.bg },
  container: { padding: SPACE.md, paddingBottom: 120 },
  header: { marginBottom: SPACE.md },
  greetingBlock: { width: '100%' },
  greeting: { fontSize: SIZE.lg, fontWeight: '800', color: C.text, lineHeight: 25 },
  greetingSub: { fontSize: SIZE.sm, color: C.primaryDark, marginTop: 4, lineHeight: 19 },
  dateSmall: { fontSize: SIZE.xs, color: C.textMuted, marginTop: 6 },
  heroCard: { padding: SPACE.lg },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroLabel: { fontSize: SIZE.base, color: C.textSub, fontWeight: '600' },
  weighBtn: { backgroundColor: C.primaryLight, borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 7 },
  weighBtnText: { fontSize: SIZE.xs, color: C.primaryDark, fontWeight: '800' },
  heroValueRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 12 },
  heroValue: { fontSize: 38, fontWeight: '800', letterSpacing: -1 },
  heroUnit: { fontSize: SIZE.xl, color: C.textSub, marginLeft: 8, fontWeight: '700' },
  heroDelta: { fontSize: SIZE.sm, fontWeight: '600', marginTop: 8 },
  metricsRow: { flexDirection: 'row', marginTop: SPACE.lg, paddingTop: SPACE.md, borderTopWidth: 1, borderTopColor: C.border },
  metric: { flex: 1, alignItems: 'center' },
  metricLabel: { fontSize: SIZE.xs, color: C.textMuted },
  metricValue: { fontSize: SIZE.lg, fontWeight: '800', color: C.text, marginTop: 4 },
  divider: { width: 1, backgroundColor: C.border },
  remainBox: { marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: C.border },
  remainRow: { flexDirection: 'row', alignItems: 'center' },
  remainIcon: { fontSize: 20, marginRight: 8 },
  remainInfo: { flex: 1 },
  remainLabel: { fontSize: SIZE.xs, color: C.textMuted },
  remainValue: { fontSize: SIZE.lg, fontWeight: '800', color: C.primaryDark, marginTop: 2 },
  forecastSummary: { fontSize: SIZE.xs, color: C.burnt, marginTop: 10, lineHeight: 17 },
  moreText: { color: C.primaryDark, fontWeight: '700' },
  forecastDetail: { fontSize: SIZE.xs, color: C.textMuted, marginTop: 4, lineHeight: 16 },
  remainHint: { fontSize: SIZE.xs, color: C.textMuted, marginTop: 8 },
  balanceCard: { padding: SPACE.md },
  balanceMain: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginVertical: 12 },
  balanceValue: { fontSize: 36, fontWeight: '800', letterSpacing: -1 },
  balanceUnit: { fontSize: SIZE.lg, color: C.textSub, marginLeft: 6, fontWeight: '700' },
  balanceTag: { marginLeft: 'auto', paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.pill },
  balanceTagText: { fontSize: SIZE.xs, fontWeight: '700' },
  balanceDetail: { flexDirection: 'row', paddingTop: 12, borderTopWidth: 1, borderTopColor: C.border },
  detailItem: { flex: 1, alignItems: 'center' },
  detailIcon: { fontSize: 19 },
  detailLabel: { fontSize: SIZE.xs, color: C.textMuted, marginTop: 3 },
  detailValue: { fontSize: SIZE.lg, fontWeight: '800', marginTop: 2 },
  quickGrid: { flexDirection: 'row', marginTop: 8, paddingTop: 14, borderTopWidth: 1, borderTopColor: C.border },
  pill: { flex: 1, alignItems: 'center', backgroundColor: C.surface2, borderRadius: RADIUS.md, paddingVertical: 10, marginHorizontal: 3 },
  pillEmoji: { fontSize: 20 },
  pillLabel: { fontSize: SIZE.xs, color: C.textSub, marginTop: 4, fontWeight: '600' },
  progressGrid: { flexDirection: 'row', marginTop: 6 },
  ringItem: { flex: 1, alignItems: 'center' },
  ringCenter: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  ringPct: { fontSize: SIZE.lg, fontWeight: '800', color: C.primary },
  ringDone: { fontSize: SIZE.xl, color: C.primary },
  ringLabel: { fontSize: SIZE.sm, color: C.text, fontWeight: '700', marginTop: 6 },
  ringSub: { fontSize: SIZE.xs, color: C.textMuted, marginTop: 3, textAlign: 'center' },
  progressHint: { fontSize: SIZE.sm, color: C.textSub, marginTop: 14, textAlign: 'center' },
  disclaimer: { fontSize: 10, color: C.textMuted, textAlign: 'center', lineHeight: 15, marginTop: SPACE.lg },
});
