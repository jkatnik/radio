# Wygląd

Aplikacja ma trzy widoki o wspólnej logice: animowany (domyślny), lekki i klasyczny. Przełącza je w kółko jeden okrągły przycisk w prawym górnym rogu, zawsze w tym samym miejscu, z ikoną następnego widoku.

# Pojazd na rower

Cały czas widać czerwony motocykl albo srebrny bus, bez podpisu (decyzja użytkownika 2026-12-18). W widoku animowanym jedzie na okrągłej tarczy w prawym dolnym rogu (koła, droga, obłoczki spalin) i po minucie staje; w lekkim stoi nieruchomo na mniejszej tarczy w prawym dolnym rogu, nad odtwarzaczem. W klasycznym w tym miejscu jest zwykły przycisk „Pogoda na moto” albo „Pogoda na auto” (decyzja użytkownika). Prognoza jest tam kartą jak reszta panelu: sam wykres w tokenach z `src/styles.css`, bez krajobrazu, drogi i pojazdów. Dotknięcie pokazuje prognozę na środku ekranu, bez ramki, na miękkiej mgiełce, z przełącznikiem „Dziś / Jutro”; w widoku animowanym chmurki się rozbiegają. Napisów jak najmniej: powód odmowy, nazwy poziomów opadów, źródło. Dzień to krajobraz: ikony pogody na niebie, temperatura jako wzgórza, pod nimi droga z pojazdem w porach przejazdu, niżej słupki opadów na skali z nazwami (mżawka, deszcz, ulewa) z mm i szansa opadów w %. Liczby co druga godzina, słupki zawsze. W widoku animowanym prognoza ma krój Anybody, a nocą jest granatowy. Przy „mniej ruchu” nic się nie animuje. Style w `src/bike.css`.

# Widok animowany

Krajobraz z lotu ptaka z miasteczkiem 3D na dole (decyzje użytkownika z makiety, 2026-12-18). Style są w `src/sky.css`, wszystkie pod `.sky`.

- Stacje to białe chmurki, każda o innym kształcie. Ulubione są żółte i mają czerwone serduszko. Z grającej chmurki unoszą się nutki. Wybrana jest większa i stoi na środku.
- Głośność to słońce, nocą księżyc. Porusza się tylko w poziomie, pokazuje procent i przesuwa cienie. Bez osobnego suwaka na ekranie.
- Napisy są płaskie, krojem Anybody, granatowe z jasną obwódką. Bez podpowiedzi w rodzaju „Dotknij chmurki”.
- Dotknięcie chmurki daje losowy, zabawny efekt na kilka sekund.
- Wyszukiwarka nie ma ramki ani tła. Chmurki uciekają przed nią na lewy brzeg jak wystraszone owce, na tyle wolno, żeby dało się to obejrzeć.
- Przy `prefers-reduced-motion` obraz stoi. Gdy radio milczy, animacja zasypia po minucie.

# Widok lekki

Ten sam układ co klasyczny, ale jako krajobraz (decyzja użytkownika 2026-12-18, na stary tablet). Style są w `src/light.css`, wszystkie pod `.light`.

- Niebo to gradient, wzgórza jeden mały obraz pod odtwarzaczem. Bez canvasa, filtrów, rozmyć i cieni.
- Stacje to chmurki w siatce, ulubione pierwsze, żółte z czerwonym serduszkiem. Grająca jest niebieska, większa i ma nieruchome słupki. Napisy krojem Anybody, granatowe.
- Głośność to słońce na zwykłym suwaku. Odtwarzacz stoi na trawie.
- Nic nie rusza się samo, także podczas grania. Ruchem jest tylko krótkie ściśnięcie chmurki po dotknięciu, wyłączone przy `prefers-reduced-motion`.
- Bez wersji nocnej.

# Widok klasyczny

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

- Na górze biały pasek z logo, wyszukiwarką i przełącznikiem widoku, pod nim karty z nagłówkiem i wierszami.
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
