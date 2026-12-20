import SwiftUI

struct JournalView: View {
    @EnvironmentObject private var store: MommyStore

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    SectionHeading(title: "Журнал", subtitle: "Тёплые воспоминания и важные события")
                    MommyCard {
                        Label("История вашего малыша", systemImage: "book.closed.fill")
                            .font(.system(size: 18, weight: .semibold, design: .rounded))
                        Text("Все записи об уходе, измерениях и достижениях собраны здесь.")
                            .font(.system(size: 13)).foregroundStyle(MommyStyle.muted).padding(.top, 4)
                    }
                    SectionHeading(title: "События ухода")
                    MommyCard {
                        if store.careEntries.isEmpty {
                            Text("Записи появятся здесь после добавления событий ухода.")
                                .font(.system(size: 13)).foregroundStyle(MommyStyle.muted)
                        } else {
                            ForEach(store.careEntries) { entry in
                                HStack {
                                    Label(entry.kind.rawValue, systemImage: entry.kind.symbol)
                                    Spacer()
                                    Text(entry.date.formatted(date: .abbreviated, time: .shortened))
                                        .font(.system(size: 11)).foregroundStyle(MommyStyle.muted)
                                }.font(.system(size: 13)).padding(.vertical, 5)
                            }
                        }
                    }
                    SectionHeading(title: "Достижения")
                    MommyCard {
                        if store.milestones.isEmpty {
                            Text("Сохраняйте первые улыбки и маленькие победы.")
                                .font(.system(size: 13)).foregroundStyle(MommyStyle.muted)
                        } else {
                            ForEach(store.milestones) { item in
                                Label(item.title, systemImage: "star.fill").font(.system(size: 13)).padding(.vertical, 4)
                            }
                        }
                    }
                }.padding(20)
            }.background(MommyStyle.canvas).navigationTitle("Журнал").navigationBarTitleDisplayMode(.inline)
        }
    }
}

struct ProfileView: View {
    @EnvironmentObject private var store: MommyStore
    @State private var showEdit = false
    @State private var name = ""

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 18) {
                    MommyCard {
                        HStack(spacing: 15) {
                            Image(systemName: "face.smiling.inverse").font(.system(size: 30)).foregroundStyle(MommyStyle.purple)
                                .frame(width: 64, height: 64).background(MommyStyle.lilac, in: Circle())
                            VStack(alignment: .leading, spacing: 4) {
                                Text(store.child?.name ?? "Малыш").font(.system(size: 20, weight: .semibold, design: .rounded))
                                Text(store.child?.ageDescription ?? "").font(.system(size: 12)).foregroundStyle(MommyStyle.muted)
                            }
                            Spacer()
                            Button("Изменить") { name = store.child?.name ?? ""; showEdit = true }
                                .font(.system(size: 12, weight: .semibold)).foregroundStyle(MommyStyle.purple)
                        }
                    }
                    MommyCard {
                        Label("Семья", systemImage: "person.2.fill").font(.system(size: 16, weight: .semibold))
                        Text("Совместный доступ и семейные профили будут подключены на следующем этапе.")
                            .font(.system(size: 13)).foregroundStyle(MommyStyle.muted).padding(.top, 5)
                    }
                    MommyCard {
                        Label("Настройки", systemImage: "slider.horizontal.3").font(.system(size: 16, weight: .semibold))
                        Text("Уведомления, приватность и параметры приложения.")
                            .font(.system(size: 13)).foregroundStyle(MommyStyle.muted).padding(.top, 5)
                    }
                    Text("MOMMY · версия 1.0").font(.system(size: 11)).foregroundStyle(MommyStyle.muted).padding(.top, 10)
                }.padding(20)
            }.background(MommyStyle.canvas).navigationTitle("Профиль").navigationBarTitleDisplayMode(.inline)
        }
        .sheet(isPresented: $showEdit) {
            NavigationStack {
                Form { TextField("Имя малыша", text: $name) }
                    .navigationTitle("Профиль малыша")
                    .toolbar {
                        ToolbarItem(placement: .cancellationAction) { Button("Отмена") { showEdit = false } }
                        ToolbarItem(placement: .confirmationAction) {
                            Button("Сохранить") {
                                if var profile = store.child {
                                    profile.name = name.trimmingCharacters(in: .whitespaces)
                                    store.child = profile
                                }
                                showEdit = false
                            }.disabled(name.trimmingCharacters(in: .whitespaces).isEmpty)
                        }
                    }
            }.presentationDetents([.medium])
        }
    }
}
