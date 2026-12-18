# FISI Lerntrainer

Lern-App für die Ausbildung **Fachinformatiker Systemintegration**. Sie läuft im Browser auf PC und Handy, auch offline.

## Funktionen

- **Rechentrainer**: Aufgaben werden immer neu erzeugt (Subnetting, Netz aufteilen, Zahlensysteme, Übertragungszeit, RAID, Stromkosten, USV, Bildgröße), jeweils mit Lösungsweg.
- **Karteikarten** mit Leitner-System: Was du weißt, kommt nach 1, 3, 7, 14 und 30 Tagen wieder.
- **Quiz**: 10 zufällige Multiple-Choice-Fragen mit Erklärung.

Der Fortschritt wird nur im Browser gespeichert (localStorage).

## Starten (Entwicklung)

Einmalig die Pakete installieren:

```
npm install
```

App starten, danach im Browser http://localhost:5173 öffnen:

```
npm run dev
```

Die App lädt automatisch neu, sobald du eine Datei speicherst.

## Neue Inhalte hinzufügen

Dafür musst du nicht programmieren, du bearbeitest nur zwei Dateien:

- **Karteikarten:** `src/data/karteikarten.json`
  ```json
  { "id": "eindeutige-id", "category": "Netzwerk", "front": "Frage", "back": "Antwort\nZweite Zeile" }
  ```
- **Quizfragen:** `src/data/quiz.json`. `correct` ist die Nummer der richtigen Antwort, ab 0 gezählt:
  ```json
  { "id": "q-eindeutig", "category": "Netzwerk", "question": "…?", "options": ["richtig", "falsch", "falsch", "falsch"], "correct": 0, "explanation": "Warum …" }
  ```

Jede `id` darf nur einmal vorkommen, denn daran hängt dein Lernfortschritt. Eine neue Kategorie taucht automatisch in der Themenauswahl auf.

Bitte keine Originalaufgaben aus IHK-Prüfungen abschreiben, die sind urheberrechtlich geschützt. Eigene Aufgaben im gleichen Stil sind kein Problem.

## Projektstruktur

```
src/
  App.tsx              Navigation zwischen den Bereichen
  Home.tsx             Startseite mit Fortschritt
  trainer/generators.ts  Aufgaben-Generatoren (hier neue Rechenaufgaben ergänzen)
  trainer/Trainer.tsx  Oberfläche Rechentrainer
  cards/Flashcards.tsx Oberfläche Karteikarten
  quiz/Quiz.tsx        Oberfläche Quiz
  lib/srs.ts           Leitner-System (Wiederholungsabstände)
  lib/storage.ts       Speichern im Browser
  data/                Inhalte (JSON)
public/
  manifest.webmanifest, sw.js, icon.svg   macht die App installierbar und offline-fähig
```

## Veröffentlichen (fürs Handy)

```
npm run build
```

Danach liegt die fertige App im Ordner `dist/`.

**Über GitHub Pages (eingerichtet):** Die Datei `.github/workflows/deploy.yml` baut und veröffentlicht die App automatisch bei jedem `git push` auf den Branch `main`. Nach 1–2 Minuten ist die neue Version online.

**Alternativ über Netlify:** Den Ordner `dist/` per Drag & Drop auf app.netlify.com/drop ziehen.

### Auf dem Handy installieren

- **Android (Chrome):** Adresse öffnen → Menü ⋮ → „App installieren“ bzw. „Zum Startbildschirm hinzufügen“
- **iPhone (Safari):** Adresse öffnen → Teilen-Symbol → „Zum Home-Bildschirm“

Danach startet die App wie eine normale App und funktioniert auch offline. Updates werden automatisch geladen, sobald das Handy online ist. Dafür musst du nichts tun, denn die Versionsnummer setzt der Build selbst.

**Hinweis:** Der Lernfortschritt wird pro Gerät gespeichert. Handy und PC haben also jeweils ihren eigenen Stand.
