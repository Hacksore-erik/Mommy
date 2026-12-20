import Foundation
import SwiftUI

@MainActor
final class MommyStore: ObservableObject {
    @Published var child: ChildProfile? {
        didSet { persist(child, key: "mommy.child") }
    }
    @Published var careEntries: [CareEntry] {
        didSet { persist(careEntries, key: "mommy.care") }
    }
    @Published var growthEntries: [GrowthEntry] {
        didSet { persist(growthEntries, key: "mommy.growth") }
    }
    @Published var milestones: [Milestone] {
        didSet { persist(milestones, key: "mommy.milestones") }
    }

    init() {
        child = Self.restore(ChildProfile.self, key: "mommy.child")
        careEntries = Self.restore([CareEntry].self, key: "mommy.care") ?? []
        growthEntries = Self.restore([GrowthEntry].self, key: "mommy.growth") ?? []
        milestones = Self.restore([Milestone].self, key: "mommy.milestones") ?? []
    }

    func addCare(_ kind: CareKind, note: String = "") {
        careEntries.insert(CareEntry(kind: kind, note: note), at: 0)
    }

    func addGrowth(height: Double?, weight: Double?, head: Double?, note: String) {
        growthEntries.insert(GrowthEntry(height: height, weight: weight, head: head, note: note), at: 0)
    }

    func addMilestone(_ title: String) {
        guard !title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return }
        milestones.insert(Milestone(title: title), at: 0)
    }

    private func persist<T: Encodable>(_ value: T?, key: String) {
        guard let value else { UserDefaults.standard.removeObject(forKey: key); return }
        if let data = try? JSONEncoder().encode(value) {
            UserDefaults.standard.set(data, forKey: key)
        }
    }

    private static func restore<T: Decodable>(_ type: T.Type, key: String) -> T? {
        guard let data = UserDefaults.standard.data(forKey: key) else { return nil }
        return try? JSONDecoder().decode(type, from: data)
    }
}
