# playback Specification

## Purpose
Pozwala słuchać wybranej stacji na żywo, z czytelnym stanem odtwarzania i sterowaniem także poza ekranem aplikacji.

## Requirements

### Requirement: Włączanie i zatrzymywanie stacji
Aplikacja SHALL włączać stację jednym dotknięciem na liście i zatrzymywać ją przyciskiem w stale widocznym pasku odtwarzacza. W danej chwili MUST grać najwyżej jedna stacja.

#### Scenario: Włączenie stacji
- **WHEN** użytkownik dotyka stacji na liście
- **THEN** pasek pokazuje jej nazwę i stan „Łączenie…”, a po rozpoczęciu dźwięku „Na żywo”

#### Scenario: Zmiana stacji
- **WHEN** jedna stacja gra, a użytkownik dotyka innej
- **THEN** pierwsza milknie i włącza się druga

#### Scenario: Zatrzymanie
- **WHEN** użytkownik zatrzymuje grającą stację
- **THEN** dźwięk milknie, a aplikacja przestaje pobierać strumień

### Requirement: Wznowienie na żywo
Po zatrzymaniu i ponownym włączeniu aplikacja SHALL odtwarzać bieżącą audycję, a nie dźwięk z chwili zatrzymania.

#### Scenario: Wznowienie po przerwie
- **WHEN** użytkownik włącza stację po kilku minutach od zatrzymania
- **THEN** słyszy to, co stacja nadaje teraz

### Requirement: Ponowne łączenie
Gdy strumień przerwie się bez działania użytkownika, aplikacja SHALL sama ponawiać połączenie przez ograniczony czas, a po nim pokazać błąd.

#### Scenario: Krótki zanik sieci
- **WHEN** sieć znika podczas grania i wraca, zanim skończą się próby
- **THEN** stacja zaczyna znów grać bez działania użytkownika

#### Scenario: Stacja nie odpowiada
- **WHEN** wszystkie próby się nie powiodą
- **THEN** pasek pokazuje „Stacja nie odpowiada” i przycisk „Spróbuj ponownie”

#### Scenario: Sieć wraca po wyczerpaniu prób
- **WHEN** pasek pokazuje błąd, użytkownik nie zatrzymał stacji, a urządzenie odzyskuje sieć
- **THEN** aplikacja ponownie próbuje się połączyć

#### Scenario: Zatrzymanie w trakcie prób
- **WHEN** użytkownik zatrzymuje stację podczas ponawiania
- **THEN** aplikacja przerywa próby i stacja sama się nie włącza

### Requirement: Sterowanie systemowe
Na urządzeniach, które to umożliwiają, aplikacja SHALL udostępniać nazwę stacji oraz włączanie i zatrzymywanie w sterowaniu multimediami systemu.

#### Scenario: Ekran blokady
- **WHEN** stacja gra, a użytkownik blokuje ekran
- **THEN** dźwięk gra dalej, a ekran blokady pokazuje nazwę stacji i przycisk zatrzymania

#### Scenario: Pauza i wznowienie ze sterowania multimediami
- **WHEN** użytkownik naciska pauzę w sterowaniu multimediami systemu
- **THEN** dźwięk milknie, sterowanie pozostaje widoczne, a przycisk odtwarzania włącza stację na żywo

#### Scenario: Długa pauza
- **WHEN** pauza trwa 15 minut
- **THEN** aplikacja przestaje pobierać strumień, a sterowanie multimediami może zniknąć

#### Scenario: Przerwanie przez system
- **WHEN** system zatrzymuje dźwięk, np. z powodu połączenia telefonicznego
- **THEN** pasek pokazuje stan zatrzymania, a aplikacja nie ponawia połączenia sama

### Requirement: Głośność
Aplikacja SHALL pozwalać zmienić głośność i zapamiętać ją, o ile urządzenie na to pozwala.

#### Scenario: Zapamiętanie głośności
- **WHEN** użytkownik zmienia głośność i otwiera aplikację ponownie
- **THEN** głośność jest taka jak poprzednio

#### Scenario: Urządzenie bez regulacji
- **WHEN** przeglądarka nie pozwala stronie zmieniać głośności, np. na iPhonie
- **THEN** suwak nie jest pokazywany

### Requirement: Dostępność sterowania
Wszystkie działania SHALL być dostępne z klawiatury i mieć nazwy czytelne dla czytnika ekranu, a zmiany stanu odtwarzania MUST być ogłaszane.

#### Scenario: Obsługa z klawiatury
- **WHEN** użytkownik przechodzi klawiszem Tab do stacji i naciska Enter
- **THEN** stacja się włącza, a czytnik ekranu ogłasza stan odtwarzania
