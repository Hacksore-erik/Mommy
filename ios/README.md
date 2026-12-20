# Mommy for iOS — SwiftUI foundation

Native iPhone and iPad implementation, separate from the existing React/Vite web app.

## Current foundation
- SwiftUI application entry point and MVVM-style observable store
- Russian onboarding (welcome/profile, then optional initial measurements)
- Home dashboard with quick care actions and daily activity
- Care log: feeding, sleep, diaper, bath, temperature and medicines
- Development: growth measurements, weight chart and milestones
- Journal and child profile screens
- Local persistence using Codable + UserDefaults for the first prototype

## Planned production architecture
- Presentation: SwiftUI Views, reusable design components
- State: feature ViewModels / observable stores
- Domain: child, care, growth, milestone models and use cases
- Data: repository protocols, local cache, remote API clients
- Backend: preserve the existing Mommy Supabase project initially; evaluate migration separately before changing infrastructure
- Authentication: adapt the existing Supabase auth flow; no credentials or service keys in the app bundle

## Next implementation stages
1. Add an Xcode project and asset catalog, then build on iOS Simulator.
2. Extract feature ViewModels and repository protocols.
3. Port the existing Supabase schema and auth behavior with RLS-safe API calls.
4. Add family sharing, photo memories, age-based articles and push notifications.
5. Test iPhone and iPad layouts, VoiceOver, Dynamic Type and offline synchronization.

Deployment target: iOS 17.0+
Language: Russian
