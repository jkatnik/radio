# light-view Specification

## Purpose
Pokazuje radio graficznie, z chmurkami nad wzgórzami, i nie obciąża procesora na starych urządzeniach.

## Requirements

### Requirement: Obraz bez stałej animacji
Widok lekki SHALL być nieruchomy także podczas grania. Ruch MUST pojawiać się tylko na chwilę po działaniu użytkownika, a przy ustawieniu systemu „mniej ruchu” wcale.

#### Scenario: Granie bez dotykania
- **WHEN** stacja gra, a użytkownik niczego nie dotyka
- **THEN** na ekranie nic się nie porusza i nie działa żadna animacja

### Requirement: Stacje i odtwarzanie w widoku lekkim
Wszystkie stacje SHALL być chmurkami w przewijanej siatce, ulubione pierwsze, żółte i z czerwonym serduszkiem. Grająca MUST być wyróżniona kolorem i rozmiarem. Wyszukiwanie, ulubione, zatrzymanie i ponowienie próby działają tak jak w widoku klasycznym.

#### Scenario: Włączenie stacji
- **WHEN** użytkownik dotyka chmurki
- **THEN** stacja gra, jej chmurka jest wyróżniona, a nazwa i stan są na dole ekranu

#### Scenario: Stacja z katalogu
- **WHEN** użytkownik wpisuje nazwę stacji z katalogu
- **THEN** stacja pojawia się jako chmurka i można ją włączyć albo dodać do ulubionych

### Requirement: Głośność w widoku lekkim
Głośność SHALL ustawiać słońce na poziomym suwaku. Na urządzeniu, które nie pozwala stronie zmieniać głośności, suwak MUST być ukryty.

#### Scenario: Zmiana głośności
- **WHEN** użytkownik przesuwa słońce w lewo
- **THEN** radio cichnie, a wartość jest zapamiętana
