import Foundation

struct ChildProfile: Codable, Equatable {
    var name: String
    var birthDate: Date
    var sex: String = "not_specified"

    var ageDescription: String {
        let parts = Calendar.current.dateComponents([.year, .month, .day], from: birthDate, to: .now)
        let years = parts.year ?? 0
        let months = parts.month ?? 0
        if years > 0 { return months > 0 ? "\(years) г. \(months) мес." : "\(years) г." }
        if months > 0 { return "\(months) мес." }
        return "первые дни"
    }
}

enum CareKind: String, CaseIterable, Identifiable, Codable {
    case feeding = "Кормление"
    case sleep = "Сон"
    case diaper = "Подгузник"
    case bath = "Купание"
    case temperature = "Температура"
    case medicine = "Лекарства"

    var id: String { rawValue }
    var symbol: String {
        switch self {
        case .feeding: "drop.fill"
        case .sleep: "moon.zzz.fill"
        case .diaper: "sparkles"
        case .bath: "water.waves"
        case .temperature: "thermometer.medium"
        case .medicine: "cross.case.fill"
        }
    }
    var tint: String {
        switch self {
        case .feeding: "peach"
        case .sleep: "lilac"
        case .diaper: "mint"
        case .bath: "blue"
        case .temperature, .medicine: "rose"
        }
    }
}

struct CareEntry: Identifiable, Codable {
    var id = UUID()
    var kind: CareKind
    var date = Date()
    var note: String = ""
}

struct GrowthEntry: Identifiable, Codable {
    var id = UUID()
    var date = Date()
    var height: Double?
    var weight: Double?
    var head: Double?
    var note: String = ""
}

struct Milestone: Identifiable, Codable {
    var id = UUID()
    var title: String
    var date = Date()
}
