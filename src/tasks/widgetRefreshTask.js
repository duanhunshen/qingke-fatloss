// 后台定时刷新：App 未打开时按时间推进估算值并推送小组件

import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { refreshWidgets } from '../utils/widgetRefresh';

export const WIDGET_REFRESH_TASK = 'qingke-widget-refresh';

TaskManager.defineTask(WIDGET_REFRESH_TASK, async () => {
  try {
    await refreshWidgets();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch (error) {
    console.warn('widget background refresh failed', error);
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});
