# Mommy — облачная сборка и TestFlight без Mac

## Что уже подготовлено в репозитории

- Xcode project: `ios/Mommy.xcodeproj`
- Shared Xcode scheme: `Mommy`
- GitHub Actions workflow для проверки компиляции под iOS Simulator:
  `.github/workflows/ios-cloud-build.yml`

Для установки на физический iPhone используем **Xcode Cloud**. Он выполняет архивирование и подпись приложения на инфраструктуре Apple; сертификаты и private keys не нужно хранить в GitHub.

## Однократная настройка в Apple

1. Откройте https://developer.apple.com/account/ и убедитесь, что активна подписка Apple Developer Program.
2. В Certificates, Identifiers & Profiles → Identifiers создайте или проверьте Explicit App ID:
   - Bundle ID: `com.hacksore.mommy`
   - Capabilities пока не включать без необходимости.
3. Откройте https://appstoreconnect.apple.com/ → Apps → + → New App:
   - Platform: iOS
   - Name: Mommy
   - Primary Language: Russian
   - Bundle ID: `com.hacksore.mommy`
   - SKU: `mommy-ios-001` (внутренний уникальный идентификатор)
4. Откройте карточку приложения → Xcode Cloud → Get Started.
5. Подключите GitHub, разрешите доступ к репозиторию `Hacksore-erik/Mommy`.
6. Выберите branch `swiftui-native` и shared scheme `Mommy`.
7. Создайте workflow для Archive / TestFlight. На первом этапе выберите запуск вручную или при push в `swiftui-native`.
8. В Signing выберите Automatically manage signing. Убедитесь, что Team — ваша активная Apple Developer team.
9. Сохраните workflow и запустите первый build.

## TestFlight

1. После успешного archive откройте App Store Connect → Mommy → TestFlight.
2. Дождитесь обработки билда.
3. В Internal Testing создайте группу и добавьте Apple ID тестировщика (для первого теста можно добавить себя, если аккаунт имеет доступ к App Store Connect).
4. Добавьте обработанный build в группу.
5. На iPhone установите приложение TestFlight из App Store, войдите под тем же Apple ID и примите приглашение.
6. Нажмите Install у Mommy.

## Что важно до первой загрузки

- App Store Connect может отклонить архив, пока у приложения нет корректной иконки App Store 1024×1024. Её нужно добавить в `Assets.xcassets/AppIcon.appiconset` до первой раздачи через TestFlight.
- Убедитесь, что Bundle ID `com.hacksore.mommy` ещё не занят чужим приложением и доступен в вашей Apple Developer team.
- Текущий SwiftUI scaffold — прототип локального хранения. Supabase auth/sync ещё не подключены. Не используйте его как production-релиз с реальными семейными данными до завершения интеграции и проверки RLS.
- GitHub Actions simulator artifact не устанавливается напрямую на iPhone. Для устройства используйте только подписанный Xcode Cloud build через TestFlight.

## Приватность секретов

Не присылайте в чат пароль Apple ID, recovery key, сертификаты, private keys или App Store Connect API key. Для выбранного Xcode Cloud пути эти данные вводятся только в интерфейсе Apple.
