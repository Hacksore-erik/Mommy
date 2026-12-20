import SwiftUI

@main
struct MommyApp: App {
    @StateObject private var store = MommyStore()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(store)
                .preferredColorScheme(.light)
        }
    }
}
