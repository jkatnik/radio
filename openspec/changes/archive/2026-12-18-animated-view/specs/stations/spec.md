# Spec Delta

## MODIFIED Requirements

### Requirement: Stała lista stacji
Aplikacja SHALL pokazywać bez logowania wbudowaną listę stacji: TOK FM, Radio 357, Radio Nowy Świat, RMF FM, Radio ZET, Radio Eska, Antyradio, Radio Kiss Kiss Italia, Radio Kiss Kiss Napoli i Rai Radio 1–4.

#### Scenario: Pierwsze uruchomienie
- **WHEN** użytkownik otwiera aplikację pierwszy raz
- **THEN** wszystkie wbudowane stacje są na liście i może od razu włączyć dowolną

### Requirement: Ulubione
Użytkownik SHALL móc oznaczyć serduszkiem każdą stację, także z katalogu. Ulubione MUST być na górze listy i działać bez dostępu do katalogu.

#### Scenario: Dodanie stacji z katalogu
- **WHEN** użytkownik oznacza serduszkiem stację z katalogu i czyści pole wyszukiwania
- **THEN** stacja jest w sekcji „Ulubione” i można ją włączyć

#### Scenario: Usunięcie z ulubionych
- **WHEN** użytkownik odznacza serduszko stacji wbudowanej
- **THEN** stacja znika z „Ulubionych” i wraca na listę „Stacje”
