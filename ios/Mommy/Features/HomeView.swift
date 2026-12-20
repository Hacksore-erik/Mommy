import SwiftUI

struct HomeView: View {
    @EnvironmentObject private var store: MommyStore
    @State private var showQuickAdd = false

    private var todayEntries: [CareEntry] {
        store.careEntries.filter { Calendar.current.isDateInToday($0.date) }
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 24) {
                    HStack(alignment: .center) {
                        VStack(alignment: .leading, spacing: 5) {
                            Text(Date.now.formatted(.dateTime.weekday(.wide).day().month(.wide)).capitalized)
                                .font(.system(size: 12, weight: .medium)).foregroundStyle(MommyStyle.muted)
                            Text("Добрый день, мама").font(.system(size: 28, weight: .semibold, design: .rounded)).foregroundStyle(MommyStyle.ink)
                        }
                        Spacer()
                        Image(systemName: "sun.max.fill").font(.system(size: 25)).foregroundStyle(Color.orange.opacity(0.75))
                            .frame(width: 52, height: 52).background(MommyStyle.blush, in: Circle())
                    }
                    hero
                    SectionHeading(title: "Маленькие моменты", subtitle: "Забота складывается из простых вещей")
                    LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 12) {
                        ForEach(CareKind.allCases) { kind in
                            Button { store.addCare(kind) } label: {
                                VStack(alignment: .leading, spacing: 13) {
                                    Image(systemName: kind.symbol).font(.system(size: 19, weight: .medium))
                                        .frame(width: 42, height: 42).background(.white.opacity(0.75), in: RoundedRectangle(cornerRadius: 14))
                                    Text(kind.rawValue).font(.system(size: 15, weight: .semibold, design: .rounded))
                                    Text("Добавить запись").font(.system(size: 11)).foregroundStyle(MommyStyle.muted)
                                }.foregroundStyle(MommyStyle.ink).frame(maxWidth: .infinity, alignment: .leading)
                                    .padding(16).background(MommyStyle.tint(kind.tint), in: RoundedRectangle(cornerRadius: 21))
                            }.buttonStyle(.plain)
                        }
                    }
                    SectionHeading(title: "Сегодня", subtitle: todayEntries.isEmpty ? "Здесь появятся события вашего дня" : "\(todayEntries.count) записей сегодня")
                    MommyCard {
                        if todayEntries.isEmpty {
                            Label("Пока тихо и спокойно", systemImage: "leaf")
                                .font(.system(size: 14, weight: .medium)).foregroundStyle(MommyStyle.muted)
                        } else {
                            ForEach(todayEntries.prefix(5)) { entry in
                                HStack(spacing: 12) {
                                    Image(systemName: entry.kind.symbol).foregroundStyle(MommyStyle.purple)
                                        .frame(width: 36, height: 36).background(MommyStyle.lilac, in: Circle())
                                    Text(entry.kind.rawValue).font(.system(size: 14, weight: .medium))
                                    Spacer()
                                    Text(entry.date.formatted(date: .omitted, time: .shortened)).font(.system(size: 12)).foregroundStyle(MommyStyle.muted)
                                }.padding(.vertical, 5)
                            }
                        }
                    }
                    SectionHeading(title: "Растём вместе", subtitle: "Развитие без спешки и сравнений")
                    MommyCard {
                        HStack {
                            VStack(alignment: .leading, spacing: 6) {
                                Text("Каждый день — открытие").font(.system(size: 17, weight: .semibold, design: .rounded))
                                Text("Сохраняйте первые успехи малыша").font(.system(size: 12)).foregroundStyle(MommyStyle.muted)
                            }
                            Spacer()
                            Image(systemName: "sparkles").font(.system(size: 29)).foregroundStyle(MommyStyle.purple)
                        }
                    }
                }.padding(.horizontal, 20).padding(.top, 18).padding(.bottom, 30)
            }
            .background(MommyStyle.canvas)
            .toolbar(.hidden, for: .navigationBar)
        }
    }

    private var hero: some View {
        VStack(alignment: .leading, spacing: 13) {
            Text("ВАША ИСТОРИЯ РАСТЁТ").font(.system(size: 10, weight: .bold)).tracking(1.5).foregroundStyle(MommyStyle.purple)
            Text(store.child.map { "Привет, \($0.name)!" } ?? "Рядом с вами в каждом мгновении")
                .font(.system(size: 25, weight: .semibold, design: .rounded)).foregroundStyle(MommyStyle.ink)
            Text(store.child.map { $0.ageDescription } ?? "Всё о малыше — от первых дней до больших открытий.")
                .font(.system(size: 13)).foregroundStyle(MommyStyle.muted)
            HStack {
                Label("Ваш семейный дневник", systemImage: "heart.fill")
                    .font(.system(size: 11, weight: .semibold)).foregroundStyle(MommyStyle.purple)
                Spacer()
                Image(systemName: "sun.horizon.fill").font(.system(size: 35)).foregroundStyle(MommyStyle.purple.opacity(0.75))
            }.padding(.top, 8)
        }.padding(22).frame(maxWidth: .infinity, alignment: .leading)
            .background(LinearGradient(colors: [MommyStyle.lilac, MommyStyle.blush], startPoint: .topLeading, endPoint: .bottomTrailing),
                        in: RoundedRectangle(cornerRadius: 27, style: .continuous))
    }
}
