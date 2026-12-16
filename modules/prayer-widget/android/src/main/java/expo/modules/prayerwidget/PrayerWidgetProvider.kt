package expo.modules.prayerwidget

import android.annotation.SuppressLint
import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.SystemClock
import android.view.View
import android.widget.RemoteViews

/**
 * Small home-screen widget (NK-093). Updated by the app after every change
 * and by an alarm at the next prayer start or midnight; the countdown runs
 * in a Chronometer, so it needs no updates in between.
 */
class PrayerWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    ids.forEach { render(context, manager, it) }
    scheduleNext(context)
  }

  override fun onReceive(context: Context, intent: Intent) {
    super.onReceive(context, intent)
    if (intent.action == ACTION_TICK) updateAll(context)
  }

  companion object {
    private const val ACTION_TICK = "expo.modules.prayerwidget.TICK"

    fun updateAll(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(ComponentName(context, PrayerWidgetProvider::class.java))
      ids.forEach { render(context, manager, it) }
      scheduleNext(context)
    }

    private fun render(context: Context, manager: AppWidgetManager, id: Int) {
      val views = RemoteViews(context.packageName, R.layout.prayer_widget)
      val now = System.currentTimeMillis()
      val snapshot = PrayerWidgetStore.load(context)
      val next = snapshot?.nextPrayer(now)
      if (snapshot == null || next == null) {
        views.setTextViewText(R.id.prayer_widget_label, snapshot?.app ?: "Namazımı Kıldım!")
        views.setTextViewText(R.id.prayer_widget_name, "")
        views.setTextViewText(R.id.prayer_widget_time, snapshot?.open ?: "")
        views.setViewVisibility(R.id.prayer_widget_countdown, View.GONE)
        views.setTextViewText(R.id.prayer_widget_today, "")
      } else {
        views.setTextViewText(R.id.prayer_widget_label, snapshot.next)
        views.setTextViewText(R.id.prayer_widget_name, next.name)
        views.setTextViewText(R.id.prayer_widget_time, next.time)
        views.setViewVisibility(R.id.prayer_widget_countdown, View.VISIBLE)
        views.setChronometer(
          R.id.prayer_widget_countdown,
          SystemClock.elapsedRealtime() + (next.at - now),
          null,
          true,
        )
        views.setChronometerCountDown(R.id.prayer_widget_countdown, true)
        views.setTextViewText(
          R.id.prayer_widget_today,
          "${snapshot.today} ${snapshot.recorded(now) ?: 0}/5",
        )
      }
      context.packageManager.getLaunchIntentForPackage(context.packageName)?.let { launch ->
        val open = PendingIntent.getActivity(
          context, 0, launch, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        views.setOnClickPendingIntent(R.id.prayer_widget_root, open)
      }
      manager.updateAppWidget(id, views)
    }

    /** Exact when "Alarms & reminders" is allowed, otherwise inexact. */
    @SuppressLint("ScheduleExactAlarm", "MissingPermission")
    private fun scheduleNext(context: Context) {
      val alarms = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
      val tick = PendingIntent.getBroadcast(
        context,
        0,
        Intent(context, PrayerWidgetProvider::class.java).setAction(ACTION_TICK),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
      )
      alarms.cancel(tick)
      val ids = AppWidgetManager.getInstance(context)
        .getAppWidgetIds(ComponentName(context, PrayerWidgetProvider::class.java))
      if (ids.isEmpty()) return
      val at = PrayerWidgetStore.load(context)?.nextChange(System.currentTimeMillis()) ?: return
      val exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()
      if (exact) alarms.setExactAndAllowWhileIdle(AlarmManager.RTC, at + 1000, tick)
      else alarms.setAndAllowWhileIdle(AlarmManager.RTC, at + 1000, tick)
    }
  }
}
