import ActivityKit
import SwiftUI
import WidgetKit

// Live Activity of the current prayer (NK-110): name, time left and a
// short line on the Lock Screen and in the Dynamic Island. Started, updated
// and ended by the app (modules/prayer-widget); it ends after Kıldım.

/// Same name and shape as in modules/prayer-widget: ActivityKit matches the
/// two by type name.
struct PrayerActivityAttributes: ActivityAttributes {
  public struct ContentState: Codable, Hashable {
    var title: String
    var subtitle: String
    var endsAt: Date
    var rtl: Bool
  }

  var key: String
}

/// Counts down to the end of the prayer time; stops at 0:00.
private func countdown(_ end: Date) -> Text {
  let now = Date()
  return Text(timerInterval: now...max(now, end), countsDown: true)
}

@available(iOS 16.1, *)
private struct LockScreenView: View {
  let state: PrayerActivityAttributes.ContentState

  var body: some View {
    HStack(alignment: .center, spacing: 12) {
      Image(systemName: "moon.stars.fill")
        .font(.title2)
        .foregroundColor(Color("brand"))
      VStack(alignment: .leading, spacing: 2) {
        Text(state.title)
          .font(.headline)
          .foregroundColor(Color("brand"))
        Text(state.subtitle)
          .font(.caption)
          .foregroundColor(Color("muted"))
      }
      Spacer(minLength: 8)
      countdown(state.endsAt)
        .font(.title2.monospacedDigit().weight(.semibold))
        .foregroundColor(Color("ink"))
        .multilineTextAlignment(.trailing)
        .frame(maxWidth: 110, alignment: .trailing)
    }
    .padding(16)
    .environment(\.layoutDirection, state.rtl ? .rightToLeft : .leftToRight)
  }
}

@available(iOS 16.1, *)
struct PrayerLiveActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: PrayerActivityAttributes.self) { context in
      LockScreenView(state: context.state)
        .activityBackgroundTint(Color("$widgetBackground"))
        .activitySystemActionForegroundColor(Color("brand"))
    } dynamicIsland: { context in
      DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          Text(context.state.title)
            .font(.headline)
            .foregroundColor(Color("brand"))
        }
        DynamicIslandExpandedRegion(.trailing) {
          countdown(context.state.endsAt)
            .font(.headline.monospacedDigit())
            .multilineTextAlignment(.trailing)
            .frame(maxWidth: 90, alignment: .trailing)
        }
        DynamicIslandExpandedRegion(.bottom) {
          Text(context.state.subtitle)
            .font(.caption)
            .foregroundColor(.secondary)
        }
      } compactLeading: {
        Image(systemName: "moon.stars.fill")
          .foregroundColor(Color("brand"))
      } compactTrailing: {
        countdown(context.state.endsAt)
          .monospacedDigit()
          .frame(maxWidth: 52)
      } minimal: {
        Image(systemName: "moon.stars.fill")
          .foregroundColor(Color("brand"))
      }
      .keylineTint(Color("brand"))
    }
  }
}
