# CookForever — natywna aplikacja Android

## Natywny produkt

CookForever jest samodzielną aplikacją Expo / React Native. **Nie zawiera WebView, strony internetowej, instalatora ani funkcji pobierania APK wewnątrz siebie.**

W aplikacji znajdują się:
- odkrywanie i wyszukiwanie opublikowanych przepisów,
- filtrowanie i przeglądanie kategorii,
- szczegóły przepisu, czasy, porcje, trudność, składniki do odhaczania i instrukcje,
- zdjęcia dań oraz oddzielne zdjęcia każdego etapu przygotowania,
- rejestracja i logowanie adresem e-mail i hasłem,
- ekran konta użytkownika,
- panel administratora z pulpitem, przepisami, kategoriami i ustawieniami,
- dodawanie, edycja, publikacja, ukrywanie oraz usuwanie przepisów,
- dodawanie zdjęcia głównego i zdjęć poszczególnych kroków,
- logo i ikona marki,
- 10 języków interfejsu zapamiętywanych bezpiecznie na urządzeniu.

## Backend i synchronizacja

- Neon PostgreSQL jest jedynym źródłem przepisów, kategorii, kont i ustawień.
- Better Auth obsługuje e-mail/hasło; natywny adapter zapisuje sesję w SecureStore.
- Vercel działa jako backend API, nie jako strona WWW.
- Wszystkie operacje administratora są ponownie weryfikowane po stronie serwera: wymagane jest właściwe konto i rola `admin`.
- Aplikacja wymaga internetu do logowania, pobierania danych i synchronizacji zmian.

## Ikona i nazwa

- Nazwa launchera: `CookForever`.
- Identyfikator pakietu: `pl.cookforever.mobile`.
- Kwadratowy obraz z `assets/cookforever-icon.webp.base64` jest źródłem ikony. Skrypt nie dodaje sztucznych marginesów ani nie pomniejsza grafiki do 60–76% pola.
- Android nakłada maskę launchera na kwadratowy zasób adaptive icon.

## Wydania Android

GitHub Actions → **CookForever Android app**:
1. dekoduje i sprawdza kwadratową ikonę,
2. generuje natywny projekt Expo/Android,
3. pobiera klucz podpisujący z chronionego endpointu Vercel przez GitHub OIDC,
4. buduje podpisany APK,
5. weryfikuje podpis i application ID,
6. publikuje `CookForever.apk` w GitHub Releases.

Najnowszy APK: https://github.com/bananek2008/Kuchnia/releases/latest

Klucz podpisujący i hasła nie trafiają do repozytorium ani artefaktów CI.
