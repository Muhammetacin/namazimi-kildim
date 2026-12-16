import ExpoModulesCore
import WidgetKit
#if canImport(ActivityKit)
import ActivityKit
#endif

/// Shares the widget snapshot (NK-093) with the widget extension through the
/// App Group `group.<bundle id>` and asks WidgetKit to reload the timelines.
/// Also starts, updates and ends the Live Activity of the current prayer
/// (NK-110, iOS 16.2+).
public class PrayerWidgetModule: Module {
  public func definition() -> ModuleDefinition {
    Name("PrayerWidget")

    Function("update") { (json: String) in
      let group = "group." + (Bundle.main.bundleIdentifier ?? "")
      guard let defaults = UserDefaults(suiteName: group) else { return }
      defaults.set(json, forKey: "snapshot")
      WidgetCenter.shared.reloadAllTimelines()
    }

    Function("startActivity") { (json: String) in
      #if canImport(ActivityKit)
      if #available(iOS 16.2, *) {
        PrayerActivities.show(json: json)
      }
      #endif
    }

    Function("endActivities") {
      #if canImport(ActivityKit)
      if #available(iOS 16.2, *) {
        PrayerActivities.endAll()
      }
      #endif
    }
  }
}

#if canImport(ActivityKit)
/// Same name and shape as in the widget extension (targets/widget): ActivityKit
/// matches the two by type name.
struct PrayerActivityAttributes: ActivityAttributes {
  public struct ContentState: Codable, Hashable {
    var title: String
    var subtitle: String
    var endsAt: Date
    var rtl: Bool
  }

  var key: String
}

private struct LiveActivityPayload: Decodable {
  let key: String
  let title: String
  let subtitle: String
  let endsAt: Double
  let rtl: Bool
}

@available(iOS 16.2, *)
enum PrayerActivities {
  static func show(json: String) {
    guard ActivityAuthorizationInfo().areActivitiesEnabled,
      let data = json.data(using: .utf8),
      let payload = try? JSONDecoder().decode(LiveActivityPayload.self, from: data)
    else { return }
    let endsAt = Date(timeIntervalSince1970: payload.endsAt / 1000)
    let state = PrayerActivityAttributes.ContentState(
      title: payload.title,
      subtitle: payload.subtitle,
      endsAt: endsAt,
      rtl: payload.rtl
    )
    let content = ActivityContent(state: state, staleDate: endsAt)
    let activities = Activity<PrayerActivityAttributes>.activities
    // One activity at a time: the current prayer.
    for activity in activities where activity.attributes.key != payload.key {
      Task { await activity.end(nil, dismissalPolicy: .immediate) }
    }
    if let current = activities.first(where: { $0.attributes.key == payload.key }) {
      Task { await current.update(content) }
      return
    }
    _ = try? Activity.request(
      attributes: PrayerActivityAttributes(key: payload.key),
      content: content,
      pushType: nil
    )
  }

  static func endAll() {
    for activity in Activity<PrayerActivityAttributes>.activities {
      Task { await activity.end(nil, dismissalPolicy: .immediate) }
    }
  }
}
#endif
