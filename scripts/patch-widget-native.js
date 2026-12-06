#!/usr/bin/env node
/**
 * 轻刻桌面小组件 —— 原生层 patch（在英文构建区 C:/flbuild2 执行）
 *
 * 背景：
 *   expo-widgets 在 Android 上有能力限制（RemoteViews 排版能力弱、无 Chronometer
 *   数值展示、无跨进程自走时），因此小组件最终改为「原生 Canvas 整卡绘制 +
 *   SharedPreferences 快照 + 原生闹钟线性外推」方案。这些改动位于构建区的
 *   node_modules / android 目录，执行 npm install 或 expo prebuild --clean 后会丢失，
 *   需要重新运行本脚本一键还原。
 *
 * 本脚本固化以下改动（全部幂等，可重复执行）：
 *   [1] 3 个新增 Qingke 文件（Canvas 绘制 / 线性外推 / 广播接收器）—— 从模板复制
 *   [2] ExpoWidgetsPeekWidget：轻刻组件改走 Canvas 渲染
 *   [3] ExpoWidgetsAppWidgetProvider：任何 widget 事件续期闹钟
 *   [4] WidgetsUpdater：写入新基准后续期闹钟
 *   [5] WidgetsModule：新增 hasQingkeWidget / isIgnoringBatteryOptimizations 检测
 *   [6] AndroidManifest：注册 QingkeTickReceiver + 相关权限
 *   [7] proguard-rules.pro：keep 三个 Qingke 类（否则 R8 误删）
 *   [8] 环形进度布局覆盖 48dp（历史遗留，Canvas 方案已不依赖，保留兼容）
 *   [9] ExpoWidgetEmittableTree：widget 根节点点击打开 App（历史遗留，保留兼容）
 *
 * 用法：
 *   node scripts/patch-widget-native.js
 *   构建区可用环境变量 BUILD_DIR 指定（默认 C:/flbuild2）
 */

const fs = require('fs');
const path = require('path');

const buildDir = process.env.BUILD_DIR || 'C:/flbuild2';
if (!fs.existsSync(buildDir)) {
  console.error(`构建区不存在: ${buildDir}`);
  process.exit(1);
}

const scriptDir = __dirname;
const WIDGET_PKG = path.join(
  buildDir,
  'node_modules/expo-widgets/android/src/main/java/expo/modules/widgets'
);
let changed = 0;
const fail = (msg) => { console.error(`  ✗ ${msg}`); process.exit(1); };

function writeIfDifferent(file, content, label) {
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === content) {
    console.log(`  · ${label} 已是最新，跳过`);
    return false;
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf8');
  console.log(`  ✓ ${label} 已写入`);
  return true;
}

function readKt(rel) {
  const file = path.join(WIDGET_PKG, rel);
  if (!fs.existsSync(file)) fail(`找不到 ${file}`);
  return { file, text: fs.readFileSync(file, 'utf8') };
}

// 在 anchor 后插入一段代码（若 marker 已存在则跳过）；返回是否改动
function injectAfter(src, anchor, marker, addition) {
  if (src.text.includes(marker)) return false;
  const idx = src.text.indexOf(anchor);
  if (idx < 0) fail(`未找到锚点: ${anchor.slice(0, 60)}`);
  const pos = idx + anchor.length;
  src.text = src.text.slice(0, pos) + addition + src.text.slice(pos);
  return true;
}

console.log(`构建区: ${buildDir}\n`);

// ---------- [1] 3 个新增 Qingke 文件：从模板复制 ----------
console.log('[1/9] 新增 Qingke 原生文件');
const templateDir = path.join(scriptDir, 'widget-native-templates');
for (const name of ['QingkeCanvasRenderer.kt', 'QingkeWidgetLinear.kt', 'QingkeTickReceiver.kt']) {
  const tpl = path.join(templateDir, name);
  if (!fs.existsSync(tpl)) fail(`缺少模板文件: ${tpl}`);
  const target = path.join(WIDGET_PKG, name);
  if (writeIfDifferent(target, fs.readFileSync(tpl, 'utf8'), name)) changed++;
}

// ---------- [2] ExpoWidgetsPeekWidget：走 Canvas ----------
console.log('[2/9] ExpoWidgetsPeekWidget 路由到 Canvas');
{
  const src = readKt('ExpoWidgetsPeekWidget.kt');
  const marker = 'QingkeCanvasRenderer.render';
  if (!src.text.includes(marker)) {
    const anchor = '    val environment = getWidgetEnvironment(appContext)\n';
    const addition = `
    // 轻刻组件走原生 Canvas 精确绘制，绕开 RemoteViews 布局模板的能力限制
    if (widgetName == "QingkeOverviewWidget" || widgetName == "QingkeCompactWidget") {
      val dark = environment["colorScheme"] == "dark"
      return QingkeCanvasRenderer.render(appContext, widgetName, props ?: emptyMap(), dark, size)
    }
`;
    if (injectAfter(src, anchor, marker, addition)) {
      fs.writeFileSync(src.file, src.text, 'utf8');
      console.log('  ✓ 已注入 Canvas 路由');
      changed++;
    }
  } else {
    console.log('  · Canvas 路由已存在，跳过');
  }
}

