# Projekt

## Context

Makieta była jednym plikiem HTML z silnikiem na `<canvas>`. Aplikacja ma React i dotychczasowy, klasyczny widok.

## Goals / Non-Goals

Cel: ten sam wygląd co w makiecie, wspólny odtwarzacz, pamięć i wyszukiwanie dla obu widoków. Bez przepisywania silnika na TypeScript i bez biblioteki 3D.

## Decisions

- **Jeden canvas 2D, zwykły JavaScript** (`sky.js` z typami w `sky.d.ts`). React podaje tylko stan przez `update()`, silnik oddaje trzy zdarzenia. Alternatywa, WebGL z biblioteką, jest cięższa dla tabletu z 2 GB RAM.
- **Prawdziwe przyciski nad canvasem.** Chmurki i serduszka są przezroczystymi `<button>`, więc działa klawiatura i czytnik ekranu. Nazwy z katalogu trafiają tam przez `textContent`.
- **Panel wyszukiwania w React**, z tymi samymi sekcjami co widok klasyczny.
- **Oszczędzanie baterii.** Bez grania i bez dotykania animacja zasypia po minucie. Przy wolnym rysowaniu canvas zmniejsza rozdzielczość. Przy `prefers-reduced-motion` obraz stoi.
- **Font Anybody (OFL) w repozytorium**, żeby strona nie łączyła się z Google.

## Risks / Trade-offs

- Słabszy tablet może rysować mniej płynnie → mniejsza rozdzielczość i widok klasyczny pod ręką.
- Na telefonie mieści się 9 chmurek → pierwsze są ulubione, reszta jest w wyszukiwarce.
