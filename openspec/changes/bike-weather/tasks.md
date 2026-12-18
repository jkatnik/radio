# Tasks

## 1. Logika

- [x] 1.1 `src/bike.ts`: pobranie, ocena i okno czasowe; `src/bike.test.ts` obejmuje scenariusze ze specyfikacji , mapowanie kodów pogody na ikony i błędną odpowiedź (`npm test`)

## 2. Widoki

- [x] 2.1 Obrazek pojazdu (motocykl / bus) z paskiem prognozy w widoku animowanym i lekkim, parametr `?bike`; test e2e z podstawioną prognozą i zegarem: rano widać, po południu i w klasycznym nie, dotknięcie otwiera i zamyka pasek (`npm run test:e2e`)
- [x] 2.2 `README.md` (usługa, `?bike`) i `DESIGN.md` (obrazek pojazdu); źródło „Open-Meteo” na pasku prognozy

## 3. Sprawdzenie

- [x] 3.1 `npm run typecheck`, `npm test`, `npm run test:e2e` przechodzą; oba widoki obejrzane w szerokości telefonu i tabletu z `?bike`
