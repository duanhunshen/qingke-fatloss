import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { RADIUS, SPACE, SIZE } from '../constants/theme';
import { useTheme, useStyles } from '../context/ThemeContext';
import { Button } from './ui';
import AppTextInput from './AppTextInput';
import { FOODS, EXERCISES, FOOD_CATEGORIES, EXERCISE_CATEGORIES } from '../constants/libraries';
import { exerciseKcal } from '../utils/calculations';
import { kcalPerGram, toKcal, fromKcal, formatEnergy } from '../utils/energy';
import { toDisplay, fromDisplay, unitLabel } from '../utils/unit';

// 通用录入弹窗
// props.mode: 'food' | 'exercise' | 'custom' | 'weighin'
// 库内可直接切到自定义录入（localMode），不影响外部 Tab 状态
export default function EntrySheet({
  visible, onClose, mode, weightKg = 65, unit = 'kg', onSubmit, initial,
  customFoods = [], customExercises = [], onSaveCustom, onRemoveCustom, onUpdateCustom,
}) {
  const [query, setQuery] = useState('');
  const { colors: C } = useTheme();
  const styles = useStyles(makeStyles);
  const [cat, setCat] = useState('全部');
  const [selected, setSelected] = useState(null);
  const [localMode, setLocalMode] = useState(mode);
  const [returnMode, setReturnMode] = useState(null);
  const [qty, setQty] = useState('1');
  const [foodGramMode, setFoodGramMode] = useState(false);
  const [foodGrams, setFoodGrams] = useState('100');
  const [minutes, setMinutes] = useState('30');
  const [customName, setCustomName] = useState('');
  const [customKcal, setCustomKcal] = useState('');
  const [customSign, setCustomSign] = useState('intake'); // intake | burn
  const [weighValue, setWeighValue] = useState('');
  // 同步入库表单：库类型完全由「摄入 / 消耗」决定，用户不再重复选择
  const [saveToLib, setSaveToLib] = useState(false);
  const libKind = customSign === 'burn' ? 'exercise' : 'food';
  const [energyUnit, setEnergyUnit] = useState('kcal'); // kcal | kj
  const [libKcal, setLibKcal] = useState('');
  const [libUnit, setLibUnit] = useState('1份');
  const [libGrams, setLibGrams] = useState('100');
  const [libCat, setLibCat] = useState('速食正餐');
  // 编辑自定义库项：{ kind, id, name, cat, kcal, unit, grams }；编辑态用独立表单，不改动录入流程
  const [editing, setEditing] = useState(null);
  const [editKcal, setEditKcal] = useState('');
  const [editUnit, setEditUnit] = useState('1份');
  const [editGrams, setEditGrams] = useState('100');
  const [editEnergyUnit, setEditEnergyUnit] = useState('kcal');
  // 编辑弹窗滚动容器
  const editScrollRef = useRef(null);
  const scrollEditIntoView = () => setTimeout(() => editScrollRef.current?.scrollToEnd?.({ animated: true }), 160);
  // 弹窗滚动容器：展开入库表单或键盘弹出后，用它把底部输入框滚进可视区
  const scrollRef = useRef(null);
  const scrollInputsIntoView = () => {
    setTimeout(() => scrollRef.current?.scrollToEnd?.({ animated: true }), 160);
  };

  useEffect(() => {
    if (visible) {
      setQuery('');
      setCat('全部');
      setSelected(initial || null);
      setLocalMode(mode);
      setReturnMode(null);
      setQty('1');
      setFoodGramMode(false);
      setFoodGrams('100');
      setMinutes('30');
      setCustomName('');
      setCustomKcal('');
      setCustomSign(mode === 'exercise' ? 'burn' : 'intake');
      setWeighValue('');
      setSaveToLib(false);
      setEnergyUnit('kcal');
      setLibKcal('');
      setLibUnit('1份');
      setLibGrams('100');
      setLibCat(mode === 'exercise' ? '其他' : '速食正餐');
      setEditing(null);
    }
  }, [visible, mode, initial]);

  // 从食物/运动库切到库内自定义：类型由入口固定，名称沿用搜索词
  const openCustomInSheet = () => {
    const sign = localMode === 'exercise' ? 'burn' : 'intake';
    setReturnMode(localMode === 'custom' ? null : localMode);
    setCustomSign(sign);
    setCustomName(query.trim());
    setLocalMode('custom');
    setEnergyUnit('kcal');
    setLibKcal('');
    setLibUnit(sign === 'burn' ? '分钟' : '1份');
    setLibGrams('100');
    setLibCat(sign === 'burn' ? '其他' : '速食正餐');
    setTimeout(() => scrollRef.current?.scrollTo({ y: 0, animated: true }), 60);
  };

  const backToLibrary = () => {
    setLocalMode(returnMode || 'food');
    setReturnMode(null);
    setSaveToLib(false);
  };

  const titleMap = {
    food: '记录食物 🥗',
    exercise: '记录运动 🏃',
    custom: '自定义热量 ✍️',
    weighin: '实测体重校准 ⚖️',
  };

  // 内置库 + 用户自定义入库项（自定义项带 custom 标记，可删除）
  const listSource = localMode === 'food'
    ? [...FOODS, ...customFoods]
    : localMode === 'exercise'
      ? [...EXERCISES, ...customExercises]
      : [];
  // 分类列表：合并自定义项带来的新分类，去重且保持顺序
  const categories = (() => {
    const base = localMode === 'food' ? FOOD_CATEGORIES : EXERCISE_CATEGORIES;
    const extra = listSource.map((x) => x.cat).filter((c) => c && !base.includes(c));
    return [...base, ...Array.from(new Set(extra))];
  })();

  const filtered = listSource.filter((item) => {
    const matchQ = !query || item.name.includes(query.trim());
    const matchC = cat === '全部' || item.cat === cat;
    return matchQ && matchC;
  });

  const perGram = selected ? kcalPerGram(selected) : null;

  // 计算本次热量（带符号：摄入为正，消耗为负）
  const computedKcal = (() => {
    if (localMode === 'food' && selected) {
      if (foodGramMode) {
        return perGram == null ? 0 : Math.round(perGram * (Number(foodGrams) || 0));
      }
      return Math.round(selected.kcal * (Number(qty) || 0));
    }
    if (localMode === 'exercise' && selected) {
      return -exerciseKcal(selected, Number(minutes) || 0, weightKg);
    }
    if (localMode === 'custom') {
      const v = Number(customKcal) || 0;
      return customSign === 'intake' ? v : -v;
    }
    return 0;
  })();

  // 入库字段校验（开启同步时必填）：热量统一取整，避免 kJ↔kcal 换算产生长小数
  const libKcalNum = Math.round(toKcal(libKcal, energyUnit));
  const libValid = (() => {
    if (!saveToLib) return true;
    const base = customName.trim().length > 0 && libCat && libKcalNum > 0;
    if (libKind === 'exercise') return base;
    return base && libUnit.trim().length > 0 && (Number(libGrams) || 0) > 0;
  })();

  const canSubmit = (() => {
    if (localMode === 'weighin') {
      const w = Number(weighValue);
      return w >= toDisplay(20, unit) && w <= toDisplay(400, unit);
    }
    if (localMode === 'custom') {
      return (Number(customKcal) || 0) > 0 && customName.trim().length > 0 && libValid;
    }
    if (localMode === 'food') {
      if (!selected) return false;
      return foodGramMode
        ? (Number(foodGrams) || 0) > 0 && perGram != null
        : (Number(qty) || 0) > 0;
    }
    if (localMode === 'exercise') return !!selected && (Number(minutes) || 0) > 0;
    return false;
  })();

  const handleSubmit = () => {
    if (!canSubmit) return;
    if (localMode === 'weighin') {
      // 输入框按用户单位显示，内部统一换算回 kg
      onSubmit({ weight: fromDisplay(Number(weighValue), unit) });
    } else if (localMode === 'custom') {
      onSubmit({ type: 'custom', name: customName.trim(), kcal: computedKcal });
      if (saveToLib && onSaveCustom) {
        const heat = Math.abs(Number(customKcal));
        if (libKind === 'exercise') {
          // 自定义热量是用户按自身情况填写的固定值，不再随体重二次折算
          onSaveCustom('exercise', {
            name: customName.trim(), unit: '分钟', rate: heat, weightAlpha: 0, cat: libCat, emoji: '⭐',
          });
        } else {
          onSaveCustom('food', {
            name: customName.trim(),
            unit: `${libUnit.trim()}(约${Number(libGrams)}g)`,
            kcal: libKcalNum,
            cat: libCat,
            emoji: '⭐',
          });
        }
      }
    } else if (localMode === 'food') {
      onSubmit({
        type: 'food',
        name: foodGramMode
          ? `${selected.name} ${Number(foodGrams)}g`
          : `${selected.name} ×${qty}`,
        kcal: computedKcal,
        unit: foodGramMode ? `${Number(foodGrams)}g` : selected.unit,
        cat: selected.cat,        // 供「饕餮」类成就判定
        foodId: selected.id,
      });
    } else if (localMode === 'exercise') {
      onSubmit({
        type: 'exercise',
        name: `${selected.name} ${minutes}分钟`,
        kcal: computedKcal,
        minutes: Number(minutes),
      });
    }
    onClose();
  };

  // 入库热量输入框：单位切换时保持数值等价
  const changeEnergyUnit = (next) => {
    if (next === energyUnit) return;
    const kcal = toKcal(libKcal, energyUnit);
    setLibKcal(kcal > 0 ? String(Math.round(fromKcal(kcal, next))) : '');
    setEnergyUnit(next);
  };

  // 从自定义项的 unit 描述中拆出量词与克数，如「1碗(约200g)」→ { label:'1碗', grams:'200' }
  const splitCustomUnit = (u) => {
    const m = String(u || '').match(/^(.*?)\(约\s*(\d+(?:\.\d+)?)\s*g\)$/);
    if (m) return { label: m[1] || '1份', grams: String(Math.round(Number(m[2]) || 100)) };
    return { label: String(u || '1份'), grams: '100' };
  };

  // 进入编辑：食物读取 kcal 与份量；运动读取每分钟消耗（rate）
  const startEdit = (kind, item) => {
    const parts = kind === 'food' ? splitCustomUnit(item.unit) : { label: '分钟', grams: '100' };
    const kcal = kind === 'food' ? (Number(item.kcal) || 0) : (Number(item.rate) || 0);
    setEditing({ kind, id: item.id, name: item.name, cat: item.cat });
    setEditKcal(String(Math.round(kcal)));
    setEditUnit(parts.label);
    setEditGrams(parts.grams);
    setEditEnergyUnit('kcal');
    setTimeout(() => scrollRef.current?.scrollTo({ y: 0, animated: true }), 60);
  };

  const editKcalNum = Math.round(toKcal(editKcal, editEnergyUnit));
  const editValid = editKcalNum > 0 && (editing?.kind === 'exercise' || (editUnit.trim().length > 0 && (Number(editGrams) || 0) > 0));

  const changeEditEnergyUnit = (next) => {
    if (next === editEnergyUnit) return;
    const kcal = toKcal(editKcal, editEnergyUnit);
    setEditKcal(kcal > 0 ? String(Math.round(fromKcal(kcal, next))) : '');
    setEditEnergyUnit(next);
  };

  const saveEdit = () => {
    if (!editing || !onUpdateCustom || !editValid) return;
    const patch = editing.kind === 'food'
      ? { kcal: editKcalNum, unit: `${editUnit.trim()}(约${Math.round(Number(editGrams) || 100)}g)` }
      : { rate: editKcalNum };
    onUpdateCustom(editing.kind, editing.id, patch);
    if (selected && selected.id === editing.id) {
      setSelected({ ...selected, ...patch });
    }
    setEditing(null);
  };

  return (
    <>
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
        style={styles.overlay}
      >
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
        <ScrollView
          ref={scrollRef}
          style={styles.sheet}
          contentContainerStyle={styles.sheetContent}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>
              {localMode === 'custom'
                ? (customSign === 'burn' ? '自定义消耗热量 ✍️' : '自定义摄入热量 ✍️')
                : (titleMap[localMode] || '记录')}
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* 体重校准 */}
          {localMode === 'weighin' && (
            <View style={styles.section}>
              <Text style={styles.hint}>输入当前实测体重，作为新的估算起点（历史热量记录会被保留）</Text>
              <View style={styles.weighRow}>
                <AppTextInput
                  boxStyle={styles.bigBox}
                  inputStyle={styles.bigInput}
                  fontSize={28}
                  fieldHeight={58}
                  value={weighValue}
                  onChangeText={setWeighValue}
                  placeholder={weightKg ? toDisplay(weightKg, unit).toFixed(1) : toDisplay(65, unit).toFixed(1)}
                  keyboardType="decimal-pad"
                  autoFocus
                />
                <Text style={styles.unit}>{unitLabel(unit)}</Text>
              </View>
            </View>
          )}

          {/* 自定义热量 */}
          {localMode === 'custom' && (
            <View style={styles.section}>
              {returnMode && (
                <TouchableOpacity onPress={backToLibrary} style={styles.backRow}>
                  <Text style={styles.backText}>‹ 返回{returnMode === 'food' ? '记饮食' : '记运动'}列表</Text>
                </TouchableOpacity>
              )}
              <Text style={styles.label}>名称</Text>
              <AppTextInput
                boxStyle={styles.inputBox}
                value={customName}
                onChangeText={setCustomName}
                placeholder={customSign === 'burn' ? '例如：五禽戏' : '例如：牛肉面'}
              />
              <Text style={[styles.label, { marginTop: 14 }]}>
                {customSign === 'burn' ? '消耗热量（kcal）' : '摄入热量（kcal）'}
              </Text>
              <View style={styles.weighRow}>
                <AppTextInput
                  boxStyle={styles.bigBox}
                  inputStyle={styles.bigInput}
                  fontSize={28}
                  fieldHeight={58}
                  value={customKcal}
                  onChangeText={(v) => {
                    setCustomKcal(v);
                    if (saveToLib && energyUnit === 'kcal') setLibKcal(v);
                  }}
                  placeholder="0"
                  keyboardType="number-pad"
                />
                <Text style={styles.unit}>kcal</Text>
              </View>

              {/* 同步入库：把本次内容存入食物/运动库，下次可直接选择 */}
              <View style={styles.libBlock}>
                <TouchableOpacity
                  style={styles.libToggle}
                  onPress={() => {
                    const next = !saveToLib;
                    setSaveToLib(next);
                    if (next && !libKcal && customKcal) setLibKcal(String(Math.abs(Number(customKcal))));
                    if (next) scrollInputsIntoView();
                  }}
                >
                  <Text style={[styles.checkbox, saveToLib && styles.checkboxOn]}>{saveToLib ? '✓' : ''}</Text>
                  <Text style={styles.libToggleText}>同时存入常用库，下次直接选</Text>
                </TouchableOpacity>

                {saveToLib && (
                  <View style={styles.libForm}>
                    <Text style={styles.libTitle}>
                      将「{customName.trim() || '未填写'}」存入{libKind === 'food' ? '食物库' : '运动库'}
                    </Text>

                    <Text style={styles.label}>存入分类</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={styles.catRow}
                      contentContainerStyle={styles.catRowContent}
                    >
                      {(libKind === 'food' ? FOOD_CATEGORIES : EXERCISE_CATEGORIES).map((c) => (
                        <TouchableOpacity
                          key={c}
                          onPress={() => setLibCat(c)}
                          style={[styles.catChip, libCat === c && styles.catChipActive]}
                        >
                          <Text
                            allowFontScaling={false}
                            numberOfLines={1}
                            style={[styles.catText, libCat === c && styles.catTextActive]}
                          >
                            {c}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>

                    <View style={styles.libRow}>
                      <View style={styles.libKcalCell}>
                        <Text style={styles.label}>
                          {libKind === 'exercise' ? '每分钟消耗热量' : '每份热量'}
                        </Text>
                        <View style={styles.libKcalRow}>
                          <AppTextInput
                            boxStyle={styles.libKcalBox}
                            inputStyle={styles.qtyInput}
                            fieldHeight={42}
                            value={libKcal}
                            onChangeText={setLibKcal}
                            placeholder="0"
                            keyboardType="number-pad"
                            onFocus={scrollInputsIntoView}
                          />
                          <TouchableOpacity onPress={() => changeEnergyUnit(energyUnit === 'kcal' ? 'kj' : 'kcal')} style={styles.unitSwitch}>
                            <Text style={styles.unitSwitchText}>{energyUnit === 'kcal' ? 'Kcal' : 'KJ'}</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                      {libKind === 'food' && (
                        <View style={styles.libSmallCell}>
                          <Text style={styles.label}>量词</Text>
                          <AppTextInput
                            boxStyle={styles.libSmallBox}
                            inputStyle={styles.qtyInput}
                            fieldHeight={42}
                            value={libUnit}
                            onChangeText={setLibUnit}
                            placeholder="1份"
                            onFocus={scrollInputsIntoView}
                          />
                        </View>
                      )}
                      {libKind === 'food' && (
                        <View style={styles.libSmallCell}>
                          <Text style={styles.label}>克数</Text>
                          <AppTextInput
                            boxStyle={styles.libSmallBox}
                            inputStyle={styles.qtyInput}
                            fieldHeight={42}
                            value={libGrams}
                            onChangeText={setLibGrams}
                            placeholder="100"
                            keyboardType="number-pad"
                            onFocus={scrollInputsIntoView}
                          />
                        </View>
                      )}
                    </View>
                    <Text style={styles.libPreview}>
                      {libKind === 'food'
                        ? `将存入：${customName.trim() || '未填写'} · ${formatEnergy(libKcalNum)}Kcal/${libUnit.trim() || '1份'} 约${Number(libGrams) || 0}g · ${libCat}`
                        : `将存入：${customName.trim() || '未填写'} · ${formatEnergy(libKcalNum)}Kcal/分钟 · ${libCat}`}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          )}

          {/* 食物/运动库选择 */}
          {(localMode === 'food' || localMode === 'exercise') && (
            <>
              <AppTextInput
                boxStyle={styles.searchBox}
                value={query}
                onChangeText={setQuery}
                placeholder={localMode === 'food' ? '搜索食物，如 鸡胸肉' : '搜索运动，如 跑步'}
              />
              {localMode === 'food' && (
                <Text style={styles.unitHint}>可切换按份数或按克数记录，克数会自动换算热量</Text>
              )}
              {localMode === 'exercise' && (
                <Text style={styles.unitHint}>消耗按当前体重与 MET 模型估算，体重越大通常消耗越高</Text>
              )}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.catRow}
                contentContainerStyle={styles.catRowContent}
              >
                {['全部', ...categories].map((c) => (
                  <TouchableOpacity
                    key={c}
                    onPress={() => setCat(c)}
                    style={[styles.catChip, cat === c && styles.catChipActive]}
                  >
                    <Text
                      allowFontScaling={false}
                      numberOfLines={1}
                      style={[styles.catText, cat === c && styles.catTextActive]}
                    >
                      {c}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <ScrollView style={styles.list} keyboardShouldPersistTaps="handled" nestedScrollEnabled showsVerticalScrollIndicator={false}>
                {filtered.map((item) => {
                  const isSel = selected && selected.id === item.id;
                  const kcalShow = localMode === 'food'
                    ? `${item.unit} ≈ ${Math.round(Number(item.kcal) || 0)} kcal`
                    : `${exerciseKcal(item, 1, weightKg)} kcal/分钟`;
                  return (
                    <View key={item.id} style={[styles.listItem, isSel && styles.listItemActive]}>
                      <TouchableOpacity
                        onPress={() => setSelected(item)}
                        style={styles.listItemMain}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.itemEmoji}>{item.custom ? '⭐' : item.emoji}</Text>
                        <View style={styles.itemInfo}>
                          <Text style={styles.itemName}>{item.name}</Text>
                          <Text style={styles.itemKcal}>{kcalShow}</Text>
                        </View>
                      </TouchableOpacity>
                      {item.custom && onUpdateCustom && (
                        <TouchableOpacity
                          onPress={() => startEdit(localMode, item)}
                          style={styles.customEdit}
                        >
                          <Text style={styles.customEditText}>改</Text>
                        </TouchableOpacity>
                      )}
                      {item.custom && onRemoveCustom && (
                        <TouchableOpacity
                          onPress={() => onRemoveCustom(localMode, item.id)}
                          style={styles.customDel}
                        >
                          <Text style={styles.customDelText}>删</Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        onPress={() => setSelected(item)}
                        style={[styles.radio, isSel && styles.radioActive]}
                      >
                        {isSel && <Text style={styles.radioDot}>✓</Text>}
                      </TouchableOpacity>
                    </View>
                  );
                })}
                {filtered.length === 0 && (
                  <View style={styles.noResult}>
                    <Text style={styles.noResultText}>库里没有「{query || '你要的食物'}」？</Text>
                    <Text style={styles.noResultSub}>直接在下方自定义热量录入，并可存入常用库</Text>
                  </View>
                )}
                <TouchableOpacity onPress={openCustomInSheet} style={styles.inlineCustom}>
                  <Text style={styles.inlineCustomText}>＋ 自定义热量（库里没有时直接录入）</Text>
                </TouchableOpacity>
              </ScrollView>

              {/* 数量/时长 */}
              {selected && localMode === 'food' && (
                <View style={styles.qtyRow}>
                  <View style={styles.modeSwitch}>
                    <TouchableOpacity
                      style={[styles.modeBtn, !foodGramMode && styles.modeBtnActive]}
                      onPress={() => setFoodGramMode(false)}
                    >
                      <Text style={[styles.modeText, !foodGramMode && styles.modeTextActive]}>按份数</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.modeBtn, foodGramMode && styles.modeBtnActive]}
                      onPress={() => setFoodGramMode(true)}
                      disabled={perGram == null}
                    >
                      <Text style={[styles.modeText, foodGramMode && styles.modeTextActive]}>按克数</Text>
                    </TouchableOpacity>
                  </View>
                  {foodGramMode ? (
                    <View style={styles.qtyControl}>
                      <AppTextInput
                        boxStyle={styles.qtyBox}
                        inputStyle={styles.qtyInput}
                        fieldHeight={42}
                        value={foodGrams}
                        onChangeText={setFoodGrams}
                        keyboardType="number-pad"
                        onFocus={scrollInputsIntoView}
                      />
                      <Text style={styles.qtyUnit}>g</Text>
                      <Text style={styles.perGramText}>
                        {perGram == null ? '该食物暂不支持按克' : `约${formatEnergy(perGram * (Number(foodGrams) || 0))} kcal`}
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.qtyControl}>
                      <TouchableOpacity onPress={() => setQty(String(Math.max(0.5, (Number(qty) || 1) - 0.5)))} style={styles.stepBtn}>
                        <Text>−</Text>
                      </TouchableOpacity>
                      <AppTextInput
                        boxStyle={styles.qtyBox}
                        inputStyle={styles.qtyInput}
                        fieldHeight={42}
                        value={qty}
                        onChangeText={setQty}
                        keyboardType="decimal-pad"
                        onFocus={scrollInputsIntoView}
                      />
                      <TouchableOpacity onPress={() => setQty(String((Number(qty) || 0) + 0.5))} style={styles.stepBtn}>
                        <Text>＋</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}
              {selected && localMode === 'exercise' && (
                <View style={styles.qtyRow}>
                  <Text style={styles.qtyLabel}>时长(分钟)</Text>
                  <TouchableOpacity onPress={() => setMinutes(String(Math.max(5, (Number(minutes) || 30) - 5)))} style={styles.stepBtn}>
                    <Text>−</Text>
                  </TouchableOpacity>
                  <AppTextInput
                    boxStyle={styles.qtyBox}
                    inputStyle={styles.qtyInput}
                    fieldHeight={42}
                    value={minutes}
                    onChangeText={setMinutes}
                    keyboardType="number-pad"
                    onFocus={scrollInputsIntoView}
                  />
                  <TouchableOpacity onPress={() => setMinutes(String((Number(minutes) || 0) + 5))} style={styles.stepBtn}>
                    <Text>＋</Text>
                  </TouchableOpacity>
                </View>
              )}
            </>
          )}

          {/* 底部操作 */}
          <View style={styles.footer}>
            {(localMode === 'food' || localMode === 'exercise' || localMode === 'custom') && (
              <Text style={styles.preview}>
                {localMode === 'exercise' || (localMode === 'custom' && customSign === 'burn')
                  ? '预计消耗 '
                  : '预计摄入 '}
                <Text style={[styles.previewNum, { color: computedKcal >= 0 ? C.accent : C.deficit }]}>
                  {Math.abs(computedKcal)} kcal
                </Text>
              </Text>
            )}
            <Button title={localMode === 'weighin' ? '确认校准' : '确认记录'} onPress={handleSubmit} disabled={!canSubmit} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>

    {/* 编辑自定义库项弹窗 */}
    <Modal visible={!!editing} transparent animationType="fade" onRequestClose={() => setEditing(null)}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
        style={styles.overlay}
      >
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setEditing(null)} />
        <ScrollView
          ref={editScrollRef}
          style={styles.sheet}
          contentContainerStyle={styles.sheetContent}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>修改常用库项目</Text>
            <TouchableOpacity onPress={() => setEditing(null)} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.hint}>{editing?.name || ''}</Text>

          <Text style={styles.label}>
            {editing?.kind === 'exercise' ? '每分钟消耗热量（kcal）' : '每份热量（kcal）'}
          </Text>
          <View style={styles.weighRow}>
            <AppTextInput
              boxStyle={styles.bigBox}
              inputStyle={styles.bigInput}
              fontSize={28}
              fieldHeight={58}
              value={editKcal}
              onChangeText={setEditKcal}
              placeholder="0"
              keyboardType="number-pad"
              onFocus={scrollEditIntoView}
            />
            <TouchableOpacity onPress={() => changeEditEnergyUnit(editEnergyUnit === 'kcal' ? 'kj' : 'kcal')} style={styles.unitSwitch}>
              <Text style={styles.unitSwitchText}>{editEnergyUnit === 'kcal' ? 'Kcal' : 'KJ'}</Text>
            </TouchableOpacity>
          </View>

          {editing?.kind === 'food' && (
            <View style={styles.libRow}>
              <View style={styles.libSmallCell}>
                <Text style={styles.label}>量词</Text>
                <AppTextInput
                  boxStyle={styles.libSmallBox}
                  inputStyle={styles.qtyInput}
                  fieldHeight={42}
                  value={editUnit}
                  onChangeText={setEditUnit}
                  placeholder="1份"
                  onFocus={scrollEditIntoView}
                />
              </View>
              <View style={styles.libSmallCell}>
                <Text style={styles.label}>克数</Text>
                <AppTextInput
                  boxStyle={styles.libSmallBox}
                  inputStyle={styles.qtyInput}
                  fieldHeight={42}
                  value={editGrams}
                  onChangeText={setEditGrams}
                  placeholder="100"
                  keyboardType="number-pad"
                  onFocus={scrollEditIntoView}
                />
              </View>
            </View>
          )}

          <Text style={styles.libPreview}>
            {editing?.kind === 'exercise'
              ? `${editKcalNum} Kcal/分钟 · ${editing?.cat || ''}`
              : `${editKcalNum} Kcal/${editUnit.trim() || '1份'} 约${Math.round(Number(editGrams) || 100)}g · ${editing?.cat || ''}`}
          </Text>

          <View style={styles.footer}>
            <Button title="确认修改" onPress={saveEdit} disabled={!editValid} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
    </>
  );
}

const makeStyles = (C) => ({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', inset: 0, backgroundColor: C.overlay },
  sheet: {
    backgroundColor: C.surface,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    maxHeight: '90%',
  },
  // ScrollView 的内容容器：left/right/bottom 内边距放这里，滚动时不会被裁切
  // 注意：不要加 flexGrow:1 —— 它会让内容容器被撑满，连带把横向分类胶囊在交叉轴拉伸变形
  sheetContent: {
    padding: SPACE.md,
    paddingBottom: SPACE.lg + 10,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.border,
    marginBottom: 12,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  title: { fontSize: SIZE.xl, fontWeight: '800', color: C.text },
  closeBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
  closeText: { fontSize: 14, color: C.textSub },
  section: { marginBottom: 8 },
  hint: { fontSize: SIZE.sm, color: C.textSub, lineHeight: 20, marginBottom: 14 },
  label: { fontSize: SIZE.sm, fontWeight: '600', color: C.textSub, marginBottom: 6 },
  // 输入框视觉样式放在外层 View，原生输入框 padding 归零（见 AppTextInput）
  inputBox: { paddingHorizontal: 14 },
  searchBox: { paddingHorizontal: 14, marginBottom: 10 },
  unitHint: { fontSize: SIZE.xs, color: C.textMuted, marginBottom: 8, marginTop: -4 },
  // 横向分类：padding 放 contentContainerStyle（放 style 上会被当成滚动视口内边距，导致按钮被约束拉伸）
  catRow: { marginBottom: 8, marginHorizontal: -SPACE.md },
  catRowContent: { paddingHorizontal: SPACE.md, alignItems: 'center' },
  // flexShrink:0 防止分类多时被挤压变形；固定行高让胶囊在交叉轴保持一致，不被 stretch 拉长
  catChip: {
    flexShrink: 0,
    alignSelf: 'center',
    height: 34,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    backgroundColor: C.surface2,
    marginRight: 8,
  },
  catChipActive: { backgroundColor: C.primary },
  catText: { fontSize: SIZE.sm, color: C.textSub, allowFontScaling: false },
  catTextActive: { color: C.white, fontWeight: '700' },
  list: { maxHeight: 300 },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: RADIUS.md,
    marginBottom: 4,
  },
  listItemActive: { backgroundColor: C.primaryLight },
  itemEmoji: { fontSize: 26, width: 40, textAlign: 'center' },
  itemInfo: { flex: 1, marginLeft: 8 },
  itemName: { fontSize: SIZE.base, fontWeight: '600', color: C.text },
  itemKcal: { fontSize: SIZE.xs, color: C.textSub, marginTop: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  radioActive: { backgroundColor: C.primary, borderColor: C.primary },
  radioDot: { color: C.white, fontSize: 13, fontWeight: '700' },
  noResult: { alignItems: 'center', paddingVertical: 24 },
  noResultText: { fontSize: SIZE.base, color: C.text, fontWeight: '600' },
  noResultSub: { fontSize: SIZE.sm, color: C.textSub, marginTop: 6 },
  inlineCustom: { paddingVertical: 12, alignItems: 'center', borderTopWidth: 1, borderTopColor: C.border, marginTop: 4 },
  inlineCustomText: { fontSize: SIZE.sm, color: C.primary, fontWeight: '600' },
  qtyRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.border },
  qtyLabel: { fontSize: SIZE.sm, color: C.textSub, flex: 1 },
  modeSwitch: { flexDirection: 'row', backgroundColor: C.surface2, borderRadius: RADIUS.sm, padding: 3, marginRight: 8 },
  modeBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 6 },
  modeBtnActive: { backgroundColor: C.surface },
  modeText: { fontSize: SIZE.xs, color: C.textSub },
  modeTextActive: { color: C.primaryDark, fontWeight: '700' },
  qtyControl: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' },
  qtyUnit: { fontSize: SIZE.sm, color: C.textSub, marginLeft: 4 },
  perGramText: { fontSize: SIZE.xs, color: C.primaryDark, marginLeft: 10 },
  stepBtn: { width: 34, height: 34, borderRadius: RADIUS.sm, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
  qtyBox: { width: 64, borderRadius: RADIUS.sm, paddingHorizontal: 4, marginHorizontal: 8 },
  qtyInput: { textAlign: 'center' },
  weighRow: { flexDirection: 'row', alignItems: 'center' },
  bigBox: { flex: 1, paddingHorizontal: 14 },
  bigInput: { fontSize: 28, fontWeight: '800' },
  unit: { fontSize: SIZE.lg, color: C.textSub, marginLeft: 10 },
  backRow: { marginBottom: 10 },
  backText: { fontSize: SIZE.sm, color: C.primary },
  // 同步入库表单
  libBlock: { marginTop: 14, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 12 },
  libToggle: { flexDirection: 'row', alignItems: 'center' },
  checkbox: {
    width: 18, height: 18, borderRadius: 5, borderWidth: 2, borderColor: C.border,
    alignItems: 'center', justifyContent: 'center', marginRight: 8,
    color: C.white, fontSize: 12, fontWeight: '800',
  },
  checkboxOn: { backgroundColor: C.primary, borderColor: C.primary },
  libToggleText: { fontSize: SIZE.sm, color: C.textSub },
  libForm: { marginTop: 12, backgroundColor: C.surface2, borderRadius: RADIUS.md, padding: 12 },
  libTitle: { fontSize: SIZE.sm, color: C.text, fontWeight: '700', lineHeight: 20, marginBottom: 10 },
  libRow: { flexDirection: 'row', alignItems: 'flex-start' },
  libKcalCell: { flex: 1.4 },
  libSmallCell: { flex: 0.8, marginLeft: 8 },
  libKcalRow: { flexDirection: 'row', alignItems: 'center' },
  libKcalBox: { flex: 1, paddingHorizontal: 6 },
  libSmallBox: { paddingHorizontal: 6 },
  unitSwitch: { paddingHorizontal: 10, height: 42, borderRadius: RADIUS.sm, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center', marginLeft: 6 },
  unitSwitchText: { fontSize: SIZE.xs, color: C.primaryDark, fontWeight: '700' },
  libPreview: { fontSize: SIZE.xs, color: C.primaryDark, marginTop: 10, lineHeight: 16 },
  listItemMain: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  customEdit: { paddingHorizontal: 8, paddingVertical: 6, marginRight: 2 },
  customEditText: { fontSize: SIZE.xs, color: C.primaryDark },
  customDel: { paddingHorizontal: 8, paddingVertical: 6, marginRight: 2 },
  customDelText: { fontSize: SIZE.xs, color: C.surplus },
  footer: { marginTop: 16 },
  preview: { textAlign: 'center', fontSize: SIZE.sm, color: C.textSub, marginBottom: 12 },
  previewNum: { fontWeight: '800', fontSize: SIZE.lg },
});
