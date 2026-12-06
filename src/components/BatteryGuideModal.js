import React, { useEffect, useRef } from 'react';
import { View, Text, Modal, TouchableOpacity, Animated } from 'react-native';
import { useTheme, useStyles } from '../context/ThemeContext';
import { RADIUS, SPACE, SIZE, SHADOW } from '../constants/theme';
import { Button } from './ui';

// 省电策略引导弹窗：检测到已添加小组件但省电策略未开无限制时弹出
export default function BatteryGuideModal({ visible, onGoSettings, onLater, onNever }) {
  const { colors: C } = useTheme();
  const styles = useStyles(makeStyles);
  const scale = useRef(new Animated.Value(0.6)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    scale.setValue(0.6);
    opacity.setValue(0);
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, friction: 6, tension: 120, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start();
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onLater}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onLater}>
        <Animated.View style={[styles.card, { opacity, transform: [{ scale }] }]}>
          <View style={styles.iconWrap}>
            <Text allowFontScaling={false} style={styles.icon}>⚡</Text>
          </View>
          <Text allowFontScaling={false} style={styles.title}>让小组件自动更新</Text>
          <Text allowFontScaling={false} style={styles.desc}>
            你已添加桌面小组件。开启一次「省电策略无限制」，热量和体重数字就会自己刷新，无需打开 App。
          </Text>

          <View style={styles.steps}>
            <Text allowFontScaling={false} style={styles.stepsTitle}>设置步骤</Text>
            <Text allowFontScaling={false} style={styles.step}>1. 打开系统「设置」</Text>
            <Text allowFontScaling={false} style={styles.step}>2. 应用管理 → 轻刻</Text>
            <Text allowFontScaling={false} style={styles.step}>
              3. 省电策略 → <Text style={styles.stepEm}>无限制</Text>
            </Text>
          </View>

          <Text allowFontScaling={false} style={styles.powerNote}>
            开启此功能，耗电几乎不增加（低于 1%）。
          </Text>

          <Button title="去设置" onPress={onGoSettings} style={styles.primaryBtn} />
          <TouchableOpacity onPress={onLater} activeOpacity={0.7} style={styles.laterBtn}>
            <Text allowFontScaling={false} style={styles.laterText}>稍后再说</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onNever} activeOpacity={0.7} style={styles.neverBtn}>
            <Text allowFontScaling={false} style={styles.neverText}>不再提示</Text>
          </TouchableOpacity>
        </Animated.View>
      </TouchableOpacity>
    </Modal>
  );
}

const makeStyles = (C) => ({
  overlay: {
    flex: 1,
    backgroundColor: C.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACE.xl,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: C.surface,
    borderRadius: RADIUS.lg,
    paddingVertical: 24,
    paddingHorizontal: 22,
    ...SHADOW,
  },
  iconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: C.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 14,
  },
  icon: { fontSize: 30 },
  title: { fontSize: SIZE.xl, fontWeight: '800', color: C.text, marginTop: 2, textAlign: 'center' },
  desc: { fontSize: SIZE.sm, color: C.textSub, marginTop: 10, textAlign: 'center', lineHeight: 20 },
  steps: {
    backgroundColor: C.surface2,
    borderRadius: RADIUS.md,
    padding: 12,
    marginTop: 16,
  },
  stepsTitle: { fontSize: SIZE.xs, color: C.primary, fontWeight: '800', marginBottom: 6 },
  step: { fontSize: SIZE.sm, color: C.textSub, lineHeight: 21 },
  stepEm: { color: C.primary, fontWeight: '800' },
  powerNote: {
    fontSize: SIZE.xs,
    color: C.textMuted,
    marginTop: 12,
    lineHeight: 17,
    textAlign: 'center',
  },
  primaryBtn: { marginTop: 18 },
  laterBtn: { marginTop: 12, alignItems: 'center', paddingVertical: 6 },
  laterText: { fontSize: SIZE.sm, color: C.textSub },
  neverBtn: { marginTop: 2, alignItems: 'center', paddingVertical: 6 },
  neverText: { fontSize: SIZE.xs, color: C.textMuted },
});
