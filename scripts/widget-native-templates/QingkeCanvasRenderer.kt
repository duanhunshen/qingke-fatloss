@file:Suppress("DEPRECATION")
package expo.modules.widgets

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Typeface
import androidx.compose.ui.unit.DpSize
import androidx.core.graphics.PathParser
import androidx.glance.Emittable
import androidx.glance.EmittableImage
import androidx.glance.GlanceModifier
import androidx.glance.ImageProvider
import androidx.glance.action.clickable
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.layout.ContentScale
import androidx.glance.layout.fillMaxSize

internal object QingkeCanvasRenderer {

  private const val FLAME_PATH =
    "M11.99 2c-.34 2.25-1.79 3.91-3.19 5.31C6.87 9.25 5 11.11 5 14.07c0 3.86 3.13 7 7 7s7-3.14 7-7c0-4.31-2.99-6.94-4.27-8.69-.29-.37-.56-.73-.8-1.1-.05 1.52-.74 2.58-1.62 3.21-.24-1.74-1.17-3.2-2.32-4.49zM12 18.5c-1.38 0-2.5-1.12-2.5-2.5 0-1.5 1.5-2.83 2.5-4.5 1 1.67 2.5 3 2.5 4.5 0 1.38-1.12 2.5-2.5 2.5z"

  private data class Palette(
    val bg: Int,
    val title: Int,
    val primary: Int,
    val text: Int,
    val muted: Int,
    val flame: Int,
    val pillBg: Int,
    val pillText: Int,
    val time: Int,
    val track: Int,
    val divider: Int,
    val surplus: Int
  )

  private fun palette(dark: Boolean) = if (dark) {
    Palette(
      bg = Color.parseColor("#1A1A1A"),
      title = Color.parseColor("#9AA8A0"),
      primary = Color.parseColor("#4ADE80"),
      text = Color.parseColor("#E6F0EA"),
      muted = Color.parseColor("#9AA8A0"),
      flame = Color.parseColor("#FB923C"),
      pillBg = Color.parseColor("#2E2E2E"),
      pillText = Color.parseColor("#4ADE80"),
      time = Color.parseColor("#7A8C82"),
      track = Color.parseColor("#2E2E2E"),
      divider = Color.parseColor("#2E2E2E"),
      surplus = Color.parseColor("#F87171")
    )
  } else {
    Palette(
      bg = Color.WHITE,
      title = Color.parseColor("#6B7C72"),
      primary = Color.parseColor("#16A34A"),
      text = Color.parseColor("#1A2B23"),
      muted = Color.parseColor("#6B7C72"),
      flame = Color.parseColor("#EA580C"),
      pillBg = Color.parseColor("#DCFCE7"),
      pillText = Color.parseColor("#15803D"),
      time = Color.parseColor("#9AA8A0"),
      track = Color.parseColor("#E4EBE6"),
      divider = Color.parseColor("#E4EBE6"),
      surplus = Color.parseColor("#DC2626")
    )
  }

