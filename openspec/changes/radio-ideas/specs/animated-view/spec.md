# Spec Delta

## MODIFIED Requirements

### Requirement: Stacje jako chmurki
W widoku animowanym dotknięcie chmurki SHALL włączać stację i przesuwać ją na środek, a dotknięcie grającej MUST ją zatrzymać. Ulubione mają żółtą chmurkę i czerwone serduszko, a z grającej unoszą się nutki (przy „mniej ruchu” nieruchome). Gdy nie wszystkie się mieszczą, pierwszeństwo mają grająca i ulubione.

#### Scenario: Włączenie i zatrzymanie
- **WHEN** użytkownik dotyka chmurki, a potem dotyka jej drugi raz
- **THEN** stacja włącza się z krótkim losowym efektem, a potem milknie

#### Scenario: Stacja nie odpowiada
- **WHEN** próby połączenia się nie powiodą
- **THEN** pod chmurką jest napis „Stacja nie odpowiada”, a dotknięcie chmurki ponawia próbę
