import React, { useRef } from 'react';
import { View, Text } from 'react-native';
import AppTextInput from './AppTextInput';
import { daysInMonth } from '../utils/date';
import { SIZE } from '../constants/theme';
import { useTheme, useStyles } from '../context/ThemeContext';

// 生日拆成年 / 月 / 日三个手动输入框：填完年自动跳到月，填完月自动跳到日；
// 修改年月时自动把日期夹到当月天数内（如 2 月 31 日 → 28 日）。
export default function BirthDateFields({ year, month, day, onChange, label = '生日' }) {
  const { colors: C } = useTheme();
  const styles = useStyles(makeStyles);
  const monthRef = useRef(null);
  const dayRef = useRef(null);

  const emit = (parts) => {
    let nextYear = String(parts.year ?? '');
    let nextMonth = String(parts.month ?? '');
    let nextDay = String(parts.day ?? '');
    if (nextMonth && Number(nextMonth) > 12) nextMonth = '12';
    if (nextYear.length === 4 && nextMonth) {
      const limit = daysInMonth(nextYear, nextMonth);
      if (nextDay && Number(nextDay) > limit) nextDay = String(limit);
    }
    onChange({ year: nextYear, month: nextMonth, day: nextDay });
  };

  return (
    <View style={styles.block}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <View style={styles.yearCell}>
          <Text style={styles.cellLabel}>年</Text>
          <AppTextInput
            boxStyle={styles.inputBox}
            inputStyle={styles.input}
            value={year == null ? '' : String(year)}
            onChangeText={(v) => {
              emit({ year: v, month, day });
              if (v.length === 4) monthRef.current?.focus();
            }}
            placeholder="1990"
            keyboardType="number-pad"
            maxLength={4}
          />
        </View>
        <View style={styles.cell}>
          <Text style={styles.cellLabel}>月</Text>
          <AppTextInput
            innerRef={monthRef}
            boxStyle={styles.inputBox}
            inputStyle={styles.input}
            value={month == null ? '' : String(month)}
            onChangeText={(v) => {
              emit({ year, month: v, day });
              if (v.length === 2) dayRef.current?.focus();
            }}
            placeholder="6"
            keyboardType="number-pad"
            maxLength={2}
          />
        </View>
        <View style={styles.cell}>
          <Text style={styles.cellLabel}>日</Text>
          <AppTextInput
            innerRef={dayRef}
            boxStyle={styles.inputBox}
            inputStyle={styles.input}
            value={day == null ? '' : String(day)}
            onChangeText={(v) => emit({ year, month, day: v })}
            placeholder="15"
            keyboardType="number-pad"
            maxLength={2}
          />
        </View>
      </View>
    </View>
  );
}

const makeStyles = (C) => ({
  block: { marginBottom: 12 },
  label: { fontSize: SIZE.sm, color: C.textSub, fontWeight: '600', marginBottom: 8 },
  row: { flexDirection: 'row' },
  yearCell: { flex: 1.4, marginHorizontal: 3 },
  cell: { flex: 1, marginHorizontal: 3 },
  cellLabel: { fontSize: SIZE.xs, color: C.textMuted, marginBottom: 4, marginLeft: 2 },
  inputBox: { paddingHorizontal: 8 },
  input: { textAlign: 'center' },
});