  fun render(
    context: Context,
    widgetName: String,
    props: Map<String, Any?>,
    dark: Boolean,
    size: DpSize
  ): Emittable {
    val density = context.resources.displayMetrics.density.coerceAtLeast(1f)
    val w = (size.width.value * density).toInt().coerceAtLeast(120)
    val h = (size.height.value * density).toInt().coerceAtLeast(120)
    val bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    bitmap.eraseColor(Color.TRANSPARENT)
    val canvas = Canvas(bitmap)
    val p = palette(dark)

    val cornerRadius = 14f * density
    canvas.drawRoundRect(
      RectF(0f, 0f, w.toFloat(), h.toFloat()),
      cornerRadius,
      cornerRadius,
      Paint().apply {
        isAntiAlias = true
        color = p.bg
        style = Paint.Style.FILL
      }
    )

    if (widgetName == "QingkeCompactWidget") drawCompact(canvas, w, h, props, p)
    else drawOverview(canvas, w, h, props, p)

    val image = EmittableImage()
    image.provider = ImageProvider(bitmap)
    image.contentScale = ContentScale.FillBounds
    var modifier = GlanceModifier.fillMaxSize()
    val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)
    if (launchIntent != null) {
      modifier = modifier.clickable(actionStartActivity(launchIntent))
    }
    image.modifier = modifier
    return image
  }

  private fun textPaint(sizePx: Float, color: Int, bold: Boolean): Paint {
    return Paint().apply {
      isAntiAlias = true
      this.color = color
      textSize = sizePx
      typeface = if (bold) Typeface.DEFAULT_BOLD else Typeface.DEFAULT
      textAlign = Paint.Align.LEFT
    }
  }

  private fun centerBaseline(paint: Paint, cy: Float): Float {
    val fm = paint.fontMetrics
    return cy + (fm.descent - fm.ascent) / 2f - fm.descent
  }

  private fun drawTextCentered(canvas: Canvas, text: String, cx: Float, cy: Float, paint: Paint) {
    paint.textAlign = Paint.Align.CENTER
    canvas.drawText(text, cx, centerBaseline(paint, cy), paint)
    paint.textAlign = Paint.Align.LEFT
  }

  private fun str(props: Map<String, Any?>, key: String, fallback: String): String =
    props[key]?.toString() ?: fallback

  private fun num(props: Map<String, Any?>, key: String, fallback: Double): Double {
    val v = props[key] ?: return fallback
    return when (v) {
      is Number -> v.toDouble()
      is String -> v.toDoubleOrNull() ?: fallback
      else -> fallback
    }
  }

  private fun bool(props: Map<String, Any?>, key: String, fallback: Boolean): Boolean =
    props[key] as? Boolean ?: fallback

  private fun drawRing(
    canvas: Canvas,
    cx: Float,
    cy: Float,
    radius: Float,
    stroke: Float,
    ratio: Float,
    p: Palette,
    centerText: String,
    centerTextSize: Float
  ) {
    val track = Paint().apply {
      isAntiAlias = true
      style = Paint.Style.STROKE
      color = p.track
      this.strokeWidth = stroke
    }
    canvas.drawCircle(cx, cy, radius, track)

    if (ratio > 0f) {
      val progress = Paint().apply {
        isAntiAlias = true
        style = Paint.Style.STROKE
        color = p.primary
        this.strokeWidth = stroke
        strokeCap = Paint.Cap.ROUND
      }
      canvas.drawArc(
        RectF(cx - radius, cy - radius, cx + radius, cy + radius),
        -90f,
        (360f * ratio).coerceAtMost(360f),
        false,
        progress
      )
    }
    drawTextCentered(canvas, centerText, cx, cy, textPaint(centerTextSize, p.text, true))
  }

  private fun drawFlame(canvas: Canvas, x: Float, y: Float, size: Float, color: Int) {
    val path = runCatching { PathParser.createPathFromPathData(FLAME_PATH) }.getOrNull() ?: return
    val s = size / 24f
    val matrix = Matrix()
    matrix.setScale(s, s)
    matrix.postTranslate(x, y)
    val scaled = Path()
    scaled.addPath(path, matrix)
    canvas.drawPath(scaled, Paint().apply {
      isAntiAlias = true
      this.color = color
      style = Paint.Style.FILL
    })
  }

  private fun drawOverview(canvas: Canvas, w: Int, h: Int, props: Map<String, Any?>, p: Palette) {
    // 设计基准 352×165：四角都有信息，环与右侧数值视觉重量对齐
    val baseW = 352f
    val baseH = 165f
    val scale = (w / baseW).coerceAtMost(h / baseH)
    val s = { v: Float -> v * scale }
    val offsetX = (w - baseW * scale) / 2f
    val offsetY = (h - baseH * scale) / 2f

    val ratio = num(props, "ratio", 0.0).toFloat().coerceIn(0f, 1f)
    val ratioText = str(props, "ratioText", "0%")
    val net = str(props, "net", "0 kcal")
    val goalText = str(props, "goalText", "0 / 500")
    val weight = str(props, "weight", "-- kg")
    val delta = str(props, "delta", "0.00 kg")
    val daysText = str(props, "daysText", "距离目标约 -- 天")
    val updatedAt = str(props, "updatedAt", "--:--")
    val empty = bool(props, "empty", false)
    val isDeficit = bool(props, "isDeficit", true)

    val x = { v: Float -> offsetX + s(v) }
    val y = { v: Float -> offsetY + s(v) }

    val titlePaint = textPaint(s(12f), p.title, false)
    val timePaint = textPaint(s(11f), p.time, false)
    val labelPaint = textPaint(s(11f), p.muted, false)
    val netPaint = textPaint(s(25f), if (isDeficit) p.primary else p.surplus, true)
    val subPaint = textPaint(s(11f), p.muted, false)
    val smallLabel = textPaint(s(10f), p.muted, false)
    val valPaint = textPaint(s(14f), p.text, true)
    val pillPaint = textPaint(s(11f), p.pillText, true)

    canvas.drawText("轻刻 · 今日进度", x(14f), centerBaseline(titlePaint, y(14f)), titlePaint)
    timePaint.textAlign = Paint.Align.RIGHT
    canvas.drawText("更新于 $updatedAt", x(338f), centerBaseline(timePaint, y(14f)), timePaint)
    timePaint.textAlign = Paint.Align.LEFT

    val ringCx = x(48f)
    val ringCy = y(68f)
    drawRing(canvas, ringCx, ringCy, s(35f), s(7f), if (empty) 0f else ratio, p,
      if (empty) "--" else ratioText, s(18f))

    val rightX = x(100f)
    canvas.drawText("今日净收支", rightX, centerBaseline(labelPaint, y(46f)), labelPaint)
    canvas.drawText(net, rightX, centerBaseline(netPaint, y(72f)), netPaint)
    drawFlame(canvas, rightX, y(96f) - s(7f), s(14f), p.flame)
    canvas.drawText("$goalText kcal", rightX + s(18f), centerBaseline(subPaint, y(96f)), subPaint)

    val dividerY = y(112f)
    canvas.drawLine(x(14f), dividerY, x(338f), dividerY, Paint().apply {
      color = p.divider
      strokeWidth = s(1f)
    })

    val secondX = x(14f + 112f)
    canvas.drawText("预估体重", x(14f), centerBaseline(smallLabel, y(128f)), smallLabel)
    canvas.drawText("较起始", secondX, centerBaseline(smallLabel, y(128f)), smallLabel)
    canvas.drawText(weight, x(14f), centerBaseline(valPaint, y(145f)), valPaint)
    canvas.drawText(delta, secondX, centerBaseline(valPaint, y(145f)), valPaint)

    val pillH = s(18f)
    val pillTop = y(137f)
    val pillW = pillPaint.measureText(daysText) + s(18f)
    val pillRight = x(338f)
    val pillLeft = pillRight - pillW
    canvas.drawRoundRect(
      RectF(pillLeft, pillTop, pillRight, pillTop + pillH),
      pillH / 2f, pillH / 2f, Paint().apply { color = p.pillBg }
    )
    canvas.drawText(daysText, pillLeft + s(9f), centerBaseline(pillPaint, pillTop + pillH / 2f), pillPaint)
  }

  private fun drawCompact(canvas: Canvas, w: Int, h: Int, props: Map<String, Any?>, p: Palette) {
    // 设计基准 150×150，内容上移，环占比更大
    val base = 150f
    val scale = (w / base).coerceAtMost(h / base)
    val s = { v: Float -> v * scale }
    val offsetX = (w - base * scale) / 2f
    val offsetY = (h - base * scale) / 2f
    val x = { v: Float -> offsetX + s(v) }
    val y = { v: Float -> offsetY + s(v) }

    val ratio = num(props, "ratio", 0.0).toFloat().coerceIn(0f, 1f)
    val ratioText = str(props, "ratioText", "0%")
    val net = str(props, "net", "0 kcal")
    val goalText = str(props, "goalText", "0 / 500")
    val empty = bool(props, "empty", false)
    val isDeficit = bool(props, "isDeficit", true)

    val titlePaint = textPaint(s(12f), p.title, false)
    val netPaint = textPaint(s(16f), if (isDeficit) p.primary else p.surplus, true)
    val subPaint = textPaint(s(11f), p.muted, false)

    drawTextCentered(canvas, "今日进度", w / 2f, y(18f), titlePaint)

    drawRing(canvas, w / 2f, y(66f), s(34f), s(7f), if (empty) 0f else ratio, p,
      if (empty) "--" else ratioText, s(18f))

    drawTextCentered(canvas, net, w / 2f, y(114f), netPaint)

    val flameW = s(15f)
    val textW = subPaint.measureText("$goalText kcal")
    val totalW = flameW + s(6f) + textW
    val startX = w / 2f - totalW / 2f
    drawFlame(canvas, startX, y(132f) - s(7f), s(15f), p.flame)
    canvas.drawText("$goalText kcal", startX + flameW + s(6f), centerBaseline(subPaint, y(132f)), subPaint)
  }
}
