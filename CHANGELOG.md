# 0.0.23 – Home-Einstellungen, freie Notiz und Gliederung

- Die Home-Einstellungen sind in **Notizen und Darstellung** und **OpenTodo und Kalender** gegliedert. Auf jeder Unterseite kannst du Änderungen unabhängig speichern oder verwerfen. Beim Seitenwechsel bleiben Entwürfe erhalten.
- **Neue Notiz** im Bereich **Freie Notiz** erstellt eine eigene Markdown-Datei und öffnet sie im eingebetteten Editor. Die bisherige Datei bleibt erhalten. Per Rechtsklick kannst du Namen und Zielordner wählen.
- Home zeigt den Schreibfortschritt nur für Notizen mit einem Zeichenziel. Das Standardziel gilt nur für neue Begleitdokumente. Bereits gespeicherte Ziele bleiben erhalten.
- Überschriften in Callouts sind in der Gliederung standardmäßig ausgeblendet. Unter **Einstellungen → Emergence → Begleitdokument → Gliederung** kannst du sie ohne Markdown-Markierungen einblenden.
- Aufgabenlisten, Read-Ordner und Kalender lassen sich auch in schmalen Einstellungsfenstern auswählen. Der Zeitplan berücksichtigt den gewählten OpenTodo-Arbeitsbereich. In Read bleibt die Leseposition beim Aktualisieren unveränderter Artikel erhalten.

