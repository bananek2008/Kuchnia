# CookForever — strona i aplikacja

## Strona internetowa

- Produkcja: https://cookforever-pl.vercel.app
- Repozytorium: https://github.com/bananek2008/Kuchnia
- Backend: Neon PostgreSQL + Better Auth

## Natywna aplikacja Android

Aplikacja w `native-app/` jest oddzielnym projektem Expo / React Native. Nie osadza strony w WebView. Zawiera natywne widoki, natywne formularze logowania i rejestracji oraz pobiera przepisy i kategorie z tych samych endpointów CookForever.

### Automatyczne budowanie APK

Workflow **GitHub → Actions → CookForever Android app** buduje APK bez konta Expo EAS:
- przygotowuje ikonę z aktualnych ustawień CookForever,
- generuje natywny projekt Android przez Expo Prebuild,
- pobiera klucz podpisujący z chronionego endpointu Vercel, uwierzytelniając się przez GitHub OIDC,
- buduje wariant `release` na runnerze GitHub Actions,
- weryfikuje podpis i identyfikator aplikacji przed publikacją,
- publikuje plik `CookForever.apk` w GitHub Releases.

Prywatny klucz i hasła są przechowywane jako zaszyfrowane zmienne środowiskowe Vercel. Endpoint wydaje je wyłącznie określonemu workflow w repozytorium `bananek2008/Kuchnia`, uruchomionemu z gałęzi `main`. Klucz nie jest umieszczany w publicznym repozytorium ani w artefaktach GitHub Actions.

Po opublikowaniu wydania przycisk pobierania na stronie CookForever pojawia się automatycznie. Endpoint `/api/app-download` wskazuje najnowszy plik APK z GitHub Releases.

### Aktualizacje

Zmiany w kodzie natywnej aplikacji wymagają nowego APK. Każde wydanie jest podpisywane tym samym kluczem, dzięki czemu nowszą wersję można zainstalować bez odinstalowywania poprzedniej.

## Rozwój lokalny strony

Wymagane zmienne:
- `DATABASE_URL`
- `BETTER_AUTH_SECRET`
- `BETTER_AUTH_URL`

`npm install` oraz `npm run dev`.
