# CookForever — strona i aplikacja

## Strona internetowa

- Produkcja: https://cookforever-pl.vercel.app
- Repozytorium: https://github.com/bananek2008/Kuchnia
- Backend: Neon PostgreSQL + Better Auth

## Natywna aplikacja Android

Aplikacja Android otwiera pełną, responsywną stronę CookForever we wbudowanym komponencie WebView. To celowe: publiczne centrum, szczegóły przepisów, logowanie, rejestracja i panel administratora korzystają z dokładnie tych samych komponentów HTML/CSS, tras, API i sesji co wersja internetowa. Nie ma osobnej, uproszczonej kopii interfejsu do utrzymywania.

- Strona startowa aplikacji: `https://cookforever-pl.vercel.app/`
- Centrum nawigacji: `/centrum`
- Logowanie: `/logowanie`
- Rejestracja: `/rejestracja`
- Panel administratora: `/admin`

Sesja Better Auth jest utrzymywana przez pamięć cookies i pamięć DOM WebView. Dostęp do panelu administratora nadal jest sprawdzany po stronie serwera — sam widok WebView nie nadaje uprawnień.

Linki zewnętrzne otwierają się w przeglądarce systemowej. Pobieranie APK również przekazywane jest do przeglądarki Androida, aby system mógł zapisać instalator i uruchomić instalację. Przycisk Wstecz telefonu porusza się po historii nawigacji strony.

## Ikona Androida

Skrypt `npm run prepare:assets` pobiera aktualną ikonę z ustawień CookForever. Przygotowuje osobną warstwę foreground dla adaptive icon Androida z 60-procentowym rozmiarem i przezroczystym marginesem, a tło dobiera z koloru narożników obrazu (gdy jest jednolite). Dzięki temu launcher nie przycina głównego znaku i nie przybliża go do krawędzi.

## Budowanie i publikacja APK

GitHub Actions → **CookForever Android app** buduje podpisany instalator:
1. generuje natywny projekt Expo/Android,
2. pobiera klucz podpisujący z chronionego endpointu Vercel przez GitHub OIDC,
3. buduje wersję release,
4. sprawdza podpis i identyfikator `pl.cookforever.mobile`,
5. publikuje `CookForever.apk` w GitHub Releases.

Prywatny klucz i hasła są przechowywane jako zaszyfrowane zmienne Vercel i nigdy nie trafiają do publicznego repozytorium ani artefaktów CI. Kolejne wydania są podpisywane tym samym kluczem, więc Android może zainstalować aktualizację nad poprzednią wersją bez odinstalowywania.

Zmiany wyglądu i funkcji strony są od razu widoczne w aplikacji WebView po odświeżeniu. Nowy APK jest potrzebny dla zmian natywnych, takich jak ikona, uprawnienia lub wersja WebView.

