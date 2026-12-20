import SwiftUI

struct OnboardingView: View {
    @EnvironmentObject private var store: MommyStore
    @State private var step = 0
    @State private var name = ""
    @State private var birthDate = Date.now
    @State private var height = ""
    @State private var weight = ""

    var body: some View {
        ZStack {
            MommyStyle.canvas.ignoresSafeArea()
            VStack(spacing: 0) {
                HStack {
                    Text("mommy").font(.system(size: 27, weight: .bold, design: .rounded)).foregroundStyle(MommyStyle.purple)
                    Spacer()
                    Text("0\(step + 1) / 02").font(.system(size: 12, weight: .semibold, design: .rounded)).foregroundStyle(MommyStyle.muted)
                }.padding(.horizontal, 26).padding(.top, 18)
                Spacer()
                ZStack {
                    Circle().fill(MommyStyle.blush).frame(width: 220, height: 220)
                    Circle().fill(MommyStyle.lilac).frame(width: 166, height: 166).offset(x: 28, y: 22)
                    Image(systemName: step == 0 ? "hands.sparkles.fill" : "ruler.fill")
                        .font(.system(size: 68, weight: .light)).foregroundStyle(MommyStyle.purple)
                }.padding(.bottom, 38)
                VStack(spacing: 12) {
                    Text(step == 0 ? "Как зовут ваше счастье?" : "Первые важные цифры")
                        .font(.system(size: 30, weight: .semibold, design: .rounded))
                        .multilineTextAlignment(.center).foregroundStyle(MommyStyle.ink)
                    Text(step == 0
                         ? "Создадим для малыша уютное пространство, где будут собираться важные моменты и маленькие победы."
                         : "Добавьте рост и вес, если хотите. Их всегда можно будет заполнить позже.")
                        .font(.system(size: 15)).lineSpacing(5).multilineTextAlignment(.center)
                        .foregroundStyle(MommyStyle.muted).padding(.horizontal, 28)
                }.padding(.bottom, 28)
                VStack(spacing: 14) {
                    if step == 0 {
                        TextField("Имя малыша", text: $name)
                            .textContentType(.givenName).padding(17)
                            .background(.white, in: RoundedRectangle(cornerRadius: 16))
                        DatePicker("Дата рождения", selection: $birthDate, in: ...Date.now, displayedComponents: .date)
                            .padding(17).background(.white, in: RoundedRectangle(cornerRadius: 16))
                    } else {
                        HStack(spacing: 12) {
                            TextField("Рост, см", text: $height).keyboardType(.decimalPad)
                            TextField("Вес, кг", text: $weight).keyboardType(.decimalPad)
                        }.padding(17).background(.white, in: RoundedRectangle(cornerRadius: 16))
                    }
                }.padding(.horizontal, 24)
                Spacer()
                Button {
                    if step == 0 {
                        guard !name.trimmingCharacters(in: .whitespaces).isEmpty else { return }
                        step = 1
                    } else {
                        store.child = ChildProfile(name: name.trimmingCharacters(in: .whitespaces), birthDate: birthDate)
                        let h = Double(height.replacingOccurrences(of: ",", with: "."))
                        let w = Double(weight.replacingOccurrences(of: ",", with: "."))
                        if h != nil || w != nil { store.addGrowth(height: h, weight: w, head: nil, note: "Начальные измерения") }
                    }
                } label: {
                    HStack { Text(step == 0 ? "Продолжить" : "Создать пространство"); Spacer(); Image(systemName: "arrow.right") }
                        .font(.system(size: 16, weight: .semibold)).foregroundStyle(.white).padding(19)
                        .background(MommyStyle.purple, in: Capsule())
                }.padding(.horizontal, 24).padding(.bottom, 18)
            }
        }
    }
}
