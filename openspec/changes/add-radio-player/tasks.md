# Tasks

## 1. Szkielet

- [x] 1.1 Utworzyć aplikację (React, TypeScript strict, Vite, Tailwind, Vitest) z wersjami jak w `../ostrakon.pl`; `npm run typecheck`, `npm run build` i `npm test` przechodzą
- [x] 1.2 Dodać `wrangler.jsonc` tylko z `assets` i domeną `radio.katnik.pl`; `wrangler deploy --dry-run` przechodzi
- [x] 1.3 Dodać `.gitignore`, `README.md` (uruchomienie, testy, wdrożenie) i `CLAUDE.md`; polecenia z README działają na czystym klonie

## 2. Stacje i pamięć

- [x] 2.1 Dodać typ `Station` i stałą listę 7 stacji z `design.md`; test sprawdza unikalne `id` i adresy HTTPS
- [x] 2.2 Dodać skrypt `check:streams` odpytujący adresy równolegle z limitem czasu; raportuje kod i typ treści każdej stacji, a błąd kończy go kodem różnym od 0
- [x] 2.3 Dodać odczyt i zapis klucza `radio` z walidacją; testy obejmują uszkodzony JSON, zablokowany zapis i adres stacji wbudowanej brany z kodu
- [x] 2.4 Dodać klienta Radio Browser z filtrem HTTPS i formatu, usuwaniem powtórzeń, limitem czasu i przerywaniem; testy obejmują błędne pola, `http://`, HLS bez obsługi i awarię

## 3. Odtwarzacz

- [x] 3.1 Napisać `player.ts` z włączaniem, zatrzymywaniem i zmianą stacji; testy potwierdzają zerwanie strumienia po zatrzymaniu i pomijanie zdarzeń poprzedniej stacji
- [x] 3.2 Dodać ponowne łączenie; testy z fałszywymi timerami obejmują powrót sieci, wyczerpanie prób, zdarzenie `online`, zatrzymanie w trakcie prób i przerwanie przez system
- [x] 3.3 Dodać Media Session i głośność z wykrywaniem braku regulacji; testy potwierdzają metadane, akcje i ukrycie suwaka

## 4. Interfejs

- [x] 4.1 Zapisać zasady wyglądu w `DESIGN.md` i tokeny w CSS; pary kolorów tekstu i tła spełniają WCAG AA
- [x] 4.2 Zbudować listę z sekcjami „Ulubione” i „Stacje”, gwiazdką i kafelkiem inicjałów; test Playwright dodaje i usuwa ulubioną oraz sprawdza ją po przeładowaniu
- [x] 4.3 Zbudować pasek odtwarzacza ze stanami, ponowieniem i głośnością; test Playwright przechodzi przez włączenie, zatrzymanie i błąd, także z klawiatury
- [x] 4.4 Zbudować wyszukiwarkę z sekcją „Z katalogu”; testy Playwright z podstawionym katalogiem obejmują wyniki, brak wyników, awarię i spóźnioną odpowiedź
- [x] 4.5 Obejrzeć zrzuty ekranu telefonu, tabletu i desktopu; nic się nie ucina, a pasek nie zasłania ostatniej stacji

## 5. PWA

- [x] 5.1 Dodać manifest, ikony (192, 512, maskable, Apple) i service worker bez `fetch`; Chrome zgłasza aplikację jako instalowalną
- [x] 5.2 Przenieść z Ostrakonu moduł propozycji instalacji; testy obejmują Chrome, iOS, odrzucenie na 30 dni i tryb zainstalowany

## 6. Wdrożenie

- [x] 6.1 Dodać workflow GitHub Actions (typecheck, testy, build, deploy, sprawdzenie strony) i hook `pre-push` z Playwright; niezależne testy uruchamiane równolegle
- [x] 6.2 Za zgodą użytkownika utworzyć repozytorium GitHub i ustawić sekrety; `gh secret list` pokazuje oba
- [x] 6.3 Wypchnąć `main`; workflow jest zielony, a `https://radio.katnik.pl` odpowiada kodem 200

## 7. Sprawdzenie całości

- [ ] 7.1 Uruchomić `check:streams` i odsłuchać wszystkie 7 stacji w Chrome; każda gra i ma właściwą nazwę
- [ ] 7.2 Z użytkownikiem sprawdzić na tablecie z Androidem 10 i iPhonie granie przy zgaszonym ekranie, sterowanie z blokady i powrót sieci; wyniki zapisać w README
