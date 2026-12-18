# CookForever — aplikacja Android

CookForever jest rozwijana jako **samodzielna aplikacja Android**, a nie strona internetowa opakowana w WebView. Repozytorium zawiera natywny projekt Expo / React Native w `native-app/` oraz prywatny dla interfejsu użytkownika backend API.

## Aplikacja Android

- Nazwa aplikacji: **CookForever**
- Android application ID: `pl.cookforever.mobile`
- Natywny interfejs React Native; bez WebView, stron WWW ani instalatora wewnątrz aplikacji.
- Przeglądanie, wyszukiwanie i filtrowanie przepisów.
- Kategorie, szczegóły potraw, składniki do odhaczania, zdjęcia przepisów i zdjęcia etapów.
- Rejestracja i logowanie e-mail/hasło, bezpośrednio w aplikacji.
- Panel administratora: tworzenie, edycja, publikacja, ukrywanie i usuwanie przepisów; zdjęcia główne i zdjęcia etapów; zarządzanie kategoriami; ustawienia logo i ikony.
- 10 języków interfejsu, z zapamiętywaniem wyboru na urządzeniu.

## Dane i backend

- **Neon PostgreSQL** pozostaje jedynym źródłem danych. Dotychczasowe przepisy, kategorie, konta i ustawienia nie są kopiowane do nowej bazy.
- **Better Auth** obsługuje konta e-mail/hasło i natywne przechowywanie sesji.
- **Vercel** uruchamia wyłącznie endpointy API i zabezpieczony endpoint udostępniający materiał do podpisywania APK. Publiczne widoki strony i instalator zostały usunięte.
- Panel administratora jest dostępny wyłącznie dla konta administratora potwierdzonego po stronie serwera.

Żądania do API są używane przez aplikację natywną. Do logowania, pobierania danych i synchronizacji potrzebne jest połączenie z internetem.

## Pobieranie APK

Każde ukończone wydanie jest publikowane jako `CookForever.apk` w GitHub Releases:

https://github.com/bananek2008/Kuchnia/releases/latest

Workflow **CookForever Android app**:
1. przygotowuje kwadratową ikonę CookForever,
2. generuje natywny projekt Android,
3. pobiera materiał do podpisania przez GitHub OIDC z zabezpieczonego endpointu Vercel,
4. buduje podpisany APK,
5. weryfikuje podpis i identyfikator pakietu,
6. publikuje APK w GitHub Releases.

Klucz podpisujący i hasła nie są przechowywane w repozytorium ani publikowane w artefaktach.

## Struktura

- `native-app/` — natywna aplikacja Android.
- `app/api/` — backend API dla aplikacji i mechanizm wydawania podpisanego APK.
- `lib/db.ts` — połączenie z Neon i schemat bazy.
- `lib/auth.ts` — Better Auth.

Publiczna strona WWW nie jest częścią tego projektu.
