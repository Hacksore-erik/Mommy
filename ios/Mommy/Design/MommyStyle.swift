import SwiftUI

enum MommyStyle {
    static let ink = Color(red: 0.20, green: 0.17, blue: 0.23)
    static let muted = Color(red: 0.55, green: 0.51, blue: 0.57)
    static let purple = Color(red: 0.53, green: 0.40, blue: 0.64)
    static let lilac = Color(red: 0.95, green: 0.92, blue: 0.97)
    static let blush = Color(red: 0.99, green: 0.93, blue: 0.91)
    static let canvas = Color(red: 0.99, green: 0.98, blue: 0.97)
    static let line = Color(red: 0.93, green: 0.90, blue: 0.92)

    static func tint(_ name: String) -> Color {
        switch name {
        case "peach": Color(red: 0.99, green: 0.93, blue: 0.87)
        case "mint": Color(red: 0.90, green: 0.95, blue: 0.91)
        case "blue": Color(red: 0.90, green: 0.94, blue: 0.97)
        case "rose": Color(red: 0.98, green: 0.91, blue: 0.93)
        default: lilac
        }
    }
}

struct MommyCard<Content: View>: View {
    @ViewBuilder var content: Content
    var body: some View {
        content
            .padding(18)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(.white, in: RoundedRectangle(cornerRadius: 24, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 24, style: .continuous).stroke(MommyStyle.line.opacity(0.7), lineWidth: 1))
    }
}

struct SectionHeading: View {
    let title: String
    var subtitle: String? = nil
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title).font(.system(size: 21, weight: .semibold, design: .rounded)).foregroundStyle(MommyStyle.ink)
            if let subtitle { Text(subtitle).font(.system(size: 13)).foregroundStyle(MommyStyle.muted) }
        }
    }
}
