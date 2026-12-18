# Spec Delta

## MODIFIED Requirements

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
