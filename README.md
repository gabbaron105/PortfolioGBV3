# Portfolio: pokój programisty

Pokój 3D, po którym chodzisz kliknięciami. Tablica to projekty, monitor to „O mnie”, telefon to kontakt.

## Uruchomienie

```
npm install
npm run dev
```

## Formularz kontaktowy

Wiadomości wysyła funkcja `api/contact.js` przez Gmaila. Potrzebuje dwóch zmiennych (lokalnie w `.env`, na Vercelu w Settings → Environment Variables):

- `EMAIL_USER` – adres Gmail
- `EMAIL_PASSWORD` – hasło aplikacji Google

## Gdzie co jest

- `src/content.js` – wszystkie teksty (PL i EN) i projekty
- `src/room.js` – pokój i przedmioty
- `src/main.js` – kamera, menu, przejścia
