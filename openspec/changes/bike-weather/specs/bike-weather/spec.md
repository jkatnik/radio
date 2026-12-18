# Spec Delta

## Purpose

Podpowiada w widokach graficznych, czy dzisiejsza pogoda we Wrocławiu pozwala dojechać do pracy rowerem.

## ADDED Requirements

### Requirement: Ocena pogody na rower
Ocena SHALL być „tak” (czerwony motocykl; inaczej srebrny bus) tylko wtedy, gdy dziś temperatura o każdej pełnej godzinie od 8 do 17 jest wyższa niż −1°C, a prawdopodobieństwo opadów w przedziałach 8–9 i 16–17 jest niższe niż 15%, a droga jest sucha. Obrazek MUST mieć opis słowny dla czytników ekranu, ale bez widocznego podpisu, a dotknięcie MUST otwierać i zamykać pasek prognozy.

#### Scenario: Dobra pogoda
- **WHEN** najniższa temperatura to −0,5°C, a opady w obu przedziałach mają 10%
- **THEN** widać czerwony motocykl

#### Scenario: Mróz
- **WHEN** o którejś godzinie od 8 do 17 jest −1°C
- **THEN** widać srebrny bus, a na pasku prognozy temperaturę

#### Scenario: Deszcz po południu
- **WHEN** prawdopodobieństwo opadów w przedziale 16–17 wynosi 15%
- **THEN** widać srebrny bus, a na pasku prognozy przedział i procent

### Requirement: Pasek prognozy
Po dotknięciu pojazdu aplikacja SHALL pokazać dzisiejszą, a po wybraniu „Jutro” jutrzejszą temperaturę, szansę opadów i ich ilość w mm (na jednym obrazku; ilość jako słupki na skali mżawka, deszcz, ulewa, bez zbędnych napisów) godzina po godzinie od 4 do 18, z wartościami liczbowymi co drugą godzinę, ikoną pogody (słońce lub księżyc, częściowe zachmurzenie, chmury, deszcz, śnieg) i wyróżnionymi porami przejazdu, a także powód odmowy i źródło prognozy.

#### Scenario: Otwarcie i zamknięcie
- **WHEN** użytkownik dotyka pojazdu, a potem dotyka go drugi raz
- **THEN** pasek z temperaturą i szansą opadów pojawia się, a potem znika, bez przerywania grania

#### Scenario: Jutro
- **WHEN** użytkownik wybiera „Jutro”
- **THEN** widzi ocenę i prognozę na jutro, a pojazd na tarczy nadal dotyczy dziś

#### Scenario: Ikony pogody
- **WHEN** o 10:00 prognozowany jest deszcz, a o 14:00 bezchmurne niebo
- **THEN** przy 10 widać ikonę deszczu, a przy 14 ikonę słońca, obie z opisem słownym

### Requirement: Sucha droga
Droga SHALL być uznana za suchą, gdy suma opadów w 4 godzinach przed przejazdem, czyli 4–8 i 12–16, jest w każdym z tych okien mniejsza niż 1 mm.

#### Scenario: Ulewa nad ranem
- **WHEN** między 4 a 8 spadły łącznie 3 mm, a na czas przejazdów opadów nie ma
- **THEN** widać srebrny bus, a na pasku prognozy napis o mokrej drodze

#### Scenario: Lekka mżawka
- **WHEN** w oknie 12–16 spadło łącznie 0,4 mm
- **THEN** ten warunek nie blokuje motocykla

### Requirement: Kiedy widać ocenę
Ocena na dziś SHALL być widoczna w widoku animowanym i lekkim o każdej porze i każdego dnia. W widoku klasycznym MUST NOT być widoczna ani pobierana prognoza. Aplikacja otwarta przez noc pokazuje ocenę na nowy dzień bez przeładowania.

#### Scenario: Wieczór w weekend
- **WHEN** w sobotę o 22:00 otwarty jest widok lekki
- **THEN** widać obrazek pojazdu

#### Scenario: Widok klasyczny
- **WHEN** użytkownik przełącza na widok klasyczny
- **THEN** pojazdu nie ma

### Requirement: Tarcza i ruch
W widoku animowanym pojazd SHALL stać na okrągłej tarczy w prawym dolnym rogu i jechać przez minutę. Prognoza SHALL pojawiać się z animacją na środku ekranu, bez ramki, a w widoku animowanym chmurki MUST w tym czasie ustąpić ze środka. W widoku lekkim pojazd SHALL stać na tarczy w prawym dolnym rogu nad odtwarzaczem i MUST być nieruchomy, a przy ustawieniu systemu „mniej ruchu” nic nie może się animować.

#### Scenario: Mniej ruchu
- **WHEN** system prosi o mniej ruchu
- **THEN** pojazd stoi, a pasek pojawia się i znika od razu

### Requirement: Brak prognozy
Gdy prognozy nie da się pobrać albo jest niepełna, aplikacja MUST NOT pokazywać oceny ani przerywać grania.

#### Scenario: Usługa niedostępna
- **WHEN** rano usługa pogody nie odpowiada
- **THEN** ekran wygląda jak bez tej funkcji, a radio działa
