# Giesswerk

3D-Industriespiel in der Ich-Perspektive: Kohle und Kupfererz abbauen, schmelzen, gießen, abkühlen, pressen, Bauteile fertigen und daraus den Schiefen Turm von Pisa von Hand errichten: Mörtel auftragen, Steine setzen, Klammern einschlagen, aufs Gerüst klettern.

Hinter der Halle steht ein Fitnessstudio mit Laufband und Langhantel. Das Training läuft als Reaktions-Minispiel und bringt dauerhaft mehr Traglast und Tempo.

## Im Browser spielen

https://fabsiimhof-creator.github.io/giesswerk/

Die Seite kommt aus `docs/`. `npm run build` erneuert sie, danach committen und pushen.

## Starten

Node.js 22 oder neuer installieren, dann im Projektordner:

    npm install
    npm run desktop      # eigenes Fenster (Electron) mit lokalem Spielserver
    npm start            # im Browser unter http://localhost:4173
    npm run dist         # Desktop-Version nach release/ bauen, Ziel für Steam

## Tests

    npm test             # Kern und Server
    npm run test:e2e     # Kupferkette mit echten Tasten im Browser

## Aufbau

| Ordner | Aufgabe |
|---|---|
| `src/shared/data.js` | Alle Inhalte: Gegenstände, Werkzeuge, Maschinen, Rezepte, Turm, Aufträge |
| `src/shared/core.js` | Spielregeln, Wärme- und Gießsimulation, Shops, XP. Einzige Stelle, die den Spielstand ändert |
| `src/shared/guide.js` | Handbuch und Ratgeber: Herkunft jedes Gegenstands, nächster Schritt |
| `src/server/server.js` | Spielserver: nimmt Befehle an, prüft sie im Kern, speichert mit Sicherungskopie |
| `src/client/` | 3D-Welt, Maschinenmodelle, Turm, Gerüst und Seilwinde, Oberfläche, Ton, Steuerung |
| `electron/` | Desktop-Hülle |

Neue Werkzeuge, Rezepte oder Baumarktartikel werden nur in `data.js` eingetragen und erscheinen von selbst in Shop, Freischaltungen und Rezeptliste.

## Kaufprüfung

Der Client schickt nur Wünsche ("kaufe X"). Level, Geld, Platz und Menge prüft der Kern im Serverprozess. In der Desktop-Version läuft dieser Server auf dem Rechner des Spielers: Das verhindert Schummeln über die Oberfläche, nicht aber das Bearbeiten der Speicherdatei. Für Mehrspieler oder Bestenlisten muss derselbe Server auf einem eigenen Rechner im Netz laufen.

## Noch offen

Grundstückskauf, freie Gestaltung der Werkstatt, verkettete Produktionsanlagen, Inhalte ab Level 21, Steamworks (Erfolge, Cloud-Speicher).
