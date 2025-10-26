# Qualitätsmonitor für Materialstammdaten

Professionelles Qualitätsmonitoring für Bahn-Beschaffungsdaten: Diese Webanwendung prüft Excel-Stammdaten auf Vollständigkeit, gleicht Siemens-Produkte mit MyMobase ab und liefert übersichtliche Visualisierungen sowie exportierbare Prüfberichte.


## Inhaltsverzeichnis
- [Projektüberblick](#projektüberblick)
- [Hauptfunktionen](#hauptfunktionen)
- [Architektur & Technologien](#architektur--technologien)
- [Installation & lokaler Start](#installation--lokaler-start)
- [Bedienung im Browser](#bedienung-im-browser)
- [API-Endpunkte](#api-endpunkte)
- [Konfiguration](#konfiguration)
- [Projektstruktur](#projektstruktur)
- [Bekannte Grenzen](#bekannte-grenzen)
- [Weiterführende Unterlagen](#weiterführende-unterlagen)
- [Mitwirkende](#mitwirkende)
- [Lizenz](#lizenz)

## Projektüberblick
Der Qualitätsmonitor minimiert manuellen Prüfaufwand bei Materialstammdaten der Deutschen Bahn. Nach dem Upload einer Excel-Datei werden Pflichtfelder validiert, Plausibilitäten geprüft und Siemens-Produkte vollautomatisch gegen die MyMobase-Datenbank gespiegelt. Ergebnisse erscheinen als Donut-Diagramme und farblich markierte Tabellenwerte; fertige Excel-Berichte stehen zum Download bereit.

## Hauptfunktionen
- **Drag & Drop Upload**: Akzeptiert `.xlsx` und `.xls` bis 10 MB.
- **Automatisierte Qualitätsprüfung**: Identifiziert leere Pflichtfelder, fehlerhafte Maße, unplausible Gewichte und ungültige Fertigungs-/Prüfhinweise.
- **Siemens-Webabgleich**: Ruft MyMobase-Daten per Scraping ab, vergleicht sie mit DB-Werten und markiert Abweichungen.
- **Aussagekräftige Visualisierungen**: Donuts für Vollständigkeit, Siemens-Anteil, Web-Trefferquote und Abweichungen.
- **Exportierbare Excel-Berichte**: Qualitätsbericht und Web-Vergleich können sofort heruntergeladen und weitergegeben werden.
- **Ampelbewertung**: Jede Zeile erhält einen roten oder grünen Ampelstatus für schnelle Priorisierung.

## Architektur & Technologien
- **Frontend**: Statisches HTML/CSS/Vanilla JS (`index.html`) mit SVG-Charts und Drag-&-Drop-Oberfläche.
- **Backend**: Node.js (>=18) mit Express, Helmets Sicherheits-Headern und CORS-Freigabe.
- **Dateiverarbeitung**: [ExcelJS](https://github.com/exceljs/exceljs) zum Lesen, Schreiben und Formatieren umfangreicher Excel-Dateien.
- **Web-Scraping**: Cheerio-basierter HTML-Parser; optionaler Playwright-Fallback (Chromium) für dynamische Seiten.
- **Deployment**: Beispielhafte Render-Konfiguration (`render.yaml`) inklusive Headless-Browser-Installation.

```
Browser → Express API → Prüf-/Scraping-Logik → ExcelJS-Ausgabe → Benutzerberichte
```

## Installation & lokaler Start
Voraussetzungen: Node.js ≥ 18, npm, optional Chromium-Abhängigkeiten (für Playwright).

```bash
git clone https://github.com/Onssrasra/qmp-produktcheck.git
cd qmp-produktcheck
npm install
# Optional: INSTALL_PLAYWRIGHT=1 npm install   # lädt Chromium für Playwright
npm start
```

Die Anwendung läuft anschließend unter `http://localhost:3000`. Für den MyMobase-Scrape ist eine Internetverbindung erforderlich.

## Deployment auf Render
- Produktiv wird der Dienst auf [Render](https://render.com) betrieben (Starter-Plan, 0,1 CPU / 512 MB RAM).
- Die Datei `render.yaml` beschreibt Build- und Startbefehle (`npm install` → `npm start install-browsers` → `node server.js`) sowie notwendige Umgebungsvariablen.
- Änderungen deployen: Repository pushen, Render-Service synchronisiert automatisch und führt den Build mit der YAML-Datei aus. Optional kann im Render-Dashboard ein „Manual Deploy“ ausgelöst werden.
- Für Playwright-Scraping setzt Render die Variable `INSTALL_PLAYWRIGHT=1`, damit Chromium im Build installiert wird.

## Bedienung im Browser
1. **Datei vorbereiten**: Excel-Vorlage mit den Pflichtspalten befüllen. Die Abbildung zeigt die erwartete Struktur.

   ![Pflichtspalten der Excel-Datei](Images/Tabelle-Spalten.png)

2. **Datei hochladen**: Datei auf das graue Feld ziehen oder über „Datei auswählen“ wählen.
3. **Option A – Qualitätsprüfung**: Startet die Vollständigkeits- und Plausibilitätsanalyse. Ergebnis: Donut-Chart, Ampelspalte, Download `Qualitätsbericht.xlsx`.
4. **Option B – Web-Suche (Siemens)**: Nur für A2V-Nummern. Ruft MyMobase-Daten ab, stellt sie den DB-Werten gegenüber und erzeugt `Web_Vergleich_Siemens.xlsx`.
5. **Berichte herunterladen**: Aktivierte Buttons führen zum direkten Download.
6. **Erneuter Upload**: Neue Datei hochladen und Schritte wiederholen.

## API-Endpunkte
| Methode | Route | Beschreibung |
|--------|-------|--------------|
| `POST` | `/api/check-completeness` | Erstellt den Qualitätsbericht auf Basis der hochgeladenen Datei. |
| `POST` | `/api/quality-stats` | Aggregiert Ampelwerte aus dem Bericht und liefert Kennzahlen für das Donut-Diagramm. |
| `POST` | `/api/process-excel-siemens` | Erstellt eine Siemens-spezifische Arbeitsmappe mit Web-Vergleich. |
| `POST` | `/api/web-search-stats` | Analysiert den Webvergleich und erzeugt Werte für die drei Siemens-Diagramme. |
| `GET`  | `/api/health` | Einfache Gesundheitsprüfung des Dienstes. |

Uploads erfolgen via `multipart/form-data` mit dem Feldnamen `file`. Rückgaben sind entweder JSON (Statistiken) oder Excel-Dateien.

## Konfiguration
| Umgebungsvariable | Standard | Wirkung |
|-------------------|----------|--------|
| `PORT` | `3000` | HTTP-Port des Express-Servers. |
| `SCRAPE_CONCURRENCY` | `2` (Render: `6`) | Parallele Scraper-Worker für MyMobase-Anfragen. |
| `WEIGHT_TOL_PCT` | `0` | Prozentuale Toleranz beim Gewichtsvergleich (0 = exakt). |
| `NAV_TIMEOUT_MS` | `12000` | Timeout für Playwright-Navigation. |
| `DISABLE_PLAYWRIGHT` | `0` | `1` deaktiviert den Playwright-Fallback. |
| `INSTALL_PLAYWRIGHT` | `0` | `1` im Install-Skript lädt Chromium-Abhängigkeiten. |
| `NODE_VERSION` | `18` | Wird in `render.yaml` für die Render-Plattform gesetzt. |

## Projektstruktur
```
├─ index.html              # Web-Oberfläche inklusive Charts und Upload-Logik
├─ server.js               # Express-Server, Routen, Batchlogik, Excel-Transformation
├─ completeness-checker.js # Erstellung Qualitätsbericht inkl. Ampelbewertung
├─ scraper.js              # Siemens-Scraper (Cheerio + optional Playwright)
├─ utils.js                # Hilfsfunktionen für Parsing und Normalisierung
├─ Images/                 # Logos, Diagramme und Pflichtspalten-Grafik
├─ render.yaml             # Beispielkonfiguration für Render Deployment
├─ package.json            # Abhängigkeiten, Skripte, Engines
└─ Nutzeranleitung.md      # Endnutzer-orientierte Schritt-für-Schritt-Anleitung
```

## Bekannte Grenzen
- Render-Startpaket (0,1 CPU / 512 MB RAM) limitiert Verarbeitungsgeschwindigkeit großer Dateien.
- Upload-Limit von 10 MB (konfiguriert in Multer) – größere Dateien müssen aufgeteilt werden.
- Gleichzeitige Nutzer:innen teilen sich Scraper-Ressourcen; parallele Websuchen verlängern sich.
- MyMobase-Scraping unterliegt öffentlich zugänglichen Daten. Änderungen an der Zielseite können Anpassungen erfordern.

## Weiterführende Unterlagen
- `Nutzeranleitung.md`: Ausführliche Anwenderdokumentation mit Tipps, Troubleshooting und Screenshots.
- `Images/Web-Suche.png`: Beispielausgabe der Siemens-Websuche.
- Projektboard oder Ticketsystem (falls vorhanden) für Feature-Ideen und Bugreports.

## Mitwirkende
- **TU Berlin Qualitätsmanagement Projektteam** – Konzeption, Umsetzung und Test.
- **Deutsche Bahn AG** – Fachliche Anforderungen und Stammdatenszenarien.
- Technologien und Datenquellen: Siemens MyMobase, open-source Bibliotheken (ExcelJS, Cheerio, Playwright).

## Lizenz
Dieses Projekt steht den beteiligten Partnerorganisationen zur internen Nutzung zur Verfügung. Quellcode, Berichte und Deployments dürfen nur mit Zustimmung der Projektverantwortlichen weitergegeben oder öffentlich betrieben werden.

