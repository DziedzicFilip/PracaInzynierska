# Frontend webowy

Panel zarządzania placówką przedszkolną zbudowany w React i Vite. Interfejs
odwzorowuje układ, kolory oraz typografię przykładów HTML `DashbaordV3.html`,
`kadry.html` i `ekran-stolowka.html`, a na małych ekranach przechodzi w układ
responsywny.

## Uruchomienie

Wymagany Node.js LTS 20+ i npm 10+.

```powershell
cd PracaInzynierska/frontend/web
npm install
Copy-Item .env.example .env
npm run dev
```

Edytuj `VITE_API_URL` w `.env`, jeśli API nie działa pod
`http://localhost:5155`. Nie umieszczaj w tym pliku sekretów. Produkcyjny build:

```powershell
npm run build
npm run preview
```

## Funkcje

- Logowanie JWT przez `/api/auth/login`, odnawianie tokenu i jego unieważnianie
  przy wylogowaniu.
- Pulpit główny z bezpośrednimi odnośnikami do wszystkich dziesięciu modułów.
- Przeglądy dziesięciu grup funkcjonalnych z odnośnikami do rejestrów,
  podsumowaniem danych i ostatnimi wpisami.
- Dedykowane pulpity kadr, obecności, stołówki, kalendarza, pomocy dydaktycznych,
  dydaktyki, ogłoszeń, zdrowia, sal i zarządzania placówką.
- Moduły CRUD dla kadr i grafiku, dzieci i obecności, stołówki i diet, kalendarza,
  pomocy dydaktycznych, dziennika i dydaktyki, ogłoszeń, zdrowia i
  bezpieczeństwa, sal oraz danych placówki.
- Formularze, filtrowanie list, potwierdzanie usuwania, czytelne stany błędów,
  ładowania i pustej listy.
- Operacje zapisu dostępne tylko dla ról `Administrator` i
  `SuperAdministrator`, zgodnie z uprawnieniami API.