Die [Anleitung zu Home](https://github.com/kpaede/Emergence/blob/0.0.23/README.de.md#home) beschreibt die Einrichtung und die optionalen Verbindungen.

Benötigt Obsidian ab 1.15.0. Die mobile Unterstützung ist experimentell. Zur manuellen Installation `main.js`, `manifest.json` und `styles.css` in den Pluginordner kopieren und Emergence neu laden.

# 0.0.22 – Home als optionale Startseite für Obsidian

- Aktiviere **Einstellungen → Emergence → Home** und öffne die Startseite mit **Emergence: Home öffnen**. Mit **Beim Start öffnen** erscheint Home beim nächsten Vault-Start automatisch. Der Befehl für die gemeinsam geöffneten Ansichten bleibt unabhängig davon.
- Stelle aktive Bereiche aus Tags und Ordnern zusammen. Sie zeigen auf Wunsch den Schreibfortschritt und führen zur vollständigen Tagansicht in Notebook Navigator. Erstelle Notizen mit Templater oder öffne eine Notiz direkt im Graphen.
- Bearbeite die freie Notiz im eingebetteten Obsidian-Editor. Die anpassbaren Spalten und die Zeitachse folgen der Panelbreite und dem aktiven Theme.
- Verbinde bei Bedarf OpenTodo für Aufgaben und Kalender sowie OpenTodo Read für Artikel. Wähle zwischen Artikelliste, Vorschau und Volltext. **Gelesen und weiter** markiert den aktuellen Artikel und wechselt erst nach Bestätigung zum nächsten.
- Die Kalenderwahl funktioniert ohne eigene URL. Liegt kein direkter Terminlink vor, öffnet Home den passenden Tag in Google Kalender oder OpenTodo. Unveränderte Inhalte bleiben beim Aktualisieren stehen.

Home, automatisches Öffnen und beide Serververbindungen sind standardmäßig deaktiviert. Hinweise zu Einrichtung und Datenübertragung stehen in der [Anleitung](https://github.com/kpaede/Emergence/blob/0.0.22/README.de.md#home).

Benötigt Obsidian ab 1.15.0. Die mobile Unterstützung ist experimentell. Zur manuellen Installation `main.js`, `manifest.json` und `styles.css` in den Pluginordner kopieren und Emergence neu laden.

# 0.0.21 – Graph mit Inhaltsgruppen, Obsidian Bases und Markdown

- Unter **Einstellungen → Emergence → Graph** kannst du Inhaltsgruppen direkt in der räumlichen Vorschau auswählen, verschieben und ausblenden. Die Liste unter der Matrix lässt sich mit Pfeilen, Tastatur oder durch Ziehen sortieren.
- Wähle einzelne Breadcrumbs-Felder oder eine benannte Feldgruppe. Bei mehreren Feldern können Pfade das Feld wechseln oder je Feld getrennt verlaufen. Die Überordnung zeigt weiterhin alternative Begriffspfade.
- Frontmatter-Linkfelder erscheinen auch ohne Breadcrumbs-Zuordnung unter ihrem eigenen Namen. Über die Feldsuche kannst du sie einer eigenen Inhaltsgruppe zuordnen.
- Bette eine Base als native Ansicht oder kompakte Verweisliste ein. Du kannst eine Datei und Ansicht auswählen oder Bases-Syntax direkt eingeben. Bei direkter Einbettung folgt `this` der im Graphen betrachteten Notiz.
- Markdown-Gruppen zeigen eigenen Text, ganze Notizen, Abschnitte oder Blöcke. Steht eine Base in einer eingebetteten Notiz, bezieht sich `this` auf diese Notiz.
- Bestehende Feldzuordnungen und Verbindungstiefen bleiben erhalten. Mit Tiefe **1** zeigst du direkte Verbindungen und kannst die vorherige Tiefe später wiederherstellen.

Benötigt Obsidian ab 1.15.0. Für Bases muss die gleichnamige Obsidian-Erweiterung aktiv sein. Zur manuellen Installation `main.js`, `manifest.json` und `styles.css` in den Pluginordner kopieren und Emergence neu laden.

# 0.0.20 – Im Graphen zurück und vorwärts navigieren

- Mit den beiden Pfeilen oberhalb der Matrix wechselst du zwischen bereits besuchten Notizen. Das funktioniert auch außerhalb von **Im Graphen erkunden**. Deine Schreibnotiz bleibt geöffnet.
- Jede Graphansicht führt ihren eigenen Verlauf. Wenn du nach einem Schritt zurück eine andere Verbindung wählst, ersetzt dieser Weg den bisherigen Vorwärtsverlauf.
- Bei unveränderten Metadaten entfallen unnötige Neuberechnungen. Emergence bündelt Änderungen beim Import und aktualisiert einzelne Notizen gezielt. Der regelmäßige Neuaufbau im Leerlauf entfällt.
- Die Überordnung folgt der gewählten Tiefe. Selbstverweise und Umwege zu früheren Ebenen fallen weg. Gleich kurze Wege bleiben sichtbar. Große Gruppen lassen sich über **Weitere Notizen** erweitern.

Benötigt Obsidian ab 1.15.0. Zur manuellen Installation `main.js`, `manifest.json` und `styles.css` in den Pluginordner kopieren und Emergence neu laden.

# 0.0.19 – Tags direkt im Graphen bearbeiten und Ebenen pro Bereich wählen

- **Tags bearbeiten** geht direkt in der Tag-Zeile. Über **+** oder eine Lücke zwischen Tags fügst du Einträge zur Eigenschaft `tags` hinzu. Die Eingabe nutzt Obsidians Tag-Vorschläge, wenn der native Editor verfügbar ist.
- **Ein Klick** auf einen Teil eines verschachtelten Tags öffnet den zugehörigen Pfad im Notebook Navigator. **Doppelklick** oder **F2** bearbeitet den vollständigen Tag. Das kleine runde **×** entfernt einen Eintrag aus `tags`.
- **Andere Eigenschaften** zeigen ihren Feldnamen neben dem Tag. Beim Umbenennen bleibt der übrige Feldinhalt erhalten. Ein Schloss kennzeichnet Tags aus dem Fließtext, die du direkt im Text bearbeitest.
- **Ebenen verwenden** lässt sich unter **Einstellungen → Emergence → Graph → Anzeige** je Bereich aktivieren. Der Graph zeigt die gewählte Tiefe mit einem kleinen Symbol. Standardmäßig ist die Funktion nur für Überordnung aktiv. Bereits gespeicherte Tiefen über 1 bleiben erhalten.
- **Zusätzliche Felder** wie „Verknüpfte Personen“ nutzen ebenfalls die platzsparende Punkttrennung. Das ZotLit-Literaturverzeichnis bleibt unverändert.

Benötigt Obsidian ab 1.15.0. Zur manuellen Installation `main.js`, `manifest.json` und `styles.css` in den Pluginordner kopieren und Emergence neu laden.

# 0.0.18 – Zuordnungen verschieben, Rückverweise filtern und Tags öffnen

- Ziehe einen Begriff am Griff auf eine markierte Gruppe, um die Zuordnung im Frontmatter zu verschieben. Bei mehreren Zielfeldern kannst du nach dem Ablegen eines auswählen. Mit **Esc** brichst du das Ziehen ab.
- Die Verbindung vom aktuellen Begriff knickt nach links zur Überschrift **Unterordnung** ab. Auf schmalen Seitenleisten verläuft sie oberhalb der Bedienelemente.
- **Doppelte Rückverweise ausblenden** zeigt nur Dateien, die an keiner anderen Stelle der aktuellen Ansicht erscheinen.
- **Tags unter Rückverweisen anzeigen** übernimmt Tags aus den Eigenschaften und dem Notiztext. Der Filter schließt Untertags ein. Ein Klick öffnet den vollständigen Tag im Notebook Navigator, sofern das Plugin aktiv ist.

Beide Anzeigeoptionen findest du unter **Einstellungen → Emergence → Graph**. Sie sind zunächst deaktiviert. Lass **Angezeigte Tags** leer, um alle Tags zu sehen.

Benötigt Obsidian ab 1.15.0. Zur manuellen Installation `main.js`, `manifest.json` und `styles.css` in den Pluginordner kopieren und Emergence neu laden.

# 0.0.17 – Schnellerer Notizwechsel und kompakte Kontextansicht

- Beim Öffnen einer Markdown-Notiz zeigt die Seitenleiste den bereits bekannten Kontext an, während Obsidian die Datei lädt. Neu angelegte Notizen erscheinen mit ihrem Titel, bis der Graph ihre Verbindungen ergänzt.
- Die Kontextansicht nutzt die verfügbare Breite für zusammenhängende Begriffszeilen. Die seitlichen Gruppen rücken bei Platzmangel gemeinsam unter den Fokus. Verbindungslinien führen zu den Gruppen, mehrstufige Beziehungen bleiben erkennbar.
- Beispiele, Freiverweise und Rückverweise erscheinen kompakt ohne Anschluss an die Hauptachse. Literatur behält die ZotLit-Formatierung.
- Links werden erst beim Zeigen oder bei Tastaturfokus unterstrichen. Noch nicht angelegte Begriffe verwenden die gedämpfte Textfarbe des Themes. Die Vorschau in den Einstellungen zeigt dieselbe Darstellung.

Benötigt Obsidian ab 1.15.0. Zur manuellen Installation `main.js`, `manifest.json` und `styles.css` in den Pluginordner kopieren und Emergence neu laden.

# 0.0.16 – Chats in der Agentur und Argumentationsdiagramme in Notizen

**Vor dem Update** kopiere wichtige Chatantworten in eine Notiz. Beim ersten Laden entfernt Emergence bisher gespeicherte Chats aus `data.json`. Ideenprüfungen und Einstellungen bleiben erhalten.

- **Agentur** zeigt freie Chats und Gespräche mit Kontext gemeinsam nach letzter Aktivität. Mit den Pfeilen wechselst du zwischen Chats. Rechts am Ende öffnest du einen neuen Chat. Im freien Chat kannst du jederzeit das Modell wechseln.
- **Datenschutz** bleibt pro Chat steuerbar. Emergence hält bis zu 20 Chats im Arbeitsspeicher. Beim Entladen gehen sie verloren. `/clear` leert den aktuellen Chat. Externe Dienste und CLIs können eigene Protokolle führen.
- **Modellauswahl** bietet Gemini API mit Obsidian-Secret, Gemini CLI mit Sitzungsfortsetzung, Antigravity CLI und Claude Code. Die Gemini-Modellliste lässt sich mit einem Secret direkt im Chat abrufen. Die Installationsprüfung kontrolliert den Programmpfad und die Ausführungsrechte ohne Programmstart.
- **Argumentationswerkstatt** öffnet Diagramme aus `emergence-argument`-Codeblöcken über das Stiftsymbol. Verbindungsknoten folgen dem festen Layout. Beim Ziehen aus der Palette werden die aktuellen Einstellungen übernommen. Unsichtbare Beziehungen bleiben auswählbar.

[Agentur einrichten](https://github.com/kpaede/Emergence/blob/0.0.16/docs/AGENCY.de.md) · [Argumentationsdiagramme einfügen](https://github.com/kpaede/Emergence/blob/0.0.16/docs/EOME.md)

Benötigt Obsidian ab 1.15.0. Zur manuellen Installation `main.js`, `manifest.json` und `styles.css` in den Pluginordner kopieren und Emergence neu laden.

# 0.0.15 – Mindmap und Argumentationswerkstatt in Emergence

Emergence enthält jetzt beide EOME-Editoren. Du kannst sie in Markdown-Notizen und im Begleitdokument ohne separate EOME-Installation verwenden. Benötigt **Obsidian ab 1.15.0**.

- **Argumentationswerkstatt** unterstützt Beziehungen, Komplexe, Verbindungsknoten mit dynamischen Kerben, Prüfungen, Kommentare und die Essayansicht. Die neue Markdown-Syntax ersetzt den unveröffentlichten Entwurf. Eine automatische Übernahme dieses Entwurfs gibt es nicht.
- **Beschriftungen** verwenden für Beziehungstypen, eigene Linientexte und Knotennamen dieselbe Schriftgröße und Schriftstärke. Die Linien bleiben unter dem Text ausgespart.
- **Bearbeiten** erhält beim Verschieben die gewählte Beziehung. Linien lassen sich ändern und entfernen. Ein Klick auf die Kommentarblase hinterlegt auch ohne Eingabe eine neutrale Notiz.
- **Begleitdokument** bietet unter bisher leeren Überschriften die Aktion **Begleitnotiz anlegen**. Sie funktioniert mit einer gemeinsamen Datei und einzelnen Kapiteldateien. Ein Klick auf die Überschrift allein legt keine Datei an.
- **Verknüpfungen** aktualisieren ihre Anzeigenamen beim Bearbeiten. Begleitkennungen bleiben auch bei Änderungen mehrerer Linktexte in der klassischen Mindmap erhalten. Wiederverwendete Karten behalten ihre Position und ihren Entwurfsstatus beim Löschen des Originals.

[Syntax und Beispiele](https://github.com/kpaede/Emergence/blob/0.0.15/vendor/eome/docs/argument-workshop/notation.de.md) · [Prüfbericht](https://github.com/kpaede/Emergence/blob/0.0.15/docs/EOME-VALIDIERUNG.md)

Für die manuelle Installation die drei Dateien `main.js`, `manifest.json` und `styles.css` in den Emergence-Pluginordner kopieren und das Plugin neu laden. `SHA256SUMS.txt` enthält die Prüfsummen.

# 0.0.14

CSS-Bereinigung für den Obsidian-Plugin-Review. Benötigt **Obsidian ab 1.15.0**.

- **Kompatible CSS-Regeln:** Die beanstandeten Deklarationen für Grid-Abstände, versteckte Strukturüberschriften, Druckumbrüche und Textdekorationen verwenden einfachere Alternativen.
- **Theme-konforme Regeln:** Sämtliche `!important`- und `:has()`-Regeln entfallen. Veraltete CSS-Regeln der früheren internen Tab-Leiste wurden entfernt. Tetrader und die Kurzbefehl-Kontextauswahl verwenden gezielte Zustandsklassen.
- **Begleitdokument:** Ausgeblendete Oberflächen bleiben auch im Vollbild verborgen. Eingebettete Lineage-Abstände richten sich nach dem Host statt der Fensterbreite; eigenständige Lineage-Ansichten bleiben unberührt. Lineage behält seine nativen Schaltflächengrößen.
- **Vorbeugender Check:** `npm run lint` prüft zusätzlich die konkret beanstandeten CSS-Konstrukte. Die nativen Prüfscripte für Tetrader und Begleitdokument verwenden die neuen Obsidian-Ansichten.

Build, Lint und **1.443 automatisierte Tests** erfolgreich; sechs optionale Modelltests übersprungen. Direkt in Obsidian geprüft: Tetrader-Bearbeitung, Drag-and-drop, Undo/Redo, helle/dunkle Ansicht sowie Markdown-Antworten der Agentur. Die weitergehende EOME-/Lineage-Prüfung ist durch die installierte EOME-Version begrenzt; Details stehen in `docs/VALIDATION.md`. Ein erneuter externer Obsidian-Review steht noch aus.

Zum Installieren `main.js`, `manifest.json` und `styles.css` aus diesem Release in den Emergence-Pluginordner legen und das Plugin neu laden. `SHA256SUMS.txt` enthält die Prüfsummen.

# 0.0.13 – Native Obsidian-Ansichten

Die sieben Emergence-Bereiche sind eigene Obsidian-Tabs mit Lucide-Icons. Benötigt **Obsidian ab 1.15.0**; mobile Unterstützung bleibt experimentell.

- **Eigene Tabs:** Begleitdokument, Graph, Agentur, Mermaid, Argdown, Tetrader und Suche lassen sich unabhängig öffnen, schließen und verschieben. Die interne Tab-Leiste entfällt. Alte Emergence-Layouts werden auf die native Graph-Ansicht umgestellt.
- **Gemeinsam öffnen:** Unter **Einstellungen → Emergence → Gemeinsam öffnen** bestimmt die Auswahl, welche Ansichten der Befehl **Ausgewählte Ansichten öffnen** und das Ribbon-Symbol öffnen. Standard sind Begleitdokument, Graph und Agentur. Vorhandene Tabs behalten ihren Ort; deaktivierte Bereiche werden übersprungen. Einzelbefehle bleiben verfügbar.
- **Lucide-Icons:** Begleitdokument `form`, Graph `graph-star`, Agentur `message-circle-text`, Mermaid `fish`, Argdown `messages-square`, Tetrader `chart-quadrant`, Suche `text-search`. Fehlende Icons älterer Obsidian-Versionen werden lokal mitgeliefert und übernehmen Theme-Farben und Strichstärke.
- **Zustand beim Schließen:** Ungesendete Prompts und Diagrammentwürfe bleiben während der Plugin-Sitzung im Speicher. Wiederöffnen erhält den Diagramm-Rückgängig-Verlauf. Veränderte Originaldateien werden beim Wiederherstellen nicht überschrieben. Das Schließen einer Ansicht setzt keine Prüfung einer anderen Ansicht zurück und bricht laufende Agentur-Aufträge nicht ab.
- **Apple-Aufträge:** Ein weiterer Kurzbefehl wird erst nach der abschließenden Rückmeldung freigegeben. Die Sperre gilt über beide Agentur-Modi, verschiedene Kurzbefehle und Neustarts hinweg. Es gibt keine automatischen Wiederholungen. Für einen bereits in Apple beendeten Kurzbefehl ohne Rückmeldung steht eine ausdrückliche Freigabe bereit. Anbieterlimits und der zuvor gemeldete Apple-Verbindungsfehler sind damit nicht als behoben nachgewiesen.
- **Aufbewahrung:** Die Grenze bleibt bei 20 Aufträgen, ohne zusätzliche Löschfrist. Neue Aufträge verdrängen die ältesten abgeschlossenen; laufende werden geschützt. Gespeicherte Bilddateien und Codex-Verlauf bleiben getrennt.
- **Dokumentation:** Die deutsche und englische README wurden als zusammenhängende Benutzeranleitung neu geschrieben. Separate Agentur-Anleitungen erklären Einrichtung, Kurzbefehls-Aktionen, Rückgabeformate und Codex.

Geprüft: sieben native Ansichten mit Icons und korrekter Panelgröße, sofort gespeicherte Öffnungsauswahl, Schließen/Wiederöffnen eines Diagrammentwurfs samt Undo, Agentur-Bedienung bei 320/390/736 Pixeln sowie native Markdown-Bearbeitung. Isolierte Oberflächenprüfungen ließen Notizen, Benutzerhistorie und Theme unverändert. Browser-/Einstiegstest ohne verpflichtenden Node-/Electron-Zugriff erfolgreich; physische mobile Gerätetests stehen aus.

Zum Installieren `main.js`, `manifest.json` und `styles.css` aus diesem Release in den Emergence-Pluginordner legen und das Plugin neu laden. `SHA256SUMS.txt` enthält die Prüfsummen.

# 0.0.12

Agentur mit gemeinsamer Eingabe, nativen Markdown-Antworten, Apple-Kurzbefehlen und Codex mit ChatGPT-Konto. Benötigt **Obsidian ab 1.15.0**; mobile Unterstützung ist experimentell.

- **Gemeinsame Agentur:** Die bisherigen Feldideen heißen jetzt Agentur / Agency. **An LLM senden** und **Ideen vorschlagen** verwenden eine kompakte Eingabe mit Modellwahl. Ein Ergebnis bleibt sichtbar; **← / →** wechselt zwischen Aufträgen. Verbindungsdetails und Profil-Prompts liegen in den allgemeinen Einstellungen.
- **Kontext und Lesbarkeit:** **+** ergänzt ausgewählten Text, die gesamte Notiz oder die vorherige Antwort. Kontext-Labels lassen sich mit einem Klick entfernen; ein kleines × erscheint bei Mauszeiger oder Fokus und ist auf Touch-Geräten sichtbar. Websuche und Wikipedia gehören ausschließlich zu Ideenvorschlägen. Der Senden-Pfeil verwendet kontrastreiche Theme-Farben und eine größere Darstellung.
- **Markdown-Antworten:** Obsidians nativer, dateiloser Editor bietet Live Preview, Quell- und Leseansicht, Cursor, Teilauswahl und lokale Bearbeitung. Bearbeitungen bleiben getrennt von der Originalantwort; es werden keine Antwortnotizen automatisch angelegt. Auswahl und Editor bleiben bei Aktualisierungen erhalten.
- **Apple-Kurzbefehle:** Benannte Kurzbefehle stehen unter macOS, iPhone und iPad zur Auswahl. Eine leere Beschriftung übernimmt den Kurzbefehl-Namen. Prompts und optionaler Kontext werden direkt übergeben; **Nur Kurzbefehl ausführen** startet ohne Eingabe. Rückgaben erscheinen mit Status, Fehlern, Text und Bildern in der Agentur. Bei Apples Aktion **ChatGPT verwenden** die Ausgabe auf **Text** stellen und mit **Stoppen und ausgeben** zurückgeben. Die Rückgabe benötigt keine Zwischenablage. Kompakte Eingaben vermeiden doppelte Nachrichten; sehr große Start-Eingaben können weiterhin die Zwischenablage verwenden.
- **Codex mit ChatGPT-Konto:** Die optionale Desktop-Anbindung verwendet die installierte offizielle Codex-CLI und deren Anmeldung. Modellliste und Verbindung sind in den Einstellungen prüfbar. **Gespräch fortsetzen** knüpft an die angezeigte Antwort an; ältere Antworten bilden einen eigenen Gesprächszweig. Ideenvorschläge bleiben isoliert. Native Bildgenerierung gibt Bilder zur Vorschau und zum ausdrücklichen Speichern zurück. Shell-Befehle, verbundene Apps und konfigurierte MCP-Dienste sind für die Anbindung deaktiviert.
- **Ideenvorschläge:** Alle Ausführungswege teilen Schema-Prüfung, Titelauflösung, Bearbeiten, Verwerfen, manuelle Feldzuordnung und Undo. Notiztext kann vollständig abgewählt werden, etwa für Recherche auf Basis von Websuche/Wikipedia. Neue Zielbegriffe sind immer erlaubt; bereits verbundene Ziele lassen sich im Ergebnis ausblenden. Die Zielfelder stehen fest über der scrollbaren Begriffsliste. Ein erneuter Panelaufbau beim Speichern eines Ergebnisses erzeugt keine doppelten Bedienelemente mehr.
- **Fehlerrückgaben:** Leere Kurzbefehls-Rückgaben werden von ungültigem Ideen-JSON unterschieden. Prompts unterstützen die Textausgabe von Apple Intelligence; mehrere JSON-Codeblöcke aus wiederholten Anfragen werden verarbeitet. Codex erhält ein kompatibles Ausgabe-Schema; die vollständigen Regeln bleiben lokal geprüft.
- **Experimentell mobil:** Das Manifest erlaubt mobiles Laden; Browser-Build und Einstieg ohne verpflichtende Node-/Electron-Abhängigkeiten sind geprüft. iPhone und iPad sind priorisiert, physische Gerätetests und vollständige Funktionsgleichheit stehen noch aus. Die Codex-CLI bleibt auf Desktop beschränkt; ein lokaler Ollama-Endpunkt auf dem Mac ist über die Loopback-Einstellung am iPhone nicht erreichbar.

Im laufenden Obsidian geprüft: native Markdown-Bearbeitung und Modi, Kurzbefehls-Callbacks mit Teilantwort und Bild, Codex-Text und echte Gesprächsfortsetzung, native Bildgenerierung sowie Ideenvorschläge mit künstlicher Quelle. Bei 100 Testbegriffen bleiben die Zielfelder bei 320, 390 und 736 Pixeln sichtbar; auch der letzte Begriff lässt sich darauf ziehen. Dokumenttext, Dokumentlayout, Theme, Benutzereinstellungen und vorhandene Ergebnisse blieben bei den isolierten Oberflächentests unverändert.

Build, Lint und **1.416 automatisierte Tests** erfolgreich; sechs optionale Modelltests übersprungen. Der Produktions-Audit meldet keine bekannten Schwachstellen; Version, Tag und einzelne Release-Dateien sind geprüft. Keine automatische Übernahme von KI-Ergebnissen in Notizen. Externe Dienste werden nur über ausdrücklich gewählte Ausführungswege beziehungsweise Recherchequellen verwendet; lokale Aufträge und Codex-Gespräche haben getrennte Speicherorte, siehe README.

Zum Installieren `main.js`, `manifest.json` und `styles.css` aus diesem Release in den Emergence-Pluginordner legen und das Plugin neu laden. `SHA256SUMS.txt` enthält die Prüfsummen.

# 0.0.11

Checkboxen als anklickbare Positionsmarken in der Gliederung, auch ohne Begleitdokument. Benötigt **Obsidian Desktop ab 1.15.0**.

- **Aufgaben im Hauptdokument:** Markdown-Checkboxen wie `- [ ]` und `- [x]` erscheinen als Linien an ihrer relativen Textposition in der Emergence-Gliederung. Anklicken springt zur Aufgabe; Tastaturnavigation bleibt möglich. Verschachtelte, nummerierte, zitierte und noch unbeschriftete Aufgaben werden erkannt. Codeblöcke, Eigenschaften, Kommentare, HTML-Blöcke und abgesetzte Formeln erzeugen keine Aufgabenmarken.
- **Allgemeine Anzeigeoption:** Unter **Einstellungen → Emergence → Begleitdokument** sind standardmäßig nur offene Aufgaben sichtbar. **Erledigte Checkboxen anzeigen** blendet zusätzlich abgehakte Aufgaben ein. Für beide Zustände stehen getrennte native Farbwähler zur Verfügung; Änderungen werden gespeichert und wirken auf bereits geöffnete Gliederungen.
- **Positionsmarken ersetzen:** Besondere Überschriftentitel wie „Bin hier“ werden wieder als normale Überschriften behandelt. Die bisherigen Markennamen-Felder und der Überschriften-Einfügebutton entfallen. Ausgeschlossene Überschriften behalten ihre bisherige Funktion; gespeicherte alte Markennamen bleiben lesbar.
- **Navigation und Aktualisierung:** Einfügen, Abhaken und Entfernen von Aufgaben aktualisieren die Gliederung. Aufeinanderfolgende Aufgaben erhalten unterschiedliche relative Positionen; bei dicht beieinanderliegenden Linien führt ein Klick zur nächstgelegenen Marke. Auch Dokumente ohne Überschriften unterstützen die Aufgabenmarken. Unveränderte Quelltexte verwenden einen zwischengespeicherten Aufgabenindex.

Die Aufgabenmarkierungen lesen das Hauptdokument ausschließlich. Dokumenttext, Checkbox-Darstellung und Layout im Hauptdokument werden nicht verändert.

Build, Lint und **1.308 automatisierte Tests** erfolgreich; sechs optionale Modelltests übersprungen. Der Produktions-Audit meldet keine bekannten Schwachstellen. Version, Tag, individuelle Release-Dateien, Bundle-Syntax und SHA-256-Prüfsummen wurden geprüft.

Zum Installieren `main.js`, `manifest.json` und `styles.css` aus diesem Release in den Emergence-Pluginordner legen und das Plugin neu laden. `SHA256SUMS.txt` enthält die Prüfsummen.

# 0.0.10

Schnellere Gliederung, zuverlässiger Wechsel zwischen nebeneinander geöffneten Dokumenten und Diagnose im nativen Optionsmenü. Benötigt **Obsidian Desktop ab 1.15.0**.

- **Zwei Dokumente nebeneinander:** Die Gliederung folgt dem fokussierten Editor. Auch ein Dokumentwechsel während eines laufenden Lesevorgangs wird vollständig übernommen.
- **Direkte Gliederungsaktualisierung:** Änderungen an Überschriften und Positionsmarken verwenden den vorhandenen Editor-Syntaxbaum beziehungsweise Obsidians Metadaten. Die Navigation aktualisiert sich unabhängig vom Laden und Speichern der Begleitnotizen. Unveränderte Gliederungen werden nicht erneut eingelesen; normale Texteingaben erhalten Zeilen, Fokus und Scrollposition.
- **Keine Anlageaufforderung beim Tippen:** Ohne Begleitdokument bleibt die Gliederung sichtbar. Das Anlegen ist weiterhin über die Dokumentaktionen im Dreipunktmenü möglich.
- **Betriebsstatus auf Abruf:** Die Anzeige „Lokal“ entfällt in der Tab-Leiste aller Ansichten. **Betriebsstatus anzeigen** steht stattdessen im nativen Obsidian-Optionsmenü der Emergence-Ansicht und öffnet die lokalen Diagnosedaten.
- **Zuordnung und externe Änderungen:** Drag-Ziele verwenden die aktuellen Überschriftenpositionen. Die manuelle Synchronisierung liest extern geänderte Begleitdateien weiterhin frisch ein.

Zusätzlich direkt in Obsidian geprüft: wiederholte Fokuswechsel zwischen zwei sichtbaren Editorbereichen, Bearbeitung der Überschriften, Entfernen der letzten Überschrift, beide Begleitdokument-Speicherformen sowie Positionsmarken mit Undo. Im lokalen Test mit jeweils 101 Überschriften lagen Fokuswechsel bei 33–50 ms und Überschriftenaktualisierungen bei 43–312 ms; dies sind Messwerte dieser Testumgebung.

Build, Lint und **1.294 automatisierte Tests** erfolgreich; sechs optionale Modelltests übersprungen. Der Produktions-Audit meldet keine bekannten Schwachstellen.

Zum Installieren `main.js`, `manifest.json` und `styles.css` aus diesem Release in den Emergence-Pluginordner legen und das Plugin neu laden. `SHA256SUMS.txt` enthält die Prüfsummen.

# 0.0.9

Gliederung ohne Begleitdatei, freie Gedanken mit späterer Zuordnung und zuverlässige Aktualisierung bei wechselnden Dokumenten und Überschriften. Benötigt **Obsidian Desktop ab 1.15.0**.

- **Gliederung ohne Begleitdokument:** Überschriftennavigation, Zeichenzahlen, Zielwerte und Positionsmarken lassen sich direkt im Hauptdokument nutzen. Dabei entsteht keine Begleitdatei; dokumentbezogene Vorgaben werden in den Plugin-Daten gespeichert.
- **Freie Gedanken:** Neue Begleitdokumente enthalten in beiden Speicherformen einen freien Gedankenbereich. Ganze Oberpunkte mit ihren Untereinträgen lassen sich später auf eine Überschrift ziehen, im Eintragsmenü zuordnen oder zurück in den freien Bereich verschieben. Begleitabschnitte und Kapiteldateien entstehen bei der ersten Zuordnung. Undo und Redo erhalten die vollständigen Zweige.
- **Fester Gedankenbereich:** „Freie Gedanken“ steht unter der scrollenden Gliederung. Ein- und Ausblenden erfolgt im Dreipunktmenü und wird im Begleitdokument gespeichert, bei einzelnen Kapiteldateien in der zentralen Übersichtsdatei.
- **Dokumentwechsel:** Die Ansicht folgt dem offenen Markdown-Dokument, auch beim Wechsel zwischen bereits geöffneten Tabs. Eine Auswahl heftet das Dokument nicht mehr automatisch an. Bewusstes Anheften bleibt verfügbar; gewählte Begleitdokumente werden während der Sitzung pro Hauptdokument erinnert.
- **Dynamische Überschriften und Marken:** Neu eingefügte, umbenannte oder entfernte Überschriften und Positionsmarken aktualisieren auch freie Begleitdokumente, wenn sich keine gespeicherten Notizabschnitte ändern. Einfügen und Rückgängigmachen einer Marke werden ohne Neuladen sichtbar. Reine Navigationsänderungen schreiben keine Notizdateien.
- **Drag-and-drop:** Vollständige Zweige bleiben bei der späteren Überschriftenzuordnung erhalten. Die Lineage-Anbindung überträgt interne Knotenkennungen nicht als wörtlichen Notiztext; EOME nutzt weiterhin seine native Drag-Sitzung.
- **Ruhigere Oberfläche:** Die Notizfläche behält beim Anklicken von Überschriften und freien Gedanken ihre Höhe. Zeichenzahlen, Eintragszähler und Dateisymbole sind ausgerichtet, einschließlich des festen Fußbereichs. Eine schwache, gestrichelte Null kennzeichnet noch nicht angelegte Begleitabschnitte; eine normale Null einen vorhandenen leeren Abschnitt.
- **Klare Beschriftungen:** Markdown- und Wikilinks in Gliederungsüberschriften zeigen nur ihren sichtbaren Text. Dokumentname, Dokument-Dropdown und die zusätzliche Arbeitsweisen-Auswahl entfallen. Ohne Begleitdokument heißt die Aktion „Begleitdokument anlegen“; freie Gedanken benötigen keinen eigenen Anlegeschritt.

Build, Lint und **1.286 automatisierte Tests** erfolgreich; sechs optionale Modelltests werden im Standardlauf übersprungen. Der Produktions-Audit meldet keine bekannten Schwachstellen. Zusätzlich direkt in Obsidian geprüft: beide Speicherformen, Dokumentwechsel, Zuordnungen, Einfügen und Undo von Positionsmarken sowie die Darstellung der Gliederung. Temporäre Prüfeditoren werden vor dem Löschen ihrer Dateien vollständig gespeichert und geschlossen.

Zum Installieren `main.js`, `manifest.json` und `styles.css` aus diesem Release in den Emergence-Pluginordner legen und das Plugin neu laden. `SHA256SUMS.txt` enthält die Prüfsummen.

# 0.0.8

Dokumentbezogene Gliederungsregeln, proportionale Positionsmarken und eine aufgeräumte Graph-Konfiguration. Benötigt **Obsidian Desktop ab 1.15.0**.

- **Gliederung konfigurieren:** Pro Begleitdokument lassen sich Überschriftentitel als ausgeschlossen oder als Positionsmarken festlegen. Ausgeschlossene Überschriften bleiben mit ihrer Hierarchie zur Navigation sichtbar, erzeugen aber keine neuen Begleitabschnitte oder Kapiteldateien. Vorhandene Notizen und Dateien bleiben erhalten; entfernte Ausschlüsse verbinden die bisherigen Abschnitte wieder.
- **Positionsmarken:** Eine gewöhnliche Überschrift wie `###### Bin hier` erscheint in Emergence als anklickbare rote Linie ohne eigene Gliederungszeile. Die Linie folgt ihrer relativen Zeichenposition zwischen den umgebenden Überschriften und kann deren Text durchkreuzen. Änderungen aktualisieren die Position standardmäßig höchstens alle fünf Sekunden; im Leerlauf läuft keine Abfrageschleife.
- **Marke am Cursor einfügen:** Bei konfigurierten Markennamen erscheint neben **Gliederung** eine kompakte Einfügeaktion. Ein Name wird direkt eingefügt, mehrere öffnen eine Auswahl. Die Einfügung im geöffneten Hauptdokument ist mit einem normalen Undo rückgängig zu machen. Codeblöcke und Dateieigenschaften werden vor der Einfügung geprüft. Der automatische Gliederungsabgleich verändert das Hauptdokument weiterhin nicht.
- **Allgemeine Vorgaben:** Markennamen, ausgeschlossene Titel und eine optionale Zielzeichenzahl können für neue Begleitdokumente voreingestellt werden. Bestehende dokumentbezogene Regeln bleiben erhalten. Einfügeebene und Aktualisierungsintervall sind ebenfalls einstellbar. Schnelle Änderungen der Einstellungsfelder werden nacheinander gespeichert; fehlgeschlagene Speicherungen werden zurückgenommen.
- **Graph konfigurieren:** Vorschau und dauerhaft sichtbares Formular bilden einen gemeinsamen Bereich auf der Graph-Seite, bei ausreichender Breite nebeneinander. Die Grafik und die Auswahl **Bereich** steuern dasselbe Formular. Feldzuordnung, **Anordnung** und **Anzeige** sind klar getrennt; zusätzliche Bearbeitungsfenster entfallen. Die Hierarchieebenen werden einmalig im Formular eingestellt und in der Vorschau angezeigt.
- **Verständliche Reihenfolge:** Nur bei mehreren sichtbaren Bereichen an derselben Position erscheint die Auswahl **An erster Stelle** bzw. **Nach „…“**. Ausgeblendete Bereiche bleiben über die Bereichsauswahl bearbeitbar. Drag-and-drop, Tastaturfokus und laufende Vorschau bleiben erhalten.
- **Kompakte Kopfzeile und Übersetzungen:** Der zusätzliche Emergence-Schriftzug und seine eigene Zeile entfallen. Der Betriebsstatus steht neben den einzeiligen Tabs und bleibt aufklappbar. Neue Einstellungen, Hilfen, Beispiele und Fehlermeldungen sind auf Deutsch und Englisch vorhanden; eigene Titel werden nicht übersetzt.

Build, Lint und **1.209 automatisierte Tests** erfolgreich; sechs optionale Modelltests werden im Standardlauf übersprungen. Der Produktions-Audit meldet keine bekannten Schwachstellen. Zusätzlich direkt in Obsidian geprüft: proportionale Marken, Einfügen und Undo, externe Drops und interne Unterbäume, die gemeinsame Graph-Seite in beiden Sprachen und Themes sowie die kompakte Kopfzeile. Die Drag-and-drop-Regression verwendet eine synthetische Quelle mit **540.170 Zeichen**; sie ist keine neue Messung eines echten Zotero-Vorgangs.

Zum Installieren `main.js`, `manifest.json` und `styles.css` aus diesem Release in den Emergence-Pluginordner legen und das Plugin neu laden. `SHA256SUMS.txt` enthält die Prüfsummen.

# 0.0.7

Begleitdokumente: optionale Größenanzeige, schnellere externe Drops und klarere Graph-Rückverweise. Benötigt **Obsidian Desktop ab 1.15.0**.

- **Graph-Rückverweise:** Automatisch erzeugte Zuordnungslinks von Begleitdokumenten und Kapiteldateien sind standardmäßig ausgeblendet. Unter **Einstellungen → Emergence → Graph → Automatische Begleitdokument-Verweise ausblenden** lässt sich das abschalten. Eigene Inhaltslinks bleiben sichtbar, auch wenn dieselbe Datei zusätzlich automatisch verknüpft ist. Obsidians eigener Rückverweisindex bleibt unverändert.
- **Optionale Gliederungsgrößen:** Zeichenzahl und kleine proportionale Balken je Überschrift, wahlweise für den eigenen Abschnitt oder einschließlich Unterabschnitten. Gesamtzeichenzahl und konfigurierbares Zeichenziel ergänzen die Übersicht. Leerzeichen und Fußnoten einschließlich Inline-Fußnoten können getrennt ein- oder ausgeschlossen werden. Die Größenanzeige ist standardmäßig ausgeschaltet.
- **Drag-and-drop:** Texte lassen sich auf Gliederungspunkte ablegen und werden dort als neue Einträge gespeichert. Zielmarkierungen bleiben auch bei ausgewählten Überschriften erkennbar. Überflüssige Neuaufbauten während des Ziehens entfallen; versteckte Graph- und Suchansichten werden nicht mitgerendert.
- **Erster externer Drop:** Zugeordnete Dateien werden beim Öffnen der Begleitansicht mit begrenzter Parallelität lesend vorbereitet. Das verhindert die gemessene Verzögerung durch erst beim Schreiben nachgeladene iCloud-Dateien. Keine dauernde Abfrage, keine zusätzlichen Dateien und keine zurückbehaltenen Textpuffer; Änderungen verwenden weiterhin Obsidians geschützte Dateitransaktionen.
- **Laden und Speichern:** Die Gliederung erscheint unabhängig von noch ladenden Kapitelinhalten. Bestätigte Schreibstände werden direkt angezeigt, ohne alle Kapiteldateien erneut zu lesen. Externe Änderungen invalidieren den Ansichtsstand weiterhin; fehlgeschlagene Änderungen werden nicht als gespeichert dargestellt.
- **EOME und Theme:** Die eingebettete EOME-Ansicht verwendet die öffentliche Host-Option aus EOME 0.2.5 für strukturelle Überschriften. Eigenständige EOME-Ansichten bleiben unverändert. Native Theme-Regeln und farbige Ablagefelder bleiben erhalten. Untereintragspfeil, Kapiteldatei-Aktion und Anzahlen sind kompakter angeordnet.

Build, Lint und **1.156 automatisierte Tests** erfolgreich. Der Produktions-Audit meldet keine bekannten Schwachstellen. Die Rückverweisfilterung wurde zusätzlich direkt in Obsidian geprüft; die Dateivorbereitung wurde mit echten Zotero-Drops auf unterschiedliche Überschriften und nach einer Pause bestätigt.

Zum Installieren `main.js`, `manifest.json` und `styles.css` aus diesem Release in den Emergence-Pluginordner legen und das Plugin neu laden. `SHA256SUMS.txt` enthält die Prüfsummen.

# 0.0.6

Verbesserte Bedienung von **Hierarchical Outline** im Begleitdokument. Benötigt **Obsidian Desktop ab 1.15.0**.

- **Mehrfachauswahl:** Shift+Klick und Shift+↑/↓ wählen einen Bereich, Strg/Cmd+Klick fügt einzelne Karten hinzu oder entfernt sie. Shift+Home/End erweitert die Auswahl bis zum Listenanfang/-ende; Strg/Cmd+A wählt die Einträge der aktuellen Ebene. Auswahlbereiche lassen sich wieder verkleinern; die Anzahl ausgewählter Einträge wird angezeigt.
- **Gemeinsame Aktionen:** Kopieren, Ausschneiden, Löschen und Verschieben berücksichtigen die gesamte Auswahl mit allen Untereinträgen. Das Kontextmenü benennt Sammelaktionen mit ihrer Anzahl. Ausgeschnittene Einträge bleiben bis zum Einfügen sichtbar; eingefügt wird unter einem einzelnen Zieleintrag. Die eingefügten Gruppen bleiben ausgewählt. Jede Sammelaktion lässt sich gemeinsam rückgängig machen. Funktioniert bei gemeinsamer Begleitdatei und einzelnen Abschnittsdateien.
- **Direkt bearbeiten:** Beim Doppelklick steht der Cursor an der angeklickten Textstelle, auch bei formatiertem Markdown. Das Öffnen mit Enter behält die EOME-Tastaturbedienung mit vollständiger Textauswahl bei.
- **Klarere Navigation und Trennlinien:** Ein kleiner Pfeil an Karten mit Untereinträgen öffnet diese direkt und berücksichtigt den Abgehakt-Filter. Einfügelinien liegen auf den Kartentrennungen, der konkurrierende Fokusrahmen entfällt. Die gemeinsame Einfüge- und Ablageposition bleibt über einen größeren Bereich erreichbar.
- **Weniger Frontmatter:** `emergence-companion-version` wird nicht mehr verlangt oder gespeichert. Vorhandene Angaben werden beim Öffnen beziehungsweise Speichern entfernt. Die Abschnittskennungen bleiben in den Überschriften; Einträge werden weiterhin ohne gespeicherte Gedankenkennungen abgelegt.
- **Sicheres Einfügen:** Änderungen der Zeilenenden durch die Systemzwischenablage erhalten die Gruppenstruktur. Das gewählte Einfügeziel bleibt bei verzögertem Zwischenablagezugriff erhalten. Ungültige Verschiebungen in eigene Untereinträge werden ohne Teiländerungen abgewiesen.

Geprüft mit **1.038 automatisierten Tests** und **277 Prüfungen direkt in Obsidian**, einschließlich echter Maus-/Tastaturbedienung, Gruppen mit 105 Einträgen samt Untereinträgen, Undo/Redo sowie Hell-/Dunkelmodus. Build und Lint erfolgreich.

Zum Installieren `main.js`, `manifest.json` und `styles.css` aus diesem Release in den Emergence-Pluginordner legen und das Plugin neu laden. `SHA256SUMS.txt` enthält die Prüfsummen.

# 0.0.5

Begleitdokumente und Tetrader sind jetzt Teil von Emergence. Benötigt **Obsidian Desktop ab 1.15.0**.

- **Begleitdokumente:** Notizen folgen der Gliederung der Hauptdatei, ohne Kennungen in die Hauptdatei einzutragen. Eine gemeinsame Datei oder einzelne Kapiteldateien, konfigurierbare Ablage neben der Quelle, in einem Unterordner oder einem festen Vault-Ordner. Fehlende Kapiteldateien lassen sich zuordnen oder neu erstellen; unklare Überschriftenzuordnungen bleiben zur Prüfung erhalten.
- **Hierarchical Outline:** Standardansicht mit vollständigen Textauszügen, nativer Markdown-Bearbeitung, Tastaturnavigation, Abhaken und Ein-/Ausblenden erledigter Einträge. Erledigte Verbindungseinträge bleiben sichtbar, wenn offene Nachfahren sie benötigen. Neue Einträge entstehen direkt an ihrer Position, auch per Klick auf die Einfügelinien am Anfang, zwischen Einträgen und am Ende einer Liste.
- **Drag-and-drop im Begleitdokument:** eine gemeinsame Ablageposition je Zwischenraum, unabhängig von der zuvor überfahrenen Karte. Unterordnen, vollständige Teilbäume und Mehrfachauswahlen bleiben erhalten. Veraltete Ansichtsstände dürfen nach Speichern oder Undo die aktuelle Reihenfolge nicht mehr überschreiben.
- **EOME und Lineage:** separat installierte Originaleditoren als zusätzliche Ansichten. Die Speicherung bleibt gewöhnliches eingerücktes Markdown nach EOMEs mehrzeiligem Format; Emergence benötigt keine lokal modifizierte Lineage-Installation. Darstellungs- und Integrationsgrenzen sind im README beschrieben.
- **Native Listendarstellung:** eingebettete Markdown-Listen verwenden jetzt Obsidians eigene Aufzählungszeichen und die Marker-Einstellungen des Themes. Verschachtelung, nummerierte Listen und Aufgaben-Checkboxen bleiben erhalten. Abgehakte Einträge in Hierarchical Outline sind zusätzlich deutlich durchgestrichen.
- **Tetrader:** direktes Bearbeiten von Titel, Kerntexten und äußeren Absätzen, einschließlich nativer Obsidian-Linkvervollständigung. Callouts unterstützen fett gesetzte Bereichstitel oder einheitliche Überschriften jeder Ebene. Schreibweise neuer Diagramme und Legendenposition sind allgemein konfigurierbar.
- **Tetradenlayout und Bedienung:** automatische diagonale Zeilenstaffelung nach den Buchvorlagen, mehrere Absätze, schmale Ansichten sowie Hell- und Dunkelmodus. Ziehgriffe folgen der überfahrenen Textzeile, bleiben beim Greifen stehen und funktionieren auch während der Bearbeitung. Einfügelinien sind über ihre ganze Breite anklickbar. Die Ablage verwendet genau eine Markierung.
- **Anlegen und Speichern:** neue Tetraden im Editor erstellen und am Cursor in eine Notiz einfügen; bestehende Diagramme über ihr Stiftsymbol öffnen. Änderungen werden nur nach erfolgreichem Schreiben übernommen. Undo/Redo, Quellenansicht und Vollbild bleiben verfügbar. Die redundante Statuszeile entfällt bei eingefügten Tetraden.
- **Kompaktere Oberfläche:** Begleitdokument als erster Tab, einzeilige Tabnavigation, reduzierte redundante Bedienelemente und Tooltips bei erhaltenen zugänglichen Beschriftungen.

Geprüft mit automatisierten Tests sowie nativen Obsidian-Bedienprüfungen für Begleitdokument und Tetrader, einschließlich Hell-/Dunkelmodus, Tastaturbedienung, Mauswegen zu Ziehgriffen, Schreibkonflikten und Rückgängigmachen.

Zum Installieren `main.js`, `manifest.json` und `styles.css` aus diesem Release in den Emergence-Pluginordner legen und das Plugin neu laden. `SHA256SUMS.txt` enthält die Prüfsummen.

# 0.0.4

Stabiler Release auf Basis der geprüften Beta 2. Benötigt **Obsidian Desktop ab 1.15.0**.

- Native DOM-Helfer für den eingebetteten Markdown-Editor und fensterübergreifend sichere Typprüfung der Diagramm-Bedienelemente.
- Unbenutzte TypeScript-Imports entfernt; auch die Test-Fixtures sind ohne Lint-Warnungen.
- `:has()` durch ausdrücklich gesetzte Zustände für Feldideen-Aktionen und Mermaid-Richtungswerkzeuge ersetzt.
- CSS-Auswahlfarben und Markdown-Dialoggrößen mit gezielter Selektorspezifität statt `!important`.
- Unsichtbare Screenreader-Beschriftungen ohne `clip-path`; zugängliche Namen bleiben erhalten.

- **Mermaid-Editor:** Flowcharts und Mindmaps gleichzeitig grafisch und im Quelltext bearbeiten; Syntaxfarben, gegenseitige Hervorhebung, Vollbild und gemeinsame Undo-/Redo-Historie. Layout und Rendering übernimmt ausschließlich Obsidians integriertes Pele.
- **Mermaid-Werkzeuge:** Verbindungen ziehen und beschriften, neue Kinder und explizite Geschwister, kompakte Formen-/Pfeilvorschauen, Farben, Mehrfachauswahl und verschachtelte Subgraphen. Auch ganze Subgraphen können miteinander oder mit Einzelknoten verbunden werden. Schwebende Werkzeuge verdecken während des Ziehens keine Zielknoten.
- **Argdown-Editor:** Argumentkarten mit offiziellem lokalem Prozessor und eingebettetem Graphviz. Aussagen und Argumente in einem gemeinsamen Titel-/Textdialog bearbeiten, Unterstützung/Angriff/Unterminierung ziehen, Gruppen verschachteln und mehrere Elemente auswählen.
- **Rekonstruktionen:** eigene Unteransicht mit gemeinsamem Quelltext, Prämissen und Inferenzschritten. Die Darstellung in der Hauptkarte lässt sich global und je Argument steuern. Die native Argdown-Darstellung und ihre Farboptionen bleiben erhalten.
- **Argdown-Pfeilrichtung:** eindeutige Beschriftung und Häkchen für die wirksame Einstellung, einschließlich Argdowns Standard **BT**. Die Auswahl ändert die Anordnung entlang der Pfeile; Unterstützungs- und Angriffsbeziehungen bleiben erhalten.
- **Allgemeine Einstellungen:** fünf native Bereiche für Graph, Feldideen, Mermaid, Argdown und Suche mit eigenen Aktivierungsschaltern. Nicht verwendete Bereiche und ihre Editoraktionen lassen sich ausblenden; bestehende Entwürfe und Undo-Verläufe bleiben erhalten.
- **Deutsch und Englisch:** lokale Übersetzungen mit Englisch-Fallback. Sprachwechsel wirken sofort; eigene Notizen, Feldnamen, Profile und Diagrammtexte bleiben erhalten. Die KI-Ausgabesprache bleibt separat.
- **Graph-Vorschau:** Überschriften, Feldzuordnungen, Positionen, Reihenfolge und Tiefe an derselben Visualisierung einstellen, die auch der Graph verwendet. Die bisherige Anordnung bleibt die Vorgabe.
- **Vorlagen:** einheitliches Neu-Menü mit Favoriten und Vorschauen, 58 Pele-Beispiele sowie Argdown-Beispiele. Beide Editoren können eigene Vault-Ordner mit Markdown-Vorlagennotizen verwenden, einschließlich mehrerer Diagramme je Notiz und Unterordnern.
- **Notizbearbeitung:** vorhandene Diagrammblöcke gezielt über das benachbarte Stiftsymbol oder den Cursor-Befehl öffnen, live speichern oder neue Entwürfe einfügen. Beschriftungsdialoge verwenden Obsidians Markdown-Bearbeitung; die Darstellung im Diagramm folgt den Möglichkeiten des jeweiligen Renderers.
- Korrigierte transitive Parser-Abhängigkeit. Der Produktions-Audit meldet **keine bekannten Schwachstellen**.

Die grafischen Mermaid-Werkzeuge unterstützen zunächst Flowchart und Mindmap; weitere Pele-Typen sind als Beispiele und über den Quelltext verfügbar. Den Umfang der Argdown-Werkzeuge beschreibt der [Leitfadenabgleich](https://github.com/kpaede/Emergence/blob/0.0.4/docs/ARGDOWN_GUIDE_AUDIT.md). Hinweise zu Schaltern, Graph-Vorschau und Vorlagenordnern: [Einstellungen](https://github.com/kpaede/Emergence/blob/0.0.4/docs/PREFERENCES.md).

Zum Installieren `main.js`, `manifest.json` und `styles.css` aus diesem Release in den Emergence-Pluginordner legen und das Plugin neu laden. `SHA256SUMS.txt` enthält die Prüfsummen. **0.0.4 ist der neueste stabile Release.**

# 0.0.3

- Feldideen liefern eine gemeinsame Liste assoziierter Begriffe ohne automatische Feldzuordnung. Begriffe werden per Drag-and-drop oder über Begriffsauswahl und Zielfeld übernommen.
- Ziehgriffe im Graphen verschieben bestehende Breadcrumbs-Zuordnungen und aktualisieren die betroffenen Frontmatter-Felder, einschließlich explizit gespeicherter Gegenrichtungen. Aliase und unbeteiligte Notizdaten bleiben erhalten; Schreibkonflikte werden geprüft und bereits ausgeführte Schritte bei Fehlern zurückgenommen.
- Plus-Aktionen stehen ausschließlich am Gruppentitel und beziehen sich immer auf die zentrale Notiz. Der Eingabedialog nennt die betroffene Notiz ausdrücklich.
- Konzept und Urheberfelder erscheinen gemeinsam bei Notizen mit einem Untertag von `Werk` im Frontmatter-Feld `tags`. Andere zusätzliche Felder erscheinen bei vorhandenen Verbindungen. Die Feldideen berücksichtigen dieselbe Einschränkung.
- Sichtbare Ziehgriffe verdecken die dahinterliegende Linie; ohne Hover bleibt die Linie sichtbar. Tooltips an Begriffen und Griffen entfernt, Screenreader-Beschriftungen erhalten.
- SVG-Verbindungen an die neuen Bedienelemente angepasst; initialen Überlauf in schmalen Panels und Unterbrechungen beim Ziehen verhindert.
- 267 Regressionstests bestanden; sechs optionale Modelltests im Standardlauf übersprungen. Isolierter Obsidian-Oberflächentest bei 280, 360 und 480 Pixeln ohne Änderungen an echten Notizen bestanden.

# 0.0.2

- Die bisherige Relationssynopse heißt jetzt **Kontext**; gespeicherte Zuordnungen und Sichttiefen bleiben erhalten.
- Literaturaktionen blenden sich ohne Scrollsprünge ein: Die Literaturangabe bleibt stehen, nachfolgende Inhalte rücken nach unten.

- Zentrale Graphbeschriftung folgt Notiz-/Ordnerumbenennungen sofort, auch im Erkundungsmodus.
- Rückverweise aus Obsidians eigenem Linkindex unter den freien Verweisen ergänzt.
- Literatur in Graph und Suche als reiner CSL-Text mit sechs Symbolaktionen; ZotLit zuerst, Citekey ausschließlich über Kopiersymbol und Tooltip. Aktionen erscheinen bei Hover oder Tastaturfokus; ohne Hoverfähigkeiten bleiben sie sichtbar.
- Literaturaktionen und CSL-Kontext der Suche wechseln mit der aktuellen Notiz.

- Recherche vollständig entfernt; lokale Breadcrumbs-Feldideen bleiben erhalten.
- Ollama/Wikipedia auf Obsidian requestUrl und native Timer umgestellt; Abbruch, Timeout und Endpunktwechsel abgesichert.
- Einstellungen in der nativen Obsidian-Suche auffindbar; explizite Entwürfe und Speichern bleiben erhalten.
- Gemeldete CSS-/SVG-Hinweise behoben und drei Arbeitsbereiche an Obsidian-Themes ausgerichtet.

# 0.0.1

Erster öffentlicher Entwicklungsrelease von Emergence. Das Plugin ist für persönliche philosophische Begriffsarbeit entstanden und bleibt experimentell.

- Relationssynopse und Originalansichten von Breadcrumbs, ZotLit und Obsidian in einem vollflächigen Seitenpanel mit Ansichtsauswahl.
- Lokale Feldideen mit kontrollierter Ein-Klick-Übernahme kurzer Wikilinks. Neue Ziele erzeugen keine Datei.
- Lange Notizen werden bei Bedarf vollständig abschnittweise vorbereitet. Die abschließende Anfrage verwendet eine gekennzeichnete Arbeitszusammenfassung; die Originaldatei bleibt unverändert.
- Recherche behält pro Notiz ausschließlich das letzte Ergebnis. Neue Fragen ersetzen es; andere Notizen und alte Fragen werden nicht als Gesprächsverlauf mitgesendet.
- Globale Notiz-/Zotero-Suche, originale ZotLit-CSL-Formatierung und separate Citekey-Kopierfunktion.
- Optionale Wikipedia- und DuckDuckGo-Kontexte ohne Cloud-Modell oder Telemetrie.

Benötigt Obsidian Desktop 1.14.0 oder neuer. Breadcrumbs v4 und ZotLit 2.2 sind optionale, versionsabhängige Integrationen. KI-Funktionen benötigen Ollama mit einem bereits lokal installierten Modell. Zusammenfassungen und Modellideen können fachliche Fehler enthalten und sind keine automatische Faktenprüfung. Vorhandene Notizzitate werden offline formatiert; für die CSL-Formatierung bisher unzitierter Suchtreffer muss Zotero mit seiner lokalen API geöffnet sein.

Build, Tests, konkrete Prüfergebnisse und bekannte Grenzen stehen in `docs/VALIDATION.md`. Dieser Release behauptet keine bereits abgeschlossene Obsidian-Community-Prüfung.

- Argdown-Herleitungen direkt im Haupteditor neben ständig sichtbarem Quelltext bearbeiten; alter Strukturformulardialog und separate Vorschau entfernt. Globale und einzelne Detailansichten, native Schlussstufen, Prämissen per Ziehen, gemeinsame Ergebnisse aus Mehrfachauswahl, Text/Regeln per Doppelklick, benannte Verweise und atomare Rücknahme. Native Tag-/Abschnittsfilter und erweiterter Leitfaden-Abgleich. Kommentare, beide `uses`-Positionen, Abschnittszugehörigkeit und native Darstellung werden geschützt.

- Argdown: eigene Herleitungs-Unteransicht mit begrenztem Quelltext und Rückweg zur Hauptkarte. Sichtbarkeit davon getrennt; globale Anzeige setzt Einzelausnahmen zurück, ausgeblendete interne Aussagen bleiben auch im Auswahlmodus `all` verborgen. Beschriftete native Grenzen für sichtbare Herleitungen. Werkzeuge und Ziehgriffe bei Hover, Markieren per Klick, Abwählen auf freier Fläche; automatisches Aufräumen statt Formatierungsschaltfläche.

- Argdown: vorhandene Aussagen lassen sich ohne manuelle Quelltext-Benennung verbinden. Notwendige Referenznamen entstehen automatisch zusammen mit der Verbindung und sind gemeinsam rückgängig machbar. Ein geometrischer Übergangsbereich hält Hover-Werkzeuge bei langsamen oder diagonalen Mauswegen und Pausen erreichbar; die bisherige Zeitgrenze entfällt.
