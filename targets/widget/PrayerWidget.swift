import SwiftUI
import WidgetKit

// Next prayer, countdown and today's n/5 (NK-093). The app writes a JSON
// snapshot to the App Group (modules/prayer-widget); this extension only
// reads it, so it needs no prayer-time calculation of its own.

struct Snapshot: Decodable {
  struct Labels: Decodable {
    let app: String
    let next: String
    let today: String
    let open: String
  }
  struct Prayer: Decodable {
    let id: String
    let name: String
    let at: Double
    let time: String
  }
  struct Day: Decodable {
    let start: Double
    let end: Double
    let recorded: Int
  }
  let v: Int
  let rtl: Bool
  let labels: Labels
  let prayers: [Prayer]
  let days: [Day]
}

enum SnapshotStore {
  /// The App Group of the app: the widget's bundle id without ".widget".
  static var groupId: String {
    var id = Bundle.main.bundleIdentifier ?? ""
    if id.hasSuffix(".widget") { id.removeLast(".widget".count) }
    return "group." + id
  }

  static func load() -> Snapshot? {
    guard let defaults = UserDefaults(suiteName: groupId),
      let text = defaults.string(forKey: "snapshot"),
      let data = text.data(using: .utf8)
    else { return nil }
    return try? JSONDecoder().decode(Snapshot.self, from: data)
  }
}

struct PrayerEntry: TimelineEntry {
  let date: Date
  let snapshot: Snapshot?

  var next: Snapshot.Prayer? {
    let now = date.timeIntervalSince1970 * 1000
    return snapshot?.prayers.first { $0.at > now }
  }

  var nextDate: Date? {
    next.map { Date(timeIntervalSince1970: $0.at / 1000) }
  }

  /// Today's recorded prayers; nil when the snapshot does not cover today.
  var recorded: Int? {
    let now = date.timeIntervalSince1970 * 1000
    return snapshot?.days.first { $0.start <= now && now < $0.end }?.recorded
  }
}

struct Provider: TimelineProvider {
  func placeholder(in context: Context) -> PrayerEntry {
    PrayerEntry(date: Date(), snapshot: nil)
  }

  func getSnapshot(in context: Context, completion: @escaping (PrayerEntry) -> Void) {
    completion(PrayerEntry(date: Date(), snapshot: SnapshotStore.load()))
  }

  /// One entry now and one at every prayer start and midnight ahead; the
  /// countdown itself runs in `Text(_:style: .timer)`.
  func getTimeline(in context: Context, completion: @escaping (Timeline<PrayerEntry>) -> Void) {
    let now = Date()
    let snapshot = SnapshotStore.load()
    var moments = [now]
    for prayer in snapshot?.prayers ?? [] {
      let moment = Date(timeIntervalSince1970: prayer.at / 1000)
      if moment > now { moments.append(moment) }
    }
    for day in snapshot?.days ?? [] {
      let moment = Date(timeIntervalSince1970: day.start / 1000)
      if moment > now { moments.append(moment) }
    }
    let entries = moments.sorted().map { PrayerEntry(date: $0, snapshot: snapshot) }
    completion(Timeline(entries: entries, policy: .atEnd))
  }
}

struct PrayerWidgetView: View {
  @Environment(\.widgetFamily) private var family
  let entry: PrayerEntry

  var body: some View {
    content
      .environment(\.layoutDirection, entry.snapshot?.rtl == true ? .rightToLeft : .leftToRight)
      .widgetBackground()
  }

  private var count: String {
    "\(entry.recorded ?? 0)/5"
  }

  @ViewBuilder private var content: some View {
    if let snapshot = entry.snapshot, let next = entry.next, let nextDate = entry.nextDate {
      switch family {
      case .accessoryInline:
        Text("\(next.name) \(next.time)")
      case .accessoryRectangular:
        VStack(alignment: .leading, spacing: 1) {
          Text("\(next.name) \(next.time)").font(.headline).widgetAccentable()
          Text(nextDate, style: .timer).font(.body.monospacedDigit())
          Text("\(snapshot.labels.today) \(count)").font(.caption)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
      default:
        VStack(alignment: .leading, spacing: 2) {
          Text(snapshot.labels.next).font(.caption).foregroundColor(Color("muted"))
          Text(next.name).font(.title3.bold()).foregroundColor(Color("brand"))
            .lineLimit(1).minimumScaleFactor(0.7)
          Text(next.time).font(.title2.weight(.semibold)).foregroundColor(Color("ink"))
          Text(nextDate, style: .timer).font(.footnote.monospacedDigit())
            .foregroundColor(Color("muted"))
          Spacer(minLength: 0)
          Text("\(snapshot.labels.today) \(count)").font(.footnote.weight(.semibold))
            .foregroundColor(Color("brand"))
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
      }
    } else {
      // No data yet (the app was never opened) or the snapshot is too old.
      VStack(alignment: .leading, spacing: 4) {
        Text(entry.snapshot?.labels.app ?? "Namazımı Kıldım!").font(.headline)
          .foregroundColor(Color("brand"))
        Text(entry.snapshot?.labels.open ?? "").font(.caption).foregroundColor(Color("muted"))
      }
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
  }
}

extension View {
  /// iOS 17 requires the container background; earlier versions use padding.
  @ViewBuilder func widgetBackground() -> some View {
    if #available(iOSApplicationExtension 17.0, *) {
      containerBackground(for: .widget) { Color("$widgetBackground") }
    } else {
      padding().background(Color("$widgetBackground"))
    }
  }
}

struct NextPrayerWidget: Widget {
  let kind = "NextPrayer"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: Provider()) { entry in
      PrayerWidgetView(entry: entry)
    }
    .configurationDisplayName("Namazımı Kıldım!")
    .description("Sonraki vakit, kalan süre ve bugün kılınanlar.")
    .supportedFamilies([.systemSmall, .accessoryRectangular, .accessoryInline])
  }
}

@main
struct PrayerWidgetBundle: WidgetBundle {
  var body: some Widget {
    NextPrayerWidget()
    PrayerLiveActivity()
  }
}
