# Widok animowany

## Why

Użytkownik chce radia, które cieszy oko, a nie tylko działa. Widok dopracowano na klikalnej makiecie (2026-12-18). Na liście brakuje też jego ulubionych stacji włoskich.

## What Changes

- Nowy widok domyślny: stacje jako chmurki nad miasteczkiem, słońce (nocą księżyc) reguluje głośność, dotknięcie chmurki włącza stację i losowy efekt.
- Dotychczasowy widok zostaje jako „klasyczny”. Przełącznik jest w obu widokach, wybór jest zapamiętany.
- Sześć nowych stacji: Radio Kiss Kiss Italia, Radio Kiss Kiss Napoli, Rai Radio 1–4.
- Ulubione oznacza serduszko zamiast gwiazdki.

## Capabilities

### New Capabilities

- `animated-view`: widok animowany i przełączanie widoków

### Modified Capabilities

- `stations`: 13 wbudowanych stacji, serduszko zamiast gwiazdki. Wymagania bazowe są w zmianie `add-radio-player`, którą trzeba zarchiwizować pierwszą.

## Impact

`src/sky.js`, `src/Sky.tsx`, `src/sky.css`, `src/fonts`, `App.tsx`, `stations.ts`, `storage.ts`. Bez nowych zależności i bez backendu.

Poza zakresem: tytuły utworów. Przeglądarka nie odczyta ich sama, potrzebny byłby mały Worker.
