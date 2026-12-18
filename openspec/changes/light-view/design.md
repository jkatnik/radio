# Projekt

## Context

Silnik widoku animowanego rysuje cały canvas w każdej klatce, gdy radio gra. Na słabym sprzęcie zmniejsza tylko rozdzielczość. Powód zmiany: `proposal.md`.

## Goals / Non-Goals

Cel: widok graficzny, w którym między dotknięciami przeglądarka nic nie rysuje.

Poza celem: przyspieszanie silnika `sky.js`.

## Decisions

- **Ten sam kod co widok klasyczny, inny arkusz.** Wyszukiwarka, wiersze i odtwarzacz są wspólne, a `src/light.css` zmienia je pod klasą `.light`. Osobny komponent powielałby całą logikę.
- **Zwykły HTML i CSS, bez canvasa.** Niebo to gradient, wzgórza jeden mały SVG, chmurka to tło i dwa kółka. Bez filtrów, rozmyć i cieni. Alternatywa, zamrożenie obecnego miasteczka, zostawia gęsty obraz i ciężki start.
- **Jeden przełącznik w `App`**, poza widokami. Ten sam element stoi zawsze w tym samym miejscu i nie gubi fokusu. Pokazuje ikonę następnego widoku.
- **Ruch tylko po dotknięciu**: krótka zmiana skali, bez niej przy `prefers-reduced-motion`.

## Risks / Trade-offs

- Zmiana klas w widoku klasycznym może zepsuć lekki → testy obejmują oba.
- Zużycie procesora na tablecie nie było zmierzone → test pilnuje braku animacji, a pomiar na urządzeniu jest osobnym zadaniem.
