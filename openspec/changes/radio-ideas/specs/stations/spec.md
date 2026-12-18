# Spec Delta

## MODIFIED Requirements

### Requirement: Wyszukiwanie stacji
Jedno pole SHALL filtrować stacje wbudowane i ulubione, a od 2 znaków dodatkowo szukać w katalogu Radio Browser polskich stacji po nazwie i tagu. Nazwa języka, po polsku lub angielsku, pokazuje stacje w tym języku z dowolnego kraju, a określenie kraju (amerykańskie, brytyjskie, hiszpańskie, włoskie) stacje z tego kraju. Filtrowanie MUST ignorować wielkość liter i polskie znaki.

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

#### Scenario: Język
- **WHEN** użytkownik wpisuje „włoski”
- **THEN** w sekcji „Z katalogu” są stacje włoskojęzyczne

#### Scenario: Kraj i gatunek
- **WHEN** użytkownik wpisuje „usa jazz”
- **THEN** w sekcji „Z katalogu” są amerykańskie stacje jazzowe
