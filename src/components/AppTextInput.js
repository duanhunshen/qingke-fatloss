import React from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
import { RADIUS, SIZE } from '../constants/theme';
import { useTheme, useStyles } from '../context/ThemeContext';

// 统一的输入框：彻底解决 Android 上文字被上下裁切的问题
//
// 根因：Android 的原生 EditText 自带默认 padding，RN 再叠加 paddingVertical
// 与 textAlignVertical:'center' 后，不同机型（尤其 MIUI 放大系统字体时）会把
// 字形上下裁掉，需要拖动才能看到。这里把「视觉边框 + 内边距」全部交给外层 View，
// 原生输入框自身 padding 归零，并关闭系统字体缩放，高度由固定的最小高度保证。
export default function AppTextInput({
  boxStyle,
  inputStyle,
  fontSize = SIZE.base,
  fieldHeight,
  placeholderTextColor,
  innerRef,
  ...props
}) {
  const { colors: C } = useTheme();
  const styles = useStyles(makeStyles);
  const h = fieldHeight || Math.max(46, Math.ceil(fontSize * 2));
  return (
    <View style={[styles.box, { minHeight: h }, boxStyle]}>
      <TextInput
        {...props}
        ref={innerRef}
        allowFontScaling={false}
        underlineColorAndroid="transparent"
        placeholderTextColor={placeholderTextColor || C.textMuted}
        textAlignVertical="center"
        style={[styles.input, { fontSize, minHeight: h }, inputStyle]}
      />
    </View>
  );
}

const makeStyles = (C) => ({
  box: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: RADIUS.md,
    backgroundColor: C.surface2,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  input: {
    // 关键：原生输入框自身的 padding / margin 全部清零，避免与居中叠加裁字
    paddingTop: 0,
    paddingBottom: 0,
    paddingLeft: 0,
    paddingRight: 0,
    margin: 0,
    width: '100%',
    color: C.text,
  },
});
