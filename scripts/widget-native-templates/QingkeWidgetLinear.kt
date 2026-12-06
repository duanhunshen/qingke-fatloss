package expo.modules.widgets

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.glance.appwidget.AppWidgetId
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.round

/**
 * 轻刻小组件「数字自己动」。
 *
 * App 打开时，JS 把「基准值 + 斜率 + 基准时间」写进 widget props 的 linear 字段。
 * 原生闹钟每分钟调用 tick()：按当前时间线性插值算出显示值，写回 props，
 * 再走现成的 WidgetsUpdater.reloadAll() 重绘 Canvas —— 全程不启动 RN 进程，
 * 因此绕开了 WorkManager 在 MIUI/HyperOS 上被标记为「后台受限」而卡死的问题。
 *
 * 显示布局（QingkeCanvasRenderer.drawOverview / drawCompact）完全不动。
 *
 * 跨天处理：不再冻结快照，而是「用预测数据继续外推」——
 *   · 今日净收支：跨天后按「今天零点起、主动摄入记为 0」的预测继续走（只剩基础代谢消耗）；
 *   · 预估体重：始终从建档基准按 kcal/kg 连续外推，不因跨天重置；
 *   · 距离目标天数：随体重外推同步递减。
 * 用户打开 App 时 JS 用真实数据重写基准，完成校准。
 */
internal object QingkeWidgetLinear {

  private const val TAG = "QingkeLinear"
  private const val ACTION_TICK = "expo.modules.widgets.QINGKE_TICK"
  private const val REQUEST_CODE = 0x514B
  private const val INTERVAL_MS = 60_000L
  private const val DAY_MS = 86_400_000L
  private val WIDGET_NAMES = listOf("QingkeOverviewWidget", "QingkeCompactWidget")

