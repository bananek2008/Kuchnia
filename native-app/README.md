# CookForever — strona i aplikacja

## Strona internetowa

- Produkcja: https://cookforever-pl.vercel.app
- Repozytorium: https://github.com/bananek2008/Kuchnia
- Backend: Neon PostgreSQL + Better Auth
- Publiczne centrum: `/centrum`
- Aplikacja: `/aplikacja` (zakładka „Aplikacja” w publicznym centrum)

## Logo i ikona

Administrator może przejść do Panelu administratora → Ustawienia → Logo strony i ikona aplikacji. Logo strony jest przechowywane w Neon i wyświetlane przez wspólny komponent w nagłówkach, stopkach, formularzach konta i panelu. Ikona aplikacji jest pobierana przez proces budowania Androida.

Zmiana ikony uruchamiania Androida wymaga nowego APK, ponieważ launcher icon jest zasobem natywnym. Logo wewnątrz aplikacji odświeża się z API strony.

## Natywna aplikacja Android

Aplikacja w `native-app/` jest oddzielnym projektem Expo / React Native. Nie osadza strony w WebView. Ma natywne widoki, natywne formularze logowania i rejestracji, pobiera przepisy i kategorie z tych samych endpointów CookForever oraz korzysta z tego samego Better Auth.

### Pierwsze połączenie z Expo EAS

Do utworzenia podpisanego APK oraz dostarczania aktualizacji OTA potrzebne jest konto Expo EAS. W repozytorium GitHub dodaj w **Settings → Secrets and variables → Actions** dwa sekrety:

1. `EXPO_TOKEN` — token dostępu Expo z konta Expo.
2. `EAS_PROJECT_ID` — identyfikator projektu EAS utworzonego dla `cookforever-mobile`.

Następnie uruchom ręcznie workflow **GitHub → Actions → CookForever Android app → Run workflow**. Workflow:
- pobierze aktualną ikonę aplikacji z ustawień CookForever,
- zbuduje podpisany plik APK przez EAS,
- opublikuje `CookForever.apk` jako najnowsze wydanie GitHub Releases,
- opublikuje aktualizację OTA dla kompatybilnego runtime aplikacji.

Po opublikowaniu pierwszego wydania przycisk **Pobierz CookForever APK** pojawi się automatycznie w zakładce **Centrum → Aplikacja**. Kolejne wydania APK będą dostępne pod tym samym przyciskiem, a poprawki JavaScript/interfejsu będą dystrybuowane przez kanał EAS Update. Zmiany wymagające nowego kodu natywnego lub nowej ikony Androida nadal wymagają kolejnego APK.

Dokumentacja:
- Expo: https://docs.expo.dev/build-reference/apk/
- Expo Updates: https://docs.expo.dev/eas-update/introduction/
- Better Auth Expo: https://better-auth.com/docs/integrations/expo

## Rozwój lokalny strony

Wymagane zmienne:
- `DATABASE_URL`
- `BETTER_AUTH_SECRET`
- `BETTER_AUTH_URL`

`npm install` oraz `npm run dev`.


## Automated checks
The GitHub Actions workflow `Validate CookForever native app` verifies Expo configuration and creates an Android JS bundle whenever `native-app/` changes. The signed APK workflow publishes the installer and OTA updates after EAS credentials are connected.
