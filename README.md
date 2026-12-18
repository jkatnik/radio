# Radio

Proste radio internetowe (PWA): stacje jako chmurki nad animowanym miasteczkiem albo zwykła lista, wyszukiwarka w katalogu [Radio Browser](https://www.radio-browser.info), ulubione w `localStorage`. Bez konta i bez backendu. Docelowy adres: `https://radio.katnik.pl`.

## Uruchomienie

Wymagany Node.js 24 lub nowszy.

```bash
npm ci
npx playwright install chromium webkit   # przeglądarki do testów, raz
git config core.hooksPath .githooks      # testy przed każdym pushem, raz
npm run dev                              # http://localhost:5175
```

## Sprawdzanie

```bash
npm run typecheck
npm test                # logika: odtwarzacz, pamięć, katalog
npm run test:e2e        # przeglądarki (Pixel 7, iPhone 14), offline
npm run check:streams   # prawdziwe adresy stacji, wymaga sieci
```

## Szukanie

Pole szuka po nazwie i gatunku (tagu) wśród polskich stacji. Nazwa języka (np. „włoski”, „english”) pokazuje stacje w tym języku z całego świata. „usa”, „brytyjskie”, „hiszpańskie”, „włoskie” pokazują stacje z kraju, także z gatunkiem („usa jazz”).

## Zmiana stacji

Wbudowane stacje są w `src/stations.ts`. Adres musi być po HTTPS. `id` zostaje bez zmian: po nim ulubione dostają poprawiony adres. Po zmianie uruchom `npm run check:streams`.

## Widok animowany

Widok można wymusić adresem: `?skin=clouds` (animowany), `?skin=light` (lekki) albo `?skin=classic`. Zapamiętany wybór się przez to nie zmienia.

Widok lekki to ten sam kod co klasyczny, tylko inny wygląd (`src/light.css`), bez canvasa i bez stałej animacji; na starym tablecie zużywa najmniej procesora. Jeden przycisk w prawym górnym rogu przełącza widoki w kółko.

Silnik animowanego jest w `src/sky.js` (jeden canvas), reszta w `src/Sky.tsx`. Do oglądania można wymusić porę dnia albo efekt końcówką adresu: `#noc`, `#dzien`, `#deszcz`, `#snieg`, `#grad`, `#tecza`, `#pioruny`, `#pegazy`, `#kaczki`, `#ufo`. Krój pisma Anybody ma licencję OFL (`src/fonts/OFL.txt`).

## Rower czy bus

W widoku animowanym i lekkim od poniedziałku do piątku, od 5:00 do 9:00, widać czerwony motocykl (można jechać) albo srebrny bus (nie). Dotknięcie otwiera prognozę. Dane: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0, darmowe do użytku niekomercyjnego), Wrocław. Progi są w `src/bike.ts`. `?bike` w adresie pokazuje pojazd o każdej porze.

## Wdrożenie

Push do `main` wdraża aplikację na Cloudflare Workers (same pliki statyczne) przez GitHub Actions. Repozytorium potrzebuje sekretów `CLOUDFLARE_API_TOKEN` i `CLOUDFLARE_ACCOUNT_ID`. Ręcznie: `npm run build && npm run deploy`. Wycofanie: `npx wrangler rollback`.
