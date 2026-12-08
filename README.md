# Golf-Scorekarte

Web-App (PWA) ohne Server und ohne Build-Schritt. Daten liegen lokal im Browser (localStorage).

- `index.html` – Seitengerüst, lädt `css/style.css` und die Skripte aus `js/` der Reihe nach
- `js/core.js` – Datenhaltung, Migration, Hilfsfunktionen · `js/calc.js` – Handicap/Stableford/Schläger
- `js/views.js` – Ansichten · `js/gps.js` – Karte, GPS, OpenStreetMap · `js/app.js` – Ereignisse, Start
- `sw.js` – Service Worker (Offline-Hülle, Karten-Cache) · `tests/run.js` – Tests: `node tests/run.js`

Kartenbilder © Esri, Platzdaten © OpenStreetMap-Mitwirkende (ODbL).
