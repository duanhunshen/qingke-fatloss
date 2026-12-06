import React, { useEffect, useRef } from 'react';
import { View, Text, Modal, TouchableOpacity, Animated } from 'react-native';
import { useTheme, useStyles } from '../context/ThemeContext';
import { RADIUS, SPACE, SIZE, SHADOW } from '../constants/theme';

// 成就达成弹窗：队列展示，支持点亮缩放动画，点击任意处关闭当前一个
export default function AchievementToast({ item, onDismiss }) {
  const { colors: C } = useTheme();
  const styles = useStyles(makeStyles);
  const scale = useRef(new Animated.Value(0.6)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!item) return;
    scale.setValue(0.6);
    opacity.setValue(0);
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, friction: 6, tension: 120, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start();
  }, [item]);

  if (!item) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onDismiss}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onDismiss}>
        <Animated.View style={[styles.card, { opacity, transform: [{ scale }] }]}>
          <Animated.View style={styles.glow}>
            <Text allowFontScaling={false} style={styles.icon}>{item.icon}</Text>
          </Animated.View>
          <Text allowFontScaling={false} style={styles.kicker}>🏅 成就达成</Text>
          <Text allowFontScaling={false} style={styles.title}>{item.title}</Text>
          <Text allowFontScaling={false} style={styles.desc}>“{item.desc}”</Text>
          <View style={styles.divider} />
          <Text allowFontScaling={false} style={styles.tap}>轻触继续</Text>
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
    paddingVertical: 28,
    paddingHorizontal: 22,
    alignItems: 'center',
    ...SHADOW,
  },
  glow: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: C.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  icon: { fontSize: 46 },
  kicker: { fontSize: SIZE.xs, color: C.primary, fontWeight: '800', letterSpacing: 1 },
  title: { fontSize: SIZE.xxl, fontWeight: '800', color: C.text, marginTop: 6, textAlign: 'center' },
  desc: { fontSize: SIZE.sm, color: C.textSub, marginTop: 10, textAlign: 'center', lineHeight: 20 },
  divider: { height: 1, backgroundColor: C.border, alignSelf: 'stretch', marginTop: 20 },
  tap: { fontSize: SIZE.xs, color: C.textMuted, marginTop: 12 },
});
