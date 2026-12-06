import {
  Box,
  Column,
  Spacer,
  Text,
  CircularProgressIndicator,
} from '@expo/ui/jetpack-compose';
import {
  padding,
  paddingAll,
  fillMaxSize,
  fillMaxWidth,
  size,
  background,
  cornerRadius,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

const QingkeCompactWidget = (props, environment) => {
  'widget';

  const dark = environment?.colorScheme === 'dark';
  const C = dark
    ? {
        surface: '#1B2621',
        text: '#E8F1EB',
        textSub: '#A7B8AD',
        textMuted: '#7C8F84',
        border: '#33443B',
        primary: '#4ADE80',
        burnt: '#FB923C',
        surplus: '#F87171',
      }
    : {
        surface: '#FFFFFF',
        text: '#1A2B23',
        textSub: '#6B7C72',
        textMuted: '#9AA8A0',
        border: '#E4EBE6',
        primary: '#16A34A',
        burnt: '#EA580C',
        surplus: '#DC2626',
      };

  if (props.empty) {
    return (
      <Column
        modifiers={[fillMaxSize(), background(C.surface), cornerRadius(14), paddingAll(8)]}
        horizontalAlignment="center"
      >
        <Text color={C.textSub} style={{ fontSize: 11, textAlign: 'center' }} maxLines={2}>
          打开轻刻完成建档
        </Text>
      </Column>
    );
  }

  const netColor = props.isDeficit ? C.primary : C.surplus;

  return (
    <Column
      modifiers={[fillMaxSize(), background(C.surface), cornerRadius(14), paddingAll(8)]}
    >
      <Text
        color={C.textMuted}
        style={{ fontSize: 10, textAlign: 'center' }}
        modifiers={[fillMaxWidth()]}
        maxLines={1}
      >
        今日进度
      </Text>

      {/* 固定间距，避免 fillMaxHeight 占位把内容挤出可视区 */}
      <Spacer modifiers={[size(1, 8)]} />

      <Box contentAlignment="topStart" modifiers={[size(48, 48)]}>
        <CircularProgressIndicator
          progress={props.ratio}
          color={C.primary}
          trackColor={C.border}
          modifiers={[size(48, 48)]}
        />
        <Text
          color={C.text}
          style={{ fontSize: 12, fontWeight: '700', textAlign: 'center' }}
          modifiers={[fillMaxWidth(), padding(0, 16, 0, 0)]}
          maxLines={1}
        >
          {props.ratioText}
        </Text>
      </Box>

      <Spacer modifiers={[size(1, 8)]} />

      <Text
        color={netColor}
        style={{ fontSize: 17, fontWeight: '700', textAlign: 'center' }}
        modifiers={[fillMaxWidth()]}
        maxLines={1}
      >
        {props.net}
      </Text>

      <Spacer modifiers={[size(1, 4)]} />

      <Text
        color={C.textSub}
        style={{ fontSize: 10, textAlign: 'center' }}
        modifiers={[fillMaxWidth()]}
        maxLines={1}
      >
        {`🔥 ${props.goalText}`}
      </Text>
    </Column>
  );
};

export default createWidget(
  'QingkeCompactWidget',
  QingkeCompactWidget,
  {
    empty: false,
    ratio: 0,
    ratioText: '0%',
    net: '0 kcal',
    isDeficit: true,
    goalText: '0 / 500',
  }
);
