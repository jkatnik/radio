# Proposal

## Why

Słuchanie radia w sieci zwykle oznacza ciężkie strony nadawców albo aplikacje z kontem i reklamami. Potrzebny jest prosty odtwarzacz: otwieram, klikam stację, gra.

## What Changes

- Nowa aplikacja PWA pod `radio.katnik.pl`: jeden ekran, jasny, minimalistyczny interfejs po polsku, bez logowania i rejestracji.
- Odtwarzanie strumieni na żywo ze sterowaniem z ekranu blokady i samoczynnym wznawianiem po zaniku sieci.
- Stała lista sprawdzonych stacji (m.in. TOK FM) oraz wyszukiwarka w katalogu Radio Browser.
- Ulubione, ostatnia stacja i głośność zapamiętane w `localStorage`.
- Instalacja na ekranie głównym i automatyczne wdrożenie po pushu do `main`.

Poza zakresem: tytuły utworów, wyłącznik czasowy, nagrywanie, ciemny motyw, synchronizacja między urządzeniami, ręczne wklejanie adresu strumienia, działanie offline.

## Capabilities

### New Capabilities

- `playback`: odtwarzanie strumienia, stany odtwarzacza, wznawianie, głośność i sterowanie systemowe.
- `stations`: stała lista stacji, wyszukiwanie w katalogu, ulubione i trwałość wyborów użytkownika.
- `pwa-install`: instalacja aplikacji i jej uruchamianie w osobnym oknie.

### Modified Capabilities

Brak.

## Impact

- **Kod:** nowa aplikacja w pustym repozytorium, na stosie z `ostrakon.pl` (React, TypeScript, Vite, Tailwind).
- **Usługi zewnętrzne:** Radio Browser (darmowy katalog, bez klucza) i serwery strumieni nadawców. Frazy wyszukiwania trafiają do Radio Browser, a adres IP słuchacza także do nadawców i serwerów z logo stacji.
- **Infrastruktura:** Cloudflare Workers (same pliki statyczne), domena `radio.katnik.pl`, repozytorium GitHub z sekretami do wdrożenia.
