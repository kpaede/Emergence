# Home V2 im Entwicklungsstand 0.0.21

Für den aktuellen Stand gelten das [Editorial-Audit und die Abnahme vom 31. Dezember](HOME-EDITORIAL.md). Die nachstehenden früheren Messungen beschreiben den Ausgangsstand vor der Umstellung von Navigation, Raster, Reader und Editor.

Geprüft am 30. Dezember 2026 mit Node 22.16 und Obsidian Desktop. Basis war `2740953`. Es wurde kein Release erstellt.

## Migration und Betrieb

- Das Hauptschema bleibt auf Version 1. `settings.home` erhält ein eigenes Schema 2. Beim ersten Laden sind Home, Autostart und beide Lesezugriffe ausgeschaltet. Bestehende Bereichs-IDs, Filter, Pfade, Vorlagen und Einstiegspunkte bleiben bei der V1-Migration erhalten. Ein fehlender Zielordner wird zu `null`. Die leere Zeichenfolge bedeutet explizit den Vault-Stamm. Die Migration legt keine Notizen an.
- **Einstellungen → Emergence → Home** enthält Aktivierung, Autostart und acht native Unterseiten. Die Unterseiten nutzen den vorhandenen Entwurf mit **Änderungen speichern** und **Entwurf verwerfen**. Die allgemeine Übertragung von Emergence-Einstellungen spart die vaultspezifische Home-Konfiguration einschließlich Serveradressen und Schlüsselreferenzen aus.
- `src/home/progress.ts` liest gespeicherte Ziele über `CompanionService.writingTarget` und die bestehende Konstante `CHARACTER_TARGET`. Die Berechnung verwendet `sourceCharacters` oder bei fehlendem Laufzeitpuffer `CharacterCountCache` und `outlineCountOptions`. Nur angezeigte Notizen mit Ziel kommen für eine zusätzliche Leseoperation infrage.
- Der Templater-Adapter verwendet in Version 2.26.0 den Öffnungsparameter `false`, weil die geprüfte Implementierung sonst das aktive Tab über `getLeaf(false)` ersetzen kann. Nach Ausführung öffnet Home die zurückgegebene Datei. Die automatische Cursorpositionierung von Templater ist dabei nicht garantiert. Die Nachprüfung des Tags nach einem Ordner-Template nutzt das Ereignis `templater:new-note-from-template` für die gerade erstellte Datei.
- Die Original-Apps öffnen über HTTPS-Links. Die Vorschauen lesen über GET, unterbinden Weiterleitungen, senden keine Browser-Cookies und nutzen Obsidian SecretStorage. Der optionale Lesemodus kann nach einer Nutzeraktion einen einzelnen Read-Artikel per PATCH als gelesen markieren. Der Desktop verwendet HTTPS ohne automatische Weiterleitungen. Mobil ist Browserzugriff durch die Server Voraussetzung. Home speichert keine Kopie der Notiz, Artikel, Aufgaben oder letzten Dateien in den Einstellungen.

## Prüfergebnisse

- `npm run build`, `npm run lint`, `npm run mobile:check` und `git diff --check` erfolgreich. `npm test` ergab 1.633 bestandene und sechs übersprungene Tests. Die 62 Home-Tests bestanden vollständig. Ein früherer paralleler Lauf überschritt bei der bestehenden Workspace-Sichtbarkeitsprüfung das Zeitlimit. Die vollständigen Einzelläufe bestanden ohne Anhebung des Limits.
- In der Desktop-Entwicklungskopie mit 8.746 Markdown-Dateien zeigten 1.200, 740, 600 und 390 Pixel Inhaltsbreite 4/3/2/1 Bereichsspalten und 3/2/2/1 untere Spalten ohne globalen horizontalen Überlauf. Geprüft wurden berechnete Farben mit heller und dunkler Theme-Klasse und einer lokal überschriebenen Theme-Variable. Die ursprünglich sieben Einstellungsunterseiten ließen sich öffnen. **Konfigurieren** bei den aktiven Bereichen führte direkt zur richtigen Unterseite.
- Temporäre, synthetische Dateien im Entwicklungs-Vault prüften den nativen Editor, verzögertes Speichern, externe Dateiänderungen, Erhalt des lokalen Entwurfs bei Konflikt und stabilen Editor während der Aktualisierung. Plus erzeugte eine getaggte Datei. Die einfache Textvorlage ergab eine neue Datei. Notebook Navigator 3.5.0 mit API 2.0.0 markierte die richtigen Dateien. Der Graph-Einstieg öffnete Markdown und den vorhandenen rechten Graphen im Erkundungsmodus. Home blieb geöffnet. Die Testdateien wurden in den Papierkorb verschoben.
- Synthetische Termine prüften zwei überlappende Spuren, eine Aufgabe ohne Dauer, die Berliner Uhrzeit am Tag des Sommerzeitwechsels und getrennte Klickziele. Für diese synthetischen Tests wurden keine Server kontaktiert. Das mobile Prüfskript testet den Einstieg des Browser- und Produktionsbundles ohne Desktop-Module.

## Verbindungen und Darstellung am 31. Dezember 2026

- Die Browserabfrage scheiterte bei beiden eingerichteten Servern. Direkte HTTPS-Abfragen meldeten ohne Schlüssel HTTP 401, mit den getrennten hinterlegten Schlüsseln HTTP 200 für Read-Artikel und OpenTodo-Arbeitsbereiche. Die freigegebenen Leseprüfungen in Obsidian zeigten vier Aufgaben und drei Artikel. Arbeitsbereiche, Listen, Quellen und Kalenderabonnements waren über die Einstellungsseiten abrufbar. Ein erster Durchlauf des Aufgabentests meldete einen Fehler, zwei Wiederholungen bestanden. Es wurden keine Serverdaten geändert.
- Ein einziger Arbeitsbereich wird automatisch verwendet. Bei mehreren ist eine Auswahl nötig. Ohne gespeicherte Listen zeigt Home die neuesten offenen Aufgaben des ausgewählten Arbeitsbereichs. Die früheren Zuordnungen Dringend und Neu werden in die erste und zweite Listenauswahl migriert. Die Auswahl enthält Eingang, aktive Projekte und gespeicherte Listenansichten des Arbeitsbereichs. Read filtert optional über Ordner und Quelle.
- Die Weboberflächen enthielten die Direktlinkformate `/task/{id}` und `/?item={id}`. Die Klickprüfung erfasste nur, ob beide Vorschauen die Eintragskennung übergeben. Die URL-Erzeugung wurde mit Testdaten geprüft. Die angemeldeten Zielseiten wurden nicht geöffnet, um den Lesestatus zu erhalten.
- **Größe der Bereiche** zeigte vier Regler für die aktiven Bereiche sowie je einen für Aufgaben, Read und letzte Notizen (1 bis 50). Vorhandene Werte blieben erhalten. Obsidian stellt nur eine begrenzte Historie bereit. Bei 1.200, 940, 650, 490, 390 und 310 Pixeln blieben die Zeitbeschriftungen ohne Überschneidungen, horizontalen Überlauf oder Anschnitt. Die Zahl der sichtbaren Beschriftungen betrug 13, 13, 6, 6, 6 und 3. Ab 490 Pixeln abwärts erschien die zusätzliche Terminliste.

## Prüfung des verfeinerten Dashboards

