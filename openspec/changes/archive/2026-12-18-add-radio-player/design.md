# Design

## Context

Repozytorium jest puste. Wzorem jest `../ostrakon.pl` (panel): React, TypeScript strict, Vite, Tailwind, Cloudflare Workers, wdrożenie przez GitHub Actions. Motywacja i zakres: `proposal.md`.

Sprawdzone 2026-12-18 przez `check:streams` i w Chrome:

| Stacja | Adres | Format |
|---|---|---|
| TOK FM | `https://radiostream.pl/tuba10-1.mp3` | MP3 |
| Radio 357 | `https://stream.radio357.pl/` | MP3 |
| Radio Nowy Świat | `https://stream.nowyswiat.online/mp3` | MP3 |
| RMF FM | `https://rs6-krk2.rmfstream.pl/rmf_fm` | MP3 |
| Radio ZET | `https://zt.cdn.eurozet.pl/zet-old.mp3` | MP3 |
| Radio Eska (Warszawa) | `https://waw.ic.smcdn.pl/2380-1.mp3` | MP3 |
| Antyradio | `https://an.cdn.eurozet.pl/ant-web.mp3` | MP3 |

Ogólnopolskie programy Polskiego Radia znaleziono po HTTPS tylko jako HLS, dlatego nie ma ich na stałej liście.

## Goals / Non-Goals

**Goals:** brak backendu, mało kodu i zależności, płynne działanie na tablecie z Androidem 10 i 2 GB RAM.

**Non-Goals:** proxy strumieni, własna baza stacji, analityka.

## Decisions

### Jedna aplikacja, same pliki statyczne
Aplikacja w katalogu głównym, bez workspaces. `wrangler.jsonc` ma tylko `assets` i domenę, bez `main`. Monorepo i Worker z Ostrakonu nie miałyby tu nic do roboty. Worker dojdzie, gdyby potrzebne były tytuły utworów lub proxy.

### Natywny `<audio>`, bez `crossorigin` i bez hls.js
Jeden element audio na całą aplikację. Bez `crossorigin`, bo nie analizujemy dźwięku, a część CDN-ów zwraca niepasujące nagłówki CORS. HLS tylko tam, gdzie `canPlayType` zgłasza obsługę. hls.js odrzucony: dodatkowa zależność dla kilku stacji.

### Odtwarzacz jako mały moduł poza Reactem
`player.ts` trzyma stan `stopped | connecting | playing | error` i zamiar użytkownika (czy ma grać). React subskrybuje go przez `useSyncExternalStore`.

- Zatrzymanie: `pause()`, usunięcie `src`, `load()`. To zrywa połączenie. Włączenie zawsze ustawia `src` od nowa, więc dźwięk jest na żywo.
- `error`, `ended` oraz `waiting`/`stalled` bez postępu `currentTime` przez 10 s oznaczają zerwanie. Próby po 1, 2, 5, 10 i 15 s, potem `error`. Zdarzenie `online` zaczyna próby od nowa, jeśli użytkownik nie zatrzymał stacji.
- Pauza ze sterowania multimediami zostawia `src` we wstrzymanym elemencie, bo bez źródła system usuwa kartę odtwarzacza. Wstrzymany strumień może się dalej pobierać (Chrome na komputerze: ok. 1 MB na minutę przy 128 kb/s, zmierzone), więc po 15 minutach pauzy aplikacja go zrywa i karta znika. Wznowienie ustawia `src` od nowa, więc dźwięk jest na żywo.
- `pause`, którego nie wywołał moduł, oznacza przerwanie przez system: kasuje zamiar grania i działa jak ta pauza.
- `NotAllowedError` z `play()` daje stan `stopped`, bez prób.
- Każde włączenie ma numer. Zdarzenia i timery starszych prób są pomijane.

### Katalog prosto z przeglądarki
`GET https://de1.api.radio-browser.info/json/stations/search` z `name`, `countrycode=PL`, `is_https=true`, `hidebroken=true`, `order=clickcount`, `reverse=true`, `limit=30`. CORS to `*`. Opóźnienie 300 ms, `AbortController`, limit 8 s. Host jest jedną stałą, bo lista serwerów katalogu zawiera dziś tylko `de1`.

Odpowiedź jest niezaufana: moduł sprawdza typy pól, przyjmuje tylko `url_resolved` i logo z `https:` i odrzuca resztę. Powtórzenia usuwa po adresie strumienia.

### Jeden klucz w `localStorage`
Klucz `radio`: `{ favourites: Station[], last: Station | null, volume: number }`, gdzie `Station` to `{ id, name, url, logo? }`. Ulubione z katalogu są zapisane w całości. Dla stacji wbudowanych adres zawsze bierze się z kodu (po `id`), żeby poprawiony adres dotarł też do ulubionych. Odczyt waliduje dane, błąd daje wartości domyślne. Propozycja instalacji ma osobny klucz z datą odrzucenia.

### Wygląd
Tokeny semantyczne w Tailwind `@theme`, jak w Ostrakonie, ale tylko z jasnym motywem (`color-scheme: light`) i wyglądem jasnego dashboardu: szare tło, białe karty, indygo jako jedyny akcent (decyzja użytkownika 2026-12-18, zasady w `DESIGN.md`). Czcionka systemowa. Cele dotykowe min. 44 px, kontrast WCAG AA, `prefers-reduced-motion`. Brak logo lub błąd jego wczytania: kafelek z inicjałami. Mobile first, na szerokim ekranie karty stoją obok siebie.

### Service worker bez cache
Jak w panelu Ostrakonu: tylko `install` i `activate`, bez `fetch`. Nie przechwytuje strumieni i nie zasłania wdrożeń. Radio bez sieci i tak nie gra.

### Testy
Vitest dla `player.ts` (fałszywe audio i timery), parsera katalogu i pamięci. Playwright (Pixel 7 i iPhone 14) z podstawionym katalogiem i dźwiękiem, więc testy działają offline. Osobny skrypt `check:streams` sprawdza równolegle prawdziwe adresy. Jest uruchamiany ręcznie, żeby awaria nadawcy nie blokowała wdrożenia.

## Risks / Trade-offs

- [Nadawca zmienia adres] → komunikat z ponowieniem, `check:streams`, poprawka w jednym pliku.
- [Adres RMF FM wskazuje konkretny serwer] → ogólnego po HTTPS nie znaleziono. Gdy przestanie działać, wykryje to `check:streams`.
- [iOS lub Android usypia dźwięk w tle] → test ręczny na iPhonie i tablecie. Aplikacja nie obejdzie ograniczeń systemu.
- [Jedyny serwer katalogu pada] → stała lista i ulubione działają dalej.
- [Logo z obcych serwerów ujawnia IP] → `referrerpolicy="no-referrer"`, wczytywanie leniwe.

## Migration Plan

Pierwsze wdrożenie: repozytorium GitHub, sekrety `CLOUDFLARE_API_TOKEN` i `CLOUDFLARE_ACCOUNT_ID`, push do `main`. Domenę i certyfikat tworzy Cloudflare (Custom Domain). Wycofanie: `wrangler rollback` albo revert i push.
