# Design

## Context

Aplikacja nie ma backendu; jedyne zapytania to strumienie i Radio Browser. Widok lekki nie może mieć stałej animacji. Testy działają offline.

## Goals / Non-Goals

**Goals:** jeden element wspólny dla obu widoków graficznych.

**Non-Goals:** prognoza tygodniowa, wybór miasta, ustawianie progów i godzin, wiatr, powiadomienia.

## Decisions

- **Open-Meteo** zamiast Google (brak API do tej pogody) i usług z kluczem (klucz w publicznym kodzie). Jedno zapytanie: `hourly=temperature_2m,precipitation_probability,precipitation,weather_code,is_day`, `timezone=Europe/Warsaw`, `forecast_days=2`.
- **Przesunięcie godzin opadów:** Open-Meteo podaje prawdopodobieństwo za godzinę poprzedzającą, więc przedział 8–9 to wartość z 9:00, a 16–17 z 17:00. Tak samo suma mm: okno 4–8 to wartości z 5:00–8:00, okno 12–16 z 13:00–16:00.
- **Logika w `src/bike.ts`:** czysta funkcja oceny i sprawdzenie okna czasowego, testowane bez sieci. Odpowiedź usługi jest sprawdzana przed użyciem.
- **Odświeżanie:** pobranie przy wejściu w okno, potem co 30 minut; sprawdzanie zegara co minutę i przy powrocie do aplikacji.
- **Wygląd:** płaski rysunek SVG pojazdu (przycisk bez tła) w widoku animowanym na okrągłej tarczy w prawym dolnym rogu, z jazdą przez minutę (CSS), w lekkim na mniejszej tarczy nad odtwarzaczem po prawej, nieruchomo; po dotknięciu chmura z krajobrazem dnia i przełącznikiem Dziś/Jutro (zamiast ramki z wykresem, decyzja użytkownika po obejrzeniu): powód, wykres temperatury (żółty) i opadów (szansa w % jako niebieskie schodki, mm na godzinę jako słupki na tym samym wykresie, z własną skalą, liczbą przy niezerowych i legendą pod wykresem) jako zwykłe SVG bez biblioteki, pory przejazdu na szarym tle, „Open-Meteo”. Bez zakładek i prognozy tygodniowej. Nad wykresem rząd ikon z `weather_code` (kody WMO zebrane w sześć własnych rysunków SVG; `is_day` zamienia słońce na księżyc). Na wąskim ekranie ikony i liczby co 2 godziny (makieta `mockup.svg`).
- **Adres `?bike`** pokazuje pojazd o dowolnej porze, do oglądania i testów na tablecie.

## Risks / Trade-offs

- Suchość drogi to przybliżenie (4 h, 1 mm): nie uwzględnia śniegu, gołoledzi przy dodatniej temperaturze ani tempa schnięcia → progi to stałe w `src/bike.ts`, do skorygowania po kilku przejazdach.
- Prognoza się myli, a próg 15% jest ostry → powód i procent po dotknięciu.
- Open-Meteo widzi adres IP → zapytanie nie niesie nic poza współrzędnymi miasta.
- Darmowe tylko do użytku niekomercyjnego → radio jest prywatne.