// ---------- [3] ExpoWidgetsAppWidgetProvider：续期闹钟 ----------
console.log('[3/9] ExpoWidgetsAppWidgetProvider 续期闹钟');
{
  const src = readKt('ExpoWidgetsAppWidgetProvider.kt');
  const marker = 'QingkeWidgetLinear.schedule';
  if (!src.text.includes(marker)) {
    const anchor = '  override fun onReceive(context: Context, intent: Intent) {\n';
    const addition = '    // 轻刻：任何 widget 事件都续期线性刷新闹钟（添加小组件、系统广播等）\n' +
      '    QingkeWidgetLinear.schedule(context.applicationContext)\n';
    if (injectAfter(src, anchor, marker, addition)) {
      fs.writeFileSync(src.file, src.text, 'utf8');
      console.log('  ✓ 已注入闹钟续期');
      changed++;
    }
  } else {
    console.log('  · 闹钟续期已存在，跳过');
  }
}

// ---------- [4] WidgetsUpdater：写入新基准后续期闹钟 ----------
console.log('[4/9] WidgetsUpdater 续期闹钟');
{
  const src = readKt('WidgetsUpdater.kt');
  const marker = 'QingkeWidgetLinear.schedule';
  if (!src.text.includes(marker)) {
    const anchor = '  private suspend fun updateWidget(context: Context, name: String) {\n';
    const addition = '    // 轻刻：App 打开写入新基准后，借这次重绘顺手续期闹钟\n' +
      '    QingkeWidgetLinear.schedule(context)\n';
    if (injectAfter(src, anchor, marker, addition)) {
      fs.writeFileSync(src.file, src.text, 'utf8');
      console.log('  ✓ 已注入闹钟续期');
      changed++;
    }
  } else {
    console.log('  · 闹钟续期已存在，跳过');
  }
}

// ---------- [5] WidgetsModule：新增检测方法 ----------
console.log('[5/9] WidgetsModule 状态检测方法');
{
  const src = readKt('WidgetsModule.kt');
  // import
  if (!src.text.includes('import android.appwidget.AppWidgetManager')) {
    src.text = src.text.replace(
      'import android.content.Context\n',
      'import android.appwidget.AppWidgetManager\nimport android.content.Context\nimport android.os.PowerManager\n'
    );
    changed++;
  }
  const marker = 'Function("hasQingkeWidget")';
  if (!src.text.includes(marker)) {
    const anchor = '    Function("reloadAllWidgets") {\n      WidgetsUpdater.reloadAll(context)\n    }\n';
    const addition = `
    // 轻刻引导用：是否已把小组件添加到桌面（4×2 或 2×2 任一）
    Function("hasQingkeWidget") {
      try {
        val am = AppWidgetManager.getInstance(context)
        listOf("QingkeOverviewWidget", "QingkeCompactWidget").any { name ->
          am.getAppWidgetIds(widgetProviderComponentName(context, name)).isNotEmpty()
        }
      } catch (t: Throwable) {
        false
      }
    }

    // 轻刻引导用：系统「省电策略 = 无限制」是否已经开启（即忽略电池优化）
    Function("isIgnoringBatteryOptimizations") {
      try {
        val pm = context.getSystemService(Context.POWER_SERVICE) as? PowerManager
        pm?.isIgnoringBatteryOptimizations(context.packageName) ?: false
      } catch (t: Throwable) {
        false
      }
    }
`;
    if (injectAfter(src, anchor, marker, addition)) {
      fs.writeFileSync(src.file, src.text, 'utf8');
      console.log('  ✓ 已注入两个检测方法');
      changed++;
    }
  } else {
    console.log('  · 检测方法已存在，跳过');
  }
}

// ---------- [6] AndroidManifest：注册 Receiver + 权限 ----------
console.log('[6/9] AndroidManifest 注册 Receiver 与权限');
{
  const manifestPath = path.join(buildDir, 'android/app/src/main/AndroidManifest.xml');
  if (!fs.existsSync(manifestPath)) fail(`找不到 ${manifestPath}`);
  let text = fs.readFileSync(manifestPath, 'utf8');
  let manifestChanged = false;

  if (!text.includes('android.permission.RECEIVE_BOOT_COMPLETED')) {
    text = text.replace(
      '<manifest xmlns:android="http://schemas.android.com/apk/res/android" xmlns:tools="http://schemas.android.com/tools">\n',
      '<manifest xmlns:android="http://schemas.android.com/apk/res/android" xmlns:tools="http://schemas.android.com/tools">\n' +
      '  <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED"/>\n' +
      '  <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM"/>\n'
    );
    manifestChanged = true;
  }

  if (!text.includes('expo.modules.widgets.QingkeTickReceiver')) {
    const anchor = '  </application>';
    const idx = text.indexOf(anchor);
    if (idx < 0) fail('Manifest 未找到 </application>');
    const receiver = `    <receiver android:name="expo.modules.widgets.QingkeTickReceiver" android:exported="false">
      <intent-filter>
        <action android:name="expo.modules.widgets.QINGKE_TICK"/>
        <action android:name="android.intent.action.BOOT_COMPLETED"/>
        <action android:name="android.intent.action.MY_PACKAGE_REPLACED"/>
        <action android:name="android.intent.action.TIME_SET"/>
        <action android:name="android.intent.action.TIMEZONE_CHANGED"/>
        <action android:name="android.intent.action.SCREEN_ON"/>
        <action android:name="android.intent.action.USER_PRESENT"/>
      </intent-filter>
    </receiver>
`;
    text = text.slice(0, idx) + receiver + text.slice(idx);
    manifestChanged = true;
  }

  if (manifestChanged) {
    fs.writeFileSync(manifestPath, text, 'utf8');
    console.log('  ✓ Manifest 已更新');
    changed++;
  } else {
    console.log('  · Manifest 已是最新，跳过');
  }
}

