# Spec Delta

## MODIFIED Requirements

### Requirement: Stacje i odtwarzanie w widoku lekkim
Wszystkie stacje SHALL być chmurkami w przewijanej siatce, ulubione pierwsze, żółte i z czerwonym serduszkiem. Grająca MUST być wyróżniona kolorem, rozmiarem i nieruchomym znakiem grania. Wyszukiwanie, ulubione, zatrzymanie i ponowienie próby działają tak jak w widoku klasycznym.

#### Scenario: Włączenie stacji
- **WHEN** użytkownik dotyka chmurki
- **THEN** stacja gra, jej chmurka jest wyróżniona, a nazwa i stan są na dole ekranu

#### Scenario: Stacja z katalogu
- **WHEN** użytkownik wpisuje nazwę stacji z katalogu
- **THEN** stacja pojawia się jako chmurka i można ją włączyć albo dodać do ulubionych
