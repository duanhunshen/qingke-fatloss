import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { SHADOW } from '../constants/theme';
import { useTheme, useStyles } from '../context/ThemeContext';

// 简约线性图标：全部手写 SVG，不依赖图标库，颜色随选中态切换
function TabIcon({ name, active, C }) {
  const color = active ? C.white : C.tabIdle;
  const common = {
    fill: 'none',
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  };
  if (name === 'home') {
    return (
      <Svg width={30} height={30} viewBox="0 0 24 24">
        <Path d="M3.5 10.5 12 3.5l8.5 7" {...common} />
        <Path d="M5.5 9.5V20h13V9.5" {...common} />
        <Path d="M10 20v-5.5h4V20" {...common} />
      </Svg>
    );
  }
  if (name === 'career') {
    return (
      <Svg width={30} height={30} viewBox="0 0 24 24">
        <Path d="M3.5 4v16h17" {...common} />
        <Path d="m6.5 15 4-4 3 2.5 5.5-6" {...common} />
        <Circle cx="19" cy="7.5" r="1.2" fill={color} stroke="none" />
      </Svg>
    );
  }
  return (
    <Svg width={30} height={30} viewBox="0 0 24 24">
      <Circle cx="12" cy="8" r="3.4" {...common} />
      <Path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" {...common} />
    </Svg>
  );
}

// 底部导航：首页 / 生涯 / 我的（记录已集成到首页）
export default function TabBar({ active, onChange }) {
  const { colors: C } = useTheme();
  const styles = useStyles(makeStyles);
  const items = [
    { key: 'home', label: '首页', icon: 'home' },
    { key: 'progress', label: '生涯', icon: 'career' },
    { key: 'settings', label: '我的', icon: 'user' },
  ];

  return (
    <View style={styles.wrap}>
      <View style={styles.bar}>
        {items.map((tab) => {
          const isActive = active === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => onChange(tab.key)}
              activeOpacity={0.85}
              accessibilityState={{ selected: isActive }}
              style={styles.tab}
            >
              <View style={[styles.iconWrap, isActive && styles.iconWrapActive]}>
                <TabIcon name={tab.icon} active={isActive} C={C} />
              </View>
              <Text
                allowFontScaling={false}
                style={[styles.label, isActive && styles.labelActive]}
              >
                {tab.label}
              </Text>
              <View style={[styles.dot, isActive && styles.dotActive]} />
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const makeStyles = (C) => ({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    ...SHADOW,
    backgroundColor: C.surface,
  },
  bar: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingTop: 7,
    paddingBottom: 18, // 底部留白，避开系统手势导航条/手势提示线
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  iconWrap: {
    width: 52,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: 'transparent',
  },
  // 选中态：绿色实底 + 白色图标，远距离也能一眼看出
  iconWrapActive: { backgroundColor: C.primary },
  label: { fontSize: 14, color: C.tabIdle, marginTop: 2, fontWeight: '600' },
  labelActive: { color: C.primaryDark, fontWeight: '800' },
  dot: { width: 4, height: 4, borderRadius: 2, marginTop: 3, backgroundColor: 'transparent' },
  dotActive: { backgroundColor: C.primary },
});
