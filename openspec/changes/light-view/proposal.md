# Widok lekki

## Why

Na starym tablecie (2 GB RAM) animacja zjada za dużo procesora: gdy radio gra, obraz jest rysowany od nowa w każdej klatce. Widok klasyczny jest lekki, ale to zwykła lista. Potrzebny jest widok graficzny, który nic nie kosztuje, gdy nikt go nie dotyka.

## What Changes

- Trzeci widok „lekki”: nieruchome niebo i wzgórza, stacje jako chmurki w siatce, głośność jako słońce na suwaku.
- Jeden przełącznik w prawym górnym rogu we wszystkich widokach, w kółko: animowany → lekki → klasyczny. Znika przycisk z napisem w widoku klasycznym, a lupa w animowanym przesuwa się w lewo.
- Adres `?skin=light` wymusza widok lekki.

Widok animowany pozostaje domyślny.

## Capabilities

### New Capabilities

- `light-view`: graficzny widok bez stałej animacji

### Modified Capabilities

- `animated-view`: wybór spośród trzech widoków i nowa wartość `skin`. Wymagania bazowe są w zmianie `animated-view`, którą trzeba zarchiwizować pierwszą (po `add-radio-player`).

## Impact

`src/App.tsx`, `src/Sky.tsx`, `src/sky.css`, `src/storage.ts`, nowy `src/light.css`, testy, `README.md`, `DESIGN.md`. Bez nowych zależności.

Poza zakresem: wersja nocna i losowe efekty w widoku lekkim, automatyczny wybór widoku, zmiany w silniku animacji.
