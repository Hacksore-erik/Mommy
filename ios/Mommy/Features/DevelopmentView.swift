import SwiftUI
import Charts

struct DevelopmentView: View {
    @EnvironmentObject private var store: MommyStore
    @State private var showMeasurement = false
    @State private var showMilestone = false
    @State private var height = ""
    @State private var weight = ""
    @State private var head = ""
    @State private var note = ""
    @State private var milestoneTitle = ""

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 22) {
                    SectionHeading(title: "Развитие", subtitle: "Замечайте, как много нового каждый день")
                    summaryCard
                    SectionHeading(title: "Измерения", subtitle: "Динамика роста и веса малыша")
                    MommyCard {
                        if store.growthEntries.isEmpty {
                            ContentUnavailableView("Пока нет измерений", systemImage: "chart.xyaxis.line", description: Text("Добавьте первые данные, чтобы начать историю роста."))
                        } else {
                            Chart(store.growthEntries.reversed()) { entry in
                                if let value = entry.weight {
                                    LineMark(x: .value("Дата", entry.date), y: .value("Вес", value))
                                        .foregroundStyle(MommyStyle.purple).interpolationMethod(.catmullRom)
                                    PointMark(x: .value("Дата", entry.date), y: .value("Вес", value))
                                        .foregroundStyle(MommyStyle.purple)
                                }
                            }.frame(height: 170)
                            if let latest = store.growthEntries.first {
                                HStack {
                                    metric("Рост", value: latest.height, unit: "см")
                                    Spacer()
                                    metric("Вес", value: latest.weight, unit: "кг")
                                    Spacer()
                                    metric("Голова", value: latest.head, unit: "см")
                                }.padding(.top, 8)
                            }
                        }
                    }
                    HStack {
                        SectionHeading(title: "Маленькие победы", subtitle: "Каждое достижение важно")
                        Spacer()
                        Button { showMilestone = true } label: { Image(systemName: "plus").font(.system(size: 14, weight: .bold)).foregroundStyle(.white).frame(width: 38, height: 38).background(MommyStyle.purple, in: Circle()) }
                    }
                    MommyCard {
                        if store.milestones.isEmpty {
                            Text("Здесь будут первые улыбки, открытия и новые умения.")
                                .font(.system(size: 13)).foregroundStyle(MommyStyle.muted)
                        } else {
                            ForEach(store.milestones) { item in
                                Label {
                                    VStack(alignment: .leading, spacing: 3) {
                                        Text(item.title).font(.system(size: 14, weight: .semibold))
                                        Text(item.date.formatted(date: .abbreviated, time: .omitted)).font(.system(size: 11)).foregroundStyle(MommyStyle.muted)
                                    }
                                } icon: { Image(systemName: "sparkles").foregroundStyle(MommyStyle.purple) }
                                .padding(.vertical, 5)
                            }
                        }
                    }
                    Button { showMeasurement = true } label: {
                        Label("Добавить измерения", systemImage: "plus")
                            .font(.system(size: 15, weight: .semibold)).foregroundStyle(.white)
                            .frame(maxWidth: .infinity).padding(17).background(MommyStyle.purple, in: Capsule())
                    }
                }.padding(20)
            }.background(MommyStyle.canvas).navigationTitle("Развитие").navigationBarTitleDisplayMode(.inline)
        }
        .sheet(isPresented: $showMeasurement) {
            NavigationStack {
                Form {
                    Section("Новые измерения") {
                        TextField("Рост, см", text: $height).keyboardType(.decimalPad)
                        TextField("Вес, кг", text: $weight).keyboardType(.decimalPad)
                        TextField("Окружность головы, см", text: $head).keyboardType(.decimalPad)
                    }
                    Section("Заметка") { TextField("Необязательно", text: $note) }
                }.navigationTitle("Измерения")
                    .toolbar {
                        ToolbarItem(placement: .cancellationAction) { Button("Отмена") { showMeasurement = false } }
                        ToolbarItem(placement: .confirmationAction) {
                            Button("Сохранить") {
                                store.addGrowth(height: number(height), weight: number(weight), head: number(head), note: note)
                                height = ""; weight = ""; head = ""; note = ""; showMeasurement = false
                            }.disabled(number(height) == nil && number(weight) == nil && number(head) == nil)
                        }
                    }
            }.presentationDetents([.medium, .large])
        }
        .sheet(isPresented: $showMilestone) {
            NavigationStack {
                Form { TextField("Например, первая улыбка", text: $milestoneTitle) }
                    .navigationTitle("Новое достижение")
                    .toolbar {
                        ToolbarItem(placement: .cancellationAction) { Button("Отмена") { showMilestone = false } }
                        ToolbarItem(placement: .confirmationAction) { Button("Сохранить") { store.addMilestone(milestoneTitle); milestoneTitle = ""; showMilestone = false }.disabled(milestoneTitle.trimmingCharacters(in: .whitespaces).isEmpty) }
                    }
            }.presentationDetents([.medium])
        }
    }

    private var summaryCard: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(store.child?.name ?? "Малыш").font(.system(size: 25, weight: .semibold, design: .rounded))
            Text(store.child?.ageDescription ?? "Первые открытия").font(.system(size: 13)).foregroundStyle(MommyStyle.muted)
            HStack(spacing: 7) {
                Image(systemName: "heart.fill")
                Text("Растём в своём темпе")
            }.font(.system(size: 11, weight: .semibold)).foregroundStyle(MommyStyle.purple).padding(.top, 8)
        }.padding(22).frame(maxWidth: .infinity, alignment: .leading)
            .background(LinearGradient(colors: [MommyStyle.lilac, MommyStyle.blush], startPoint: .topLeading, endPoint: .bottomTrailing), in: RoundedRectangle(cornerRadius: 24))
    }

    private func metric(_ title: String, value: Double?, unit: String) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title).font(.system(size: 11)).foregroundStyle(MommyStyle.muted)
            Text(value.map { "\($0.formatted()) \(unit)" } ?? "—").font(.system(size: 15, weight: .semibold, design: .rounded))
        }
    }

    private func number(_ value: String) -> Double? {
        Double(value.replacingOccurrences(of: ",", with: "."))
    }
}