- In separaten Einstellungsentwürfen wurden Projekte und Read-Ordner automatisch geladen und ausgewählt. Der Wechsel zwischen Artikelliste und Einzelartikel funktionierte. Es wurden keine dieser Einstellungen gespeichert. In der Entwicklungskopie lieferte der Lesemodus Artikeltext ohne eingebettete aktive Inhalte. Die normale Vorschau zeigte vier Aufgaben und drei Artikel.
- Die Schaltfläche für den Lesestatus verwendet die Änderung [state = read](https://github.com/OpenTodoApp/OpenTodoRead/blob/e3f468792dfd91b9b7abc92aa4f0b9f994dde206/web/src/Reader.tsx#L691-L702). Der Lesemodus verwendet beim Abruf [Purpose = prefetch](https://github.com/OpenTodoApp/OpenTodoRead/blob/e3f468792dfd91b9b7abc92aa4f0b9f994dde206/internal/server/items.go#L336-L364). In Home gilt die Reihenfolge der neuesten ungelesenen Artikel der gefilterten Auswahl. Die Reihenfolge bleibt bis zur manuellen Aktualisierung erhalten.
- Der Statuswechsel betrifft genau einen Artikel. Erst HTTP 204 gibt den nächsten frei. Fehlende Bestätigung, Umleitung, Doppelklick, wirkungslose Buchstabentasten, Liste ohne Schreibfunktion und erneuter Abruf nach gescheitertem Laden des Folgeartikels wurden mit simulierten Antworten geprüft. Die echte Read-Installation wurde nur lesend verwendet.
- Bei 295 bis 1.200 Pixeln Inhaltsbreite blieben die Spalten ohne horizontalen Überlauf. Aufgaben-, Artikel- und Notiztitel hatten die normale Textfarbe. Die Notizzeilen waren in der gemessenen Desktop-Darstellung 31 Pixel hoch. Auf schmalen Flächen waren die Kontextschaltflächen ohne Hover sichtbar. Physische Mobilgeräte wurden nicht geprüft.
- Die frühere Meldung bei jeder Serienaufgabe war auch bei fehlendem Bezug zum heutigen Tag sichtbar. Der neue Hinweis gilt für ausgelassene zeitgebundene Serienaufgaben am angezeigten Tag. Die Datenquelle für Termine ist OpenTodo. Eine direkte Google-Anmeldung oder ein Abgleich mit dem ursprünglichen Google-Kalender fand nicht statt. Fehler bei der Übernahme, fehlende Kalender und ungültige Zeiten werden getrennt angezeigt. Die Zeitleiste ist auch ohne Einträge vorhanden.

## Layout, Eintragslisten und Editor

- Am 31. Dezember wurden in Obsidian Desktop unsichtbare Kopien der Home-Ansicht mit synthetischen Artikeln bei neun Kombinationen aus Breite und Höhe geprüft. Die Breiten lagen zwischen 320 und 1.210 Pixeln, die Höhen zwischen 480 und 1.220 Pixeln. Ein kurzer Text und ein Text mit über 140.000 Zeichen ergaben bei jeder Panelgröße dieselbe Gesamthöhe und dieselben Positionen und Höhen der drei unteren Spalten. Die interne Scrollposition änderte sich unabhängig vom äußeren Container. Die Schaltfläche blieb oberhalb des Textes. Der berechnete Wert von `overscroll-behavior-y` war `contain`.
- Im 982 × 1.001 Pixel großen aktiven Home-Tab benötigte der lange Artikel keinen äußeren Scrollbereich. Niedrige und schmale Panels ließen sich weiterhin als Ganzes scrollen. Unter 650 Pixeln stehen die Werkzeuge und der Editor untereinander. Die oberen Bereiche, Listen und der Kalender dürfen die benötigte Mindesthöhe weiterhin verändern.
- Drei isolierte Einstellungsentwürfe prüften die eingeklappten Listen, Öffnen und Schließen eines Formulars und die Reihenfolge. Die Graph-Auswahl verwendete einen einzigen Standardwert und den Dateinamen für unbenannte Einträge. Das Löschen des Standardziels im Entwurf hob die Auswahl auf. Die gespeicherten Werte blieben unverändert.
- Die freie Notiz verwendet die bestehende eingebettete Obsidian-Editor-Klasse. Die dateilose Prüfung derselben Klasse bestätigte Live Preview, Quellmodus, Markdown-Formatierung über den nativen Fett-Befehl, den Wikilink-Auslöser und einen CodeMirror-Änderungslistener. Die tatsächliche freie Notiz hatte einen Dateikontext und kein HTML-Textarea. Für 3, 6 und 12 Zeilen betrugen die gemessenen inneren Editorhöhen 72, 144 und 288 Pixel. Das Einbetten nutzt interne Obsidian-Schnittstellen. Erweiterungen, die zwingend eine eigenständige MarkdownView erwarten, sind separat zu prüfen.

## Automatische Startseite

`src/main.ts` erfasst den Layoutzustand vor dem Laden der Einstellungen. `HomeActivation` verarbeitet den Start höchstens einmal. Die automatische und die manuelle Öffnung teilen sich eine laufende Operation. Der Dienst wählt ausschließlich Tabs aus dem Hauptbereich aus, berücksichtigt zurückgestellte Ansichten und überwacht während der automatischen Öffnung konkurrierende Blatt- und Dateiwechsel. Der Metadatenindex wird nach der Layoutfreigabe in Schritten zu 500 Dateien aufgebaut. Die Startlogik verändert keine Obsidian-Startvorgabe.

Obsidian Desktop 1.16.2 meldete folgende Zeiten über **Über → Startvorgang → Jetzt überprüfen**. Vier freigegebene Neuladungen derselben Entwicklungskopie mit 9.210 Dateien und 31 aktiven Community-Plugins wurden nacheinander ausgeführt. Die Vergleichsbasis ist derselbe Build mit deaktivierter Auto-Öffnung. Es handelt sich um Vault-Neuladungen innerhalb der laufenden Anwendung. Ein Neustart des Betriebssystems oder des gesamten Obsidian-Prozesses wurde nicht gemessen.

| Start | Gesamt | Workspace | Community-Plugins | Ergebnis |
| --- | ---: | ---: | ---: | --- |
| Automatik aus, erster Lauf | 2.487 ms | 349 ms | 1.177 ms | Kein Home-Tab |
| Automatik aus, zweiter Lauf | 1.890 ms | 300 ms | 693 ms | Kein Home-Tab |
| Automatik an, ohne Home im Layout | 1.848 ms | 296 ms | 661 ms | Ein zentraler Home-Tab im Vordergrund |
| Automatik an, gespeichertes Home im Hintergrund | 1.939 ms | 303 ms | 780 ms | Vorhandenes Home im Vordergrund, kein Duplikat |

Die Stichprobe ist klein und die übrigen Plugin-Ladezeiten schwanken. Daraus lässt sich keine Beschleunigung oder präzise Zusatzlast ableiten. Alle drei Markdown-Tabs und die beiden geöffneten Docks blieben erhalten. Bei einem separaten Plugin-Reload mit beiden Schaltern an blieb der bisherige Markdown-Tab aktiv. Der gemeinsame Dienst bestand in Obsidian auch die Prüfung mit mehreren parallelen Öffnungen. Die gespeicherten Schalter sind in der Entwicklungskopie aktiv. In einem neuen Vault bleiben beide aus.

Die öffentliche Workspace-API liefert kein eindeutiges Startziel für alle URI- und Betriebssystemaufrufe. Der Guard respektiert beobachtete Navigation während der Initialisierung. Bereits vor dem Layout-Ready-Ereignis abgearbeitete externe Ziele lassen sich nicht sicher erkennen. URI-/OS-Aufrufe, tägliche Notizen, konkurrierende Workspace-Plugins und der Wechsel zwischen Kaltstart und Resume auf Mobilgeräten bleiben als reale Testfälle offen.

## Offene Abnahme

- Es fehlen die versionsgebundenen OpenAPI-Dateien und Frontend-Router der eingesetzten OpenTodo- und Read-Server. Sonderfälle bei Berechtigungen, Verschlüsselung, Kalendergrenzen, die Navigation im angemeldeten Browser und das offizielle Theme-Schema sind noch zu prüfen. Die Bestätigung des Lesestatus auf einer echten Installation wurde bewusst ausgespart. Alle Schreibtests liefen mit simuliertem Server. Der Theme-Export liefert eine lokale JSON-Datei mit den vier Grundfarben. Es erfolgt kein automatischer Import.
- Serienaufgaben werden ausgelassen und als unvollständig gemeldet. Zeitzonen über Gerätezeit und UTC hinaus benötigen die native Temporal-API. Nicht auflösbare Uhrzeiten werden ausgelassen. Mobilgeräte erhalten HTTPS-Links. Der tatsächliche Kalenderstart hängt vom Gerät und der konfigurierten URL ab.
- Die vollständige Editor-Parität einschließlich weiterer Editor-Erweiterungen, echte Sync-Dienste, Templater-Vorlagen mit Dialogen und Umbenennungen, konkurrierende Ordner-Templates, stark abweichende Community-Themes und physische iOS-/Android-Geräte sind noch offen. Ein bereits an eine andere Position verschobener Graph bleibt dort und Home zeigt einen Hinweis.

# Prüfstand für Release 0.0.15

Am 20. Dezember 2026 mit Node 22.16 und Obsidian im Entwicklungsvault geprüft. Die Mindestversion bleibt 1.15.0.

- 1.513 Tests bestanden, sechs optionale Modelltests übersprungen. Produktionsbuild, TypeScript, Lint, mobile Einstiegspunkte und Release-Prüfung bestanden. Auf physischen Mobilgeräten steht der Test noch aus.
- In beiden Speicherarten lassen sich Begleitnotizen unter bisher ungenutzten Überschriften anlegen. Der Test wechselt zwischen Gliederung, klassischer Mindmap und Werkstatt und kontrolliert die Zuordnungen nach einer Umbenennung. Der separate Ansichtswechseltest deckt auch Lineage und parallele Änderungen ab.
- Die [EOME-Prüfung](EOME-VALIDIERUNG.md) beschreibt die neue Syntax, die Bedienung und die Grenzen beim Übertragen ins eigenständige Projekt. Der Patch ließ sich gegen den unveränderten Stand `0d828e3` prüfen.

# Prüfstand: Release 0.0.14

Stand: 10. Dezember 2026. Manifest, npm-Paket, Lockdatei und Versionszuordnung: 0.0.14 / Obsidian 1.15.0.

- Alle `!important`- und `:has()`-Regeln aus dem Plugin-Stylesheet entfernt. Veraltete interne Tab-Regeln gelöscht; native Obsidian-Tabs bleiben unverändert.
- Gemeldete CSS-Deklarationen ersetzt: Grid-Abstände über `gap`, Druckschutz über `page-break-inside`, unsichtbare Strukturüberschriften ohne `clip-path`, einfache Unterstreichung/Durchstreichung ohne optionale Farb-/Dicken-Deklarationen. Die Mindestversion bleibt 1.15.0; die eingesandte Browserwarnung nennt eine ältere Prüfbasis (1.11.4).
- Tetrader-Flügel und Kurzbefehl-Kontextauswahl verwenden explizite Zustandsklassen. CodeMirror-Geometriepuffer werden gezielt am Widget markiert. Verborgene Begleitflächen werden durch den abschließenden spezifischen Selektor versteckt.
- Die eingebetteten Lineage-Spacer verwenden die Host-Abmessung ohne wichtige CSS-Deklaration; die feste native `100vw`-Breite wird ausschließlich innerhalb dieses Hosts entfernt. Beobachter werden beim Schließen freigegeben; Standalone-Ansichten bleiben unverändert. Lineage behält seine eigenen nativen Schaltflächengrößen.
- Neuer CSS-Check läuft über `npm run lint:css` und als Teil von `npm run lint`. Er prüft die konkret beanstandeten Konstrukte; er ersetzt keinen erneuten Scan im Obsidian-Verzeichnis.
- Automatisiert: 1.443 Tests erfolgreich, sechs optionale Modelltests übersprungen; Build und Lint erfolgreich.
- Native Tetrader-Prüfung: direkte Textbearbeitung, Cursor, Zeilenumbruch, Feldwechsel, Einfügen/Abbrechen, Drag-and-drop, Undo/Redo, Konfliktschutz, helle/dunkle Ansicht und stabile Textgeometrie erfolgreich. Das geladene Stylesheet wurde auf den neuen Stand geprüft.
- Native Agentur-Prüfung: dateiloser Markdown-Editor, Formatierung, Cursor/Teilauswahl, erhaltene Auswahl nach Aktualisierung, lokale Bearbeitung und Umschaltung Live Preview/Quelle/Lesen erfolgreich. Notizen, Benutzerverlauf und Einstellungen bleiben dabei unverändert. Ausgeblendete Begleitflächen wurden mit der geladenen CSS im Workspace- und Vollbild-Container geprüft.
- Die weitergehende native EOME-/Lineage-Prüfung stoppt an ihrer Voraussetzung `eome024OrNewer`, die die installierte EOME-Version nicht erfüllt. Deren nachgelagerte Integrationsprüfungen sind deshalb für diesen Stand nicht bestätigt; die isolierte Lineage-Spacer-Regression besteht.
- Die separate EOME-Kontrastprüfung meldet `dark-eome-linkContrast` im aktiven Theme sowohl mit veröffentlichter 0.0.13-CSS als auch mit der bereinigten CSS. Dieser bestehende Befund wurde durch Gegenprüfung eingegrenzt; Theme-/Linkfarben wurden dafür nicht überschrieben.

# Prüfstand: Release 0.0.13

Stand: 10. Dezember 2026. Manifest, npm-Paket und Versionszuordnung: 0.0.13 / Obsidian 1.15.0.

- Sieben eigene registrierte Ansichtstypen mit den gewünschten Lucide-Icons; jede Ansicht erzeugt genau ihren eigenen Bereich. Die interne Tab-Leiste entfällt. Alte `emergence-workspace`-Layouts werden auf die Graph-Ansicht umgestellt.
- „Gemeinsam öffnen“ wählt die Kombination für den bestehenden Befehl `open-workspace` und das Ribbon-Symbol. Standard: Begleitdokument, Graph, Agentur. Bestehende Tabs behalten ihren Ort; deaktivierte Funktionen werden übersprungen. Zusätzliche Einzelbefehle öffnen Graph, Agentur und Suche; vorhandene Befehls-IDs bleiben stabil.
- Sitzungszustand für geschlossene Ansichten: Prompt, Ergebniswahl, Diagrammentwurf und Undo/Redo bleiben im Speicher; Layoutzustände enthalten keine Prompt- oder Diagrammtexte. Bei veränderter oder fehlender Originaldatei wird der erhaltene Diagrammentwurf ungebunden wieder geöffnet. Das Schließen einer Ansicht invalidiert keine Prüfungen anderer Ansichten und bricht keine Codex-Aufträge ab.
- Automatisiert: 1.439 Tests erfolgreich, sechs optionale Modelltests übersprungen. Build, Lint und mobiler Browser-/Einstiegstest erfolgreich. Kein physischer iPhone-/iPad-Test.
- Native Agentur: entfernbare Kontext-Labels, kontrastreicher Senden-Pfeil und feste Ablageziele bei 100 Begriffen in 320/390/736 Pixeln erfolgreich. Native Markdown-Antworten: Cursor, Teilauswahl, erhaltene Auswahl nach Aktualisierung, lokale Bearbeitung und alle drei Modi erfolgreich.
- Dokumentation: READMEs Deutsch/Englisch mit gleicher Struktur neu geschrieben; technische Agentur-Verträge in separaten zweisprachigen Anleitungen. Relative Links geprüft.
- Native Prüfung: `npm run test:workspace` prüft die sieben echten Ansichten, Wiederverwendung, Settings-Auswahl und Schließen/Wiederöffnen eines ungespeicherten Diagramms. Notizinhalt, Dateien, Benutzerhistorie und Theme werden verglichen. Kein Modellaufruf.

# Prüfstand: Korrektur der Tab-Sichtbarkeit nach 0.0.12

- Apple-Übergabe: atomare Sperre bis zum finalen Callback, auch über Kurzbefehle/Agentur-Modi und Neustarts hinweg; Fortschritt/Teilantworten lösen sie nicht. Lokale Arbeit bleibt möglich. Explizite Freigabe für einen bereits in Apple beendeten Auftrag, ohne ihn erneut zu starten. Tests ohne echte Modellanfragen prüfen konkurrierende Starts, Rückmeldungen, Persistenzfehler und UI. Kein Nachweis, dass der frühere Apple-Ausfall durch ein Limit oder diese bisherige Lücke verursacht wurde.

Stand: 9. Dezember 2026. Die Agentur-Flexregel überschrieb die Sichtbarkeit eines bereits als hidden markierten Panels. Dadurch blieb die Agentur beim Wechsel zu nachfolgenden Tabs im Layout und verdeckte deren Inhalt. Die Flexregel gilt jetzt ausschließlich für sichtbare Agentur-Panels; die gemeinsame Hidden-Regel folgt den ansichtsspezifischen Styles.

- Native Wechsel von Agentur zu Mermaid, Argdown, Tetrader, Suche, Graph und Begleitdokument: genau ein sichtbares Panel im Viewport. Vorhandene Notiz, Einstellungen und Ergebnisliste unverändert.
- Automatischer Regressionstest gegen das vollständige Produktions-Stylesheet mit wiederholten Tabwechseln; kein isolierter Nachbau der CSS-Regeln.
- Aufbewahrung bleibt bei 20 Aufträgen ohne zusätzliche Tagesfrist. Regressionstest prüft das Verdrängen des ältesten abgeschlossenen Auftrags und den Schutz laufender Aufträge. Einstellungshinweis korrigiert.
- Konfigurierter Apple-ChatGPT-Kurzbefehl: kurze künstliche Frage und künstliche vorherige Antwort von rund 3.000 Zeichen über CLI erfolgreich. Zusätzlich derselbe tatsächliche URL-/Callback-Weg aus der Agentur mit zwei isolierten Testaufträgen erfolgreich; keine Notizinhalte übertragen, Benutzerhistorie unverändert. Temporärer Test-Protokollhandler wird beim anschließenden Plugin-Neuladen entfernt. Der vom Benutzer beschriebene sporadische Apple-Modell-Verbindungsfehler wurde nicht reproduziert; seine Ursache ist nicht als behoben verifiziert.

# Prüfstand: Release 0.0.12

Stand: 9. Dezember 2026. Manifest, npm-Paket, Lockdatei und Versionszuordnung verwenden **0.0.12 / Obsidian 1.15.0**. Die automatisierte Testsuite besteht mit **1.416 erfolgreichen Tests in 143 Dateien**; sechs optionale Modelltests beziehungsweise eine Datei werden übersprungen. Produktionsbuild und Lint sind erfolgreich. Die abschließende Release-Prüfung erzeugt die einzelnen Plugin-Dateien und SHA-256-Prüfsummen; der Veröffentlichungsworkflow prüft die heruntergeladenen GitHub-Dateien vor dem Freigeben erneut.

- Native Obsidian-Prüfung: gemeinsamer Agentur-Composer, lokale Fragen, vorherige Antwort, Modi und Modellwahl; Layout bei 320/390/736 Pixeln; keine automatischen Antwortnotizen und keine Änderungen am Dokumentlayout.
- Native Markdown-Prüfung: dateiloser Obsidian-Editor, Formatierung, Cursor/Teilauswahl, erhaltene Auswahl nach Aktualisierung, getrennte lokale Bearbeitung, Live Preview/Quelle/Lesen. Die ursprüngliche Antwort bleibt gespeichert.
- Native Callback-Prüfung: echter Obsidian-Protokollaufruf mit Teilantwort, Text und Bild, Abschluss, Bild-Speicheraktion und einem sichtbaren Ergebnis. Kein produktiver Benutzer-Kurzbefehl wurde automatisiert ausgeführt. Die Apple-Intelligence-Ausgabe muss im Benutzer-Kurzbefehl auf Text eingestellt sein; der komplette Ablauf dieses Benutzer-Kurzbefehls ist nicht als erfolgreich verifiziert dokumentiert.
- Native Codex-Prüfung mit vorhandener ChatGPT-Anmeldung: Modellliste, zwei künstliche Nachrichten mit erfolgreicher Gesprächsfortsetzung und eindeutigem Gesprächszweig, echtes generiertes Testbild mit Vorschau sowie Schema-validierte Ideenvorschläge aus einer vollständig künstlichen Quelle. Testantworten wurden nicht in die Benutzer-Ergebnisliste übernommen. Gewöhnliche Codex-Gespräche werden von der CLI selbst lokal gespeichert.
- Native lange Liste: 100 künstliche Vorschläge; feststehende Ziele außerhalb des Scrollbereichs, Scrollen bis zum Ende und Drag-and-drop des letzten Begriffs bei 320/390/736 Pixeln geprüft. Senden-Pfeil im aktiven Theme mit Kontrast 5,56:1; Entfernen-Label bei Fokus sichtbar. Notiztext, Theme, Benutzereinstellungen und vorhandene Ergebnisse bei isolierten UI-Prüfungen unverändert.
- Mobile: Browser-Build für Safari 16.4+ und Laden des Produktionsbundles mit iOS-Plattformflags ohne Node-Globals oder Desktop-Dateisystemmodule geprüft. Kein physischer iPhone-/iPad- oder Android-Gerätetest. Touch-Gesten, Bildschirmtastatur, Fremdplugin-Ansichten und große Diagramme bleiben offene Geräteprüfungen. Codex läuft nur am Desktop.

# Prüfstand: Release 0.0.11

Stand: 7. Dezember 2026. Manifest, npm-Paket und Lockdatei verwenden 0.0.11; Obsidian Desktop ab 1.15.0. Produktionsbuild und Lint erfolgreich. Die vollständige Testsuite besteht mit **1.308 erfolgreichen Tests in 134 Dateien**; sechs optionale Modelltests beziehungsweise eine Testdatei werden übersprungen. Der Produktions-Audit meldet keine bekannten Schwachstellen. Die Release-Prüfung mit `RELEASE_TAG=0.0.11` prüft Version, Tag, Bundle-Syntax, fehlende lokale Quellpfade, einzelne Assets und SHA-256-Prüfsummen.

- Aufgabenmarken werden aus dem Hauptdokument gelesen und unabhängig von vorhandenen Begleitdokumenten in die Gliederung eingefügt. Tests decken offene und erledigte Aufgaben, leere Beschriftungen, verschachtelte und nummerierte Listen sowie Zitate ab. Eigenschaften, Code, Kommentare, HTML-Blöcke und abgesetzte Formeln erzeugen keine Aufgabenmarken.
- Navigationstests prüfen Klicks, Pfeiltasten, die nächstgelegene Marke bei dicht beieinanderliegenden Linien, Dokumente ohne Überschriften, unveränderte Überschriftenhierarchien und das Entfernen alter Event-Handler.
- Die globale Anzeige erledigter Checkboxen und beide nativen Farbwähler sind auf Deutsch und Englisch definiert. Tests prüfen sofortige Anzeigeänderungen, getrennte Farbwerte, Validierung, schnelle aufeinanderfolgende Speicherungen und Rücknahme fehlgeschlagener Schreibvorgänge.
- Ohne Begleitdokument entstehen durch Aufgabenmarkierungen weder Begleitdateien noch Änderungen an Markdown-Quellen. Quelldateiereignisse und ungespeicherte Editoränderungen aktualisieren Aufgabenstatus und Navigationspositionen. Ein Aufgabenindex hält nur den letzten Quellstand vor; Begleitnotizänderungen kopieren unveränderte Editorquellen nicht erneut.
- Alte Positionsmarken-Titel werden als normale Überschriften behandelt; gespeicherte Markennamen bleiben lesbar. Ausschlüsse und die zugehörigen Notizen bleiben erhalten. Es gibt keine neuen Dokument-Checkbox-Regeln oder Layoutänderungen am Hauptdokument.

# Prüfstand: Release 0.0.10

Stand: 1. Dezember 2026. Manifest, npm-Paket und Lockdatei verwenden 0.0.10; Obsidian Desktop ab 1.15.0. Produktionsbuild, Lint und 1.294 automatisierte Tests erfolgreich, sechs optionale Modelltests übersprungen. Produktions-Audit ohne bekannte Schwachstellen. Release-Prüfung für Version, Tag, individuelle Assets, Bundle-Syntax und SHA-256-Prüfsummen erfolgreich.

- Fokuswechsel verwenden den Editor aus dem Ereignis statt eines möglicherweise noch veralteten Workspace-Zustands. Ein während eines Lesevorgangs gewechseltes Dokument wird anschließend nachgeladen.
- Die Gliederungsnavigation übernimmt Metadaten direkt und nutzt bei ungespeicherten Überschriften den vorhandenen Editor-Syntaxbaum. Das Laden und Speichern von Begleitnotizen läuft davon getrennt. Unveränderte Gliederungen werden nicht erneut gelesen; reine Positionsänderungen erhalten die vorhandenen Zeilen und Drag-Ziele.
- Die Anlageaufforderung über der Gliederung entfällt. Neue Begleitdokumente bleiben über die Dokumentaktionen und vorhandenen Befehle erreichbar.
- Der Betriebsstatus steht ausschließlich auf Abruf unter **Betriebsstatus anzeigen** im nativen Optionsmenü der Emergence-Ansicht. Der Dialog aktualisiert seine lokalen Diagnosedaten während er geöffnet ist, beendet seine Registrierung beim Schließen und wird beim Schließen der Ansicht ebenfalls beendet. Die Tab-Leiste enthält in keiner Ansicht einen Statusblock.
- Native Prüfung mit zwei sichtbaren Editorbereichen und je 101 Überschriften: wiederholte Wechsel zwischen einer Quelle mit freiem Begleitdokument und einer Quelle ohne Begleitdokument, Änderungen an Überschriften, normale Texteingabe mit unveränderten Gliederungszeilen sowie Entfernen der letzten Überschrift erfolgreich. Letzte native Prüfung des Release-Builds: Fokuswechsel 33–50 ms, Überschriftenänderungen 43–312 ms. Die Werte beziehen sich auf diese Testumgebung.
- Beide Begleitdokument-Speicherformen, unveränderte Quelltexte, Einfügen/Undo von Positionsmarken sowie das Ausbleiben verzögerter Speicherfehler nach der Testbereinigung direkt in Obsidian geprüft. Menü-Handler und sichtbarer Diagnosedialog einschließlich Listener-Abmeldung geprüft; vorhandene Diagrammentwürfe bleiben beim Entwicklungs-Reload erhalten.

# Prüfstand: Release 0.0.8

Stand: 27. November 2026. Manifest, npm-Paket und Lockdatei verwenden 0.0.8; Obsidian Desktop ab 1.15.0. Produktionsbuild, Lint und 1.209 automatisierte Tests erfolgreich; sechs optionale Modelltests übersprungen. `npm audit --omit=dev --audit-level=high` meldet keine bekannten Schwachstellen. Die Release-Artefakte werden mit Manifest, Versionszuordnung, Bundle-Syntax und SHA-256-Prüfsummen geprüft.

Die zusätzliche Titelzeile im Seitenpanel ist entfernt; der aufklappbare Betriebsstatus sitzt neben den Tabs. Native Prüfung im Typomagical-Theme: **29 px** geschlossene Kopfzeile, sieben einzeilige Tabs und funktionierendes Auf-/Zuklappen.

## Ergänzung: gemeinsamer Graph-Konfigurationsbereich (27. November 2026)

Die Graph-Seite enthält einen gemeinsamen Bereich **Graph konfigurieren** mit interaktiver Vorschau und dauerhaft sichtbarem Formular. Bei ausreichender Breite stehen beide nebeneinander, bei schmaler Breite untereinander. Der zwischenzeitliche Popover-Ansatz ist entfernt; es gibt keinen zweiten Bearbeitungsdialog und keine automatisch geöffnete Unterseite. Die Auswahl **Bereich** und ein Klick in der Grafik steuern denselben Formularzustand, einschließlich ausgeblendeter Bereiche.

Feldzuordnung, **Anordnung** und **Anzeige** sind getrennte Formulargruppen. Position und Reihenfolge stehen gemeinsam unter Anordnung. Die Reihenfolge wird nur bei mehreren sichtbaren Bereichen an derselben Position angeboten und verwendet **An erster Stelle** bzw. **Nach „…“**. Die Hierarchieebenen werden nur im Formular eingestellt; die Vorschau zeigt denselben Wert als Text. Textfeld und Tastaturfokus bleiben bei Vorschauaktualisierungen erhalten. Das vorhandene Datenformat und der explizite Speichern-/Verwerfen-Ablauf bleiben erhalten.

Produktionsbuild, Lint und 1.209 automatisierte Tests erfolgreich, sechs optionale Modelltests übersprungen. Die native Prüfung über `scripts/graph-branch-editor-native-check.mjs` besteht mit **101 Prüfpunkten** und acht Bildschirmaufnahmen (Deutsch/Englisch × hell/dunkel × 280/640 Pixel); sie verwendet tatsächliche Mausklicks, prüft die Reihenfolge mit mehreren Nachbarn, ausgeblendete Bereiche, die unveränderten ZotLit-/Notiztextquellen und das gemeinsame Formular in beiden Sprachen und Themes. Benutzerkonfiguration, bestehender ungespeicherter Entwurf und Theme werden anschließend wiederhergestellt; keine Testnotiz wird angelegt.

Der Entwicklungs-Reload kann einen geschlossenen ungespeicherten Einstellungsentwurf ausdrücklich im Arbeitsspeicher übernehmen und identisch wiederherstellen. Ohne diese ausdrückliche Option bleibt die bestehende Abbruchsperre aktiv; geöffnete Settings und laufende Speichervorgänge werden weiterhin nicht übergangen.

## Ergänzung: Markereinfügung, globale Vorgaben und Übersetzungen (27. November 2026)

- Neue kompakte Aktion neben **Gliederung**: Einfügung am echten Cursor des Hauptdokuments; mehrere konfigurierte Namen öffnen eine Auswahl. Ein normaler Undo-Schritt macht die Einfügung rückgängig. Ohne geöffneten Quelleditor ist die Aktion deaktiviert. Codeblöcke und Frontmatter werden vor jeder Einfügung anhand des bestehenden Editors geprüft.
- Native globale Einstellungen: Vorgaben für Markernamen und ausgeschlossene Titel neuer Begleitdokumente, Einfügeebene, Mindestintervall für Positionsaktualisierungen sowie optionale Zielzeichenzahl. Bestehende dokumentbezogene Regeln und Zielzahlen bleiben erhalten. Schnelle Feldänderungen werden serialisiert; fehlgeschlagene Speicherungen werden zurückgenommen.
- Produktionsbuild und Lint erfolgreich; **1.209 automatisierte Tests bestanden**, sechs optionale Modelltests übersprungen.
- Erneute native Drag-and-drop-Prüfung mit **540.170 Zeichen**: 28 erfolgreiche Prüfpunkte, sofortige Zielmarkierung auch bei ausgewählter Überschrift, externe Ablage sowie Verschieben kompletter Unterbäume mit Undo. Im lokalen vorbereiteten Test lagen die Zielmarkierung bei 0,7 ms und die drei externen Drops bei 13,8–23,6 ms; keine zusätzliche Quellanalyse oder Zeichenzählung. Dies ist ein synthetischer Chromium-Test, keine erneute Messung eines echten Zotero-Vorgangs.
- Vollständige Katalogparität zwischen Deutsch und Englisch einschließlich Parametern, Beispielen, Hilfen und Fehlermeldungen. Zusätzlich Quellcodeprüfung der direkten UI-Textzuweisungen in 282 TypeScript-Dateien. Selbst eingegebene Titel werden nicht übersetzt.
- `scripts/companion-marker-insert-native-check.mjs`: **40 erfolgreiche Prüfpunkte**, realer Mausklick, native Undo-API, geschützte Einfügekontexte, Auswahl mehrerer Marken, beide Sprachen für alle sieben Tabs und die neuen nativen Einstellungsfelder sowie tatsächliche mehrzeilige Settings-Eingabe erfolgreich geprüft. Vier Bildschirmaufnahmen aus Deutsch/Englisch × hell/dunkel; ursprüngliches Typomagical, Sprache und Einstellungen anschließend exakt wiederhergestellt. Temporäre Testnotizen wurden entfernt. Die ursprüngliche Testfassung verwendete einen falschen Undo-Command, eine in Live Preview nicht erreichbare Frontmatter-Cursorposition und einen DOM-Selektor bei aktiven nativen Menüs; die korrigierte Prüfung verwendet öffentliche Editor-APIs und den passenden Testmodus.


Stand: 27. November 2026.

Die bisherige Prüfung verlangte eine mindestens 20 px hohe Marker-Klickfläche und übersah dadurch den sichtbaren Platzhalter. Im tatsächlichen Typomagical-Layout war die Markerzeile **30 px** hoch; zwischen den benachbarten Überschriften lagen dadurch **32 px**. Das war kein technisch notwendiger Abstand.

- Die Positionslinie liegt jetzt an einer bestehenden Zeilengrenze. Marker-Container und Control reservieren **0 px** Zeilenhöhe. Eine Klicktoleranz von 5 px verwendet vorhandene Zeilenränder; Dateischaltflächen und Ein-/Ausklappen haben Vorrang. Native Pointer-/Drag-Ereignisse gehen durch die dekorative Linie hindurch.
- Explizite Klärung des Nutzers: **Ausgeschlossene Überschriften bleiben sichtbar und navigierbar**, einschließlich ihrer normalen Hierarchie. Die zusätzliche Ausblendung und die darauf beruhende Änderung der Abschnittsgrenzen sind zurückgenommen. Nur Positionsmarken sind strukturell transparent.
- Dokumentbezogene Regeln stehen einmal im Root-Frontmatter unter `emergence-outline.ignore` und `emergence-outline.markers`. Keine neuen Kennungen im Hauptdokument, keine gespeicherten Navigations-/Positionsmarken-IDs. Bestehende Notizen und Kapiteldateien bleiben erhalten und beim Entfernen der Regel wieder zugeordnet.
- Der native Abstandsvergleich misst die Positionen sämtlicher sichtbarer Überschriften mit und ohne den Marker-Container. Damit wird das eigentliche Kriterium geprüft, statt nur die fehlende Beschriftung und eine große Klickfläche zu prüfen. Maus-, Tastatur- und Drag-and-drop-Prüfungen verwenden denselben Stand.
- **30 native Oberflächenprüfungen und 26 native Drag-and-drop-Prüfungen erfolgreich**. Der Abstandsvergleich ist in Hell und Dunkel identisch; eine echte Mausaktivierung nahe der Linie und die Tastaturaktivierung funktionieren. In der nativen Regression mit **540.170 Zeichen** bleiben externe Drops, interne Teilbäume und Undo erhalten. Die Klicktoleranz blockiert kein benachbartes Drag-Ziel. Erste Zielmarkierung ca. **0,9 ms**, externe Drops **10 / 27,9 / 39,8 ms** im vorbereiteten Testverbund.
- Die zuletzt ergänzte proportionale Darstellung verwendet ausschließlich vorhandene Zeichenpositionen im Markdown. Die Beschriftungen aller Positionsmarken im Abschnitt werden herausgerechnet. Die Linie wird über die tatsächliche Höhe zwischen den benachbarten Überschriften interpoliert und kann den Überschriftentext durchkreuzen; es gibt keine zusätzliche Anzeige.
- **42 native Oberflächenprüfungen** bestätigen 0 / 25 / 50 / 75 / 100 Prozent, unveränderte Zeilenpositionen, beide Themes sowie die Position bei gefaltetem Abschnitt. **28 native Drag-and-drop-Prüfungen** bestätigen externe Texte, interne Teilbäume und Undo bei deaktivierten Zeichenzählern und einer Quelle mit **540.170 Zeichen**. Erste Zielmarkierung ca. **0,8 ms**, externe Drops **9,1 / 18,5 / 18,6 ms** im vorbereiteten Testverbund.
- Textänderungen setzen ein Änderungsflag und höchstens einen einmaligen Marker-Timer. Die proportionale Position aktualisiert sich standardmäßig höchstens alle **fünf Sekunden**; ohne weitere Änderung folgt kein weiterer Lauf. Öffnen, Quellenwechsel und neue Markerzuordnungen initialisieren direkt. Tests prüfen anhaltende Eingaben, Leerlauf und das Abbrechen beim Ausblenden. Die vorhandene Zeichenzähler-Aktualisierung bleibt unverändert.
- Vollständiger automatisierter Lauf: **1.191 Tests erfolgreich**, sechs optionale Integrationstests übersprungen. Build und Lint erfolgreich.

# Prüfstand: Release 0.0.7 — Begleitdokument-Rückverweise

Stand: 26. November 2026.

- Standardmäßig werden nur automatisch erzeugte Begleitdokument-Zuordnungen aus den Rückverweisen des Emergence-Graph entfernt. Eigene Inhaltslinks bleiben erhalten, einschließlich zusätzlicher Links auf dieselbe Hauptdatei.
- Der Schalter unter Graph speichert sofort, synchronisiert einen geöffneten Einstellungsentwurf und aktualisiert vorhandene Graph-Ansichten. Ein fehlgeschlagenes Speichern stellt den vorherigen Wert wieder her.
- Der Filter verwendet ausschließlich `metadataCache.resolvedLinks` und vorhandene Frontmatter-Metadaten. Keine Vault-Lesevorgänge, neuen Dateimarkierungen oder Änderungen an Obsidians Rückverweisindex.
- Neun Prüfungen direkt in Obsidian mit eigens erzeugten Testdateien: echter Linkindex, Hauptdatei- und Kapitelzuordnung, zusätzliche Inhaltslinks, gerenderte Rückverweisliste, Ausschalten und erneutes Einschalten sowie unveränderter nativer Index. Testdateien werden anschließend entfernt.
- Build, Lint und **1.156 Tests erfolgreich**, sechs optionale Integrationstests übersprungen. Produktions-Audit: **keine bekannten Schwachstellen**. Typomagical beim Neuladen unverändert aktiv, 2.148.160 CSS-Zeichen.

# Prüfstand: Entwicklung — Gliederung laden und externe Drops

Stand: 26. November 2026.

**Am echten Zotero-Vorgang bestätigt:** Nach der Dateivorbereitung dauerten sechs
Drops auf sechs unterschiedliche Überschriften **70 / 48,6 / 44,5 / 40,9 / 40,6 /
34,3 ms**, einschließlich der vom Nutzer geprüften Pause. Der erneute Dateizugriff
vor dem Prüf-Callback benötigte 1,8–4,7 ms statt über einer Sekunde. Der Nutzer
bestätigt, dass die Sekundenverzögerung verschwunden ist. Temporäre Profiler,
Node-Async-Hooks und Diagnosebeobachter sind anschließend beendet worden.

Vorheriger Befund und verworfene Ansätze:
Zwei echte Drops benötigten 1.637 / 1.432 ms. Die Wartezeit vor dem Callback von
`vault.process` betrug 1.573 / 1.401 ms, danach 7 / 3 ms. CPU-Samples zeigen
überwiegend Leerlauf. Ein Vergleich mit deaktivierter Electron-Hintergrunddrosselung
änderte nichts (drei weitere Drops: 1.519 / 1.401 / 1.230 ms); die ursprüngliche
Einstellung wurde wiederhergestellt. Diese Hypothese ist damit verworfen.

Ein MessageChannel-Wechsel nach dem Eingabeereignis half ebenfalls nicht und ist
wieder entfernt. Aufzeichnung: langsame Drops 1.664 / 1.500 / 1.319 / 1.281 ms,
kurze Wiederholungen 53 / 37 / 35 ms; praktisch die gesamte Differenz steckt vor
dem Prüf-Callback. Die reine Transaktion ohne Änderung reproduziert den Effekt
nach einer Pause: 1.486 ms, danach dieselbe Datei in 1,6 ms; Warteschlange <1 ms.

**Ursache des Dateizugriffs nachgewiesen:** Drei noch nicht lokal materialisierte
Kapiteldateien hatten `st_flags = 0x40000060`, inklusive `SF_DATALESS = 0x40000000`
(nach Apples SDK `sys/stat.h`). Externes Python maß unabhängig von Obsidian/Zotero
3.223 / 1.091 / 1.001 ms im tatsächlichen Lesen von 598 / 645 / 661 Bytes;
Öffnen und Schließen lagen jeweils unter 0,2 ms. Node-Async-Hooks bestätigten
1.052 beziehungsweise 1.212 ms im `readFileHandle`-Leseschritt, nicht beim Öffnen,
Schließen oder in einer Graphberechnung. Obsidian’s RAM-Cache hatte die Inhalte
bereits, der abschließende geschützte Schreibweg fordert die Datei jedoch erneut
an. Deshalb war die Anzeige bereit, während dieser Zugriff erst beim Drop anfiel.

Der neue Stand bereitet die Begleitdateien bei sichtbarer Ansicht mit zwei
begrenzten, rein lesenden Hintergrundzugriffen vor. Für das aktuelle Hover-Ziel
steht ein dritter Platz zur Verfügung. Die Lesezugriffe laufen auf dem Desktop
über den öffentlichen Vault-Basispfad und Node-Dateilesen, damit sie Obsidian’s
Schreibwarteschlange nicht mit vorbereitenden Downloads füllen. Keine Timerabfrage,
keine eigene Cloud-API, keine zusätzlichen Dateien oder Markdown-Eigenschaften.
Mobil bleibt der bestehende Vault-Zugriffsweg erhalten. Alle eigentlichen Änderungen
prüfen weiter den aktuellen Inhalt in `vault.process`. Die native Nachprüfung hat alle 39 Dateien erfolgreich vorbereitet. Anschließend
benötigte derselbe unverändernde `vault.process`-Zugriff über sämtliche Dateien
0,2–10,1 ms (Mittel 0,96 ms), kein Zugriff mehr als 100 ms. 38 Gliederungspunkte
sichtbar, keine Fehlermeldung. Die sechs echten Nutzer-Drops auf unterschiedliche Ziele bestätigen nun
34,3–70 ms bis zur Speicherung; der Nutzer bestätigt die beseitigte Verzögerung. **1.143 Unit-Tests bestanden**, sechs optionale Modelltests übersprungen;
Produktionsbuild und ESLint erfolgreich. Acht zusätzliche Tests prüfen Begrenzung,
Priorisierung, Fehler, wiederhergestellte Dateien, Abbruch und schnelles Wiederöffnen.
Regelmäßige Graph-/Breadcrumbs-Abgleiche behalten ihre Invalidierungen, während
nur Begleitdokument oder Diagrammeditoren sichtbar sind. Graph, Suche und Feldideen
holen sie beim Öffnen nach; eine Analyse wartet auf den aktuellen Stand. Der
30-Sekunden-Takt rekonstruiert im verborgenen Zustand nicht mehr den Vault-Graph.

- **1.143 automatisierte Prüfungen bestanden**, sechs optionale Modelltests
  übersprungen. Produktionsbuild und ESLint erfolgreich.
- Der frühere Anzeigeweg wartete mit der vollständigen Gliederung auf alle
  Kapiteldateien und die Schreibwarteschlange. Nach einem Commit wurden sämtliche
  Dateien nochmals gelesen; Panel und Reader starteten weitere volle Lesevorgänge.
  Diese Wiederholungen sind entfernt. Die Gliederung erscheint aus dem Index vor
  den Kapitelinhalten. Unbekannte Eintragszahlen stehen vorübergehend auf „—“.
- Anzeigeaktualisierungen verwenden einen bestätigten RAM-Stand. Schreibaktionen
  lesen weiterhin die aktuellen Dateien, und `vault.process` kontrolliert den
  erwarteten Inhalt innerhalb der Schreiboperation. Erfolgreiche Schreibbytes
  werden erneut durch denselben Parser normalisiert, ohne alle Dateien nochmals
  zu lesen. Fehlgeschlagene Änderungen werden verworfen und frisch eingelesen.
- Neue Regressionen prüfen parallele Anzeigeanforderungen, blockierte Kapitel-
  und Schreibzugriffe, Dateiänderungen während des ersten Ladens und während
  eines Commits, unveränderte Markdown-Bytes, verspätete eigene Metadatenereignisse
  sowie bedienbare Drop-Ziele nach der vorgezogenen Gliederungsanzeige.
- **Wird gespeichert…** und die zusätzliche Frame-Wartezeit vor Outline-Drops
  sind entfernt. Keine zusätzlichen Entwurfsdateien und keine vorläufigen Karten.
- Am vorhandenen Dokument mit 38 Gliederungspunkten dauerten drei vorbereitete
  Aktualisierungen etwa **14,9 / 0,9 / 0,9 ms**, jeweils ohne Datei-Lesung.
  Das sind JavaScript-/DOM-Zeiten: Obsidian meldete das Fenster als verborgen.
  Ein `requestAnimationFrame`-Messversuch blieb deshalb ausstehend; er ist kein
  Beleg für eine langsame Dateilesung oder eine sichtbare Renderzeit.
- Ein erster nativer Drag-Prüflauf deckte fehlende Drop-Bindungen nach der
  vorgezogenen Gliederung auf. Die Korrektur trennt unbekannte Zähler von fehlenden
  Dateien; eine eigene Regression prüft die Bindung beim unveränderten Nachladen.
  Der aktuelle native Nachweis folgt unten.

# Frühere Messung: externer Zotero-Drag und Zielmarkierung

Stand: 26. November 2026.

- **1.114 automatisierte Tests bestanden**, sechs optionale Modelltests übersprungen.
  Produktionsbuild und ESLint erfolgreich. Tests decken Markierung auf `dragenter`,
  unverändertes Feedback bei wiederholtem Hover, externe Drag-Lebenszyklen,
  zurückgestellte laufende Leseoperationen, verborgene Tabs und Speicherbestätigung ab.
- **16 native externe Drag-Prüfungen bestanden**: Text und HTML werden mit echten
  Browser-Ereignissen ohne lokalen Dragstart angeboten. Gliederung, Eintragskarte,
  Zwischenlinie und Listenende sind bereits nach dem ersten `dragenter` markiert,
  ausdrücklich bevor ein `dragover` ausgelöst wurde. Die lokalen gemessenen
  Ereignisreaktionen lagen bei etwa 0,7–4,9 ms; dies sind keine garantierten Grenzwerte.
- **48 native Drop-Prüfungen bestanden**, einschließlich zwischenzeitlicher
  Speicherung während eines vom Haupteditor gestarteten Drags, stabiler Oberfläche,
  unverändertem Hauptdokument, vollständigen Unterbäumen, EOME-Farbfeldern sowie
  sichtbarer Speicheranzeige mit ein- und ausgeschalteten Abschnittsgrößen.
- Externe Drags aus Zotero werden beim Betreten erkannt. Ziele behandeln sowohl
  `dragenter` als auch `dragover`. Unveränderte Ziele werden nicht bei jedem Ereignis
  aus- und eingeblendet; Geometrie wird vor Änderungen an den Markierungen gelesen.
  Nach dem Verlassen bleiben keine Drag-Stile im Reader aktiv. Neue Einträge und
  Zähler erscheinen erst nach dem normalen erfolgreichen Schreibvorgang.
- Der Begleitbereich übernimmt während eines Drags keine zuvor gestarteten
  Leseergebnisse in die Oberfläche. Neu angeforderte automatische Graph-Abgleiche
  warten bis Drag-Ende. Bereits begonnene Modellarbeit kann weiterhin abschließen.
  Verborgene Graph- und Suchansichten werden nicht neu gezeichnet und holen den
  aktuellen Stand beim Öffnen nach.
- Bei echten Zotero-Vorgängen wurden `text/plain` und `text/html` angeboten.
  Die passiven Messungen erfassten weder Textinhalt noch bibliografische Daten.
  Ein langsamer Drop benötigte etwa **1.314 ms** bis zur Speicherbestätigung;
  davon entfielen etwa **1.280 ms** auf die Transaktions-/Obsidian-Schreibphase,
  etwa 5 ms auf die erste Lesung und 14 ms auf die Schreibplanung. Die betroffene
  Kapiteldatei und ihre Nachbarn waren jeweils kleiner als 5.000 Zeichen. Die genaue
  Ursache der langen Schreibphase ist noch nicht abschließend isoliert. Sie darf
  nicht als behobene Dateisystemverzögerung dargestellt werden. Die damals ergänzte
  Speichermeldung ist im nachfolgenden Stand wieder entfernt (siehe oben). Es
  entsteht weiterhin keine vorläufig als gespeichert ausgegebene Karte.
- Eine zunächst genannte feste Hover-Verzögerung von 400 ms ist **kein belastbarer
  Einzelmesswert**: Die erste passive Messung fasste gleichartige Ereignisse in
  diesem Zeitabstand zusammen. Maßgeblicher Nachweis für die Korrektur ist daher
  die direkte Prüfung des markierten Zustands vor dem ersten `dragover`.
- Der vollständige Reader-Durchlauf ist derzeit **nicht vollständig grün**:
  Ein Lauf endete bei der Prüfung des unveränderten Dummy-Hauptdokuments; ein
  weiterer bestand 140 Teilprüfungen und wurde beim Aktivieren des nativen Editors
  für Linkvervollständigung wegen fehlenden Fensterfokus unterbrochen. Ein erneuter
  Fokusversuch änderte daran nichts. Deshalb werden für diesen Stand ausdrücklich
  keine 284 vollständig bestandenen Reader-Prüfungen behauptet. Die gezielten
  Drop-Prüfungen bestätigen separat ein unverändertes Hauptdokument.
- Vorübergehende Mess-Listener und Browser-Debugger werden wieder entfernt;
  Rohmessungen liegen ausschließlich lokal unter `/tmp`. Typomagical bleibt im
  Original erhalten. Der Entwicklungs-Reload sichert dessen geladenes Stylesheet
  und stellt einen unerwartet geleerten Loadercache wieder her. Diese Absicherung
  ist Prüfcode und verändert keine Theme-Datei oder ausgelieferten Theme-Regeln.

---

# Prüfstand: Entwicklung — Drop-Latenz, Untereintrags-Pfeil und Zeichenziel

Stand: 25. November 2026.

- **1.095 automatisierte Tests bestanden**, sechs optionale Modelltests übersprungen.
  Produktionsbuild und ESLint erfolgreich. Neue Tests prüfen Cache-Grenzen,
  unabhängige Arbeitskopien, externe Änderungen bei warmem Cache, fehlende und
  falsch zugeordnete Kapiteldateien, höchstens acht parallele Dateilesungen,
  ausstehende Drops samt sofortigem Undo und Zielwerte in beiden Ablagemodi.
- **37 native Drag-Prüfungen bestanden**. Das Ziel ist auch auf einer bereits
  ausgewählten Überschrift durch eine vollständige Umrandung erkennbar. Nach dem
  Drop bleibt es bis zum Abschluss des Schreibvorgangs markiert; Einträge und
  Zahlen werden nicht vorzeitig als gespeichert angezeigt. Die Gliederungszeilen
  bleiben bestehen. EOMEs vier originale farbige Felder bleiben in beiden Themes
  erhalten; vollständige Unterbäume und gewöhnliche Obsidian-Links werden übernommen.
- **284 native Reader-Prüfungen bestanden**. Der sichtbare 16-Pixel-Rechtspfeil
  steht vor den rechts ausgerichteten Kartenwerkzeugen. Karten ohne Untereinträge
  reservieren keinen Leerplatz. Die tatsächlichen Positionen von Drag-Griff,
  Checkbox und Menü stimmen auf Karten mit und ohne Pfeil überein. Klickbarkeit,
  Maus-Cursorpositionen, Tastatur, Mehrfachauswahl, Gruppenaktionen und Undo geprüft.
- **144 native Größenprüfungen bestanden**. Ein Ziel lässt sich im Dokumentmenü
  oder über die Gesamtzahl setzen und durch Leeren entfernen. Nur das gemeinsame
  Begleitdokument beziehungsweise dessen Index erhält `emergence-character-target`;
  Hauptdokument und Kapiteldateien bleiben unverändert. Die Zielanzeige funktioniert
  auch mit ausgeschalteten Abschnittsgrößen. Zielwertwechsel, Überschreitung,
  Zähloptionen und Light/Dark-Layouts bei 280, 400 und 650 Pixeln sind geprüft.
- Aktuelle Dateiinhalte werden weiterhin gelesen. Begrenzte, ausschließlich im
  RAM gehaltene Caches sparen erneutes YAML-/Listenparsen identischer Textstände;
  Kapiteldateien werden mit höchstens acht parallelen Lesungen geladen. Alle
  Rollen-, Eltern-, ID-, Verfügbarkeits- und finalen Schreibprüfungen bleiben bestehen.
  Erfolgreiche Panelaktionen erzwingen keinen zweiten vollständigen Reload mehr,
  wenn bereits eine Speicherbenachrichtigung aktualisiert.
- Lokale Leistung mit **38 Kapiteldateien**, 84 Einträgen und über 500.000 Zeichen:
  Wiederholte Gliederungsdrops benötigen in zwei Messreihen im Median etwa
  **34 beziehungsweise 48 ms** (insgesamt etwa **24–77 ms**). Ein einzelner zuvor
  gemessener Gliederungsdrop benötigte etwa 81 ms; aktuelle erste Messungen etwa
  60–70 ms. Diese Werte sind Momentaufnahmen derselben lokalen Instanz, keine
  garantierten Grenzwerte. Reader-Drops benötigen zuletzt etwa **49–162 ms**.
- **Restbefund:** In EOME treten weiterhin einzelne Ausreißer von etwa
  **400–860 ms** auf, während wiederholte Drops teilweise etwa 58–75 ms benötigen.
  Während dieser EOME-Vorgänge bleiben Größenberechnungen, Zeichenindex-Durchläufe
  und Haupttextanalysen bei null. Die erfassten Lesezeiten enthalten auch Wartezeit
  des gemeinsamen Renderer-Threads; sie beweisen keinen reinen Dateisystemengpass.
  Ein zusätzlicher lokaler Chromium-Profilerlauf und die Prüfung des installierten
  Codes zeigen konkurrierende Ansichts-/Grapharbeit. Die genaue Ursache sämtlicher
  Ausreißer ist damit noch nicht abschließend isoliert. Der installierte EOME und
  das Theme wurden für die Korrekturen nicht verändert.
- Testdateien werden wieder entfernt, Ansicht, Auswahl und Einstellungen
  wiederhergestellt. Typomagicals geladenes Original-Stylesheet bleibt erhalten
  (**2.148.160 CSS-Zeichen**). Build-Dateien und lokale Screenshots bleiben außerhalb
  des Git-Quellbestands.

---

# Prüfstand: Entwicklung — Zähloptionen, native Darstellung und Gliederungsdrops

Stand: 25. November 2026.

- **1.081 automatisierte Tests bestanden**, sechs optionale Modelltests übersprungen.
  Produktionsbuild und ESLint ohne Fehler oder Warnungen.
- **34 native Drag-Prüfungen bestanden**: Original-EOME-Zustände mit allen vier
  farbigen Zielfeldern in beiden Themes, externe mehrzeilige Auszüge, Obsidian-Datei-
  Verweise, vollständige Unterbäume aus der eingebetteten EOME-Ansicht, Rückgängig
  über Strg/Cmd+Z auf der Gliederung und unveränderter Haupttext. Kapiteldatei-SVGs
  und Eintragsplaketten liegen auf derselben vertikalen Mitte.
- **278 native Reader-Prüfungen bestanden**, einschließlich echter Maus- und
  Tastatureingaben, Mehrfachauswahl, gespeicherter Gruppenaktionen, Einfügelinien,
  Tastaturfokus und Kapitelnavigation. Eintragsänderungen erhalten jetzt die
  bestehenden Gliederungszeilen; nur Zähler und Auswahlzustände werden angepasst.
- **125 native Größenprüfungen bestanden**. Beide neuen Zähloptionen gelten für
  Gesamtzahl, Abschnitte und Balken und sind standardmäßig eingeschaltet.
  Fußnotenfilterung deckt Definitionen, Folgeabsätze, Verweise und Inline-Fußnoten
  ab. Code und unaufgelöste Verweise bleiben Text. Inkrementelle Zählungen stimmen
  nach Text-, Definitions- und Verweisänderungen mit einer vollständigen Neuberechnung
  überein. Die Optionen erzeugen keine zusätzlichen Markdown-Eigenschaften.
- EOME und Lineage verwenden ihre Originaldarstellung und die aktiven Theme-Werte.
  Eigene Regeln für Karten, Links, Auswahl- und Editorfarben sind entfernt. Die
  verbleibende Einbettung begrenzt die Ansichtsfläche und passt Platzbedarf an.
- **Typomagical wiederhergestellt**: Die lokale Theme-Datei war vollständig vorhanden,
  Obsidians Ladecache enthielt einen leeren Wert. Der genaue Cache-Eintrag wurde
  verworfen und das lokale Original neu geladen (**2.148.160 CSS-Zeichen**).
  Die nativen Prüfungen sichern nun zusätzlich die geladene Theme-Stylesheet und
  stellen einen unerwartet geleerten Cache wieder her. Dies ist Prüfcode; der
  ausgelieferte Plugin-Code greift nicht auf Obsidians Theme-Verwaltung zu.
- Leistungsprüfung mit **38 Kapiteldateien**, 84 Einträgen und einem Haupttext über
  500.000 Zeichen: Die reine Reader-Zielprüfung benötigt lokal **0,2–0,4 ms**.
  Beim ersten Drag werden nur die Felder der aktuellen Zielkarte dargestellt.
  Während der geprüften Drops finden **keine Größenberechnungen, Zeichenindex-
  Durchläufe oder Haupttextanalysen** statt, mit ein- und ausgeschalteter Anzeige.
  Speichern und Editoraktualisierung benötigen in dieser Instanz weiterhin rund
  **89–364 ms**; die Zahlenanzeige erklärt diese Verzögerung nicht. Eine doppelte
  vollständige Kapitel-Lesung beim Aktualisieren wurde entfernt.
- Ein Testdokument mit **571.173 Zeichen und 400 Überschriften** bestätigt den
  unveränderten Standardpfad um 0,1 ms für Abschnittsgrößen. Fußnotenfilterung baut
  einmalig einen Quelltextindex auf, teilt ihn zwischen Gesamtzahl und Abschnitten
  und verwendet nach Eingaben Markdown-Fragmente weiter. Die lokale erste
  Filterberechnung benötigte etwa 55 ms, die wiederverwendete Anzeige etwa 1,2 ms,
  eine Berechnung nach einer Textänderung etwa 4 ms. Dies sind lokale Messwerte.

---

# Vorheriger Entwicklungsprüfstand — optionale Abschnittsgrößen und EOME 0.2.5

Stand: 25. November 2026.

- **1.055 automatisierte Tests bestanden**, sechs optionale Modelltests übersprungen.
  Produktionsbuild und ESLint ohne Fehler oder Warnungen.
- **114 Prüfungen direkt in Obsidian bestanden**. Die Größenanzeige ist standardmäßig
  aus; beide Zählweisen, das Ausschalten, ein verborgener Tab und ungültige Optionen
  sind geprüft. Die bestehenden Gliederungszeilen, Tastaturfokus und Schriftgrößen
  bleiben erhalten. Light und Dark Mode bei 400, 650 und 1.000 Pixeln ohne Überlauf.
- Kleine, gleich breite Balken direkt unter den rechtsbündigen Zeichenzahlen,
  mit Füllung von rechts nach links. Die Notizanzahl steht in einer getrennten
  neutralen Zahlenplakette mit einheitlich bemessener Breite. Sie enthält kein
  zusätzliches Symbol; das Seitensymbol öffnet ausschließlich die Kapiteldatei.
  Layoutprüfungen mit Zeichenzahlen von 10.000 bis 5.750.000 bestätigen feste
  Balkenbreite, getrennte Kennzahlen und fehlenden Überlauf in beiden Themes.
- Der Gliederungskopf zeigt bei aktivierten Abschnittsgrößen die Gesamtzeichenzahl
  des Hauptdokuments. Der Wert stimmt mit Obsidians eingebauter Zeichenanzeige
  überein und wird ohne zusätzlichen Textdurchlauf aus der aktuellen Quelltextlänge
  gelesen. Frontmatter, Überschriften und Text vor der ersten Überschrift sind
  enthalten; Unterabschnitte werden nicht doppelt addiert. Live-Änderungen,
  externe Änderungen und das Ausblenden/Ausschalten sind abgedeckt. Die aktuelle
  Gliederungszeile hat gerade Ecken und eine dezente Auswahlfläche mit gerader
  Akzentlinie. **37 gezielte automatisierte Tests** für Größenanzeige, Lebenszyklus,
  Navigation und Lokalisierung bestanden; Build und ESLint erfolgreich.
- **277 Prüfungen von Hierarchical Outline direkt in Obsidian bestanden**.
  Der Untereintrags-Pfeil nutzt den vorhandenen linken Karteninnenrand;
  Textbreite, Drag-Griff, Checkbox und Menü bleiben bei Karten mit und ohne
  Untereinträge gleich ausgerichtet. Die tatsächliche Klickbarkeit und das
  Ausblenden während der Bearbeitung sind geprüft. Zusätzlich **88 gezielte
  automatisierte Tests** für Reader und Gliederungsnavigation bestanden.
  In der wiederhergestellten Mehrdatei-Ansicht bleiben alle 38 Kapiteldatei-Aktionen
  erhalten; keine der 38 Zahlenplaketten enthält ein Symbol, kein Überlauf.
- Testdokument mit **571.060 Zeichen und 400 Überschriften**: Größenberechnung
  im Median **0,1 ms**, maximal **0,3 ms** bei 40 Messungen. 30 Live-Eingaben führen
  zu zwei gebündelten Größenaktualisierungen, ohne zusätzliche Haupttextanalyse,
  Begleitdatei-Schreibzugriffe oder Neuaufbau der Gliederungszeilen. Die größte
  gemessene Verzögerung des 20-ms-UI-Prüftakts während des Eingabebursts beträgt
  12 ms. Diese Zahlen beschreiben die lokale Testinstanz.
- EOME **0.2.5**: `supportsStructuralHeadings` ist ausschließlich in der Einbettung
  `false`; der Strukturüberschriften-Menüpunkt fehlt und der direkte Command ändert
  die Datei nicht. Andere Menüaktionen bleiben vorhanden. Inhaltsüberschriften
  wurden mit echter Tastatureingabe geändert und gespeichert; eine Änderung der
  Größenoption beendet oder ersetzt den laufenden EOME-Editor nicht.
- Eine parallel geöffnete eigenständige EOME-View behält `true` und ihren
  Überschriften-Menüpunkt. Weder Größenwerte noch der Host-Schalter werden in
  Begleitdateien gespeichert. Testdateien werden geschlossen und entfernt;
  ursprüngliche Ansicht, Theme und Einstellungen werden wiederhergestellt.

---

# Prüfstand: stabiler Release 0.0.6

Stand: 24. November 2026. Ergänzt werden die Mausbearbeitung und Mehrfachauswahl
in Hierarchical Outline. Benötigt **Obsidian Desktop ab 1.15.0**.

- **1.038 automatisierte Tests bestanden**, sechs optionale Modelltests übersprungen.
- **277 Prüfungen direkt in Obsidian bestanden**: echte Shift-/Cmd-Klicks und
  Tastatureingaben, feste Auswahlbereiche, Kopieren, Ausschneiden und Einfügen,
  gemeinsame Löschung und Undo. Eine geprüfte Gruppe umfasst 105 Einträge mit
  Untereinträgen. Die Systemzwischenablage und die ursprüngliche Ansicht werden
  nach den Prüfungen wiederhergestellt.
- Mausbearbeitung setzt den Cursor auf die geklickte Textstelle, auch in
  formatiertem Markdown, wiederholten Texten, internen Listen und Code. Die
  Einfügelinien liegen auf den Kartentrennungen. Untereintrags-Pfeile, Light-/Dark-Mode,
  schmale Panels, native Linkvervollständigung und Schreibkonflikte sind mitgeprüft.
- Beide Ablagearten sind durch Tests für Mehrfachauswahl und vollständige
  Unterbäume abgedeckt. Ungültige Gruppenverschiebungen erzeugen keine Teiländerungen.
- Neue und bereinigte Dateien enthalten kein `emergence-companion-version`.
  Abschnittskennungen bleiben in den Überschriften, individuelle Eintragskennungen
  bleiben ausschließlich im Arbeitsspeicher. Wörtliche Kommentar-Beispiele bleiben erhalten.
- Der Release-Workflow prüft Produktions-Audit, Build, Tests, Lint, Versionszuordnung
  und die einzelnen Assets vor der Veröffentlichung. Er lädt die Assets vor dem
  Freigeben erneut herunter und vergleicht Prüfsummen sowie Dateiinhalte.

---

Aktuelle produktübergreifende Entwicklungsprüfung vom 22. November 2026: [Kritischer Prüfdurchgang des gesamten Plugins](PLUGIN_AUDIT.md). Die folgenden Abschnitte dokumentieren frühere Prüfstände.

# Prüfstand: stabiler Release 0.0.4

Stand: 12. November 2026. Der geprüfte Funktionsstand von **0.0.4-beta.2** wird als **0.0.4** veröffentlicht. Plugin-Quellcode, Abhängigkeiten und Styles bleiben gegenüber Beta 2 unverändert; README und Changelog beschreiben jetzt den stabilen Release. Die Beta bleibt als historische Vorabversion erhalten.

- Manifest, npm-Paket, Lockdatei und `versions.json` stimmen für **0.0.4 / Obsidian 1.15.0** überein. Der stabile Git-Tag ist **0.0.4**, der Titel **0.0.4**. `.github/prereleases.json` enthält ausschließlich den eigenen Beta-Tag und kennzeichnet den stabilen Release nicht als Vorabversion.
- Produktionsbuild, ESLint (**0 Fehler, 0 Warnungen**) und `RELEASE_TAG=0.0.4 npm run release:check` bestanden. Alle vier erzeugten Release-Dateien sind bytegleich mit Beta 2. Der Release-Workflow prüft zusätzlich Produktions-Audit, Build, vollständige Tests und ESLint, bevor er den Release als stabil und neuesten Release veröffentlicht.
- Veröffentlicht werden `main.js`, `manifest.json`, `styles.css` und `SHA256SUMS.txt`. Der Workflow lädt die Dateien zur Prüfsummen- und Bytekontrolle erneut herunter; anschließend werden auch die öffentlichen Downloads geprüft.

---

# Prüfstand: 0.0.4 Beta 2 — Obsidian- und CSS-Lint

Stand: 12. November 2026. Die gemeldeten Quellcode- und CSS-Warnungen sind behoben. Der eingebettete Markdown-Editor verwendet den DOM-Helfer seines Dokumentfensters; Diagramm-Beobachter prüfen DOM-Typen mit Obsidians fensterübergreifendem `instanceOf`. Unbenutzte Imports und die beiden verbliebenen Test-Casts auf `TFile` wurden entfernt.

- `npm run lint`: **0 Fehler, 0 Warnungen**. TypeScript und Produktionsbuild bestanden.
- `npm test`: **521 bestanden**, sechs optionale Modelltests übersprungen.
- CSS mit PostCSS syntaktisch geprüft; keine `!important`-Deklarationen, `:has()`-Selektoren oder `clip-path`-Eigenschaften mehr. Feldideen-Zeilen und die Mermaid-Richtungsleiste setzen ihre Zustände ausdrücklich im Code. Auswahlfarben und Markdown-Größen verwenden gezielte Selektorspezifität; Screenreader-Beschriftungen bleiben über `aria-labelledby` erhalten.
- `test:mermaid-editing-ui`: **51 native Prüfungen**. Neue Prüfungen bestätigen die tatsächliche Auswahlfarbe des Themes ohne `!important`, einen geladenen nativen Markdown-Editor mit dem fenstereigenen Helfer, begrenzte Dialoggrößen und die sichtbare Flowchart-/ausgeblendete Mindmap-Richtungsleiste. Texte, Verbindungsbeschriftungen, Subgraphen, Farben und Mindmap-Operationen bleiben geprüft.
- `test:mermaid-ui`: **59 native Prüfungen** bestanden, einschließlich Notizbindung, Live Preview, benachbarten Stiftsymbolen und sämtlichen Pele-Beispielen. Vorherige Editorsitzung und Notizen werden wiederhergestellt; die eigene Testnotiz wird entfernt.
- `test:ux`: **29 Prüfungen**, darunter zwölf schmale Layouts in hellem/dunklem Theme und die weiterhin vorhandenen, korrekt zugeordneten Screenreader-Beschriftungen ohne Clipping. Die isolierte Zielauswahlprüfung bestätigt zusätzlich normale vier- und mehrdeutige fünfspaltige Feldideen-Zeilen sowie weiterhin funktionierende Zielauswahl. Keine Modellaufrufe oder Notizänderungen für diese Layoutprüfungen.
- Manifest, npm-Paket, Lockdatei und Versionszuordnung verwenden **0.0.4**. Der eigene Beta-Tag ist **0.0.4-beta.2**, der Release-Titel **0.0.4 (Beta 2)**. Die Release-Prüfung akzeptiert ausschließlich registrierte Vorabversions-Tags zur passenden Basisversion; spätere Betas erhöhen nur den Suffix. Veröffentlichung als Vorabversion mit `latest=false`; die falsch nummerierten Beta-Releases und Tags 0.0.4/0.0.5 werden entfernt, **0.0.3** bleibt stabil.
- Sieben gezielte Versionsprüfungen bestanden: stabiles `0.0.4` und registriertes `0.0.4-beta.2` akzeptiert; falsche Basisversion, nicht registrierte Beta, `v`-Präfix und Pfadbestandteile abgewiesen. Build und Lint nach der Versionierungskorrektur erneut erfolgreich.

Lokale Berichte: `docs/mermaid/editing-check.json`, `docs/mermaid/native-check.json`, `docs/ui-review/checks.json` und `docs/target-matches-native-check.json`.

---

# Prüfstand: Beta 0.0.4 — Argdown-Pfeilrichtung und Veröffentlichung

Stand: 12. November 2026. Argdowns `rankdir` beschreibt die Pfeilrichtung. Bei einer Unterstützung vom Argument zur These liegt die These für TB unten, BT oben, LR rechts und RL links. Der native Standard ist BT. Abgeglichen mit [Argdowns Layout-Dokumentation](https://argdown.org/guide/changing-the-graph-layout.html), der [Syntaxreferenz](https://argdown.org/syntax/) und [Graphviz `rankdir`](https://graphviz.org/docs/attrs/rankdir/).

- `npm test`: **521 bestanden**, sechs optionale Modelltests übersprungen. Acht neue Prüfungen lesen die wirksamen nativen Einstellungen einschließlich Standard BT und der separaten TB-Rekonstruktionsansicht. Alle vier Richtungen werden an den Positionen im tatsächlichen Graphviz-SVG geprüft; Beziehungen, Kommentare, unbekannte Konfiguration und CRLF bleiben erhalten.
- `npm run test:argdown-direction-ui`: **19 native Prüfungen bestanden**. Das Menü zeigt genau ein Häkchen für die aktuelle Richtung, einschließlich Quelltextänderungen und Undo/Redo. Die vier tatsächlichen Bildschirmrichtungen sind geprüft. Erneutes Auswählen des aktiven Standards verändert weder Quelltext noch Undo-Verlauf. Keine Notizen angelegt, Einstellungen und vorherige Editorsitzung erhalten.
- Die nativen Prüfungen für Argdown (**48**), gegenseitige Auswahl (**38**), Einstellungen/Aktivierung/Vorlagen (**60**) und deutsche/englische Oberfläche (**101**, 40 kompakte Einstellungen-Layouts) wurden für den Beta-Quellstand erneut ausgeführt und bestanden.
- `npm run test:mermaid-ui`: **59 native Prüfungen bestanden**, einschließlich sämtlicher Pele-Beispiele, verschachtelter Subgraphen, Farben, Notizbindung und Live-Speichern. Die Prüfung fand eine echte Überlagerung durch die kontextuelle Werkzeugleiste: Sie konnte beim Ziehen das Ziel verdecken und dadurch fälschlich einen neuen Knoten erzeugen. Die Leiste ist während eines aktiven Ziehvorgangs vorübergehend unsichtbar und kehrt nach Drop oder Abbruch zurück. Der Test prüft die tatsächliche Sichtbarkeit des Zieles, den richtigen Zielknoten und die Rückkehr der Werkzeuge ausdrücklich.
- TypeScript, Build, Lint ohne Fehler sowie die Versions-/Tag-/Artefaktprüfung bestanden. Sechs bestehende Lint-Warnungen bleiben dokumentiert. Die gezielte Aktualisierung von `lodash-es` auf 4.18.1 beseitigt die vom Release-Audit gemeldeten transitiven Parser-Abhängigkeiten; `npm audit --omit=dev --audit-level=high` meldet **0 Schwachstellen**. Argdown selbst bleibt auf 2.0.1.
- Historischer Stand vor der Versionierungskorrektur: Version und Git-Tag lauteten **0.0.4**. Dieser Beta-Release samt Tag wird durch **0.0.4-beta.2** ersetzt. Der Workflow erstellt zuerst einen Entwurf, lädt die drei Plugin-Dateien samt Prüfsummen hoch, lädt sie zum Vergleich erneut herunter und veröffentlicht mit `prerelease=true` und `latest=false`. Die Release-Notizen stammen ausschließlich aus dem aktuellen Changelog-Abschnitt; **0.0.3** bleibt stabil.

Lokale Berichte: `docs/argdown/direction-check.json`, `docs/argdown/native-check.json`, `docs/argdown/selection-check.json`, `docs/preferences/checks.json` und `docs/i18n/checks.json`.

---

# Prüfstand: Entwicklung 0.0.4 — Direkte Sprachwahl, Graph-Vorschau, Vorlagenordner und Aktivierung

Stand: 12. November 2026. Dieser Stand ersetzt die unten dokumentierte Neustart-Anforderung. Sprache und Aktivierung werden sofort wirksam; bestehende Diagrammeditoren, Quelltexte, Auswahl und Undo-Verläufe bleiben erhalten. Bedienung: [Allgemeine Einstellungen](PREFERENCES.md); Übersetzungsarchitektur: [Lokalisierung](LOCALIZATION.md).

- `npm test`: **513 bestanden**, sechs optionale Modelltests übersprungen. Neue Regressionen prüfen Standardanordnung, Umordnen und Ausblenden ohne Modell- oder Feldänderung, eigene Überschriften, Importvalidierung, Markdown-Vorlagennotizen mit mehreren Codeblöcken und verschiedenen Zäunen, stabile Kennungen bei Codeänderungen, lokale Favoriten und Rücknahme, Fehler beim Speichern, konfigurierte Pfadgrenzen und das getrennte Aktivieren aller fünf Bereiche.
- `npm run test:preferences-ui`: **60 native Prüfungen bestanden**. Direkter Wechsel Deutsch/Englisch aktualisiert Einstellungen, Register, Editoroberfläche und Befehle bei denselben CodeMirror-Instanzen und Undo-Objekten. Ein ungespeicherter Modell-Entwurf bleibt erhalten. Die Graph-Vorschau verwendet den echten Renderer; Überschriften, Seiten, Tiefe, Reihenfolge und Drag-and-drop werden übernommen, ausgeblendete Zweige bleiben bearbeitbar. Nach Speichern tiefer Zweige bleibt der Einstellungseditor bedienbar. Auch virtuelle ZotLit-Referenzen erhalten beim Verschieben an jedes der vier Enden passende Linien.
- Dieselbe Prüfung umfasst sechs Graph-Vorschau-Layouts bei **280/328/640 Pixeln** in beiden Themes, die entfernten Öffnen-Schaltflächen und getrennte native Vorlagenordner. Mehrere Blöcke, Unterordner, ausschließlich lokale Ordnerzugriffe, Erhalten interner Vorlagen, Aktualisieren bei Inhaltsänderung/Umbenennen/Entfernen, Favoriten bei Codeänderungen, Speichern ohne Überschreiben, fehlende Ordner und Rückkehr zur bisherigen Bibliothek sind geprüft. Dafür werden ausschließlich eigene synthetische Vorlagennotizen angelegt und im `finally`-Block entfernt; die Dateianzahl wird kontrolliert.
- Alle fünf nativen Aktivierungsschalter sind geprüft: tatsächliches Ausblenden von Register und Stiftaktion, gesperrte spezifische Befehle, pausierte Ordnerzugriffe, Rückkehr zum selben Diagrammentwurf und Undo-Verlauf, Erhalten eines Einstellungsentwurfs, Ausschalten sämtlicher Bereiche, Wiederaktivieren einer einzelnen Suche, angepasste Registerbreite und Tastaturnavigation sowie deaktiviertes Erkunden ohne Graph. Einstellungen und vorhandene Sitzungen werden nach dem Test wiederhergestellt.
- `npm run test:i18n-ui`: **101 native Prüfungen** auf Deutsch/Englisch und **40 kompakte Einstellungen-Layouts** bestanden. Der Test prüft jetzt die sofortige Sprachumstellung statt einer Neustart-Anforderung. Native Navigation, Einstellungssuche, verschachtelte Feldideen-Seiten, Editor-Dialoge und eigene Inhalte bleiben geprüft.
- Die bisherigen nativen Prüfungen `test:synopsis`, `test:argdown-selection-ui` (**38**), `test:mermaid-editing-ui` (**46**) und `test:ux` (**28**, zwölf Layouts) sind erneut bestanden. Die geometrische Vorschau berücksichtigt die Übernahme ihrer DOM-Elemente in Obsidians separates Einstellungsfenster; Beobachter und Frame-Zeitgeber wechseln mit dem Dokument und werden beim Verlassen aufgeräumt.
- TypeScript, Produktionsbuild und `npm run release:check` bestanden. `npm run lint`: **0 Fehler, sechs bestehende Warnungen**. Kein Commit, Tag oder Release angelegt.

Lokale Berichte: `docs/preferences/checks.json`, `docs/i18n/checks.json`, `docs/mermaid/editing-check.json`, `docs/argdown/selection-check.json` und `docs/ui-review/checks.json`. Keine Modellaufrufe für diese Prüfungen. Im Arbeitsverzeichnis liegt der aktualisierte Produktionsbuild.

---

# Prüfstand: Entwicklung 0.0.4 — Allgemeine Einstellungen und Sprachen

Stand: 12. November 2026. Native Obsidian-Einstellungen mit **Graph, Feldideen, Mermaid, Argdown und Suche**; Modell, Beziehungen, Profile und Daten liegen unter Feldideen. Die darüberliegende Sprachwahl verwendet `auto`, `de` und `en`, Obsidian `getLanguage()` und lokal gebündelte i18next-Kataloge mit Englisch als Standardsprache. Vorhandene deutsche Installationen behalten Deutsch. Ein Sprachwechsel wirkt nach Neustart; die KI-Ausgabesprache bleibt unabhängig. Architektur und Erweiterung: [Lokalisierung](LOCALIZATION.md).

- `npm test`: **500 bestanden**, sechs optionale Modelltests übersprungen. Katalog- und Parameterparität, Sprachauflösung und Englisch-Fallback, CLDR-Pluralformen, Zahlen-/Zeitformatierung, dynamische Beschriftungen, unveränderte Feldzuordnung, Migration ohne Inhaltsänderung sowie lokalisierte neue Diagramme und unveränderte eigene Vorlagen sind geprüft.
- `npm run test:i18n-ui`: **101 native Prüfungen** auf Deutsch und Englisch, einschließlich **40 Einstellungen-Layouts** bei 280/328 Pixeln in hellem und dunklem Theme. Geprüft sind die fünf nativen Unterseiten, verschachtelte Feldideen-Einstellungen, globale Einstellungssuche, Sprachcodes und Endonyme, unabhängig gespeicherte Sprachwahl bei erhaltenem Einstellungsentwurf, Verwerfen ohne Rücknahme der Sprachwahl und tatsächliche englische Oberfläche nach Neuladen.
- Dieselbe Prüfung testet englische Register, Suchfeld, Mermaid-Textdialog, neuen Knoten samt Undo, Vorlagen und Favoritenstatus, Argdowns gemeinsamen Aussage-/Argumentdialog und Farbdialog sowie die Renderbarkeit neuer englischer Diagramme. Vorhandene eigene Texte, Vorlagen, Profile, Anweisungen, Feldbeschreibungen und die Ausgabesprache bleiben unverändert. Die ursprüngliche Sprache und die Diagrammsitzungen werden anschließend wiederhergestellt.
- `npm run test:mermaid-editing-ui`: **46 native Regressionen bestanden**. Auswahl, Text und Markdown, Verbindungsbeschriftungen, kompakte Formen-/Pfeilvorschauen, Richtungen, Subgraphen, Farben, Mindmap-Kinder und Geschwister, Verschieben und Drop-Ziel bleiben funktionsfähig. Die alte Prüf-Beschriftung des Vorlagenknopfes wurde an die bereits vereinheitlichte Schaltfläche **Neu** angepasst.
- `npm run test:argdown-selection-ui`: **38 native Regressionen bestanden**, einschließlich Quelltext-/Diagrammauswahl, gemeinsamem Titel-/Textdialog, Wiki-Links, nativen Farben, Rekonstruktionseditor und Undo.
- `npm run test:ux`: **28 Prüfungen**, darunter zwölf Graph-/Feldideen-/Suche-Layouts in beiden Themes bei 280/328 Pixeln, ohne horizontalen Überlauf. Keine Vault-Dateien angelegt, keine Modellaufrufe, Einstellungen und Originalnotiz unverändert.
- TypeScript, Produktionsbuild und `npm run release:check` bestanden. `npm run lint`: **0 Fehler, sechs bestehende Warnungen**. Das Produktionsbundle enthält die i18next-MIT-Lizenz. Kein Commit, Tag oder Release angelegt.

Lokale Berichte und synthetische Screenshots: `docs/i18n/checks.json`, `docs/i18n/settings-root-de.png`, `docs/i18n/settings-root-en.png`, `docs/mermaid/editing-check.json` sowie die vorhandenen Argdown-/UX-Berichte. Übersetzungen werden weder nachgeladen noch über einen externen Dienst erstellt. Native Ansichten anderer Plugins behalten ihre eigene Sprachsteuerung.

---

# Prüfstand: Entwicklung 0.0.4 — Argdown-Bezeichnungen und gemeinsame Bearbeitung

Stand: 12. November 2026. Der [vollständige Kapitelabgleich](ARGDOWN_GUIDE_AUDIT.md) trennt native Argdown-Funktionen, grafisch bedienbare Felder, reine Codeoptionen und Integrationsabweichungen. Die Oberfläche verwendet Aussage, Argument, Gruppe, Abschnitt, Rekonstruktion, Prämisse, Schlussfolgerung und Inferenzschritt entsprechend dem dort dokumentierten Glossar.

- `npm test`: **491 bestanden**, sechs optionale Modelltests übersprungen. Neue Regressionen prüfen gemeinsame Titel-/Textänderungen, kanonische Formulierungen, gemeinsame Verweise/Erwähnungen, anonyme und ausgeblendete Aussagen, native Wiki-Link-Serialisierung, ursprüngliche SVG-Farben und die Zuordnung von Inhalts-, Relations- und Inferenzzeilen. Textänderungen, die unbeabsichtigt Beziehungen, Abschnitte oder die Rekonstruktion verändern würden, werden abgelehnt.
- `npm run test:argdown-selection-ui`: **38 native Prüfungen**. Echte Electron-Mausklicks auf Diagramm, Quelltext und Zeilennummern, erneutes Klicken ohne Cursoränderung, Cursorposition und Hervorhebung in beiden Ansichten, Auswahl nach asynchronem Neurendern, Navigation und neue Entwürfe. Titel und Text/Beschreibung gemeinsam ändern, Verweise erhalten, ein Undo-Schritt, Wiki-Links in Hauptkarte und Rekonstruktion, bei Fehlern offener Dialog samt Entwurf; native Rahmen-/Füllfarben und typweite Schriftfarben direkt im Farbdialog. Keine Dateien angelegt und keine Einstellungen oder Bibliotheksdaten verändert.
- `npm run test:argdown-ui`: **48 native Prüfungen** bestanden, einschließlich angepasstem gemeinsamen Titel-/Textdialog, Notizbindung, Undo/Redo, Gruppen, Vollbild und Vorlagen. Eigene temporäre Testnotiz anschließend entfernt.
- `npm run test:argdown-presentation-ui`: **32 native Prüfungen** bestanden. Aussageflächen bleiben weiß und Texte behalten die vom Renderer vorgegebene Farbe, auch bei geänderten Themevariablen; explizite Farben und Schriftfarben werden unverändert dargestellt. Darstellungseinstellungen, kanonische Textbearbeitung, Konfiguration und gemeinsame Rücknahme erhalten.
- `npm run test:argdown-context-ui`: **62 native Prüfungen** bestanden. Beziehungen, drei Ziehgriffe, Auswahl, Gruppen und Gruppenbäume, geschützte Sonderfälle sowie vollständige Leitfaden-Debatte. Die frühere Theme-Übermalung wird ausdrücklich nicht mehr erwartet; Gruppenaktionen verwenden die korrigierten Bezeichnungen.
- `npm run test:argdown-derivation-ui`: **47 native Prüfungen** bestanden. Abgegrenzte Rekonstruktionsansicht, gemeinsamer Originalquelltext, globale/einzelne Sichtbarkeit, Hover-Weg, freie Fläche, beide `uses`-Positionen und Rücknahme.
- `npm run test:argdown-reliability-ui`: **79 native Prüfungen** bestanden. Langsame diagonale Mauswege einschließlich Pausen bei 1000/328 Pixeln, erreichbare Werkzeuge, automatische Namen für Verweise, Angriffs-/Unterminierungsbeziehungen und gemeinsame Rücknahme bleiben erhalten.
- Produktionsbuild einschließlich TypeScript und `npm run release:check` bestanden; `npm run lint`: **0 Fehler, sechs bestehende Warnungen**. Kein Commit, Tag oder Release angelegt. Produktionsbundle liegt im Pluginverzeichnis.

Lokale Berichte und synthetische Screenshots: `docs/argdown/selection-check.json`, `presentation-check.json`, `context-check.json`, `derivation-check.json` und `selection-and-native-colors.png`. Native Prüfungen stellen die vorherige Editor-Sitzung wieder her. Wiki-Links werden beim Übernehmen eines Textdialogs in reguläre Markdown-Links mit Obsidian-URI umgewandelt; der native DOT-Exporter zeigt den Linktext, keine zusätzliche klickbare Obsidian-SVG-Linkschicht. Vollständiges Obsidian-Markdown im Diagramm wird nicht behauptet.

---

# Prüfstand: Entwicklung 0.0.4 — Argdown-Unteransicht und Hover

Stand: 12. November 2026. Lokale Obsidian-Desktop-Entwicklungskopie; keine Veröffentlichung.

- `npm test`: **473 bestanden**, sechs optionale Modelltests übersprungen. Zehn zusätzliche Prüfungen behandeln getrennte Hauptkarte und Unteransicht, begrenzten Quelltext und Positionsabbildung, unveränderte Navigation, globales Zurücksetzen individueller Ausnahmen, tatsächliches Ausblenden bei nativer Auswahl `all`, beschriftete native Grenzen, wiederholte gemeinsame Aussagen innerhalb eines Arguments und automatisches Aufräumen bei erhaltenem Argumentmodell.
- `npm run test:argdown-reliability-ui`: **79 native Prüfungen bestanden**. In einem breiten (1000 px) und schmalen (328 px) Editor werden die äußersten Werkzeugleistenoptionen von einem kleinen Schlussstufenkreis aus langsam und diagonal erreicht. Eine Pause von 1,1 Sekunden im tatsächlichen Abstand sowie anschließende langsame Bewegung lassen die ursprüngliche Leiste und ihren Zielknoten unverändert. Ein echter Mausklick öffnet weiterhin die richtige Schlussregel. Der geometrisch geschützte Übergang ersetzt den bisherigen 200-ms-Timer; dazwischenliegende Pfeile übernehmen die Leiste nicht. Außerhalb des Übergangs verschwindet sie wieder.
- Dieselbe native Prüfung verbindet benannte und anonyme interne Aussagen als Einwände sowie als Unterminierung einer Schlussstufe. Vorhandene Namen bleiben erhalten, notwendige neue Namen werden kollisionsfrei im selben Arbeitsschritt ergänzt. Text und Metadaten bleiben erhalten; erneutes Verbinden erzeugt kein Duplikat. Ein Undo entfernt Bezeichnung und neue Beziehung gemeinsam. Ein Bezug auf eine gerenderte Schlussstufe verwendet deren Ergebnis und schreibt keine synthetischen Argumentnamen in den Quelltext. Bibliothek, Einstellungen und Originalnotiz bleiben unverändert; keine Vault-Datei wird angelegt.
- `tests/argdown-references.test.ts` und `tests/diagram-hover-region.test.ts`: zusätzliche Regressionen für automatische Referenzen, Querverweise zwischen Argumenten, native Angriffs-/Unterminierungsbeziehungen und geometrisch vollständige Mauswege zu allen Optionen.
- `npm run test:argdown-derivation-ui`: **47 native Prüfungen bestanden**. Echte Electron-Mausbewegungen öffnen Werkzeuge ohne Auswahl, überbrücken schrittweise den Abstand zur Werkzeugleiste und bleiben dort bedienbar. Klick markiert; freie Fläche entfernt Auswahl, Werkzeuge und Code-Hervorhebung sofort, auch bei ausgewählten Pfeilen. Keine Abschnittspopups bleiben offen.
- Dieselbe native Prüfung öffnet eine eigene Herleitungs-Unteransicht mit ausschließlich den Aussagen und Schlussstufen eines Arguments sowie seinem zugehörigen Quelltext. Öffnen und Rückweg verändern keine gespeicherte Sichtbarkeit und erzeugen bei vorhandener Herleitung keinen Undo-Schritt. Direkte Codeänderungen treffen nur den gewählten Quelltextbereich; Undo bleibt in der Unteransicht. Plus, native Markdown-Bearbeitung und neue Prämissen bleiben verfügbar. Selbst bei unvollständigem Code zeigt **← Hauptkarte** zuverlässig wieder die Hauptkarte und den ganzen Quelltext.
- **In Hauptkarte anzeigen** verändert nur die Sichtbarkeit des aktuellen Arguments; es verlässt die Unteransicht nicht. Beim Zurückgehen erscheint nur die gewählte Herleitung mit beschriftetem, nativ gerendertem Rahmen. **Alle anzeigen / Alle ausblenden** setzt individuelle Ausnahmen zurück. Geprüft sind beide Richtungen, mehrere Grenzen und das genaue komplexe Beispiel mit `statementSelectionMode: all`, sieben Aussagen, drei Schlussstufen, Kommentaren und beiden `uses`-Positionen. Ausblenden entfernt interne Kartenknoten, erhält aber die nummerierte Struktur im Quelltext. Eigenständige Aussagen bleiben sichtbar.
- `npm run test:argdown-ui`: **48 native Regressionen bestanden**. Die bestehenden Beziehungen, Farbauswahl, verschachtelten Abschnitte, Größen bei 280/328/1100 Pixeln, Vollbild und Vorlagen bleiben verfügbar. Live-Speichern verändert ausschließlich den gebundenen Codeblock; Undo/Redo, Lesen, Live Preview, Stiftaktionen, Entwurf und Einfügen sind geprüft. Die temporäre Testnotiz wird entfernt, die Originalnotiz und Sitzung werden wiederhergestellt.
- `npm run test:argdown-context-ui`: **62 native Regressionen bestanden**. Drei Ziehgriffe, direkte vorhandene Ziele, Typauswahl im Leeren, Mehrfachauswahl, Pfeilrichtung, strikter Modus, gemeinsame Aktionen, automatische Formatierung mit exakter Rücknahme sowie dritte Abschnittsebenen, ganze Unterbäume und kollabierte Kanten bleiben geprüft. Die Leitfaden-Debatte lässt sich in der Unteransicht öffnen und unverändert verlassen. Die Tests verwenden Hover zum Öffnen der Elementwerkzeuge und erzeugen keine sichtbaren Abschnittspopups.
- `npm run test:argdown-presentation-ui`: **32 native Regressionen bestanden**. Themegerechte Aussageflächen, native Rahmen-/Füllfarben, Farbpalette, Textkontrast, Schriftfarben, Abschnittsfüllung, Beschriftungen, Formen, atomare Einstellungsänderungen und kanonische Textbearbeitung bleiben erhalten. Die Herleitung wird in ihrer Unteransicht neben zugehörigem Code dargestellt. Prüfung und Rückkehr hinterlassen keine gespeicherten Einstellungsänderungen.
- Die Formatierungsschaltfläche ist entfernt. Eine grafische Änderung ordnet sichere Einrückung und Leerzeilen automatisch, auch in Dokumenten mit nummerierten Herleitungen. Das native Argumentmodell muss unverändert bleiben; sonst bleibt die Formatierung erhalten. Tippen wird nicht automatisch umformatiert.
- Der Renderer bleibt der offizielle Argdown-Prozessor mit lokalem Graphviz. Beschriftete Grenzen verwenden native Gruppen im Darstellungsmodell und keine selbst berechnete SVG-Geometrie. Gemeinsam von mehreren Argumenten benötigte Aussagen können außerhalb der Rahmen liegen. Die Unteransicht ändert weder gespeicherte Filter noch Gruppierung; ihre Codeauswahl verweist auf den Originalbereich im Notizblock.
- Globale Hauptkarten-Sichtbarkeit verwendet `model.explodeArguments`; individuelle Ausnahmen stehen als `emergence.derivation`-Metadaten an Argumenten. Die Anzeige unter **Darstellung** berücksichtigt einen gemischten Zustand. Grafik und Code verwenden weiterhin eine gemeinsame Undo-Historie und dieselbe genaue Codeblock-Bindung.
- Produktionsbuild, TypeScript und ESLint geprüft; keine Lintfehler, sieben bereits bestehende Warnungen. Screenshots und native Berichte bleiben lokal unter `docs/argdown/`. Vorherige Editor-Sitzung, Bibliothek und Einstellungen werden im `finally`-Block wiederhergestellt. Der Herleitungs-/Hover-Test erzeugt keine Vault-Dateien und verändert keine echte Notiz.

Der [Leitfaden-Abgleich](ARGDOWN_GUIDE_AUDIT.md) und die [Bedienungsbeschreibung](ARGDOWN_EDITOR.md) bilden die getrennten Ansichten ab. Eine vollständige grafische Abdeckung sämtlicher Argdown-Konfigurationen wird nicht behauptet. Unter anderem bleiben lokale Bilder, Export, Ranggruppen und allgemeine Vorkommensverwaltung offen. Frühere native Prüfstände für Beziehungen, Abschnitte, Darstellungsoptionen, Vorlagen und das Speichern sind in den jeweiligen Skripten erhalten; ihre aktuellen Regressionsergebnisse stehen in den lokalen Berichten.

---

# Prüfstand: Entwicklung 0.0.4 — Mermaid

Stand: 11. November 2026. Mindestversion Obsidian Desktop **1.15.0**. Die früheren Prüfstände bleiben unten als historische Berichte erhalten.

- `npm test`: **316 bestanden**, sechs optionale Modelltests übersprungen. Die neuen Tests prüfen Blockidentität bei identischen Diagrammen, Codezäune und CRLF, Änderungskartierung über CodeMirror-Transaktionen, konkurrierende Schreibvorgänge, gemeinsame Undo-Historie, verschachtelte Subgraphen, Mindmap-Zweige und Farbangaben.
- `npm run build`, `npm run lint` und `npm run release:check`: erfolgreich. Manifest, npm-Paket, Lockfile und `versions.json` stimmen für **0.0.4 / 1.15.0** überein. Das Produktionsbundle enthält die Lizenz der lokal übernommenen Pele-Beispiele und keine zusätzliche Pele-Library.
- `npm run test:mermaid-library-ui`: **37 zusätzliche native Prüfungen bestanden**. Subgraph ↔ Subgraph und beide Richtungen zwischen Subgraph und Einzelknoten durch Pointer-Ziehen, Zielhinweis, erhaltene Zuordnungen und Richtungen sowie Undo/Redo. Wiki-/Markdown-Linksyntax, Highlight- und Embed-Syntax sind nachweislich nur Text im nativen SVG. Native interne Linkklassen, Weblink-Anker und Entfernen behalten Formen, eigene Klassen und Stile bei. Modifikatorklick im Editor und Obsidians Linknavigation im gerenderten Dokument sind geprüft. Vorlagen speichern, filtern, umbenennen, löschen, wiederherstellen und direkte Einfügeaktion geprüft; gespeicherte Bibliothek nach erneutem Laden der Plugin-Daten verifiziert. Stift kollidiert mit keinem vorhandenen Codeblock- oder Zoom-Button. Eine eigene temporäre Notiz wird im `finally`-Block entfernt; Bibliothek, echte Notiz und Einstellungen werden wiederhergestellt.
- `npm run test:mermaid-gestures-ui`: **37 zusätzliche native Prüfungen bestanden**. Vier Spalten mit nur 44 Pixel hohen Symbolkacheln, unsichtbare Endknoten in den Pfeilvorschauen, Auflösen innerer/äußerer Subgraphen per Entfernen mit Undo und Schutz eigener Gruppenverbindungen, echte Electron-Maus-Doppelklicks auf dünne Linien, stabile Trefferflächen, Kind-Aktion und Plus-Ziehen in alle vier Richtungen geprüft. Hauptgraph-Richtung liegt in der Diagrammfläche; native Subgraph-Geometrie bestätigt TD/BT ohne und Elternrichtung mit Außenverbindungen. Der native Markdown-Editor zeigt Formatierung und Wiki-Links, nutzt die Quelldatei als Linkkontext, erhält Inhalte beim Moduswechsel und stellt den vorher aktiven Editor wieder her. Linkvervollständigung wird in der Hintergrundinstanz mit auf die isolierte Caption-Instanz begrenztem Fokusstub über Obsidians eigene Vorschlagslogik geprüft. CodeMirror erzeugt wieder ein Cursor-Element. Keine Testdateien erstellt; geöffnete echte Notiz bleibt unverändert.
- `npm run test:mermaid-editing-ui`: **46 zusätzliche native Prüfungen bestanden**. Doppelklick, Text-/Markdown-Modus in Flowcharts und Mindmaps, direkt bearbeitbare Ja-/Nein-Kantenbeschriftungen, Knoten-/Kantenauswahl und Entfernen bei SVG-Fokus, native Form-/Linienvorschauen ohne Abschneiden, globale und lokale Richtungen samt Vererbung, geordnete Ausgabe des gemeldeten Quelltextbeispiels, Pele-Website-Highlighting, sichtbare CSS-Farben, reines Rot und Helligkeit am Farbrad sowie Ablage in inneren/äußeren Gruppen oder auf der Hauptebene geprüft. Mindmap-Kinder mit nur einem Leerzeichen Einrückung, Geschwister davor/danach, Umordnung, Zweigverschieben und das Löschen einer Mindmap-Verbindung einschließlich ihres Zweigs sind abgedeckt. Der vorher geöffnete echte Diagrammblock und die Einstellungen bleiben unverändert.
- `npm run test:mermaid-ui`: **56 native Prüfungen bestanden**. Verwendet wird ausschließlich das in Obsidian geladene `window.pele`. Geprüft sind echte Pointer-Ereignisse beim Verbinden und beim Erzeugen eines neuen verbundenen Knotens, native CodeMirror-Tasten, gemeinsame Rücknahme, Code-/Diagramm-Hervorhebung, Farbpalette und freier Farbwert, Mindmap-Zweigpaletten, Knotenlöschung unter Erhaltung von Formen und Klassen sowie Gruppen in drei Ebenen einschließlich ungültiger Zyklen, gemischter Eltern und ausgewählter Vorfahren samt Nachfahren. Wiederholtes Gruppieren vergrößert den Quelltext nicht fortlaufend.
- `npm run test:workspace`: bestanden. Fünf Tabs, Tab-/Suchnavigation, bestehende Notiz- und Literaturaktionen sowie unveränderte Benutzereinstellungen geprüft; keine Dateien erzeugt und keine Notizen geschrieben.
- Alle **58 Beispiele aus 32 Typen** werden mit dem integrierten Pele erfolgreich gerendert. Visuelle Bearbeitungswerkzeuge sind auf Flowcharts und Mindmaps beschränkt; andere Typen bleiben im Code bearbeitbar.
- Speicherung wurde mit einer eigens angelegten temporären Notiz geprüft: gezieltes Bearbeiten des zweiten von zwei identischen Blöcken, unveränderte umgebende Notiz, Undo zurück in die Notiz, vorher eingefügte Notizzeilen, ungespeicherte Entwürfe und Einfügen. Beim Löschen des gebundenen Blocks bleibt der aktuelle Stand als Entwurf erhalten und überschreibt keinen nachfolgenden Block. Die Testnotiz wird im `finally`-Block entfernt; die Dateianzahl und Benutzerkonfiguration bleiben erhalten.
- Stiftaktionen im Lesemodus und Live Preview öffnen den richtigen Block. Der Abstand zur vorhandenen nativen Quelltextaktion wird anhand ihrer tatsächlichen Abmessungen ermittelt. Der Test prüft die Nichtüberlappung in Live Preview ausdrücklich mit vorhandenem nativen Knopf; die zusätzliche Bibliotheksprüfung bezieht auch Peles Zoomleiste und sämtliche übrigen Buttons des Blocks ein.
- Layout bei **280, 328 und 1100 CSS-Pixeln** sowie der Wechsel derselben Editorinstanz in Vollbild und zurück geprüft. Lokale Aufnahmen des schmalen und breiten Editors liegen nach dem nativen Prüflauf unter `docs/mermaid/` und werden nicht versioniert.

Die grafische Bearbeitung schreibt regulären Mermaid-Code. Kann eine Transformation Eigenschaften oder Gruppenzugehörigkeiten nicht nachweislich erhalten, wird sie mit einer Begründung abgelehnt. Gruppen mit eigenen Verbindungen lassen sich erst nach Umlegen dieser Verbindungen auflösen. Mindmap-Farben gelten für Zweigpaletten; eine Palettenfarbe kann mehrere Zweige betreffen. Nicht eingefügte Entwürfe bleiben ausschließlich im Arbeitsspeicher und gehen beim Entladen verloren. Diagrammpositionen und Linienrouting bestimmt vollständig Pele.

---

# Prüfstand: Release 0.0.3

Stand: 7. November 2026. Die nachfolgenden neuen Prüfungen gelten für Release **0.0.3**; der ältere Prüfbericht zu 0.0.2 bleibt darunter als historischer Stand erhalten.

## Änderungen und neue Prüfungen

Feldideen werden als gemeinsame Liste unzugeordneter Begriffe erzeugt. Alle verfügbaren Feldbeschreibungen dienen als Denkanstöße; das JSON-Schema akzeptiert keine Feldzuordnungen. Erst das ausdrücklich ausgewählte Zielfeld bestimmt die gespeicherte Beziehung. Vorhandene Zielnotizen, mehrdeutige Namen, Begriffsänderungen und die gezielte Rücknahme bleiben unterstützt.

Bestehende Graphbegriffe können am Griff auf ein Breadcrumbs-Feld verschoben werden. Ein einmal pro Darstellung aufgebauter Index ordnet sichtbare Beziehungen ihren explizit gespeicherten Ursprüngen zu. Auch Gegenrichtungen werden in den tatsächlich verantwortlichen Notizen geändert. Alle Änderungen werden vor dem Schreiben vorbereitet; konkurrierende Änderungen werden geprüft, frühere Schreibschritte bei einem späteren Konflikt zurückgenommen. Notizkörper und unbeteiligte Properties bleiben unverändert. Eine vollständige Rücknahme ist bei einem zusätzlichen Konflikt während der Rücknahme selbst nicht garantiert; in diesem Fall nennt die Fehlermeldung die zu prüfenden Notizen.

Das Plus am Gruppentitel ergänzt ausschließlich bei der zentralen Notiz; der Dialog zeigt deren Namen. Einzelne Begriffe besitzen keine Plus-Aktion. Konzept und Urheberrollen stehen bei Frontmatter-Tags unter `Werk/…` gemeinsam zur Verfügung. Andere leere Zusatzregister bleiben ausgeblendet. Die Einschränkung wird auch vor dem Schreiben anhand der aktuellen Frontmatter-Tags geprüft. Tooltips an Begriffen und Ziehgriffen entfallen, zugängliche Beschriftungen bleiben erhalten. Sichtbare Griffe verdecken nur ihren Linienabschnitt; die SVG-Geometrie bleibt erhalten.

- `npm test`: **267 bestanden**, sechs optionale Modelltests übersprungen. Neue Prüfungen decken Assoziationsschema, manuelle Feldwahl, Drag-and-drop und Tastaturauswahl, Schreiben und Rücknahme, Aliase, Gegenrichtungen über mehrere Notizen, konkurrierende Änderungen sowie Frontmatter-Tag-Grenzen ab. Schreibtests verwenden synthetische Notizen im Arbeitsspeicher.
- `npm run typecheck`, `npm run lint` und `npm run build`: erfolgreich; Lint ohne Fehler und Warnungen.
- `npm run test:term-assignment-ui`: getrennt gerenderter synthetischer Graph in Obsidian bei **280/360/480 Pixeln** ohne horizontalen Überlauf. Gruppen-Plus schreibt laut aufgezeichnetem Callback ausschließlich zur zentralen Notiz; keine Einzelbegriff-Plusse. Drag-and-drop, SVG-Endpunkte, verdeckte Linie bei sichtbarem Griff und Werk-Tag-Sichtbarkeit geprüft. Keine echten Notizen geschrieben, keine Modelle aufgerufen, Benutzerkonfiguration und vorherige Analyse unverändert. Der Test erstellt temporäre Aufnahmen außerhalb des Repositorys.

Die LLM-Ausgabe des neuen Assoziationsschemas ist mit Provider-Testdoubles geprüft. Ein neuer tatsächlicher Modelllauf ist für diesen Release nicht als durchgeführt dokumentiert. Die älteren Modell- und Integrationsergebnisse unten gelten weiterhin ausschließlich für ihren damaligen Quellstand. Lokale Konfiguration und Vault-bezogene Berichte werden nicht veröffentlicht.

---

# Prüfstand: Feldideen, Graph und Literaturaktionen

Stand: 1. November 2026. Dieser Prüfstand gehört zum Quellstand für Release **0.0.2**. Der frühere Tag 0.0.1 bleibt unverändert.

## Umfang und erhaltene Funktionen

Es gibt genau drei Haupttabs: **Graph** (`network`), **Feldideen** (`text-search`) und **Suche** (`search`). Recherche, freie Fragen, Kunstwerkprüfung, Rechercheergebnisse, Fortsetzung, Vorlageneditor und deren eigene Modellpfade sind entfernt. Die alte Einstellung `inquiryTemplates` wird beim Laden einer vorhandenen Konfiguration verworfen; Modell, Profile, Feldbeschreibungen, Frontmatter und Rücknahmejournal werden dadurch nicht geändert. Hierfür gibt es zwei Migrationsregressionen.

Erhalten sind lokale Feldideen mit bis zu vier Vorschlägen je Breadcrumbs-Feld, bearbeitbare Prompts/Feldrollen, optionaler Wikipedia-/Webkontext für diese Feldideen, vollständige Vorbereitung langer Notiztexte, manuelle Ein-Klick-Freigabe, kurze Wikilinks, Wiederverwendung vorhandener Notizen und kontrolliertes Schreiben mit Rücknahmejournal. Fehlende Ziele erzeugen weiterhin nur Wikilinks. Die sieben Synopsengruppen, getrennte Sichttiefen, Mehrfachüberordnung, Gegenrichtungen und die Frontmatter-Reihenfolge bleiben erhalten. ZotLit-Suche, kanonisches CSL-Literaturverzeichnis, Citekey-Kopie und native Obsidian-Navigation sind unabhängig von der entfernten Recherche.

## Graphaktualisierung, Rückverweise und Literatur

Die bisherige Ansicht „Relationssynopse“ heißt in Auswahlliste, zugänglichen Beschriftungen, Hoverquelle und Meldungen jetzt **Kontext**. Interne IDs, bestehende Feldzuordnungen und gespeicherte Sichttiefen bleiben erhalten.

Notiz-/Ordnerumbenennungen führen aktive Auswahl und unabhängigen Erkundungsfokus auf den neuen Pfad; die Synopse wird unmittelbar mit dem neuen Dateinamen neu aufgebaut. Die verzögerte Breadcrumbs-Aktualisierung bleibt erhalten. Rückverweise unter „Freie Verweise“ werden ausschließlich aus Obsidians `metadataCache.resolvedLinks` abgeleitet, einschließlich Properties-Links, einmal pro Markdown-Quelle und ohne Selbstlinks. Es gibt dafür keine neue Relationssemantik oder Frontmatter-Schreiboperation.

Literaturangaben in Graph und Suche sind auswählbarer, unverändert durch ZotLit CSL-formatierter Text. Die sechs getrennten Aktionen lauten: ZotLit Library (registriertes ZotLit-Logo zuerst), Literaturnotiz (`file-text`), Zotero (`external-link`), Anhang (`paperclip`), Fundstelle (`chevron-right`), Citekey kopieren (`copy`). Der Schlüssel erscheint ausschließlich in zugänglicher Beschriftung und Kopiertooltip. Die Aktionszeile benötigt im Ruhezustand keinen Platz und wird beim Überfahren der jeweiligen Literaturangabe oder bei Fokus eingeblendet; ohne Hovermöglichkeit bleibt sie erreichbar und sichtbar. Farben, Fokus und Icons stammen aus dem Theme beziehungsweise den nativen Obsidian-Helfern.

Die Notizaktion delegiert an ZotLits eigenes `citekeyEditor.openIndexedKey` (kann nach dessen Regeln eine Literaturnotiz anlegen); Mittelklick verlangt einen neuen Tab. Zotero- und Anhangsaktionen verwenden dessen kanonische Item-/Gruppenidentitäten und `zotero://select` beziehungsweise `zotero://open`. Mehrere Anhänge erhalten ein natives Auswahlmenü. Fundstellen folgen den tatsächlichen ZotLit-Citation-Positionen und werden zyklisch erreicht. Fehlende Daten deaktivieren nur die betreffende Aktion. Die Suche lädt Fundstellen und CSL-Kontext bei Notizwechsel neu; der Suchbereich bleibt die gesamte Library. ZotLits interne Service-Schnittstelle bleibt eine Versionsabhängigkeit.

Zwölf neue Regressionstests prüfen Pfadwechsel/Ordnergrenzen, Obsidian-Rückverweise, unveränderten CSL-Text ohne Navigationslink, die sechs Aktionen, ausgeblendete Citekeys, alle drei Kopierformate, verspätete UI-Antworten, persönliche/Gruppen-Libraries, Anhangsfilter, echte Fundstellenreihenfolge und Teilfehler der Datenbank. Sie öffnen keine externen Anwendungen und schreiben keine Notizen.

## Gemeldete Source- und CSS-Hinweise

| Gemeldeter Hinweis | Änderung |
| --- | --- |
| Globale Timer in Graph/Provider | `window.setTimeout` und `window.clearTimeout`; beide früheren Lint-Ausnahmen entfernt. |
| `fetch` für Ollama/Wikipedia | Gemeinsame Grenze `src/llm/request.ts` mit Obsidian `requestUrl`; keine entsprechenden Produktionsausnahmen im Linter. |
| Fehlende `getSettingDefinitions()` | Vier echte native Settings-Seiten mit suchbaren Namen/Aliasen und vorhandenen Editoren; kein leerer Definitions-Stub. Typen aus der offiziellen API 1.14.4. |
| SVG per DOM-Namensraum | Öffentlicher Obsidian-Helfer `diagram.createSvg`. |
| Erweiterte Textdekoration fehlender Links | Eigene Dekorationsfarbe/-art entfernt; native Linkfarbe und Transparenz des Themes bleiben. |
| `column-gap` als Multicolumn-Befund | Grid-Abstände gleichwertig über `gap: 0 …`; keine Mehrspalten-Textlayouts. |
| `:has` | Vollständig entfernt. Explizite Literaturzeilenklasse, Flex-Umbruch für Settings und Entfernen unbenutzter alter Graphregeln. |

Der vollständige ESLint-Lauf besteht ohne Fehler und ohne Warnungen. Die gemeldeten CSS-Konstrukte sind im Stylesheet nicht mehr vorhanden. Die externe Obsidian-Review wurde für diesen Arbeitsstand nicht erneut ausgeführt; ihr Ergebnis wird nicht vorweggenommen.

## Netzwerk, Abbruch und Modellidentität

Alle direkten Ollama-Anfragen beginnen am konfigurierten HTTP-Loopback-Endpunkt; Cloudmodelle werden anhand der Modellmetadaten ausgeschlossen. Keine Telemetrie und kein Cloudfallback. Wikipedia erhält ausschließlich den sichtbaren Suchbegriff an den fest vorgegebenen Wikipedia-Hosts. Die optionale Websuche erhält ebenfalls nur ihre sichtbare Suchanfrage.

`requestUrl` unterstützt keinen physischen `AbortSignal`-Abbruch und liefert vollständig gepufferte Antworten. Emergence beendet bei Abbruch/Zeitlimit das Warten, räumt Timer/Listener auf und verwirft späte Antworten. Eine noch laufende native Anfrage blockiert weitere Anfragen an denselben Endpunkt bis zum tatsächlichen Abschluss; ein bewusst eingestellter anderer Loopback-Endpunkt bleibt erreichbar. Größenlimits werden nach Empfang vor der JSON-Verarbeitung geprüft. Dies ist kein Downloadlimit auf Transportebene.

Endpunkt und Modell werden für Fähigkeitenprüfung und Anfrage festgehalten. Ändern sie sich während eines laufenden Checks, wird dessen Ergebnis nicht unter der neuen Identität veröffentlicht. Ein fehlendes optionales `/version` darf „unbekannt“ ergeben; Abbruch oder Timeout darf keinen startbereiten Zustand vortäuschen. Fünf zusätzliche Regressionen decken diese Wechsel-/Timeoutfälle ab; insgesamt bestehen 40 gezielte Provider-/Wikipedia-Tests.

Ein tatsächlicher Obsidian-Probe mit zwei temporären Loopback-Servern bestätigt: `requestUrl` folgt HTTP-307-Weiterleitungen einschließlich POST-Body. Die öffentliche API bietet keine Redirectsteuerung und keine finale Ziel-URL. Der konfigurierte lokale Dienst muss vertrauenswürdig sein. Für diesen Probe wurden ausschließlich Dummy-JSON und lokale Server verwendet; keine Notiz- oder Modelldaten. Die Server wurden geschlossen. Beleg lokal: `docs/request-url-redirect-check.json`.

## Native Einstellungen und Suche

Die vier Bereiche Modell, Beziehungen, Profile und Daten verwenden Obsidian-eigene navigierbare Settings-Seiten. Tatsächliche Modellparameter, Felder, Profilnamen und Datenoptionen sind indexiert. Registrierung erzeugt weder Entwurfänderungen noch Netzwerkaufrufe. Änderungen bleiben bis „Änderungen speichern“ ein Entwurf; „Entwurf verwerfen“ stellt gespeicherte Werte wieder her. Obsidian ruft `hide()` auch bei nativen Seitenwechseln auf. Daher verwirft diese Methode den Entwurf nicht mehr; ausdrücklich Speichern/Verwerfen beendet ihn. Der zunächst im nativen Test entdeckte Entwurfsverlust beim Seitenwechsel ist damit behoben.

Jeder gerenderte Editor besitzt einen eigenen Mount-Kontext und eine Cleanup-Funktion. Dadurch können mehrere Suchtreffer gleichzeitig sichtbar sein, ohne auf die falsche Sektion zu schreiben. Der Entwurf wird gemeinsam gehalten; aktives Speichern sperrt Doppel-Saves, und später hinzugefügte Entwurfsänderungen werden nicht überschrieben. Die native Außenscrollfläche übernimmt das Scrollen, zusätzliche innere Fenster und abgeschnittene Fußleisten entfallen. Bei weniger als 360 Pixeln Editorbreite stehen Beschriftung und Control untereinander; ein fester Flex-Basiswert wurde entfernt, damit vertikale Theme-Zeilen keine künstlichen Leerhöhen erhalten. Die Settings-Aufnahmen wurden im tatsächlichen separaten Einstellungsfenster von Obsidian 1.15.0 erstellt. Definitionen und Migration haben eigene Unit-Tests.

## Visuelle Prüfung mit ui-design-review

Verwendet: [ui-design-review/SKILL.md](https://github.com/mastepanoski/claude-skills/blob/main/skills/ui-design-review/SKILL.md) einschließlich dessen Referenzen zu Evaluationsdimensionen und Reviewverfahren. Referenz ist Obsidian selbst: Properties-Links, native Settings-Controls und die Originalansichten der integrierten Plugins. Es wurden keine eigene Farbpalette, Schriftfamilie, Branding-Fläche oder neuen Bitmap-Assets eingeführt. Die Wertungen sind heuristische Einschätzungen für diesen Desktop-Seitenpanel-Kontext, keine Messung mit Testpersonen oder allgemeine WCAG-Zertifizierung.

| Dimension | Einschätzung (1–5) | Konkrete Evidenz/Änderung |
| --- | --- | --- |
| Visuelle Hierarchie | 4 | Drei gleich breite beschriftete Tabs, eine primäre Feldideenaktion, weitere Einrichtung aufgeklappt bei Bedarf. |
| Typografie | 4 | Obsidian-UI-/Interface-/Linkvariablen; Feldideenzeilen verwenden `--line-height-normal`; keine erzwungenen normalen Linkkursiven. |
| Farbe | 4 | Farben über Themevariablen, vorhandene und fehlende Links über native Farbe/Opacity; keine neue Palette. |
| Abstände | 4 | Wiederverwendete Obsidian-Abstandstokens; feste Synopsenabstände bleiben dort erhalten, wo gemessene Liniengeometrie sie benötigt. |
| Konsistenz | 4 | Einheitlicher Notizlinktyp; wiederverwendete Buttons/Dropdowns, ZotLits ursprüngliche CSL-Formatierung unverändert. |
| Grafiken | 4 | Lucide-Icons und funktionale Relationlinien; SVG mit nativem Helfer. |
| Raster | 4 | Drei Tabspalten; gemeinsam ausgerichtete laterale Überschriften-/Plus-/Tiefenspuren; Literaturzeilen ausdrücklich über volle Breite. |
| Komponenten | 4 | Native Fokus-/Hover-/Disabled-Zustände; flexible Settingszeilen statt `:has`; kompakte Desktop-Iconaktionen. |
| Produktkonvention | 5 | Aktives Obsidian-Theme statt einer eigenen darübergelegten Gestaltung. |
| Zeitgemäße Umsetzung | 4 | Native Settings-Suche, entfernte fragile Selektoren und keine verschachtelten künstlichen View-Fenster. |

Priorisiert behoben: fragile `:has`-Layouts, fehlende Settings-Suche und DOM-Helferhinweis; anschließend die leere vierte Tabspalte, erweiterte Linkdekoration und themeunabhängige Feldideen-Zeilenhöhe. Native Styles können absichtlich kontrastarme oder sehr große Nutzereinstellungen enthalten; eine universelle Aussage über beliebige Themes wäre nicht belegt.

## Build und Prüfungen

- `npm run build`: TypeScript und Produktionsbundle erfolgreich.
- `npm test`: **244 bestanden**, sechs optionale Modelltests im Standardlauf übersprungen. Die geringere Zahl gegenüber dem vorigen Release beruht auf entfernten Recherchetests; erhaltene Feldideen-/Writer-/Graph-Regressionsprüfungen bleiben aktiv.
- `npm audit --omit=dev --audit-level=high`: keine bekannten Schwachstellen in Produktionsabhängigkeiten.
- `npm run lint`: **0 Fehler, 0 Warnungen**; keine Ausblendung der gemeldeten Source-Regeln.
- `npm run test:ux`: zwölf Kombinationen aus Graph/Feldideen/Suche, 280/328 Pixeln und hell/dunkel im aktiven Theme bestanden. Vier kompakte synthetische Feldideen, Tab-Tastaturbedienung, Themefarben/-Transparenz vorhandener und fehlender Notizlinks, kein horizontaler Überlauf; keine gespeicherte Einstellung und keine Notiz geändert.
- `npm run test:literature-scroll`: **16 isolierte native Layoutfälle** aus Kontext-/Suchscrollcontainer, 280/328 Pixeln, hell/dunkel und zwei Scroll-/Ankerpositionen bestanden. Vorher wurde die unerwünschte Gegenbewegung gezielt mit einem folgenden Scrollanker reproduziert: Scrollposition +34 Pixel, Literaturtext −34 Pixel, nachfolgende Überschrift unverändert. Mit `overflow-anchor: none` ausschließlich auf den beiden Emergence-Scrollcontainern bleiben Scrollposition und Literaturtext in allen Fällen unverändert; der Inhalt darunter rückt beim Einblenden um die zusätzliche Aktionshöhe nach unten. Acht neue Screenshots, keine Laufzeitfehler. Synthetische Literatur-/Notizdaten und ein bewusst gewählter unterer Ankerkandidat; keine Vault-Notiz gelesen oder geändert, keine Konfiguration gespeichert. Bericht unter `docs/literature-scroll/`. Grundlage: [CSS Scroll Anchoring – Ausschluss von Ankern](https://drafts.csswg.org/css-scroll-anchoring/#exclusion-api).
- `npm run test:literature-ui`: acht aktuelle Layoutfälle (Graph/Suche × hell/dunkel × 280/328 Pixel), 16 Screenshots mit ein-/ausgeblendeten Aktionen, kein horizontaler Überlauf. Tatsächliche Mausbewegungen zeigen ausschließlich die zugehörige Aktionszeile; sie belegt ausgeblendet keine Höhe. Fokus kann Zeile und Bedienelemente erreichen. Originale ZotLit-CSL-Darstellung in Graph und Suche identisch; drei Kopierformate, unsichtbarer Citekey und exakte Library-Identität bestätigt. Rückverweise entsprechen dem aktuellen Obsidian-Index und folgen nach den freien Verweisen. Umbenennungen werden mit dem tatsächlichen GraphPanel und einer isolierten Speicherkopie geprüft: zentrale Beschriftung sofort neu, auch bei eigenständigem Erkundungsfokus, unverwandte Umbenennung unverändert. Keine echte Vault-Notiz umbenannt oder geschrieben, keine Benutzerkonfiguration gespeichert und keine Laufzeitfehler. Bericht und Screenshots liegen lokal unter `docs/literature-actions/`.
- `npm run test:workspace`: Notiz-/Library-Suche, Öffnen/Erkunden, Mittelklick, originales CSL und Library-Aktionen bestanden. Der Test verwendet für Library-Aktionen einen bereits indexierten Citekey; ein beliebiger aktueller Notiztitel muss selbstverständlich keine Literaturtreffer haben. Keine Notiz geschrieben oder Datei angelegt.

- `npm run test:settings-ui`: Vier echte Settings-Seiten in hell/dunkel bei 280/328 Pixeln verfügbarer **Editorbreite**, insgesamt 16 Layoutfälle, bestanden. Die äußeren nativen Theme-Ränder bleiben erhalten. Entwurf bleibt ungespeichert und überlebt Seitenwechsel; Verwerfen stellt ihn zurück. Native Suche nach „Kontextfenster“ bzw. „Citekey“ öffnet die passenden Modell-/Dateneditoren. Gefundene Editoren aktualisieren ihre eigenen Controls. Keine Einstellung gespeichert.
- Zusätzliche `test:ux`-Läufe mit dem bereits installierten **Minimal**-Stylesheet und den **Obsidian-Basisstyles** bestanden: jeweils dieselben zwölf Fälle, insgesamt 36 UI-Fälle über diese beiden Varianten und das aktive **Typomagical**. Nur temporär die Stylesheet-Darstellung ausgetauscht, danach ursprüngliches Stylesheet und Themezustand wiederhergestellt; keine Theme-Einstellung gespeichert.
- `node scripts/field-ideas-native-check.mjs`: **qwen3.5:9b**, tatsächlicher Obsidian-`requestUrl`-Transport und ausschließlich synthetischer Ontologie-Text. Vier vollständige Pending-Ideen, vorhandene Philosophie mit `[[Philosophie]]` enthalten; 24 Sekunden für Verbindungsprüfung, Wikipedia und Modell zusammen. Wikipedia liefert einen tatsächlichen Artikel. Benutzerkonfiguration und vorherige Analyse unverändert; keine Vault-Notiz ans Modell gesendet oder geschrieben.

`node scripts/synopsis-native-check.mjs --layout-only` besteht zusätzlich: acht Fälle aus 280/328 Pixeln, hell/dunkel und 100/200 Prozent Schriftgröße, jeweils 165 Notizdarstellungen, vollständige sieben Gruppen, lange Begriffe, 24 tiefe Schritte, Kreise und getrennte Sichttiefen. Kein horizontaler Überlauf und keine Linie durch eine Beschriftung. Zwölf neue Screenshots. Ausschließlich synthetische Layoutdaten; keine Einstellungen gespeichert und kein Datei-Unverändertheitsnachweis behauptet.

Der ältere vollständige `test:synopsis`-Lauf mit Datei-/Navigationsprüfung konnte in dieser Sitzung nicht wiederholt werden: Sein Bytevergleich findet den vom laufenden Obsidian gemeldeten aktiven Notizpfad nicht als lokale Datei. Er brach bereits vor den UI-/Navigationsaktionen ab. Es wurde kein positives Ergebnis dafür eingetragen und keine neue Datei angelegt. Daten-/Geometrie-Regressionsprüfungen der Synopse sind Teil der 244 bestandenen Tests; die aktuellen UI-Fälle prüfen die realen sichtbaren Synopsen und ihre Themezustände. Die übrigen Originalansichten sind gegenüber dem vorigen geprüften Stand unverändert; deren vollständiger bisheriger Integrationstest benötigt eine aktuell lokal verfügbare zitierende Notiz.

Lokale Berichte/Screenshots können Vault-Bezüge enthalten und werden nicht veröffentlicht. Persönliche Konfiguration, Notizinhalte und generierte Bundles bleiben vom Git-Quellbestand ausgeschlossen. Die versionsabhängigen Adapter an Breadcrumbs/ZotLit/native Obsidian-Views bleiben eine dokumentierte Integrationsgrenze; absolute Fehlerfreiheit wird nicht behauptet.
