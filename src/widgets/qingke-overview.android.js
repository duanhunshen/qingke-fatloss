import {
  Box,
  Column,
  Row,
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

const QingkeOverviewWidget = (props, environment) => {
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
        primaryDark: '#86EFAC',
        pill: '#2A3A31',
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
        primaryDark: '#15803D',
        pill: '#DCFCE7',
        burnt: '#EA580C',
        surplus: '#DC2626',
      };

  if (props.empty) {
    return (
      <Column
        modifiers={[fillMaxSize(), background(C.surface), cornerRadius(14), paddingAll(10)]}
        horizontalAlignment="center"
      >
        <Text color={C.textSub} style={{ fontSize: 11, textAlign: 'center' }} maxLines={1}>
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
        {`今日净收支 · ${props.updatedAt}`}
      </Text>

      {/* 固定间距，避免用 fillMaxHeight 占位把后续内容挤出可视区 */}
      <Spacer modifiers={[size(1, 10)]} />

      <Row modifiers={[fillMaxWidth()]} verticalAlignment="center">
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

        <Spacer modifiers={[size(8, 1)]} />

        <Column>
          <Text color={netColor} style={{ fontSize: 19, fontWeight: '700' }} maxLines={1}>
            {props.net}
          </Text>
          <Spacer modifiers={[size(1, 3)]} />
          <Text color={C.textSub} style={{ fontSize: 10 }} maxLines={1}>
            {`🔥 ${props.goalText} kcal`}
          </Text>
        </Column>
      </Row>

      <Spacer modifiers={[size(1, 10)]} />

      <Row modifiers={[fillMaxWidth()]}>
        <Column>
          <Text color={C.textMuted} style={{ fontSize: 9 }} maxLines={1}>
            预估体重
          </Text>
          <Text color={C.text} style={{ fontSize: 12 }} maxLines={1}>
            {props.weight}
          </Text>
        </Column>
        <Spacer modifiers={[size(14, 1)]} />
        <Column>
          <Text color={C.textMuted} style={{ fontSize: 9 }} maxLines={1}>
            较起始
          </Text>
          <Text color={netColor} style={{ fontSize: 12 }} maxLines={1}>
            {props.delta}
          </Text>
        </Column>
      </Row>

      <Spacer modifiers={[size(1, 6)]} />

      <Text
        color={C.primaryDark}
        style={{ fontSize: 10, textAlign: 'center' }}
        modifiers={[fillMaxWidth(), background(C.pill), padding(0, 4, 0, 4), cornerRadius(999)]}
        maxLines={1}
      >
        {props.daysText}
      </Text>
    </Column>
  );
};

export default createWidget(
  'QingkeOverviewWidget',
  QingkeOverviewWidget,
  {
    empty: false,
    ratio: 0,
    ratioText: '0%',
    net: '0 kcal',
    isDeficit: true,
    goalText: '0 / 500',
    weight: '-- kg',
    delta: '↓ 0.00 kg',
    daysText: '距离目标约 -- 天',
    updatedAt: '--:--',
  }
);
