# animated-view Specification

## Purpose
Pokazuje radio jako żywy krajobraz, w którym stacje są chmurkami, i pozwala wrócić do prostego widoku klasycznego.

## Requirements

### Requirement: Wybór widoku
Aplikacja SHALL mieć widok animowany (domyślny), lekki i klasyczny, przełączane w kółko jednym przyciskiem, który w każdym widoku MUST być w tym samym miejscu. Wybór MUST być zapamiętany na urządzeniu, a przełączenie MUST NOT przerywać grania.

#### Scenario: Przełączenie podczas grania
- **WHEN** stacja gra, a użytkownik przełącza widok na klasyczny
- **THEN** stacja gra dalej bez przerwy, a po ponownym otwarciu aplikacja pokazuje widok klasyczny

#### Scenario: Pełne koło
- **WHEN** użytkownik trzy razy naciska przełącznik w widoku animowanym
- **THEN** widzi kolejno widok lekki, klasyczny i znów animowany, a przycisk nie zmienia miejsca

### Requirement: Widok wymuszony adresem
Parametr `skin` w adresie SHALL wymuszać widok: `clouds` animowany, `light` lekki, `classic` klasyczny. MUST NOT zmieniać zapamiętanego wyboru, a nieznana wartość jest pomijana.

#### Scenario: Link do widoku animowanego
- **WHEN** zapamiętany jest widok klasyczny, a użytkownik otwiera adres z `?skin=clouds`
- **THEN** widzi widok animowany, a po otwarciu adresu bez parametru znów klasyczny

### Requirement: Stacje jako chmurki
W widoku animowanym dotknięcie chmurki SHALL włączać stację i przesuwać ją na środek, a dotknięcie grającej MUST ją zatrzymać. Ulubione mają żółtą chmurkę i czerwone serduszko. Gdy nie wszystkie się mieszczą, pierwszeństwo mają grająca i ulubione.

#### Scenario: Włączenie i zatrzymanie
- **WHEN** użytkownik dotyka chmurki, a potem dotyka jej drugi raz
- **THEN** stacja włącza się z krótkim losowym efektem, a potem milknie

#### Scenario: Stacja nie odpowiada
- **WHEN** próby połączenia się nie powiodą
- **THEN** pod chmurką jest napis „Stacja nie odpowiada”, a dotknięcie chmurki ponawia próbę

### Requirement: Słońce jako głośność
Słońce, a po zachodzie księżyc, SHALL przesuwać się tylko w poziomie i ustawiać głośność: im dalej w prawo, tym głośniej. Podczas przesuwania MUST pokazywać procent. Dotknięcie wycisza i przywraca dźwięk.

#### Scenario: Zmiana głośności
- **WHEN** użytkownik przesuwa słońce w lewo
- **THEN** radio cichnie, słońce pokazuje procent, a cienie się przesuwają

#### Scenario: Urządzenie bez regulacji
- **WHEN** przeglądarka nie pozwala stronie zmieniać głośności, np. na iPhonie
- **THEN** słońce przesuwa tylko cienie

### Requirement: Wyszukiwanie w widoku animowanym
Otwarcie wyszukiwarki SHALL odsłaniać listę stacji i katalog, a chmurki MUST zrobić miejsce, uciekając na lewy brzeg.

#### Scenario: Wybór z listy
- **WHEN** użytkownik wybiera stację z listy
- **THEN** stacja się włącza, lista znika, a chmurka stacji jest na środku

### Requirement: Oszczędny i spokojny obraz
Animacja SHALL zatrzymywać się, gdy radio milczy i nikt nie używa aplikacji przez minutę. Przy ustawieniu systemu „mniej ruchu” obraz MUST pozostać nieruchomy, a wszystkie działania dostępne.

#### Scenario: Mniej ruchu
- **WHEN** system prosi o mniej ruchu, a użytkownik dotyka chmurki
- **THEN** stacja się włącza bez animacji
