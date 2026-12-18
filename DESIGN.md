# Wygląd

Jasny, nowoczesny dashboard, wzorowany na innym panelu (decyzja użytkownika 2026-12-18). Najważniejsza jest lista stacji i jeden duży przycisk.

## Kolory

Tylko tokeny z `src/styles.css`, domyślna paleta Tailwind jest usunięta. Jeden motyw, jasny. Kolor znaczy stan, nie dekorację.

| Token | Rola |
|---|---|
| `surface`, `surface-raised`, `surface-hover` | szare tło strony; białe karty i paski; wiersz pod kursorem |
| `ink`, `ink-muted` | tekst; podpisy i nieaktywne ikony |
| `line`, `neutral-soft` | cienkie ramki; kafelek z inicjałami i szara pigułka |
| `accent`, `accent-hover`, `accent-soft` | jedyny akcent, indygo: wybrana stacja, ulubione, główny przycisk, focus |
| `ok`, `ok-soft` | tylko pigułka „Na żywo” |
| `danger`, `danger-soft` | tylko pigułka błędu odtwarzania |

Tekst na swoim tle ma kontrast co najmniej 4,5:1 (zmierzone 2026-12-18, najniższy 4,57:1). Dlatego szary tekst jest ciut ciemniejszy niż we wzorze.

## Układ

- Na górze biały pasek z logo i wyszukiwarką, pod nim karty z nagłówkiem i wierszami.
- Karta: biała, ramka 1 px, promień 12 px, delikatny cień. Przyciski i pola: promień 8 px.
- Font systemowy (Inter, jeśli jest), 14 px. Pole wyszukiwania na telefonie ma 16 px, żeby iPhone nie przybliżał strony.
- Telefon i tablet: jedna kolumna. Od 1024 px karty stoją obok siebie, całość ma najwyżej 64 rem.
- Bez lewego paska nawigacji: radio ma jeden ekran, więc nie ma czego nawigować.
- Pasek odtwarzacza jest zawsze na dole i nie zasłania ostatniej stacji.
- Cele dotykowe mają co najmniej 44 px.
- Nazwa stacji się zawija, nie jest ucinana na liście.

## Elementy

- Stan odtwarzania to pigułka pod nazwą stacji.
- Stacja bez logo ma kafelek z inicjałami. Logo są tylko z katalogu.
- Przycisk z samą ikoną ma `aria-label`. Stan ulubionej podaje `aria-pressed`.
- Ruch ma tylko wskaźnik grającej stacji i znika przy `prefers-reduced-motion`.
- Komunikaty są krótkie i stoją przy miejscu, którego dotyczą. Bez okien i powiadomień.