  /**
   * 注册 / 续期 1 分钟闹钟。
   * 关键：必须用 setAndAllowWhileIdle —— 它不需要 SCHEDULE_EXACT_ALARM 权限，
   * Doze 下仍可触发。setExact* / setAlarmClock 在 targetSdk 33+ 需要用户手动授权
   * 「精确闹钟」，否则抛 SecurityException（真机实测数字不动的真正根因）。
   * 非精确闹钟在 MIUI 上可能有 1~数分钟漂移，但对「数字自己动」足够。
   */
  fun schedule(context: Context) {
    try {
      val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
      val pi = pendingIntent(context)
      val triggerAt = System.currentTimeMillis() + INTERVAL_MS
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi)
      } else {
        am.set(AlarmManager.RTC_WAKEUP, triggerAt, pi)
      }
    } catch (t: Throwable) {
      android.util.Log.w(TAG, "schedule failed", t)
    }
  }

  private fun pendingIntent(context: Context): PendingIntent {
    val intent = Intent(ACTION_TICK, null, context, QingkeTickReceiver::class.java)
    val flags = PendingIntent.FLAG_UPDATE_CURRENT or
      (if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0)
    return PendingIntent.getBroadcast(context, REQUEST_CODE, intent, flags)
  }

  /** 插值一次：读基准 → 算当前值 → 写回两个 widget 的 props → 重绘 → 续期闹钟。 */
  fun tick(context: Context) {
    val ctx = context.applicationContext

    // 找任意一份带 linear 基准的 props（App 打开后两个 widget 都会写入）
    var linear: Map<String, Any?>? = null
    for (name in WIDGET_NAMES) {
      val key = "${PREFIX}${name}_props"
      val props = WidgetsStorage.getDictionary(ctx, key) ?: continue
      @Suppress("UNCHECKED_CAST")
      val candidate = props["linear"] as? Map<String, Any?>
      if (candidate != null && num(candidate, "baseMs", 0.0) > 0) {
        linear = candidate
        break
      }
    }
    if (linear == null) {
      schedule(ctx)
      return
    }

    val baseMs = num(linear, "baseMs", 0.0)
    val resetAtMs = num(linear, "resetAtMs", 0.0)
    val now = System.currentTimeMillis()
    val slope = num(linear, "slope", 0.0) // kcal/s，基础代谢消耗速率（正数）
    if (slope <= 0) {
      schedule(ctx)
      return
    }

    // ── 跨天判断 ──
    // resetAtMs = 基准写入当天的次日零点。now >= 它说明已跨天，
    // 旧 netAtBase 里的「昨日主动摄入」不再属于今天，需要按预测重建今日基数。
    val dayRolled = resetAtMs > 0 && now >= resetAtMs
    // 跨了几个自然日（支持隔多天不打开 App）
    val daysOver = if (dayRolled) floor((now - resetAtMs) / DAY_MS.toDouble()).toLong() + 1 else 0
    // 今日零点：跨天时作为今日净收支的预测起点；未跨天时用写入基准
    val netStartMs = if (dayRolled) resetAtMs + (daysOver - 1) * DAY_MS else baseMs

    // ── 今日净收支 ──
    // 未跨天：netAtBase（含当日真实主动项） - 基础消耗 × 秒数
    // 已跨天：预测起点 0（今日尚无主动记录） - 基础消耗 × 今日已过秒数
    val netBase = if (dayRolled) 0.0 else num(linear, "netAtBase", 0.0)
    val netElapsedSec = max(0.0, (now - netStartMs) / 1000.0)
    val net = netBase - slope * netElapsedSec
    val deficitRaw = -net
    val deficitInt = round(deficitRaw).toLong()
    val goal = num(linear, "goalKcal", 500.0).coerceAtLeast(1.0)
    val goalLong = goal.toLong()
    val ratio = (deficitRaw / goal).coerceIn(0.0, 1.0)
    val ratioText = if (deficitInt >= goalLong) "✓" else "${round(ratio * 100).toInt()}%"
    val goalText = "$deficitInt / $goalLong"
    val netRounded = round(net).toLong()
    val netStr = "${if (netRounded > 0) "+" else ""}$netRounded kcal"
    val isDeficit = net <= 0

    // ── 预估体重：始终从建档基准连续外推，跨天不重置 ──
    val elapsedSec = max(0.0, (now - baseMs) / 1000.0)
    val kcalPerKg = num(linear, "kcalPerKg", 7700.0).coerceAtLeast(1.0)
    val weightKg = max(
      20.0,
      num(linear, "weightAtBaseKg", 0.0) - (slope * elapsedSec) / kcalPerKg
    )
    val factor = if (str(linear, "unit", "kg") == "jin") 2.0 else 1.0
    val label = str(linear, "label", "kg")
    val weightStr = "${fmt(weightKg * factor, 2)} $label"

    val deltaKg = weightKg - num(linear, "startWeightKg", 0.0)
    val deltaStr = "${if (deltaKg <= 0) "↓" else "↑"} ${fmt(Math.abs(deltaKg) * factor, 2)} $label"

    val remainKg = max(0.0, weightKg - num(linear, "targetWeightKg", 0.0))
    val daysText = when {
      remainKg <= 0 -> "已达成目标 🎉"
      str(linear, "daysMode", "countdown") == "static" ->
        str(linear, "daysStaticText", "距离目标约 -- 天")
      else -> "距离目标约 ${ceil(remainKg * kcalPerKg / goal).toLong()} 天"
    }

    val updatedAt = SimpleDateFormat("HH:mm", Locale.getDefault()).format(Date(now))

    // 写回 props（linear 原样保留，基准不变；下次 tick 继续从同一基准插值）
    for (name in WIDGET_NAMES) {
      val key = "${PREFIX}${name}_props"
      val current = WidgetsStorage.getDictionary(ctx, key) ?: continue
      val updated = current.toMutableMap().apply {
        put("ratio", ratio)
        put("ratioText", ratioText)
        put("net", netStr)
        put("isDeficit", isDeficit)
        put("goalText", goalText)
        put("weight", weightStr)
        put("delta", deltaStr)
        put("deltaDown", deltaKg <= 0)
        put("daysText", daysText)
        put("updatedAt", updatedAt)
      }
      WidgetsStorage.set(ctx, key, updated)
    }

    // 不能用 WidgetsUpdater.reloadAll（内部异步 launch，BroadcastReceiver 返回后
    // 进程可能被回收，异步重绘来不及执行）。改由 receiver 通过 goAsync() 持有
    // PendingResult，在协程内 await 同步重绘完成后才结束。
    schedule(ctx)
  }

  /**
   * 同步重绘两个 widget：直接对每个 appWidgetId 调 Glance refresh 并挂起等待完成。
   * 必须在 receiver 的 goAsync() 协程里调用，确保进程存活到重绘结束。
   */
  suspend fun refreshAll(context: Context) {
    val ctx = context.applicationContext
    val am = AppWidgetManager.getInstance(ctx)
    for (name in WIDGET_NAMES) {
      val component = widgetProviderComponentName(ctx, name)
      val ids = am.getAppWidgetIds(component)
      if (ids.isEmpty()) continue
      val widget = ExpoWidgetsPeekWidget(name)
      ids.forEach { id -> widget.refresh(ctx, AppWidgetId(id)) }
    }
  }

  private const val PREFIX = "__expo_widgets_"

  private fun str(m: Map<String, Any?>, key: String, fallback: String): String =
    m[key]?.toString() ?: fallback

  private fun num(m: Map<String, Any?>, key: String, fallback: Double): Double = when (val v = m[key]) {
    is Number -> v.toDouble()
    is String -> v.toDoubleOrNull() ?: fallback
    else -> fallback
  }

  private fun fmt(v: Double, digits: Int): String =
    String.format(Locale.getDefault(), "%.${digits}f", v)
}
