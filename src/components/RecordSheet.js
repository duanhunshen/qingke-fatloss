import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, Modal, StyleSheet, TouchableOpacity,
  ScrollView, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { RADIUS, SPACE, SIZE } from '../constants/theme';
import { useTheme, useStyles } from '../context/ThemeContext';
import AppTextInput from './AppTextInput';
import { fmtSigned } from '../utils/calculations';

// 今日记录抽屉：统一的底部弹出层，展示并管理今日的热量表记录
// records 由调用方过滤好（仅今日）；onUpdate(id, patch) / onDelete(id)
export default function RecordSheet({
  visible, onClose, records = [], onUpdate, onDelete,
}) {
  const [editingId, setEditingId] = useState(null);
  const { colors: C } = useTheme();
  const styles = useStyles(makeStyles);
  const [editName, setEditName] = useState('');
  const [editKcal, setEditKcal] = useState('');
  const [editSign, setEditSign] = useState('intake');
  const listRef = useRef(null);
  const scrollEditIntoView = () => {
    setTimeout(() => listRef.current?.scrollToEnd?.({ animated: true }), 160);
  };

  useEffect(() => {
    if (visible) setEditingId(null);
  }, [visible]);

  const startEdit = (r) => {
    setEditingId(r.id);
    setEditName(r.name);
    setEditKcal(String(Math.abs(r.kcal)));
    setEditSign(r.kcal >= 0 ? 'intake' : 'burn');
  };

  const saveEdit = () => {
    const v = Number(editKcal);
    if (!editName.trim() || !(v > 0)) {
      Alert.alert('输入有误', '请填写名称与大于 0 的热量');
      return;
    }
    const kcal = editSign === 'intake' ? Math.round(v) : -Math.round(v);
    onUpdate(editingId, { name: editName.trim(), kcal });
    setEditingId(null);
  };

  const confirmDelete = (r) => {
    Alert.alert('删除记录', `确定删除「${r.name}」吗？`, [
      { text: '取消', style: 'cancel' },
      { text: '删除', style: 'destructive', onPress: () => onDelete(r.id) },
    ]);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
        style={styles.overlay}
      >
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>今日记录</Text>
              <Text style={styles.sub}>共 {records.length} 条 · 点按可修改</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionLabel}>记录列表 · 点按可修改</Text>
          <ScrollView ref={listRef} style={styles.list} keyboardShouldPersistTaps="handled">
            {records.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyEmoji}>📝</Text>
                <Text style={styles.emptyTitle}>今天还没有记录</Text>
                <Text style={styles.emptyDesc}>用首页的快捷入口记下第一笔吧</Text>
              </View>
            ) : records.map((r) => {
              const isIntake = r.kcal >= 0;
              if (editingId === r.id) {
                return (
                  <View key={r.id} style={styles.editBox}>
                    <AppTextInput
                      boxStyle={styles.editInputBox}
                      value={editName}
                      onChangeText={setEditName}
                      placeholder="名称"
                      onFocus={scrollEditIntoView}
                    />
                    <View style={styles.editRow}>
                      <TouchableOpacity
                        style={[styles.signBtn, editSign === 'intake' && styles.signBtnIntake]}
                        onPress={() => setEditSign('intake')}
                      >
                        <Text style={[styles.signText, editSign === 'intake' && styles.signTextActive]}>摄入</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.signBtn, editSign === 'burn' && styles.signBtnBurn]}
                        onPress={() => setEditSign('burn')}
                      >
                        <Text style={[styles.signText, editSign === 'burn' && styles.signTextActive]}>消耗</Text>
                      </TouchableOpacity>
                      <AppTextInput
                        boxStyle={styles.kcalBox}
                        inputStyle={styles.kcalInput}
                        fieldHeight={42}
                        value={editKcal}
                        onChangeText={setEditKcal}
                        placeholder="0"
                        keyboardType="number-pad"
                        onFocus={scrollEditIntoView}
                      />
                      <Text style={styles.kcalUnit}>kcal</Text>
                    </View>
                    <View style={styles.editActions}>
                      <TouchableOpacity onPress={() => setEditingId(null)} style={styles.cancelBtn}>
                        <Text style={styles.cancelText}>取消</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={saveEdit} style={styles.saveBtn}>
                        <Text style={styles.saveText}>保存</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              }
              return (
                <View key={r.id} style={styles.row}>
                  <View style={[styles.rowIcon, { backgroundColor: isIntake ? C.warmSoft : C.primaryLight }]}>
                    <Text style={styles.rowIconText}>{isIntake ? '🍽' : '🔥'}</Text>
                  </View>
                  <View style={styles.rowInfo}>
                    <Text style={styles.rowName} numberOfLines={1}>{r.name}</Text>
                    <Text style={styles.rowTime}>
                      {new Date(r.time).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                  <Text style={[styles.rowKcal, { color: isIntake ? C.accent : C.deficit }]}>
                    {fmtSigned(r.kcal, 0)}
                  </Text>
                  <TouchableOpacity onPress={() => startEdit(r)} style={styles.miniBtn}>
                    <Text style={styles.miniText}>改</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => confirmDelete(r)} style={[styles.miniBtn, styles.miniDel]}>
                    <Text style={[styles.miniText, { color: C.surplus }]}>删</Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const makeStyles = (C) => ({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', inset: 0, backgroundColor: C.overlay },
  sheet: {
    backgroundColor: C.surface,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    padding: SPACE.md,
    paddingBottom: SPACE.lg + 12,
    maxHeight: '84%',
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: C.border, marginBottom: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  title: { fontSize: SIZE.xl, fontWeight: '800', color: C.text },
  sub: { fontSize: SIZE.xs, color: C.textMuted, marginTop: 3 },
  closeBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
  closeText: { fontSize: 14, color: C.textSub },
  sectionLabel: { fontSize: SIZE.xs, color: C.textMuted, marginBottom: 8 },
  list: { maxHeight: 420 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.surface2 },
  rowIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowIconText: { fontSize: 19 },
  rowInfo: { flex: 1, marginLeft: 10 },
  rowName: { fontSize: SIZE.base, fontWeight: '600', color: C.text },
  rowTime: { fontSize: SIZE.xs, color: C.textMuted, marginTop: 2 },
  rowKcal: { fontSize: SIZE.lg, fontWeight: '800', marginRight: 8 },
  miniBtn: { width: 30, height: 30, borderRadius: 8, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center', marginLeft: 5 },
  miniDel: { backgroundColor: C.dangerTint },
  miniText: { fontSize: SIZE.xs, color: C.primaryDark, fontWeight: '700' },
  editBox: { backgroundColor: C.surface2, borderRadius: RADIUS.md, padding: 12, marginBottom: 8 },
  editInputBox: { backgroundColor: C.surface, borderRadius: RADIUS.sm, paddingHorizontal: 12 },
  editRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  signBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADIUS.sm, backgroundColor: C.surface, marginRight: 6 },
  signBtnIntake: { backgroundColor: C.warmSoft },
  signBtnBurn: { backgroundColor: C.primaryLight },
  signText: { fontSize: SIZE.xs, color: C.textSub, fontWeight: '700' },
  signTextActive: { color: C.primaryDark },
  kcalBox: { flex: 1, backgroundColor: C.surface, borderRadius: RADIUS.sm, paddingHorizontal: 10, marginLeft: 4 },
  kcalInput: { textAlign: 'right' },
  kcalUnit: { fontSize: SIZE.xs, color: C.textMuted, marginLeft: 5 },
  editActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 },
  cancelBtn: { paddingHorizontal: 16, paddingVertical: 8, marginRight: 8 },
  cancelText: { fontSize: SIZE.sm, color: C.textSub },
  saveBtn: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: RADIUS.sm, backgroundColor: C.primary },
  saveText: { fontSize: SIZE.sm, color: C.white, fontWeight: '700' },
  empty: { alignItems: 'center', paddingVertical: 40 },
  emptyEmoji: { fontSize: 36 },
  emptyTitle: { fontSize: SIZE.base, fontWeight: '700', color: C.text, marginTop: 10 },
  emptyDesc: { fontSize: SIZE.xs, color: C.textMuted, marginTop: 4 },
});