// ---------- [7] proguard-rules.pro：keep 类 ----------
console.log('[7/9] proguard keep 规则');
{
  const pgPath = path.join(buildDir, 'android/app/proguard-rules.pro');
  let text = fs.existsSync(pgPath) ? fs.readFileSync(pgPath, 'utf8') : '';
  if (!text.includes('expo.modules.widgets.QingkeTickReceiver')) {
    const addition = `
# 轻刻小组件自走时：这些类只被 Manifest 静态引用或动态实例化，R8 会误删，必须显式保留
-keep class expo.modules.widgets.QingkeTickReceiver { *; }
-keep class expo.modules.widgets.QingkeWidgetLinear { *; }
-keep class expo.modules.widgets.QingkeCanvasRenderer { *; }
`;
    fs.mkdirSync(path.dirname(pgPath), { recursive: true });
    fs.writeFileSync(pgPath, text + addition, 'utf8');
    console.log('  ✓ keep 规则已追加');
    changed++;
  } else {
    console.log('  · keep 规则已存在，跳过');
  }
}

// ---------- [8] 环形进度布局 48dp（历史兼容） ----------
console.log('[8/9] 环形进度布局覆盖 48dp');
{
  const layoutDir = path.join(buildDir, 'android/app/src/main/res/layout');
  const ringLayoutPath = path.join(layoutDir, 'peek_determinate_circular_progress.xml');
  const ringLayout = `<?xml version="1.0" encoding="utf-8"?>
<!-- 覆盖 peek 库默认 32dp 环形进度布局，放大到 48dp -->
<ProgressBar xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/peek_progress"
    style="?android:attr/progressBarStyleHorizontal"
    android:layout_width="48dp"
    android:layout_height="48dp"
    android:indeterminate="false"
    android:indeterminateOnly="false"
    android:max="100"
    android:progress="0"
    android:progressDrawable="@drawable/peek_determinate_circular_progress" />
`;
  if (writeIfDifferent(ringLayoutPath, ringLayout, '48dp 环形布局')) changed++;
}

// ---------- [9] 点击打开 App（历史兼容） ----------
console.log('[9/9] widget 根节点点击打开 App');
{
  const ktPath = path.join(WIDGET_PKG, 'ExpoWidgetEmittableTree.kt');
  if (fs.existsSync(ktPath)) {
    let kt = fs.readFileSync(ktPath, 'utf8');
    let ktChanged = false;
    const importAnchor = 'import androidx.glance.appwidget.CheckboxDefaults';
    const importLine = 'import androidx.glance.appwidget.action.actionStartActivity';
    if (!kt.includes(importLine) && kt.includes(importAnchor)) {
      kt = kt.replace(importAnchor, `${importAnchor}\n${importLine}`);
      ktChanged = true;
    }
    const rootAnchor = `  return EmittableColumn().also { root ->
    root.children += toPeekNodes(converterContext, source)
  }
}`;
    const rootReplacement = `  return EmittableColumn().also { root ->
    root.children += toPeekNodes(converterContext, source)
    // 点击整个小组件打开 App 主界面（原生 PendingIntent，App 未运行也有效）
    val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)
    if (launchIntent != null) {
      root.modifier = GlanceModifier.clickable(actionStartActivity(launchIntent))
    }
  }
}`;
    if (!kt.includes('getLaunchIntentForPackage') && kt.includes(rootAnchor)) {
      kt = kt.replace(rootAnchor, rootReplacement);
      ktChanged = true;
    }
    if (ktChanged) {
      fs.writeFileSync(ktPath, kt, 'utf8');
      console.log('  ✓ 点击打开 App 已注入');
      changed++;
    } else {
      console.log('  · 点击打开 App 已存在，跳过');
    }
  } else {
    console.log('  · ExpoWidgetEmittableTree.kt 不存在，跳过（Canvas 方案不依赖）');
  }
}

console.log(
  changed === 0
    ? '\n全部 patch 已是最新状态。'
    : `\n完成 ${changed} 处 patch，请重新构建 APK。`
);
