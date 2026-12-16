import ExpoModulesCore
import WidgetKit

/// Shares the widget snapshot (NK-093) with the widget extension through the
/// App Group `group.<bundle id>` and asks WidgetKit to reload the timelines.
public class PrayerWidgetModule: Module {
  public func definition() -> ModuleDefinition {
    Name("PrayerWidget")

    Function("update") { (json: String) in
      let group = "group." + (Bundle.main.bundleIdentifier ?? "")
      guard let defaults = UserDefaults(suiteName: group) else { return }
      defaults.set(json, forKey: "snapshot")
      WidgetCenter.shared.reloadAllTimelines()
    }
  }
}
