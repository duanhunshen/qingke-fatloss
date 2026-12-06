import React, { useState, useEffect } from 'react';
import {
  View, Text, ActivityIndicator, StatusBar,
} from 'react-native';
import { AppProvider, useApp } from './src/context/AppContext';
import { ThemeProvider, useTheme, useStyles } from './src/context/ThemeContext';
import { SAFE_TOP } from './src/constants/theme';
import TabBar from './src/components/TabBar';
import EntrySheet from './src/components/EntrySheet';
import RecordSheet from './src/components/RecordSheet';
import AchievementToast from './src/components/AchievementToast';
import BatteryGuideModal from './src/components/BatteryGuideModal';
import HomeScreen from './src/screens/HomeScreen';
import ProgressScreen from './src/screens/ProgressScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import SetupScreen from './src/screens/SetupScreen';
import { dayKey } from './src/utils/storage';
import {
  hasQingkeWidget, isIgnoringBatteryOptimizations, shouldPrompt,
  markPrompted, setNeverPrompt, openBatterySettings,
} from './src/utils/widgetGuide';

function Root() {
  const app = useApp();
  const { colors, isDark } = useTheme();
  const styles = useStyles(makeStyles);
  const [tab, setTab] = useState('home');
  // 'food' | 'exercise' | 'custom' | 'weighin' | 'records' | null
  const [sheet, setSheet] = useState(null);
  // 省电策略引导：仅 Android、已添加小组件、且省电策略未开无限制时弹
  const [guideVisible, setGuideVisible] = useState(false);

  useEffect(() => {
    if (!app.ready || !app.hasProfile) return;
    let alive = true;
    (async () => {
      try {
        // 三个条件：已加小组件 + 未开无限制 + 允许提示（未选不再提示且过了冷却期）
        if (!hasQingkeWidget()) return;
        if (isIgnoringBatteryOptimizations()) return;
        if (!(await shouldPrompt())) return;
        if (alive) setGuideVisible(true);
      } catch (e) {
        // 检测失败时不打扰用户
      }
    })();
    return () => { alive = false; };
  }, [app.ready, app.hasProfile]);

  const handleGoSettings = () => {
    markPrompted();
    setGuideVisible(false);
    openBatterySettings();
  };
  const handleGuideLater = () => {
    markPrompted();
    setGuideVisible(false);
  };
  const handleGuideNever = () => {
    setNeverPrompt();
    setGuideVisible(false);
  };

  // 加载中
  if (!app.ready) {
    return (
      <View style={[styles.center, { paddingTop: SAFE_TOP }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>正在准备你的轻刻数据…</Text>
      </View>
    );
  }

  // 首次使用：引导设置
  if (!app.hasProfile) {
    return (
      <View style={[styles.root, { paddingTop: SAFE_TOP }]}>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bg} />
        <SetupScreen />
      </View>
    );
  }

  const openSheet = (mode) => setSheet(mode);
  const openRecords = () => setSheet('records');
  const handleSubmit = (payload) => {
    if (sheet === 'weighin') {
      app.addWeighIn(payload.weight);
    } else {
      app.addRecord(payload);
    }
  };

  const today = dayKey();
  const todayRecords = app.state.records.filter((r) => r.day === today).slice().reverse();

  return (
    <View style={[styles.root, { paddingTop: SAFE_TOP }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bg} />
      <View style={styles.content}>
        {tab === 'home' && <HomeScreen onOpenSheet={openSheet} onOpenRecords={openRecords} />}
        {tab === 'progress' && <ProgressScreen onPointPress={app.recordChartTap} />}
        {tab === 'settings' && <SettingsScreen />}
      </View>
      <TabBar active={tab} onChange={setTab} />
      <EntrySheet
        visible={['food', 'exercise', 'custom', 'weighin'].includes(sheet)}
        mode={sheet || 'food'}
        weightKg={app.estimatedWeight || app.profile?.weightKg || 65}
        unit={app.weightUnit}
        customFoods={app.state.customFoods || []}
        customExercises={app.state.customExercises || []}
        onSaveCustom={app.addCustomItem}
        onRemoveCustom={app.removeCustomItem}
        onUpdateCustom={app.updateCustomItem}
        onClose={() => setSheet(null)}
        onSubmit={handleSubmit}
      />
      <RecordSheet
        visible={sheet === 'records'}
        onClose={() => setSheet(null)}
        records={todayRecords}
        onUpdate={app.updateRecord}
        onDelete={app.removeRecord}
      />
      <AchievementToast item={app.toastQueue?.[0] || null} onDismiss={app.dismissToast} />
      <BatteryGuideModal
        visible={guideVisible}
        onGoSettings={handleGoSettings}
        onLater={handleGuideLater}
        onNever={handleGuideNever}
      />
    </View>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppProvider>
        <Root />
      </AppProvider>
    </ThemeProvider>
  );
}

function makeStyles(C) {
  return {
    root: { flex: 1, backgroundColor: C.bg },
    content: { flex: 1 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg },
    loadingText: { marginTop: 16, color: C.textSub, fontSize: 14 },
  };
}
