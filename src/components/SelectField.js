import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SIZE, RADIUS } from '../constants/theme';
import { useTheme, useStyles } from '../context/ThemeContext';

// 轻量下拉选择：不依赖原生 Picker，RN / Web 均可使用
// options: [{ label, value }]，value 支持数字或字符串
export default function SelectField({ label, value, options, onChange, hint, badge }) {
  const [open, setOpen] = useState(false);
  const { colors: C } = useTheme();
  const styles = useStyles(makeStyles);
  const current = options.find((o) => String(o.value) === String(value));

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity
        style={[styles.field, open && styles.fieldOpen]}
        onPress={() => setOpen((v) => !v)}
        activeOpacity={0.8}
      >
        <Text allowFontScaling={false} numberOfLines={1} style={styles.value}>
          {current ? current.label : '请选择'}
          {current && badge && current.value === badge.value ? '  ✨推荐' : ''}
        </Text>
        <Text style={styles.arrow}>{open ? '▲' : '▼'}</Text>
      </TouchableOpacity>
      {open && (
        <View style={styles.menu}>
          <ScrollView style={styles.list} nestedScrollEnabled showsVerticalScrollIndicator>
            {options.map((o) => {
              const active = String(o.value) === String(value);
              return (
                <TouchableOpacity
                  key={String(o.value)}
                  style={[styles.option, active && styles.optionActive]}
                  onPress={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                >
                  <Text allowFontScaling={false} style={[styles.optionText, active && styles.optionTextActive]}>
                    {o.label}
                    {badge && o.value === badge.value ? '  ✨推荐' : ''}
                  </Text>
                  {active && <Text style={styles.check}>✓</Text>}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const makeStyles = (C) => ({
  wrap: { flex: 1, marginHorizontal: 3, marginBottom: 12 },
  label: { fontSize: SIZE.sm, color: C.textSub, fontWeight: '600', marginBottom: 6 },
  field: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderWidth: 1, borderColor: C.border, borderRadius: RADIUS.md,
    paddingHorizontal: 12, height: 46, backgroundColor: C.surface2,
  },
  fieldOpen: { borderColor: C.primary, backgroundColor: C.white },
  value: { fontSize: SIZE.base, color: C.text, fontWeight: '600', flex: 1 },
  arrow: { fontSize: 10, color: C.textMuted, marginLeft: 6 },
  menu: {
    borderWidth: 1, borderColor: C.border, borderRadius: RADIUS.md,
    backgroundColor: C.white, marginTop: 4, overflow: 'hidden',
    ...{ shadowColor: C.shadow, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  },
  list: { maxHeight: 220 },
  option: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 12, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: C.surface2,
  },
  optionActive: { backgroundColor: C.primaryLight },
  optionText: { fontSize: SIZE.sm, color: C.text, flex: 1 },
  optionTextActive: { color: C.primaryDark, fontWeight: '800' },
  check: { color: C.primary, fontWeight: '800' },
  hint: { fontSize: 10, color: C.textMuted, marginTop: 4, lineHeight: 14 },
});
