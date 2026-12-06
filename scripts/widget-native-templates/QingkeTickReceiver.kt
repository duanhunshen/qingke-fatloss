package expo.modules.widgets

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

/**
 * 轻刻小组件定时/事件接收器。
 * 静态注册，接收：1 分钟闹钟、开机、应用更新、时间变更、亮屏/解锁。
 * 用 goAsync() 持有广播直到插值 + 重绘全部完成——否则 onReceive 一返回，
 * 被闹钟临时拉起的进程会被系统回收，异步重绘来不及执行（数字不动的根因）。
 */
class QingkeTickReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val ctx = context.applicationContext
    val pending = goAsync()
    CoroutineScope(Dispatchers.Default).launch {
      try {
        QingkeWidgetLinear.tick(ctx)
        QingkeWidgetLinear.refreshAll(ctx)
      } catch (t: Throwable) {
        Log.w("QingkeLinear", "tick/refresh failed", t)
      } finally {
        pending.finish()
      }
    }
  }
}
