# Radio

Proste radio internetowe (PWA): lista stacji, wyszukiwarka w katalogu [Radio Browser](https://www.radio-browser.info), ulubione w `localStorage`. Bez konta i bez backendu. Docelowy adres: `https://radio.katnik.pl`.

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

## Zmiana stacji

Wbudowane stacje są w `src/stations.ts`. Adres musi być po HTTPS. `id` zostaje bez zmian: po nim ulubione dostają poprawiony adres. Po zmianie uruchom `npm run check:streams`.

## Wdrożenie

Push do `main` wdraża aplikację na Cloudflare Workers (same pliki statyczne) przez GitHub Actions. Repozytorium potrzebuje sekretów `CLOUDFLARE_API_TOKEN` i `CLOUDFLARE_ACCOUNT_ID`. Ręcznie: `npm run build && npm run deploy`. Wycofanie: `npx wrangler rollback`.
