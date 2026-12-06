import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useTheme, useStyles } from '../context/ThemeContext';
import { RADIUS, SHADOW, SPACE, SIZE } from '../constants/theme';

function useUi() {
  const { colors: C } = useTheme();
  const styles = useStyles(makeStyles);
  return { C, styles };
}

// 通用卡片
export function Card({ children, style, ...rest }) {
  const { styles } = useUi();
  return (
    <View style={[styles.card, style]} {...rest}>
      {children}
    </View>
  );
}

// 区块标题
export function SectionTitle({ children, right }) {
  const { styles } = useUi();
  return (
    <View style={styles.sectionTitleRow}>
      <Text allowFontScaling={false} style={styles.sectionTitle}>{children}</Text>
      {right}
    </View>
  );
}

// 按钮：variant = primary | ghost | danger | soft
export function Button({
  title,
  onPress,
  variant = 'primary',
  style,
  textStyle,
  disabled,
  loading,
  icon,
}) {
  const { C, styles } = useUi();
  const bg = {
    primary: C.primary,
    soft: C.primaryLight,
    ghost: 'transparent',
    danger: C.dangerSoft,
  }[variant];
  const fg = {
    primary: C.onPrimary,
    soft: C.primaryDark,
    ghost: C.primary,
    danger: C.surplus,
  }[variant];
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.75}
      style={[
        styles.button,
        { backgroundColor: bg, borderColor: variant === 'ghost' ? C.primary : bg },
        disabled && styles.buttonDisabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        <>
          {icon ? <Text allowFontScaling={false} style={[styles.buttonIcon, { color: fg }]}>{icon}</Text> : null}
          <Text allowFontScaling={false} style={[styles.buttonText, { color: fg }, textStyle]}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

// 圆形图标按钮
export function IconButton({ emoji, onPress, size = 44, bg, style }) {
  const { C, styles } = useUi();
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      style={[styles.iconButton, { width: size, height: size, borderRadius: size / 2, backgroundColor: bg || C.surface2 }, style]}
    >
      <Text style={{ fontSize: size * 0.45 }}>{emoji}</Text>
    </TouchableOpacity>
  );
}

// 徽章/标签
export function Chip({ children, color, bg, style }) {
  const { C, styles } = useUi();
  return (
    <View style={[styles.chip, { backgroundColor: bg || C.primaryLight }, style]}>
      <Text allowFontScaling={false} style={[styles.chipText, { color: color || C.primary }]}>{children}</Text>
    </View>
  );
}

// 空状态
export function EmptyState({ emoji = '🌱', title, desc }) {
  const { C, styles } = useUi();
  return (
    <View style={styles.empty}>
      <Text style={{ fontSize: 44 }}>{emoji}</Text>
      <Text style={styles.emptyTitle}>{title}</Text>
      {desc ? <Text style={styles.emptyDesc}>{desc}</Text> : null}
    </View>
  );
}

function makeStyles(C) {
  return {
    card: {
      backgroundColor: C.surface,
      borderRadius: RADIUS.lg,
      padding: SPACE.md,
      marginBottom: SPACE.md,
      ...SHADOW,
    },
    sectionTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: SPACE.sm,
      marginTop: SPACE.xs,
    },
    sectionTitle: {
      fontSize: SIZE.lg,
      fontWeight: '700',
      color: C.text,
    },
    button: {
      minHeight: 46,
      borderRadius: RADIUS.md,
      borderWidth: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: SPACE.md,
    },
    buttonDisabled: { opacity: 0.5 },
    buttonIcon: { fontSize: 18, marginRight: 8 },
    buttonText: { fontSize: SIZE.base, fontWeight: '600' },
    iconButton: { alignItems: 'center', justifyContent: 'center' },
    chip: {
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: RADIUS.pill,
      alignSelf: 'flex-start',
    },
    chipText: { fontSize: SIZE.sm, fontWeight: '700' },
    empty: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 48,
    },
    emptyTitle: { fontSize: SIZE.lg, fontWeight: '700', color: C.text, marginTop: 12 },
    emptyDesc: { fontSize: SIZE.sm, color: C.textSub, marginTop: 6, textAlign: 'center' },
  };
}
