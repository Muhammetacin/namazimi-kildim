package expo.modules.prayerwidget

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Receives the widget snapshot from the app (NK-093) and refreshes the widgets. */
class PrayerWidgetModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("PrayerWidget")

    Function("update") { json: String ->
      val context = appContext.reactContext ?: return@Function
      PrayerWidgetStore.save(context, json)
      PrayerWidgetProvider.updateAll(context)
    }
  }
}
