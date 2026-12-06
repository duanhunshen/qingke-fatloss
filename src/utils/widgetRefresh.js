// 同时向两个桌面小组件推送同一份快照

import { Platform } from 'react-native';
import QingkeOverviewWidget from '../widgets/qingke-overview.android';
import QingkeCompactWidget from '../widgets/qingke-compact.android';
import { buildWidgetProps } from './widgetSnapshot';

export async function refreshWidgets(now = Date.now(), stateOverride = null) {
  if (Platform.OS !== 'android') return null;

  const props = await buildWidgetProps(now, stateOverride);
  QingkeOverviewWidget.updateSnapshot(props);
  QingkeCompactWidget.updateSnapshot(props);
  return props;
}
