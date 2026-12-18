# Proposal

## Why

Rano widać od razu, czy da się dziś dojechać do pracy rowerem, bez sprawdzania osobnej prognozy.

## What Changes

- W widoku animowanym i lekkim stale widać obrazek pojazdu zamiast panelu z napisem: czerwony motocykl (w typie Ducati Monster), gdy warunki są spełnione, albo srebrny bus (w typie VW T4), gdy nie. Po dotknięciu pasek z wykresami temperatury oraz szansy i ilości opadów na dziś (4–18), ikonami pogody, z powodem odmowy i źródłem prognozy.
- Warunki na dziś: temperatura o każdej godzinie 8–17 powyżej −1°C oraz prawdopodobieństwo opadów poniżej 15% w przedziałach 8–9 i 16–17.
- Sucha droga: suma opadów z 4 godzin przed każdym przejazdem (4–8 i 12–16) poniżej 1 mm.
- Prognoza z Open-Meteo (bez klucza, bez backendu) dla Wrocławia.

Założenia do potwierdzenia: tylko Wrocław (bez pytania o lokalizację), o każdej porze (po obejrzeniu, zamiast okna 5:00–9:00), także w widoku klasycznym (po obejrzeniu).

## Capabilities

### New Capabilities

- `bike-weather`: poranna ocena pogody na dojazd rowerem.

### Modified Capabilities

## Impact

Nowy moduł `src/bike.ts`, obrazek w `src/App.tsx` (własne rysunki SVG, bez logotypów), style widoków, testy, `README.md`, `DESIGN.md`. Nowa usługa zewnętrzna `api.open-meteo.com` (licencja CC BY 4.0 wymaga podania źródła), bez nowych paczek.
