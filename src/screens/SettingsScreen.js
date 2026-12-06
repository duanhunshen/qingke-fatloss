import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Alert, Linking,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { SIZE, RADIUS, SPACE, SHADOW } from '../constants/theme';
import { useTheme, useStyles, THEME_OPTIONS } from '../context/ThemeContext';
import { Card, SectionTitle, Button } from '../components/ui';
import SelectField from '../components/SelectField';
import AppTextInput from '../components/AppTextInput';
import BirthDateFields from '../components/BirthDateFields';
import {
  ACTIVITY_LEVELS, idealWeight, calcBMR, calcTDEE, round,
  recommendPlanDays, planDailyDeficit, buildDayOptions,
} from '../utils/calculations';
import { toDisplay, fromDisplay, unitLabel } from '../utils/unit';
import { parseBirthDate, formatBirthDate, ageFromBirthDate } from '../utils/date';
import { APP_VERSION } from '../constants/appInfo';
import {
  hasQingkeWidget, isIgnoringBatteryOptimizations, openBatterySettings,
} from '../utils/widgetGuide';

// 若用户当前天数不在预设档位中，额外补一项，避免保存时被悄悄改动
function withCurrent(options, current, unit) {
  if (current == null) return options;
  if (options.some((o) => String(o.value) === String(current))) return options;
  return [...options, { value: current, label: `${current}${unit}（当前）` }];
}

