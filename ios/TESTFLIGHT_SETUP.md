# Mommy — облачная сборка и TestFlight без Mac

## Выбранный способ

Используем **Codemagic** как облачный macOS/Xcode runner. Он подключается к GitHub, собирает SwiftUI-проект, получает подпись через App Store Connect API и загружает IPA в TestFlight. Локальный Mac не нужен.

## Что уже подготовлено в репозитории

- Xcode project: `ios/Mommy.xcodeproj`
- Shared scheme: `ios/Mommy.xcodeproj/xcshareddata/xcschemes/Mommy.xcscheme`
- Bundle ID: `com.hacksore.mommy`
- Автоматическая нумерация сборок через Apple Generic Versioning
- Codemagic pipeline: `codemagic.yaml`
- Отдельный GitHub Actions workflow для проверки сборки под iOS Simulator.

## Однократная настройка Apple

1. Откройте https://developer.apple.com/account/ и убедитесь, что Apple Developer Program активна.
2. В Certificates, Identifiers & Profiles → Identifiers создайте или проверьте Explicit App ID:
   - Bundle ID: `com.hacksore.mommy`
   - Capabilities пока не включайте без необходимости.
3. Откройте https://appstoreconnect.apple.com/ → Apps → + → New App:
   - Platform: iOS
   - Name: Mommy
   - Primary Language: Russian
   - Bundle ID: `com.hacksore.mommy`
   - SKU: `mommy-ios-001`
4. В App Store Connect откройте Users and Access → Integrations → App Store Connect API.
5. Создайте отдельный API key с ролью **App Manager**. Скачайте файл `.p8` сразу — Apple позволяет скачать его только один раз. Сохраните Key ID и Issuer ID.

## Настройка Codemagic

1. Откройте https://codemagic.io/ и создайте аккаунт.
2. Подключите GitHub и предоставьте Codemagic доступ к репозиторию `Hacksore-erik/Mommy`.
3. Добавьте приложение из репозитория и выберите ветку `swiftui-native`.
4. В Team settings → Team integrations → Developer Portal добавьте App Store Connect API key:
   - Reference name: `mommy_appstore`
   - Key ID: значение из App Store Connect
   - Issuer ID: значение из App Store Connect
   - Private key: загрузите скачанный файл `.p8`
5. В Team settings → codemagic.yaml settings → Code signing identities → iOS certificates создайте Apple Distribution certificate через API key `mommy_appstore`. Codemagic подготовит сертификат и provisioning profile для App Store signing.
6. Вернитесь в приложение Mommy, выберите конфигурацию из `codemagic.yaml` и нажмите **Check for configuration**.
7. Выберите workflow `mommy-ios-testflight` и запустите первую сборку.

Не отправляйте Apple ID пароль, файл `.p8`, Key ID/Issuer ID или другие секреты в чат или GitHub. Добавляйте API key только в защищённую интеграцию Codemagic.

## Установка на iPhone

1. Дождитесь успешной сборки и загрузки в App Store Connect.
2. Откройте App Store Connect → Mommy → TestFlight.
3. Дождитесь обработки билда.
4. Создайте группу Internal Testing и добавьте свой Apple ID как тестировщика (при наличии нужной роли/доступа в App Store Connect).
5. На iPhone установите TestFlight из App Store.
6. Откройте приглашение или вкладку TestFlight и установите Mommy.

## Что нужно проверить перед первым TestFlight build

- **Иконка приложения.** В текущем проекте ещё нет готового AppIcon asset. Для успешной загрузки и обработки в App Store Connect потребуется App Store icon 1024×1024 в `Assets.xcassets/AppIcon.appiconset`. Не используйте случайную иконку — добавим утверждённый знак Mommy.
- Убедитесь, что Bundle ID `com.hacksore.mommy` свободен и принадлежит вашей Apple Developer team.
- Текущий SwiftUI scaffold — прототип с локальным хранением. Supabase auth/sync ещё не подключены. Не используйте его как production-релиз с реальными семейными данными до завершения интеграции и проверки RLS.
- GitHub Actions simulator artifact не устанавливается напрямую на iPhone. Для устройства используйте подписанный IPA из TestFlight.

## Документация

- Codemagic: https://docs.codemagic.io/yaml-quick-start/building-a-native-ios-app/
- Apple Developer: https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/
