import SwiftUI

enum MommyTab: String, CaseIterable {
    case home = "Главная"
    case care = "Уход"
    case development = "Развитие"
    case journal = "Журнал"
    case profile = "Профиль"

    var symbol: String {
        switch self {
        case .home: "house.fill"
        case .care: "heart.fill"
        case .development: "sparkles"
        case .journal: "book.closed.fill"
        case .profile: "person.crop.circle.fill"
        }
    }
}

struct RootView: View {
    @EnvironmentObject private var store: MommyStore
    @State private var selected: MommyTab = .home

    var body: some View {
        Group {
            if store.child == nil {
                OnboardingView()
            } else {
                TabView(selection: $selected) {
                    HomeView().tabItem { Label("Главная", systemImage: MommyTab.home.symbol) }.tag(MommyTab.home)
                    CareView().tabItem { Label("Уход", systemImage: MommyTab.care.symbol) }.tag(MommyTab.care)
                    DevelopmentView().tabItem { Label("Развитие", systemImage: MommyTab.development.symbol) }.tag(MommyTab.development)
                    JournalView().tabItem { Label("Журнал", systemImage: MommyTab.journal.symbol) }.tag(MommyTab.journal)
                    ProfileView().tabItem { Label("Профиль", systemImage: MommyTab.profile.symbol) }.tag(MommyTab.profile)
                }
                .tint(MommyStyle.purple)
            }
        }
        .background(MommyStyle.canvas.ignoresSafeArea())
    }
}