export default function SettingsScreen() {
  const { profile, updateProfile, setWeightUnit, resetAll, weightUnit } = useApp();
  const { colors: C, mode: themeMode, setMode: setThemeMode, isDark } = useTheme();
  const styles = useStyles(makeStyles);
  const uLabel = unitLabel(weightUnit);
  const disp = (kg) => toDisplay(kg, weightUnit);

  const [draft, setDraft] = useState(null);
  const [targetText, setTargetText] = useState('');
  const [targetTouched, setTargetTouched] = useState(false);
  const [daysTouched, setDaysTouched] = useState(false);
  // 桌面小组件省电策略状态（仅 Android）
  const [widgetState, setWidgetState] = useState({ added: false, unrestricted: true });
  const [showWidgetSteps, setShowWidgetSteps] = useState(false);

  useEffect(() => {
    setWidgetState({
      added: hasQingkeWidget(),
      unrestricted: isIgnoringBatteryOptimizations(),
    });
  }, []);

  useEffect(() => {
    if (profile) {
      const b = parseBirthDate(profile.birthDate);
      setDraft({
        ...profile,
        heightCm: String(profile.heightCm ?? ''),
        weightKg: String(profile.weightKg ?? ''),
        birthYear: b ? String(b.year) : '',
        birthMonth: b ? String(b.month) : '',
        birthDay: b ? String(b.day) : '',
      });
      setTargetText(String(toDisplay(profile.targetWeight, profile.weightUnit === 'jin' ? 'jin' : 'kg')));
    }
  }, [profile]);

  // 切换单位时，目标体重输入框同步换算显示（内部仍存 kg）
  useEffect(() => {
    if (!draft) return;
    setTargetText(String(toDisplay(Number(draft.targetWeight) || 0, weightUnit)));
  }, [weightUnit]);

  const height = Number(draft?.heightCm) || 0;
  const weight = Number(draft?.weightKg) || 0;
  const birthDate = formatBirthDate({ year: draft?.birthYear, month: draft?.birthMonth, day: draft?.birthDay });
  const derivedAge = ageFromBirthDate(birthDate);

  // 目标体重：未手动改过时，随身高变化自动更新为推荐值
  useEffect(() => {
    if (!draft || targetTouched || height < 100 || height > 250) return;
    const center = idealWeight(height).center;
    if (String(center) !== String(draft.targetWeight)) {
      setDraft((d) => ({ ...d, targetWeight: center }));
      setTargetText(String(toDisplay(center, weightUnit)));
    }
  }, [draft?.heightCm, draft?.targetWeight, targetTouched]);

  // 计划天数：未手动改过时，随体重/目标变化自动更新为推荐值
  useEffect(() => {
    if (!draft || daysTouched || weight < 20 || weight > 400) return;
    const t = Number(draft.targetWeight) || idealWeight(height || 170).center;
    const rec = recommendPlanDays(weight, t);
    if (Number(draft.planDays) !== rec) {
      setDraft((d) => ({ ...d, planDays: rec }));
    }
  }, [draft?.weightKg, draft?.targetWeight, daysTouched]);

  if (!profile || !draft) return null;

  const setField = (k, v) => setDraft((d) => ({ ...d, [k]: v }));

  const previewHeight = height || 170;
  const previewWeight = weight || 70;
  const age = derivedAge == null ? (Number(draft.age) || 27) : derivedAge;
  const ideal = idealWeight(previewHeight);

  const target = Number(draft.targetWeight) || ideal.center;
  const recommendedDays = recommendPlanDays(previewWeight, target);
  // 动态档位：过滤掉会触顶/触底的极端天数，保证每个档位缺口都不同
  const days = buildDayOptions(previewWeight, target);
  const rawChosen = Math.max(1, Number(draft.planDays) || recommendedDays);
  const chosenDays = days.includes(rawChosen) ? rawChosen : recommendedDays;
  const dailyGoal = planDailyDeficit(previewWeight, target, chosenDays);
  const dayOptions = withCurrent(
    days.map((v) => ({ value: v, label: `${v} 天` })),
    chosenDays,
    ' 天'
  );

  const saveProfile = () => {
    if (!(height >= 100 && height <= 250) || !(weight >= 20 && weight <= 400) || !(target >= 30 && target <= 200)) {
      Alert.alert('输入有误', '请检查身高(100-250cm)、体重(20-400kg)、目标体重(30-200kg)是否合理');
      return;
    }
    if (!(chosenDays >= 7 && chosenDays <= 365)) {
      Alert.alert('输入有误', '计划天数请在 7-365 天之间');
      return;
    }
    if (derivedAge != null && (derivedAge < 10 || derivedAge > 100)) {
      Alert.alert('输入有误', '根据生日计算的年龄需在 10-100 岁之间');
      return;
    }
    updateProfile({
      gender: draft.gender,
      heightCm: height,
      weightKg: weight,
      birthDate,
      age,
      targetWeight: target,
      activityFactor: draft.activityFactor,
      planDays: chosenDays,
      dailyGoal, // 由系统根据计划自动计算
    });
    Alert.alert('已保存', `资料已更新，每日目标缺口为 ${dailyGoal} kcal`);
  };

  const handleReset = () => {
    Alert.alert(
      '清空所有数据',
      '这将删除个人资料、全部热量记录与体重数据，且无法恢复。确定继续吗？',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确定清空',
          style: 'destructive',
          onPress: async () => {
            await resetAll();
          },
        },
      ]
    );
  };

  const previewBMR = calcBMR({ gender: draft.gender, weightKg: previewWeight, heightCm: previewHeight, age });
  const previewTDEE = calcTDEE(previewBMR, draft.activityFactor);

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.pageHead}>
          <Text style={styles.pageTitle}>我的</Text>
          <Text style={styles.pageSub}>管理个人资料与轻体计划</Text>
        </View>

        {/* 个人资料 */}
        <Card>
          <SectionTitle>个人资料</SectionTitle>
          <Text style={styles.label}>性别</Text>
          <View style={styles.segment}>
            {[
              { key: 'male', label: '男 🚹' },
              { key: 'female', label: '女 🚺' },
            ].map((g) => (
              <TouchableOpacity
                key={g.key}
                onPress={() => setField('gender', g.key)}
                style={[styles.segBtn, draft.gender === g.key && styles.segBtnActive]}
              >
                <Text style={[styles.segText, draft.gender === g.key && styles.segTextActive]}>{g.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.inputRow}>
            <View style={styles.field}>
              <Text style={styles.label}>身高 (cm)</Text>
              <AppTextInput
                boxStyle={styles.inputBox}
                value={draft.heightCm || ''}
                onChangeText={(v) => setField('heightCm', v)}
                placeholder="如 170"
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>当前体重 (kg)</Text>
              <AppTextInput
                boxStyle={styles.inputBox}
                value={draft.weightKg || ''}
                onChangeText={(v) => setField('weightKg', v)}
                placeholder="如 70.5"
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          <BirthDateFields
            year={draft.birthYear}
            month={draft.birthMonth}
            day={draft.birthDay}
            onChange={(parts) => setDraft((d) => ({
              ...d,
              birthYear: parts.year,
              birthMonth: parts.month,
              birthDay: parts.day,
              birthDate: formatBirthDate(parts),
            }))}
            label="生日"
          />

          <Text style={[styles.label, { marginTop: 4 }]}>活动水平</Text>
          <View style={styles.activityWrap}>
            {ACTIVITY_LEVELS.map((lv) => (
              <TouchableOpacity
                key={lv.value}
                onPress={() => setField('activityFactor', lv.value)}
                style={[styles.activityItem, draft.activityFactor === lv.value && styles.activityItemActive]}
              >
                <View style={[styles.radio, draft.activityFactor === lv.value && styles.radioActive]}>
                  {draft.activityFactor === lv.value && <Text style={styles.radioDot}>✓</Text>}
                </View>
                <View style={styles.activityInfo}>
                  <Text style={[styles.activityLabel, draft.activityFactor === lv.value && styles.activityLabelActive]}>
                    {lv.label} <Text style={styles.activityFactor}>×{lv.value}</Text>
                  </Text>
                  <Text style={styles.activityDesc}>{lv.desc}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.label, { marginTop: 4 }]}>体重显示单位</Text>
          <View style={styles.segment}>
            {[
              { key: 'kg', label: '公斤 (kg)' },
              { key: 'jin', label: '斤 (500g)' },
            ].map((o) => (
              <TouchableOpacity
                key={o.key}
                onPress={() => setWeightUnit(o.key)}
                style={[styles.segBtn, weightUnit === o.key && styles.segBtnActive]}
              >
                <Text style={[styles.segText, weightUnit === o.key && styles.segTextActive]}>{o.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.unitHintText}>仅改变显示单位，已记录的数据不受影响（1 kg = 2 斤）</Text>
        </Card>

        {/* 轻体计划 */}
        <Card>
          <SectionTitle>轻体计划</SectionTitle>
          <View style={styles.previewBox}>
            <Text style={styles.previewTitle}>根据当前资料估算</Text>
            <View style={styles.previewRow}>
              <Text style={styles.previewKey}>基础代谢 BMR</Text>
              <Text style={styles.previewValue}>{round(previewBMR, 0)} kcal/天</Text>
            </View>
            <View style={styles.previewRow}>
              <Text style={styles.previewKey}>每日总消耗 TDEE</Text>
              <Text style={styles.previewValue}>{round(previewTDEE, 0)} kcal/天</Text>
            </View>
            <View style={styles.previewRow}>
              <Text style={styles.previewKey}>理想体重区间</Text>
              <Text style={styles.previewValue}>{disp(ideal.min).toFixed(1)} ~ {disp(ideal.max).toFixed(1)} {uLabel}</Text>
            </View>
          </View>

          <Text style={[styles.label, { marginTop: 12 }]}>目标体重 ({uLabel})</Text>
          <AppTextInput
            boxStyle={styles.inputBox}
            value={targetText}
            onChangeText={(v) => {
              setTargetTouched(true);
              setTargetText(v);
              setField('targetWeight', fromDisplay(v, weightUnit));
            }}
            keyboardType="decimal-pad"
          />
          <Text style={styles.fieldHint}>推荐 {disp(ideal.center).toFixed(1)} {uLabel}，可修改</Text>

          <SelectField
            label="轻体计划达成天数"
            value={chosenDays}
            options={dayOptions}
            onChange={(v) => { setDaysTouched(true); setField('planDays', v); }}
            badge={{ value: recommendedDays }}
            hint="按每周约 0.5kg 推荐，可自行调整"
          />

          <View style={styles.goalBox}>
            <Text style={styles.goalText}>
              🎯 每日目标缺口 <Text style={styles.goalStrong}>{dailyGoal} kcal</Text>
            </Text>
            <Text style={styles.goalText}>
              计划减重 <Text style={styles.goalStrong}>{disp(Math.max(0, previewWeight - target)).toFixed(1)} {uLabel}</Text>
              <Text style={styles.goalNote}> · 约 {chosenDays} 天</Text>
            </Text>
            {dailyGoal > 1000 && (
              <Text style={styles.warnNote}>⚠️ 缺口较激进，请确保营养均衡、循序渐进</Text>
            )}
          </View>

          <Button title="保存资料" onPress={saveProfile} style={styles.saveBtn} />
        </Card>

        {/* 主题配色 */}
        <Card>
          <SectionTitle>主题配色</SectionTitle>
          <View style={styles.themeRow}>
            {THEME_OPTIONS.map((o) => {
              const active = themeMode === o.key;
              return (
                <TouchableOpacity
                  key={o.key}
                  onPress={() => setThemeMode(o.key)}
                  activeOpacity={0.85}
                  style={[styles.themeBtn, active && styles.themeBtnActive]}
                >
                  <Text style={[styles.themeLabel, active && styles.themeLabelActive]}>
                    {o.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={styles.themeHint}>
            {themeMode === 'system' ? `当前跟随系统：${isDark ? '深色' : '原版'}` : THEME_OPTIONS.find((o) => o.key === themeMode)?.hint}
          </Text>
        </Card>

        {/* 桌面小组件 */}
        <Card>
          <SectionTitle>桌面小组件</SectionTitle>
          <View style={styles.widgetRow}>
            <View style={styles.widgetInfo}>
              <Text style={styles.widgetLabel}>后台自动刷新</Text>
              <Text style={styles.widgetDesc}>
                {widgetState.unrestricted
                  ? '已开启省电策略无限制，小组件数字会自动刷新。'
                  : '开启省电策略「无限制」，小组件数字才会自动刷新。'}
              </Text>
            </View>
            <Text
              style={[
                styles.widgetBadge,
                widgetState.unrestricted ? styles.widgetBadgeOk : styles.widgetBadgeWarn,
              ]}
            >
              {widgetState.unrestricted ? '已优化' : '待设置'}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => setShowWidgetSteps((v) => !v)}
            activeOpacity={0.7}
            style={styles.widgetStepsBtn}
          >
            <Text style={styles.widgetStepsBtnText}>
              {showWidgetSteps ? '收起设置步骤' : '查看设置步骤'}
            </Text>
          </TouchableOpacity>
          {showWidgetSteps && (
            <View style={styles.widgetSteps}>
              <Text style={styles.widgetStep}>1. 打开系统「设置」</Text>
              <Text style={styles.widgetStep}>2. 应用管理 → 轻刻</Text>
              <Text style={styles.widgetStep}>
                3. 省电策略 → <Text style={styles.widgetStepEm}>无限制</Text>
              </Text>
              <Text style={styles.widgetPowerNote}>
                开启此功能，耗电几乎不增加（低于 1%）。
              </Text>
            </View>
          )}
          {!widgetState.unrestricted && (
            <Button
              title="去设置"
              onPress={openBatterySettings}
              style={styles.widgetGoBtn}
            />
          )}
        </Card>

        {/* 关于与数据 */}
        <Card>
          <SectionTitle>数据与关于</SectionTitle>
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>数据存储</Text>
            <Text style={styles.aboutValue}>仅保存在本机 · 不上传</Text>
          </View>
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>估算模型</Text>
            <Text style={styles.aboutValue}>Mifflin-St Jeor + 7700kcal/kg</Text>
          </View>
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>作者</Text>
            <Text style={styles.aboutValue}>微生白</Text>
          </View>
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>技术支持与反馈</Text>
            <TouchableOpacity onPress={() => Linking.openURL('mailto:riyuedh@qq.com')}>
              <Text style={styles.aboutLink}>riyuedh@qq.com</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>版本</Text>
            <Text style={styles.aboutValue}>v{APP_VERSION}</Text>
          </View>
          <Button title="清空所有数据" variant="danger" onPress={handleReset} style={styles.resetBtn} />
          <Text style={styles.disclaimer}>
            本应用为健康管理工具，估算结果仅供参考，不能替代专业医疗建议。如有健康问题请咨询医生。
          </Text>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (C) => ({
  flex: { flex: 1 },
  scroll: { flex: 1, backgroundColor: C.bg },
  container: { padding: SPACE.md, paddingBottom: 120 },
  pageHead: { marginBottom: SPACE.md },
  pageTitle: { fontSize: 26, fontWeight: '800', color: C.text },
  pageSub: { fontSize: SIZE.sm, color: C.textSub, marginTop: 4 },
  label: { fontSize: SIZE.sm, color: C.textSub, fontWeight: '600', marginBottom: 8 },
  segment: { flexDirection: 'row', backgroundColor: C.surface2, borderRadius: RADIUS.md, padding: 4, marginBottom: 12 },
  themeRow: { flexDirection: 'row', backgroundColor: C.surface2, borderRadius: RADIUS.md, padding: 4, marginBottom: 8 },
  themeBtn: { flex: 1, paddingVertical: 10, borderRadius: RADIUS.sm, alignItems: 'center' },
  themeBtnActive: { backgroundColor: C.surface, ...SHADOW },
  themeLabel: { fontSize: SIZE.sm, color: C.textSub, fontWeight: '600' },
  themeLabelActive: { color: C.primaryDark, fontWeight: '800' },
  themeHint: { fontSize: SIZE.xs, color: C.textMuted, textAlign: 'center' },
  segBtn: { flex: 1, paddingVertical: 10, borderRadius: RADIUS.sm, alignItems: 'center' },
  segBtnActive: { backgroundColor: C.surface, ...SHADOW },
  segText: { fontSize: SIZE.base, color: C.textSub, fontWeight: '600' },
  segTextActive: { color: C.primary, fontWeight: '800' },
  inputRow: { flexDirection: 'row' },
  field: { flex: 1, marginHorizontal: 3, marginBottom: 12 },
  inputBox: {},
  fieldHint: { fontSize: 10, color: C.textMuted, marginTop: 5, lineHeight: 14 },
  activityWrap: { marginTop: 2, marginBottom: 12 },
  activityItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, paddingHorizontal: 10, borderRadius: RADIUS.md, marginBottom: 4 },
  activityItemActive: { backgroundColor: C.primaryLight },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  radioActive: { backgroundColor: C.primary, borderColor: C.primary },
  radioDot: { color: C.white, fontSize: 12, fontWeight: '700' },
  activityInfo: { flex: 1, marginLeft: 10 },
  activityLabel: { fontSize: SIZE.base, color: C.text, fontWeight: '600' },
  activityLabelActive: { color: C.primaryDark },
  activityFactor: { fontSize: SIZE.xs, color: C.textMuted },
  activityDesc: { fontSize: SIZE.xs, color: C.textMuted, marginTop: 1 },
  previewBox: { backgroundColor: C.surface2, borderRadius: RADIUS.md, padding: 12 },
  previewTitle: { fontSize: SIZE.sm, color: C.textSub, fontWeight: '700', marginBottom: 6 },
  previewRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 3 },
  previewKey: { fontSize: SIZE.sm, color: C.textSub },
  previewValue: { fontSize: SIZE.sm, color: C.primaryDark, fontWeight: '800' },
  unitHintText: { fontSize: SIZE.xs, color: C.textMuted, marginTop: 4 },
  goalBox: { backgroundColor: C.primaryLight, borderRadius: RADIUS.md, padding: 12, marginTop: 4 },
  goalText: { fontSize: SIZE.sm, color: C.primaryDark, lineHeight: 22 },
  goalStrong: { fontWeight: '800' },
  goalNote: { color: C.textSub, fontSize: SIZE.xs },
  warnNote: { color: C.surplus, fontSize: SIZE.xs, marginTop: 4 },
  saveBtn: { marginTop: 12 },
  aboutRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.surface2 },
  aboutLabel: { fontSize: SIZE.base, color: C.textSub },
  aboutValue: { fontSize: SIZE.sm, color: C.text, fontWeight: '600' },
  aboutLink: { fontSize: SIZE.sm, color: C.primaryDark, fontWeight: '600' },
  resetBtn: { marginTop: 16 },
  disclaimer: { fontSize: 10, color: C.textMuted, lineHeight: 15, marginTop: 14, textAlign: 'center' },
  widgetRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  widgetInfo: { flex: 1, marginRight: 10 },
  widgetLabel: { fontSize: SIZE.base, color: C.text, fontWeight: '600' },
  widgetDesc: { fontSize: SIZE.xs, color: C.textSub, lineHeight: 17, marginTop: 4 },
  widgetBadge: { fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, overflow: 'hidden' },
  widgetBadgeOk: { backgroundColor: C.primaryLight, color: C.primaryDark },
  widgetBadgeWarn: { backgroundColor: C.surface2, color: C.textSub },
  widgetStepsBtn: { marginTop: 12, alignSelf: 'flex-start', paddingVertical: 4 },
  widgetStepsBtnText: { fontSize: SIZE.sm, color: C.primary, fontWeight: '600' },
  widgetSteps: { backgroundColor: C.surface2, borderRadius: RADIUS.md, padding: 12, marginTop: 8 },
  widgetStep: { fontSize: SIZE.sm, color: C.textSub, lineHeight: 21 },
  widgetStepEm: { color: C.primary, fontWeight: '800' },
  widgetPowerNote: { fontSize: SIZE.xs, color: C.textMuted, lineHeight: 17, marginTop: 8 },
  widgetGoBtn: { marginTop: 12 },
});
