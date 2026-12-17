# CookForever — strona i aplikacja

## Strona internetowa

- Produkcja: https://cookforever-pl.vercel.app
- Repozytorium: https://github.com/bananek2008/Kuchnia
- Backend: Neon PostgreSQL + Better Auth

## Natywna aplikacja Android

Aplikacja w `native-app/` jest oddzielnym projektem Expo / React Native. Nie osadza strony w WebView. Zawiera natywne widoki, natywne formularze logowania i rejestracji oraz pobiera przepisy i kategorie z tych samych endpointów CookForever.

### Automatyczne budowanie APK

Workflow **GitHub → Actions → CookForever Android app** buduje APK bez konta Expo EAS:
- przygotowuje zasoby i ikonę z aktualnych ustawień CookForever,
- generuje natywny projekt Android przez Expo Prebuild,
- buduje wariant `release` lokalnie na runnerze GitHub Actions,
- weryfikuje podpis APK przed publikacją,
- publikuje plik `CookForever.apk` w GitHub Releases.

Klucz podpisujący jest przechowywany jako prywatny artefakt GitHub Actions z ograniczonym dostępem do repozytorium. Kolejne kompilacje pobierają ten sam klucz, dzięki czemu można instalować aktualizacje bez odinstalowywania poprzedniej wersji. Workflow odświeża prywatny artefakt i wykonuje kontrolną kompilację cyklicznie, aby zachować ciągłość klucza.

Po opublikowaniu wydania przycisk pobierania na stronie CookForever pojawia się automatycznie. Endpoint `/api/app-download` wskazuje najnowszy plik APK z GitHub Releases.

### Aktualizacje

Zmiany w kodzie natywnej aplikacji wymagają nowego APK. Po opublikowaniu nowego wydania aplikacja wykrywa nowszy numer wersji i umożliwia pobranie aktualizacji z tego samego źródła.

## Rozwój lokalny strony

Wymagane zmienne:
- `DATABASE_URL`
- `BETTER_AUTH_SECRET`
- `BETTER_AUTH_URL`

`npm install` oraz `npm run dev`.
