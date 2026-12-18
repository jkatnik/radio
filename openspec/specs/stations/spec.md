# stations Specification

## Purpose
Daje szybki dostęp do sprawdzonych stacji, pozwala znaleźć inne w katalogu i pamięta wybory użytkownika na jego urządzeniu.

## Requirements

### Requirement: Stała lista stacji
Aplikacja SHALL pokazywać bez logowania wbudowaną listę stacji: TOK FM, Radio 357, Radio Nowy Świat, RMF FM, Radio ZET, Radio Eska, Antyradio, Radio Kiss Kiss Italia, Radio Kiss Kiss Napoli i Rai Radio 1–4.

#### Scenario: Pierwsze uruchomienie
- **WHEN** użytkownik otwiera aplikację pierwszy raz
- **THEN** wszystkie wbudowane stacje są na liście i może od razu włączyć dowolną

### Requirement: Wyszukiwanie stacji
Jedno pole SHALL filtrować stacje wbudowane i ulubione, a od 2 znaków dodatkowo szukać polskich stacji w katalogu Radio Browser. Filtrowanie MUST ignorować wielkość liter i polskie znaki.

#### Scenario: Filtrowanie lokalne
- **WHEN** użytkownik wpisuje „swiat”
- **THEN** widzi „Radio Nowy Świat” bez czekania na katalog

#### Scenario: Wyniki z katalogu
- **WHEN** fraza ma co najmniej 2 znaki i katalog zwraca stacje
- **THEN** pojawiają się one w sekcji „Z katalogu” pod stacjami lokalnymi, bez powtórzeń tego samego strumienia

#### Scenario: Szybkie pisanie
- **WHEN** odpowiedź na wcześniejszą frazę przychodzi po zmianie frazy
- **THEN** aplikacja ją pomija i pokazuje wyniki tylko dla bieżącej frazy

#### Scenario: Brak wyników
- **WHEN** żadna stacja nie pasuje do frazy
- **THEN** aplikacja pokazuje „Nie znaleziono stacji”

### Requirement: Tylko odtwarzalne wyniki
Aplikacja SHALL pokazywać z katalogu tylko stacje oznaczone jako działające, z adresem strumienia HTTPS i w formacie, który bieżąca przeglądarka deklaruje jako obsługiwany.

#### Scenario: Strumień bez HTTPS
- **WHEN** katalog zwraca stację z adresem `http://`
- **THEN** stacja nie pojawia się w wynikach

#### Scenario: Nieobsługiwany format
- **WHEN** stacja nadaje wyłącznie w HLS, a przeglądarka go nie obsługuje
- **THEN** stacja nie pojawia się w wynikach

### Requirement: Awaria katalogu
Niedostępność katalogu SHALL NOT blokować stacji wbudowanych ani ulubionych.

#### Scenario: Katalog nie odpowiada
- **WHEN** zapytanie do katalogu kończy się błędem lub przekracza limit czasu
- **THEN** pod polem pojawia się „Katalog stacji jest chwilowo niedostępny”, a stacje lokalne działają dalej

### Requirement: Ulubione
Użytkownik SHALL móc oznaczyć serduszkiem każdą stację, także z katalogu. Ulubione MUST być na górze listy i działać bez dostępu do katalogu.

#### Scenario: Dodanie stacji z katalogu
- **WHEN** użytkownik oznacza serduszkiem stację z katalogu i czyści pole wyszukiwania
- **THEN** stacja jest w sekcji „Ulubione” i można ją włączyć

#### Scenario: Usunięcie z ulubionych
- **WHEN** użytkownik odznacza serduszko stacji wbudowanej
- **THEN** stacja znika z „Ulubionych” i wraca na listę „Stacje”

### Requirement: Pamięć na urządzeniu
Ulubione i ostatnia stacja SHALL być zapamiętane wyłącznie na urządzeniu użytkownika i przywracane przy otwarciu aplikacji. Aplikacja MUST NOT sama rozpoczynać odtwarzania po otwarciu.

#### Scenario: Ponowne otwarcie
- **WHEN** użytkownik otwiera aplikację po wcześniejszym słuchaniu
- **THEN** pasek pokazuje ostatnią stację gotową do włączenia, bez dźwięku

#### Scenario: Uszkodzone lub niedostępne dane
- **WHEN** zapisanych danych nie da się odczytać albo przeglądarka blokuje zapis
- **THEN** aplikacja uruchamia się z ustawieniami domyślnymi i pozwala słuchać
