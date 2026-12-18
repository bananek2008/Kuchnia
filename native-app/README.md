# CookForever — aplikacja Android

## Aplikacja

CookForever jest samodzielną aplikacją React Native / Expo. Nie uruchamia strony internetowej w WebView i nie zawiera ekranu pobierania ani instalowania własnego APK.

Natywne ekrany aplikacji:
- odkrywanie i wyszukiwanie opublikowanych przepisów,
- filtrowanie i przeglądanie kategorii,
- pełne szczegóły przepisu, składniki do odhaczania, czasy i instrukcja,
- rejestracja i logowanie adresem e-mail oraz hasłem,
- konto użytkownika,
- panel administratora dostępny wyłącznie po zalogowaniu na konto administratora.

Aplikacja pobiera dane i zapisuje zmiany przez API CookForever, korzystając z tej samej bazy Neon PostgreSQL co usługa internetowa. Interfejs i nawigacja są natywne; połączenie internetowe jest wymagane do pobierania i synchronizowania danych oraz logowania.

## Strona instalacyjna

Adres https://cookforever-pl.vercel.app/ służy wyłącznie jako strona pobierania aktualnego APK. Pozostałe widoki strony nie są wystawiane jako alternatywny interfejs aplikacji. API pozostaje dostępne dla natywnej aplikacji.

## Ikona

Plik `assets/cookforever-icon.webp.base64` zawiera kwadratową grafikę dostarczoną dla CookForever. Skrypt `npm run prepare:assets` dekoduje ją, sprawdza poprawność nagłówka WebP i tworzy zasoby Androida. Ikona jest generowana bez automatycznego zmniejszania do 60–76% pola — maskę nakłada launcher telefonu.

## Backend i bezpieczeństwo

- Neon PostgreSQL przechowuje przepisy, kategorie i ustawienia marki.
- Better Auth obsługuje konta e-mail/hasło. W aplikacji natywnej używany jest adapter Expo i bezpieczne przechowywanie sesji.
- Panel administratora i jego API ponownie weryfikują po stronie serwera e-mail administratora i rolę `admin`. Ukrycie przycisku w interfejsie nie jest traktowane jako zabezpieczenie.
- API panelu nie udostępnia operacji administracyjnych niezalogowanym użytkownikom.

## Budowanie i publikacja APK

GitHub Actions → **CookForever Android app**:
1. dekoduje i sprawdza kwadratową ikonę,
2. generuje natywny projekt Expo/Android,
3. pobiera klucz podpisujący z chronionego endpointu Vercel przez GitHub OIDC,
4. buduje podpisany APK,
5. sprawdza podpis i identyfikator `pl.cookforever.mobile`,
6. publikuje plik `CookForever.apk` w GitHub Releases.

Nowe wydanie publikowane jest po dodaniu lub zmianie pliku `native-app/RELEASE_TRIGGER` na gałęzi `main`. Klucz podpisujący i hasła nie trafiają do repozytorium ani artefaktów CI.
