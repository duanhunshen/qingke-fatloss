import React, { useEffect, useRef, useState } from 'react';
import { Animated, Text } from 'react-native';

// 数字平滑滚动组件：value 变化时用动画从旧值滚到新值，营造"实时跳动"的视觉反馈
// decimals: 小数位数；prefix/suffix: 前后缀；duration: 动画时长(ms)
export default function AnimatedNumber({
  value,
  decimals = 3,
  prefix = '',
  suffix = '',
  duration = 900,
  style,
  ...rest
}) {
  const animRef = useRef(null);
  if (animRef.current === null) animRef.current = new Animated.Value(value || 0);
  const anim = animRef.current;

  const [text, setText] = useState(`${prefix}${(value || 0).toFixed(decimals)}${suffix}`);

  // 持续监听动画值，逐帧刷新显示文本
  useEffect(() => {
    const format = (v) => `${prefix}${(Number(v) || 0).toFixed(decimals)}${suffix}`;
    const id = anim.addListener(({ value: v }) => setText(format(v)));
    setText(format(anim.__getValue ? anim.__getValue() : value || 0));
    return () => anim.removeListener(id);
  }, [anim, decimals, prefix, suffix]);

  // value 变化时启动滚动动画
  useEffect(() => {
    Animated.timing(anim, {
      toValue: value || 0,
      duration,
      useNativeDriver: false,
    }).start();
  }, [value, duration, anim]);

  return <Text style={style} {...rest}>{text}</Text>;
}
