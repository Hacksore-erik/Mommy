import SwiftUI

struct CareView: View {
    @EnvironmentObject private var store: MommyStore
    @State private var selectedKind: CareKind?
    @State private var note = ""

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 22) {
                    SectionHeading(title: "Уход", subtitle: "Все ежедневные заботы — в одном месте")
                    LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 12) {
                        ForEach(CareKind.allCases) { kind in
                            Button { selectedKind = kind } label: {
                                VStack(alignment: .leading, spacing: 14) {
                                    Image(systemName: kind.symbol).font(.system(size: 22))
                                    Text(kind.rawValue).font(.system(size: 15, weight: .semibold, design: .rounded))
                                }.foregroundStyle(MommyStyle.ink).frame(maxWidth: .infinity, minHeight: 105, alignment: .leading)
                                    .padding(17).background(MommyStyle.tint(kind.tint), in: RoundedRectangle(cornerRadius: 22))
                            }.buttonStyle(.plain)
                        }
                    }
                    SectionHeading(title: "История", subtitle: "Последние записи")
                    MommyCard {
                        if store.careEntries.isEmpty {
                            ContentUnavailableView("Записей пока нет", systemImage: "heart.text.square", description: Text("Добавьте первое событие ухода."))
                        } else {
                            ForEach(store.careEntries) { entry in
                                HStack(spacing: 12) {
                                    Image(systemName: entry.kind.symbol).frame(width: 38, height: 38)
                                        .background(MommyStyle.tint(entry.kind.tint), in: Circle())
                                    VStack(alignment: .leading, spacing: 3) {
                                        Text(entry.kind.rawValue).font(.system(size: 14, weight: .semibold))
                                        Text(entry.date.formatted(date: .abbreviated, time: .shortened)).font(.system(size: 11)).foregroundStyle(MommyStyle.muted)
                                    }
                                    Spacer()
                                    if !entry.note.isEmpty { Text(entry.note).font(.system(size: 11)).foregroundStyle(MommyStyle.muted).lineLimit(1) }
                                }.padding(.vertical, 6)
                            }
                        }
                    }
                }.padding(20)
            }.background(MommyStyle.canvas)
                .navigationTitle("Уход").navigationBarTitleDisplayMode(.inline)
        }
        .sheet(item: $selectedKind) { kind in
            NavigationStack {
                Form {
                    Section("Событие") { Label(kind.rawValue, systemImage: kind.symbol) }
                    Section("Заметка") { TextField("Например, 120 мл или спокойный сон", text: $note, axis: .vertical) }
                }
                .navigationTitle("Новая запись")
                .toolbar {
                    ToolbarItem(placement: .cancellationAction) { Button("Отмена") { selectedKind = nil; note = "" } }
                    ToolbarItem(placement: .confirmationAction) {
                        Button("Сохранить") {
                            store.addCare(kind, note: note)
                            selectedKind = nil; note = ""
                        }
                    }
                }
            }.presentationDetents([.medium, .large])
        }
    }
}
