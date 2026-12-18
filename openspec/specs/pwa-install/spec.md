# pwa-install Specification

## Purpose
Pozwala dodać radio do ekranu głównego i używać go jak zwykłej aplikacji, zawsze w aktualnej wersji.

## Requirements

### Requirement: Instalacja aplikacji
Aplikacja SHALL spełniać warunki instalacji jako PWA i po instalacji otwierać się w osobnym oknie z własną nazwą i ikoną.

#### Scenario: Uruchomienie z ekranu głównego
- **WHEN** użytkownik otwiera zainstalowaną aplikację
- **THEN** działa ona bez paska adresu przeglądarki

### Requirement: Propozycja instalacji
Aplikacja SHALL dyskretnie proponować instalację, nie zasłaniając listy ani odtwarzacza.

#### Scenario: Przeglądarka z obsługą instalacji
- **WHEN** przeglądarka zgłasza możliwość instalacji, a użytkownik wybiera „Zainstaluj”
- **THEN** pojawia się systemowe okno instalacji

#### Scenario: iPhone lub iPad
- **WHEN** użytkownik otwiera niezainstalowaną aplikację na iPhonie lub iPadzie
- **THEN** propozycja wyjaśnia drogę „Udostępnij → Do ekranu początkowego”

#### Scenario: Odrzucenie propozycji
- **WHEN** użytkownik zamyka propozycję
- **THEN** nie pojawia się ona przez 30 dni

#### Scenario: Aplikacja już zainstalowana
- **WHEN** aplikacja działa w osobnym oknie
- **THEN** propozycja nie jest pokazywana

### Requirement: Aktualna wersja
Wdrożenie nowej wersji SHALL być widoczne przy następnym otwarciu aplikacji z dostępem do sieci, bez czyszczenia danych przeglądarki.

#### Scenario: Otwarcie po wdrożeniu
- **WHEN** użytkownik otwiera aplikację po wdrożeniu nowej wersji
- **THEN** widzi nową wersję, a jego ulubione pozostają bez zmian
