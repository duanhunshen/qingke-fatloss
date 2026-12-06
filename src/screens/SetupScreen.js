import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Alert,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { SIZE, RADIUS, SPACE, SHADOW } from '../constants/theme';
import { useTheme, useStyles } from '../context/ThemeContext';
import { Card, Button, SectionTitle } from '../components/ui';
import SelectField from '../components/SelectField';
import AppTextInput from '../components/AppTextInput';
import BirthDateFields from '../components/BirthDateFields';
import {
  ACTIVITY_LEVELS, idealWeight, calcBMR, calcTDEE, round,
  recommendPlanDays, planDailyDeficit, buildDayOptions,
} from '../utils/calculations';
import { parseBirthDate, formatBirthDate, ageFromBirthDate } from '../utils/date';

export default function SetupScreen() {
  const { setupProfile } = useApp();
  const { colors: C } = useTheme();
  const styles = useStyles(makeStyles);
  const [form, setForm] = useState({
    gender: 'male',
    heightCm: '170',
    weightKg: '70',
    birthYear: '',
    birthMonth: '',
    birthDay: '',
    birthDate: '',
    targetWeight: '',
    planDays: '',
    activityFactor: 1.2,
  });
  const [targetTouched, setTargetTouched] = useState(false);
  const [daysTouched, setDaysTouched] = useState(false);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const height = Number(form.heightCm) || 0;
  const weight = Number(form.weightKg) || 0;
  const birthDate = formatBirthDate({ year: form.birthYear, month: form.birthMonth, day: form.birthDay });
  const birth = parseBirthDate(birthDate);
  const age = ageFromBirthDate(birthDate);
  const previewHeight = height || 170;
  const previewWeight = weight || 70;
  const ideal = idealWeight(previewHeight);

  // 目标体重：默认 BMI 22 推荐值；用户手动改过则保留其输入
  useEffect(() => {
    if (!targetTouched && height >= 100 && height <= 250) {
      setForm((f) => ({ ...f, targetWeight: String(ideal.center) }));
    }
  }, [height, ideal.center, targetTouched]);

  const target = Number(form.targetWeight) || ideal.center;

  // 计划天数：默认按每周约 0.5kg 的安全速度推算；用户手动改过则保留
  const recommendedDays = recommendPlanDays(previewWeight, target);
  useEffect(() => {
    if (!daysTouched && weight >= 20 && weight <= 400) {
      setForm((f) => ({ ...f, planDays: String(recommendedDays) }));
    }
  }, [weight, recommendedDays, daysTouched]);

  // 动态档位：过滤掉会触顶/触底的极端天数，保证每个档位缺口都不同
  const days = buildDayOptions(previewWeight, target);
  const chosenDays = days.includes(Math.max(1, Number(form.planDays) || recommendedDays))
    ? Math.max(1, Number(form.planDays) || recommendedDays)
    : recommendedDays;
  // 每日目标缺口由「需减重量 ÷ 计划天数」自动算出，无需用户填写
  const dailyGoal = planDailyDeficit(previewWeight, target, chosenDays);
  const dayOptions = days.map((v) => ({
    value: v,
    label: `${v} 天（约 ${(v / 7).toFixed(1)} 周）`,
  }));

  const previewBMR = calcBMR({
    gender: form.gender,
    weightKg: previewWeight,
    heightCm: previewHeight,
    age: age || 27,
  });
  const previewTDEE = calcTDEE(previewBMR, form.activityFactor);

  const submit = () => {
    if (!(height >= 100 && height <= 250)) {
      return Alert.alert('输入有误', '身高请填写 100-250 cm 之间的数字');
    }
    if (!(weight >= 20 && weight <= 400)) {
      return Alert.alert('输入有误', '体重请填写 20-400 kg 之间的数字');
    }
    if (!birth) {
      return Alert.alert('输入有误', '请填写完整的出生年月日');
    }
    if (age == null || age < 10 || age > 100) {
      return Alert.alert('输入有误', '根据生日计算的年龄需在 10-100 岁之间');
    }
    if (!(target >= 30 && target <= 200)) {
      return Alert.alert('输入有误', '目标体重请在 30-200 kg 之间');
    }
    if (!(chosenDays >= 7 && chosenDays <= 365)) {
      return Alert.alert('输入有误', '计划天数请在 7-365 天之间');
    }
    setupProfile({
      gender: form.gender,
      heightCm: height,
      weightKg: weight,
      birthDate,
      age,
      targetWeight: target,
      activityFactor: form.activityFactor,
      planDays: chosenDays,
      dailyGoal, // 由系统根据计划天数自动计算
      startWeight: weight,
    });
  };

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
        <View style={styles.hero}>
          <View style={styles.heroBadge}><Text style={styles.heroEmoji}>🌱</Text></View>
          <Text style={styles.heroTitle}>欢迎来到轻刻</Text>
          <Text style={styles.heroDesc}>几项基础数据，算出你的理想体重与减重节奏。</Text>
        </View>

        <Card>
          <SectionTitle right={<Text style={styles.step}>01 / 02</Text>}>基础信息</SectionTitle>
          <Text style={styles.label}>性别</Text>
          <View style={styles.segment}>
            {[
              { key: 'male', label: '男 🚹' },
              { key: 'female', label: '女 🚺' },
            ].map((g) => (
              <TouchableOpacity
                key={g.key}
                onPress={() => set('gender', g.key)}
                style={[styles.segBtn, form.gender === g.key && styles.segBtnActive]}
              >
                <Text style={[styles.segText, form.gender === g.key && styles.segTextActive]}>{g.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.inputRow}>
            <View style={styles.field}>
              <Text style={styles.label}>身高 (cm)</Text>
              <AppTextInput
                boxStyle={styles.inputBox}
                value={form.heightCm}
                onChangeText={(v) => set('heightCm', v)}
                placeholder="如 170"
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>当前体重 (kg)</Text>
              <AppTextInput
                boxStyle={styles.inputBox}
                value={form.weightKg}
                onChangeText={(v) => set('weightKg', v)}
                placeholder="如 70.5"
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          <BirthDateFields
            year={form.birthYear}
            month={form.birthMonth}
            day={form.birthDay}
            onChange={(parts) => setForm((f) => ({
              ...f,
              birthYear: parts.year,
              birthMonth: parts.month,
              birthDay: parts.day,
              birthDate: formatBirthDate(parts),
            }))}
            label="生日"
          />
        </Card>

        <Card>
          <SectionTitle right={<Text style={styles.step}>02 / 02</Text>}>轻体目标</SectionTitle>
          <Text style={styles.idealHint}>
            💡 以 BMI 22 计算，理想体重约 {ideal.center.toFixed(1)} kg（健康区间 {ideal.min.toFixed(1)}~{ideal.max.toFixed(1)} kg）
          </Text>

          <Text style={[styles.label, { marginTop: 14 }]}>活动水平</Text>
          <View style={styles.activityWrap}>
            {ACTIVITY_LEVELS.map((lv) => (
              <TouchableOpacity
                key={lv.value}
                onPress={() => set('activityFactor', lv.value)}
                style={[styles.activityItem, form.activityFactor === lv.value && styles.activityItemActive]}
              >
                <View style={[styles.radio, form.activityFactor === lv.value && styles.radioActive]}>
                  {form.activityFactor === lv.value && <Text style={styles.radioDot}>✓</Text>}
                </View>
                <View style={styles.activityInfo}>
                  <Text style={[styles.activityLabel, form.activityFactor === lv.value && styles.activityLabelActive]}>
                    {lv.label} <Text style={styles.activityFactor}>×{lv.value}</Text>
                  </Text>
                  <Text style={styles.activityDesc}>{lv.desc}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.label, { marginTop: 12 }]}>目标体重 (kg)</Text>
          <AppTextInput
            boxStyle={styles.inputBox}
            value={form.targetWeight}
            onChangeText={(v) => { setTargetTouched(true); set('targetWeight', v); }}
            keyboardType="decimal-pad"
          />
          <Text style={styles.fieldHint}>已按理想体重自动填写，可修改</Text>

          <View style={styles.daysWrap}>
            <SelectField
              label="轻体计划达成天数"
              value={chosenDays}
              options={dayOptions}
              onChange={(v) => { setDaysTouched(true); set('planDays', String(v)); }}
              badge={{ value: recommendedDays }}
              hint="按每周约 0.5kg 的安全速度推荐，可调整"
            />
          </View>

          <View style={styles.previewBox}>
            <Text style={styles.previewTitle}>你的专属估算</Text>
            <View style={styles.previewRow}>
              <Text style={styles.previewKey}>基础代谢</Text>
              <Text style={styles.previewValue}>{round(previewBMR, 0)} kcal/天</Text>
            </View>
            <View style={styles.previewRow}>
              <Text style={styles.previewKey}>每日总消耗</Text>
              <Text style={styles.previewValue}>{round(previewTDEE, 0)} kcal/天</Text>
            </View>
            <View style={styles.previewRow}>
              <Text style={styles.previewKey}>年龄</Text>
              <Text style={styles.previewValue}>{age == null ? '--' : age} 岁</Text>
            </View>
            <View style={styles.previewRow}>
              <Text style={styles.previewKey}>每日目标缺口</Text>
              <Text style={styles.previewValue}>{dailyGoal} kcal</Text>
            </View>
            <View style={styles.previewRow}>
              <Text style={styles.previewKey}>预计减重</Text>
              <Text style={styles.previewValue}>{(previewWeight - target).toFixed(1)} kg · 约 {chosenDays} 天</Text>
            </View>
            {dailyGoal > 1000 && (
              <Text style={styles.warnNote}>⚠️ 缺口较激进，请确保营养均衡、循序渐进</Text>
            )}
          </View>
        </Card>

        <Button title="开始我的轻体计划" onPress={submit} style={styles.startBtn} />

        <Text style={styles.disclaimer}>所有数据仅保存在你的设备本地，不会上传。估算结果仅供参考。</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (C) => ({
  flex: { flex: 1 },
  scroll: { flex: 1, backgroundColor: C.bg },
  container: { padding: SPACE.md, paddingBottom: 60 },
  hero: { alignItems: 'center', paddingTop: SPACE.sm, paddingBottom: SPACE.lg },
  heroBadge: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center',
  },
  heroEmoji: { fontSize: 36 },
  heroTitle: { fontSize: 26, fontWeight: '800', color: C.text, marginTop: 12 },
  heroDesc: { fontSize: SIZE.sm, color: C.textSub, textAlign: 'center', marginTop: 6, lineHeight: 20, paddingHorizontal: 24 },
  step: { fontSize: SIZE.xs, color: C.textMuted, fontWeight: '700' },
  label: { fontSize: SIZE.sm, color: C.textSub, fontWeight: '600', marginBottom: 8 },
  segment: { flexDirection: 'row', backgroundColor: C.surface2, borderRadius: RADIUS.md, padding: 4, marginBottom: 14 },
  segBtn: { flex: 1, paddingVertical: 10, borderRadius: RADIUS.sm, alignItems: 'center' },
  segBtnActive: { backgroundColor: C.surface, ...SHADOW },
  segText: { fontSize: SIZE.base, color: C.textSub, fontWeight: '600' },
  segTextActive: { color: C.primary, fontWeight: '800' },
  inputRow: { flexDirection: 'row' },
  field: { flex: 1, marginHorizontal: 3 },
  inputBox: {},
  fieldHint: { fontSize: 10, color: C.textMuted, marginTop: 5, lineHeight: 14 },
  idealHint: { fontSize: SIZE.sm, color: C.primaryDark, backgroundColor: C.primaryLight, padding: 10, borderRadius: RADIUS.sm, lineHeight: 18 },
  activityWrap: {},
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
  daysWrap: { marginTop: 4 },
  previewBox: { backgroundColor: C.surface2, borderRadius: RADIUS.md, padding: 12, marginTop: 4 },
  previewTitle: { fontSize: SIZE.sm, color: C.textSub, fontWeight: '700', marginBottom: 6 },
  previewRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 3 },
  previewKey: { fontSize: SIZE.sm, color: C.textSub },
  previewValue: { fontSize: SIZE.sm, color: C.primaryDark, fontWeight: '800' },
  warnNote: { color: C.surplus, fontSize: SIZE.xs, marginTop: 6 },
  startBtn: { marginTop: SPACE.xs, minHeight: 52 },
  disclaimer: { fontSize: 10, color: C.textMuted, textAlign: 'center', marginTop: 14, lineHeight: 15 },
});
