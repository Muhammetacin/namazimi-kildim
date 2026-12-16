package expo.modules.prayerwidget

import android.content.Context
import org.json.JSONObject

/** The snapshot written by the app; parsed on every widget update. */
data class WidgetSnapshot(
  val app: String,
  val next: String,
  val today: String,
  val open: String,
  val prayers: List<Prayer>,
  val days: List<Day>,
) {
  data class Prayer(val name: String, val at: Long, val time: String)
  data class Day(val start: Long, val end: Long, val recorded: Int)

  fun nextPrayer(now: Long): Prayer? = prayers.firstOrNull { it.at > now }

  fun recorded(now: Long): Int? = days.firstOrNull { it.start <= now && now < it.end }?.recorded

  /** The next moment the widget must change: a prayer start or midnight. */
  fun nextChange(now: Long): Long? =
    (prayers.map { it.at } + days.map { it.start } + days.map { it.end })
      .filter { it > now }
      .minOrNull()
}

object PrayerWidgetStore {
  private const val PREFS = "prayer_widget"
  private const val KEY = "snapshot"

  fun save(context: Context, json: String) {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, json).apply()
  }

  fun load(context: Context): WidgetSnapshot? {
    val text = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null)
      ?: return null
    return try {
      val root = JSONObject(text)
      val labels = root.getJSONObject("labels")
      val prayers = root.getJSONArray("prayers")
      val days = root.getJSONArray("days")
      WidgetSnapshot(
        app = labels.getString("app"),
        next = labels.getString("next"),
        today = labels.getString("today"),
        open = labels.getString("open"),
        prayers = (0 until prayers.length()).map { i ->
          val p = prayers.getJSONObject(i)
          WidgetSnapshot.Prayer(p.getString("name"), p.getLong("at"), p.getString("time"))
        },
        days = (0 until days.length()).map { i ->
          val d = days.getJSONObject(i)
          WidgetSnapshot.Day(d.getLong("start"), d.getLong("end"), d.getInt("recorded"))
        },
      )
    } catch (error: Exception) {
      null
    }
  }
}
