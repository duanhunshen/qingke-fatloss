import { registerRootComponent } from 'expo';
import { Platform } from 'react-native';
import * as BackgroundTask from 'expo-background-task';
import App from './App';
import { WIDGET_REFRESH_TASK } from './src/tasks/widgetRefreshTask';

// 后台任务必须在全局定义，导入 widgetRefreshTask 即完成 defineTask
if (Platform.OS === 'android') {
  BackgroundTask.registerTaskAsync(WIDGET_REFRESH_TASK, {
    minimumInterval: 15, // 分钟；系统不保证准点
  }).catch((error) => console.warn('register widget background task failed', error));
}

// expo 入口：注册根组件
registerRootComponent(App);
