import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { useApp } from '../context/AppContext';
import { SIZE, RADIUS, SPACE, SHADOW } from '../constants/theme';
import { useTheme, useStyles } from '../context/ThemeContext';
import { SectionTitle, Chip } from '../components/ui';
import WeightChart from '../components/WeightChart';
import { lastNDays } from '../utils/date';
import { dayKey } from '../utils/storage';

function formatAchievedAt(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

// 生涯页：体重曲线 + 分组成就徽章
export default function ProgressScreen({ onPointPress }) {
  const {
    state, hasProfile, estimatedWeight, achievements, achievementGroups, unlockedCount, weightUnit,
  } = useApp();
  const { colors: C } = useTheme();
  const styles = useStyles(makeStyles);

  // 构造折线图数据：最近 14 天
  const series = useMemo(() => {
    if (!hasProfile) return [];
    const days = lastNDays(14);
    const snapshots = Object.fromEntries(state.dailySnapshots.map((s) => [s.day, s]));
    const measuredByDay = {};
    state.weighIns.forEach((w) => {
      measuredByDay[w.day] = w.weight;
    });
    const today = dayKey();

    return days.map((day) => {
      const m = measuredByDay[day] != null ? measuredByDay[day] : null;
      let est = null;
      if (snapshots[day]) {
        est = snapshots[day].weight;
      } else if (day === today) {
        est = estimatedWeight;
      }
      return { day, measured: m, estimated: est };
    });
  }, [hasProfile, state.dailySnapshots, state.weighIns, estimatedWeight]);

  if (!hasProfile) return null;

  const total = achievements.length;

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <Text allowFontScaling={false} style={styles.pageTitle}>生涯</Text>
      <Text allowFontScaling={false} style={styles.pageSub}>每一次记录，都算数</Text>

      <SectionTitle right={<Chip color={C.textSub} bg={C.surface2}>近 14 天</Chip>}>
        体重变化
      </SectionTitle>
      <WeightChart
        series={series}
        currentWeight={estimatedWeight}
        unit={weightUnit}
        onPointPress={onPointPress}
      />
      <Text allowFontScaling={false} style={styles.chartNote}>实测体重受水分、糖原、激素、代谢适应影响，短期波动正常，看趋势就好。</Text>

      <SectionTitle right={<Text allowFontScaling={false} style={styles.achCount}>{unlockedCount}/{total}</Text>}>
        成就徽章
      </SectionTitle>
      <View style={styles.totalTrack}>
        <View style={[styles.totalFill, { width: `${total ? (unlockedCount / total) * 100 : 0}%` }]} />
      </View>

      {(achievementGroups || []).map((g) => {
        const got = g.items.filter((a) => a.unlocked).length;
        return (
          <View key={g.key} style={styles.group}>
            <View style={styles.groupHeader}>
              <Text allowFontScaling={false} style={styles.groupTitle}>{g.icon} {g.name}</Text>
              <Text allowFontScaling={false} style={styles.groupCount}>{got}/{g.items.length}</Text>
            </View>
            <View style={styles.achGrid}>
              {g.items.map((a) => (
                <View key={a.id} style={[styles.achCard, !a.unlocked && styles.achLocked]}>
                  <Text allowFontScaling={false} style={[styles.achIcon, !a.unlocked && styles.achIconLocked]}>
                    {a.unlocked ? a.icon : '🔒'}
                  </Text>
                  <Text
                    allowFontScaling={false}
                    numberOfLines={2}
                    style={[styles.achTitle, !a.unlocked && styles.achTitleLocked]}
                  >
                    {a.title}
                  </Text>
                  <Text allowFontScaling={false} numberOfLines={3} style={styles.achDesc}>
                    {a.desc}
                  </Text>
                  <Text allowFontScaling={false} style={[styles.achTime, !a.unlocked && styles.achTimeLocked]}>
                    {a.unlocked ? `${formatAchievedAt(a.unlockedAt)} 达成` : '尚未解锁'}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

// 徽章网格：用像素精确计算两列宽度，让行距与列距完全一致（均为 ACH_GAP）
const ACH_GAP = 12;
const ACH_CARD_W = (Dimensions.get('window').width - SPACE.md * 2 - ACH_GAP) / 2;

const makeStyles = (C) => ({
  scroll: { flex: 1, backgroundColor: C.bg },
  container: { padding: SPACE.md, paddingBottom: 120 },
  pageTitle: { fontSize: 26, fontWeight: '800', color: C.text },
  pageSub: { fontSize: SIZE.sm, color: C.textSub, marginTop: 4, marginBottom: SPACE.lg },
  chartNote: { fontSize: SIZE.xs, color: C.textMuted, lineHeight: 17, marginTop: -4, marginBottom: SPACE.md },
  achCount: { fontSize: SIZE.sm, color: C.textMuted },
  totalTrack: { height: 6, borderRadius: 3, backgroundColor: C.surface2, overflow: 'hidden', marginBottom: SPACE.md },
  totalFill: { height: '100%', backgroundColor: C.primary, borderRadius: 3 },
  group: { marginBottom: SPACE.lg },
  groupHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  groupTitle: { fontSize: SIZE.lg, fontWeight: '800', color: C.text },
  groupCount: { fontSize: SIZE.sm, color: C.textMuted, fontWeight: '700' },
  achGrid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: ACH_GAP, rowGap: ACH_GAP },
  achCard: {
    width: ACH_CARD_W, alignItems: 'center', backgroundColor: C.surface, borderRadius: RADIUS.md,
    paddingVertical: 16, paddingHorizontal: 8, ...SHADOW,
  },
  achLocked: { backgroundColor: C.surface2, ...SHADOW },
  achIcon: { fontSize: 34 },
  achIconLocked: { opacity: 0.4 },
  achTitle: { fontSize: SIZE.base, fontWeight: '700', color: C.text, marginTop: 8, textAlign: 'center', lineHeight: 20 },
  achTitleLocked: { color: C.textMuted },
  achDesc: { fontSize: SIZE.xs, color: C.textSub, marginTop: 6, textAlign: 'center', lineHeight: 15, minHeight: 45 },
  achTime: { fontSize: 10, color: C.primary, marginTop: 8, fontWeight: '700' },
  achTimeLocked: { color: C.textMuted, fontWeight: '400' },
});
