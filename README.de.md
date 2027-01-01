# Emergence

[Deutsch](README.de.md) · [English](README.md)

Emergence verbindet Schreiben, das Entwickeln von Ideen und das Ordnen von Argumenten in Obsidian. Neben deinen Notizen stehen ein Wissensgraph, Begleitdokumente, Sprachmodelle und bearbeitbare Diagramme bereit. Die Oberfläche folgt deinem Obsidian-Theme.

## Einstieg

**Benötigt Obsidian ab 1.15.0.** Geprüft ist die Desktop-Version. Die mobile Unterstützung ist experimentell; siehe [Plattformen](#plattformen).

1. Lade `main.js`, `manifest.json` und `styles.css` aus dem [aktuellen Release](https://github.com/kpaede/Emergence/releases/latest).
2. Lege sie unter `<Vault>/.obsidian/plugins/emergence/` ab.
3. Aktiviere Emergence unter **Einstellungen → Community-Plugins**. Lade das Plugin nach einem Update neu.
4. Öffne eine Notiz und wähle mit Cmd/Strg+P **Emergence: Ausgewählte Ansichten öffnen** oder das Netzwerk-Symbol in der Ribbon-Leiste.

Die Installation erfolgt derzeit manuell. `SHA256SUMS.txt` im Release enthält die Prüfsummen der Dateien.

## Home

Aktiviere **Einstellungen → Emergence → Home → Home aktivieren** und wähle in der Befehlspalette **Emergence: Home öffnen**. **Beim Start öffnen** ist separat wählbar. Home öffnet einen Tab im Hauptbereich. **Gemeinsam öffnen** steuert separat das Emergence-Symbol und den Befehl für die ausgewählten Ansichten. Der vorhandene Graph öffnet sich standardmäßig rechts.

Mit **Beim Start öffnen** kommt Home beim nächsten Vault-Start in den Vordergrund. Ein vorhandener zentraler Home-Tab wird wiederverwendet. Das Einschalten und ein Plugin-Reload lassen den aktuellen Tab aktiv. Falls andere Startseiten, Tagesnotizen oder externe Dateiaufrufe mit Home konkurrieren, kannst du die Automatik separat abschalten. Bereits vor der Layoutfreigabe verarbeitete URI-Ziele sind für Emergence nicht immer erkennbar.

Unter **Einstellungen → Emergence → Home** findest du **Notizen und Darstellung** für die lokalen Bereiche und **OpenTodo und Kalender** für Aufgaben, Zeitplan und Read. Die beiden Schalter auf der Home-Hauptseite wirken sofort. Auf jeder Unterseite gelten **Änderungen speichern** und **Entwurf verwerfen** nur für diese Seite. Beim Wechsel der Seite bleibt ein Entwurf bis zum Neuladen des Plugins erhalten.

- Wähle unter **Freie Notiz** eine Markdown-Datei und stelle die **Editorhöhe in Zeilen** ein (3 bis 30, standardmäßig 6). Mit **Neue Notiz** legst du direkt eine weitere Datei im Standardordner von Obsidian an. Per Rechtsklick kannst du Namen und Ordner selbst wählen. Die bisherige Datei bleibt erhalten. Der eingebettete Obsidian-Editor speichert direkt in die gewählte Datei. Dateiname und Speicherstatus stehen unter dem Editor. Bei einem Konflikt kopiere den Entwurf vor dem Schließen und vergleiche ihn mit der Originaldatei.
- Öffne unter **Aktive Bereiche** den Stift am gewünschten Bereich. Wähle Tag, Ordner, Sortierung und Anzahl. Der Zeichenfortschritt erscheint nur bei Notizen mit einem zugeordneten Zeichenziel. Wähle dazu im Menü der Gliederung **Zielzeichenzahl**. Ein leeres Feld entfernt das Ziel. Das Standardziel gilt nur für neue Begleitdokumente. Für **Gedankenstützen** ist der Tag frei. **+** erstellt eine Markdown-Datei mit dem Tag. Ohne festgelegten Ordner merkt sich Home den Ordner der ersten erfolgreich erstellten Notiz in diesem Bereich. Der Link **Alle … Notizen im Navigator** zeigt die allgemeine Tagansicht von Notebook Navigator, einschließlich möglicher Treffer außerhalb der Home-Filter.
- Unter **Neue Notizen** kannst du Aktionen mit einer vertrauenswürdigen Templater-Vorlage und einem Zielordner anlegen. Ohne festgelegten Zielordner fragt Home bei jeder Erstellung nach. Templater kann Skripte der Vorlage ausführen. Der Stift öffnet die Details einer Aktion. Das einzige Zahnrad oben rechts öffnet die Home-Einstellungen.
- **Graph-Einstiegspunkte** verknüpfen Notizen mit dem Erkundungsmodus. Lass den Namen leer, um den Dateinamen zu verwenden. Der gemeinsame **Standard-Graph-Einstiegspunkt** legt das Ziel der Graph-Schaltfläche fest. Speichere Änderungen mit **Änderungen speichern**.
- Unter **Zeitplan → Kalender öffnen mit** genügt **Automatisch**. Der Kalenderknopf öffnet die Tagesansicht in OpenTodo. Bei einer Google-Kennung am Termin öffnet sich Google Kalender mit dem Datum, bei einem passenden Google-Terminlink direkt der Termin. Eine Kennung kann auch aus einer Einladung stammen. **Google Kalender** wählt Google für alle Tagesaufrufe. Mobil gilt standardmäßig **Wie oben**. Nur bei **Eigene Kalenderadresse** brauchst du ein HTTPS-Muster mit `{date}` oder `{YYYY}`, `{MM}` und `{DD}`. Verwende keine private Abo-URL. Standardmäßig gilt die Gerätezeit.
- Mit **Größe der Bereiche** bestimmst du pro aktivem Bereich und für **Aufgaben**, **Read** und **Letzte Notizen** die maximale Zahl sichtbarer Einträge. Der Regler für **Read** erscheint nur bei der **Artikelliste**. Speichere die Änderungen. Die Höhe passt sich dem Inhalt an. Unter 760 Pixeln Panelbreite wird die Zeitachse zur Terminliste. Durchgezogene Umrisse stehen für Termine, gestrichelte für Aufgaben. Bei kurzen oder vielen parallelen Einträgen kannst du die Zeitliste aufklappen.
- Gib bei **Aufgaben** und **Read** jeweils die HTTPS-Adresse der App ohne Pfad an. Erstelle für Aufgaben in OpenTodo unter **Settings → Integrations → API tokens → New token** einen Schlüssel mit **Read**. Für Artikel brauchst du einen eigenen Schlüssel aus OpenTodo Read unter **Settings → Connected apps**. Dieser Schlüssel kann Änderungen in Read erlauben.
- Hinterlege den jeweiligen Schlüssel über **Verknüpfen** im Obsidian-Schlüsselbund. Nur der Name des Eintrags ist frei wählbar. Obsidian speichert Schlüssel unverschlüsselt. Schalte **Verbindung aktivieren** ein und wähle **Verbindung prüfen**. Für gespeicherte Verbindungen lädt die jeweilige Einstellungsseite ihre Auswahl automatisch.
- **Aufgaben → Liste aus OpenTodo** zeigt den Eingang, Projekte und gespeicherte Listenansichten im gewählten Arbeitsbereich. Ein einzelner Arbeitsbereich wird automatisch verwendet. Du kannst eine zweite Liste zum Umschalten hinzufügen. Ohne Auswahl erscheinen die neuesten offenen Aufgaben. Der Zeitplan bleibt unabhängig vom gewählten Projekt. Bei einem Arbeitsbereichswechsel wählst du die Listen neu aus. Falls du die Kalender eingeschränkt hast, wähle anschließend unter **Zeitplan** die gewünschten Kalender aus.
- Unter **Read** kannst du Ordner und Quelle auswählen. Unter **Anzeige in Home** wählst du **Einzelartikel · Vorschau** (bis zu vier Zeilen), **Artikelliste** oder **Einzelartikel · Volltext**. Wähle **Änderungen speichern**. Der Volltext nutzt den freien Platz und wechselt bei geringer Höhe zur Vorschau. Das Pfeilsymbol neben **Gelesen und weiter** öffnet den Artikel in OpenTodo Read. Für kürzere Anzeigenamen kann Home das Quellenverzeichnis von Read einmal je Ansicht abrufen. Bilder und eingebettete Medien bleiben dort.
- Wähle **Gelesen und weiter**. Im Volltext scrollt der Artikel separat. Der Status ändert sich nur für diesen Artikel. Nach der Serverbestätigung folgt der nächste Artikel in der bestehenden Reihenfolge. Neue Artikel schieben sich beim Lesen nicht dazwischen. Über **Aktualisieren** lädst du die neueste Auswahl. Am Ende bleibt der letzte Artikel sichtbar. Der Lesemodus speichert keinen Artikel im Vault.
- Die Zeitleiste zeigt heutige Zeitblöcke aus OpenTodo. Google-Kalender müssen dort als Kalender verfügbar sein. Prüfe bei fehlenden Terminen die Synchronisation in OpenTodo und die Kalenderauswahl unter **Zeitplan**. Ein Kalenderlink allein dient dem Öffnen.
- Die Pfeile neben **Aufgaben** und **Read** öffnen die jeweilige App über die Obsidian-Linkbehandlung. Die Titel öffnen direkt die [Aufgabe](https://github.com/OpenTodoApp/OpenTodo/blob/main/web/src/app/router.ts) oder den [Artikel](https://github.com/OpenTodoApp/OpenTodoRead/blob/main/web/src/reader/route.ts). Eine eigene Linkvorlage mit `{id}` brauchst du nur für abweichende Adressen auf demselben Server. Aufgaben bearbeitest du in OpenTodo.

Die Desktop-Vorschau verwendet direkte HTTPS-Anfragen ohne Weiterleitungen. Mobil muss der Server Browserzugriff erlauben. Termine aus Serienaufgaben, uneindeutige Uhrzeiten und nicht unterstützte Zeitzonen können fehlen. Der manuelle Theme-Export enthält Farben der aktuellen Darstellung. Prüfe das Ergebnis in der Original-App vor dem Import.

## Arbeitsbereich einrichten

Jeder Bereich hat einen eigenen nativen Obsidian-Tab mit Icon in der Seitenleiste. Du kannst ihn schließen, ins Hauptfenster oder eine andere Tab-Gruppe verschieben und mehrere Bereiche nebeneinander anzeigen. Eine zusätzliche Tab-Leiste innerhalb von Emergence gibt es nicht.

| Ansicht | Wofür sie gedacht ist |
| --- | --- |
| [Begleitdokument](#begleitdokument) | Gedanken und Textauszüge entlang einer Dokumentgliederung sammeln. |
| [Graph](#graph) | Notizen und ihre Beziehungen erkunden. |
| [Agentur](#agentur) | Prompts an ein Sprachmodell senden oder Begriffe zum Verknüpfen vorschlagen lassen. |
| [Mermaid](#mermaid) | Abläufe und Mindmaps als Quelltext und Diagramm bearbeiten. |
| [Argdown](#argdown) | Argumente, Rekonstruktionen und Argumentkarten entwickeln. |
| [Tetrader](#tetrader) | Vier Perspektiven auf einen Gegenstand im Schmetterlingsdiagramm ausarbeiten. |
| [Suche](#suche) | Notizen und Zotero-Literatur finden. |

Der gemeinsame Befehl öffnet zunächst **Begleitdokument, Graph und Agentur**. Unter **Einstellungen → Emergence → Gemeinsam öffnen** legst du deine Kombination fest. Bereits geöffnete Tabs werden an ihrem bisherigen Ort wiederverwendet; deaktivierte Funktionen werden übersprungen. Die übrigen Ansichten bleiben über ihre eigenen Befehle erreichbar. Das Öffnen einer Kombination schließt keine anderen Tabs.

Beim Schließen einer Ansicht bleiben ungesendete Prompts und Diagrammentwürfe während der laufenden Plugin-Sitzung im Speicher. Beim Wiederöffnen steht auch der Rückgängig-Verlauf des Diagramms wieder bereit. Obsidian speichert die Anordnung der Tabs; ungesendete Prompts und Diagrammentwürfe werden nicht in die Layoutdatei geschrieben. Das Schließen der Agentur bricht abgeschickte Modellaufträge nicht ab.

## Begleitdokument

Überschriften innerhalb von Callouts sind in der Gliederung standardmäßig ausgeblendet. Unter **Einstellungen → Emergence → Begleitdokument → Gliederung → Überschriften aus Callouts anzeigen** kannst du sie ohne Markdown-Markierungen einblenden.

Lass den Haupttext geöffnet und sammle Gedanken unter seinen Überschriften. Öffne **Begleitdokument**, wähle **Begleitdokument anlegen** und entscheide dich für eine Begleitdatei zum gesamten Dokument oder eine Datei je Kapitel. Speicherort und Gliederungsregeln lassen sich beim Anlegen und in den Einstellungen festlegen.

Die Gliederung folgt dem aktiven Schreibdokument und der Cursorposition. Wähle eine Überschrift, um mit ihren zugeordneten Einträgen zu arbeiten. Markdown-Checkboxen im Hauptdokument erscheinen als anklickbare Positionsmarken, auch ohne vorhandene Begleitdatei. In den Einstellungen wählst du, ob erledigte Aufgaben sichtbar sind, sowie getrennte Farben für offene und erledigte Aufgaben. Die Marken lesen das Hauptdokument; sie verändern weder seine Checkbox-Darstellung noch sein Layout.

Wähle eine Überschrift mit blasser Null und dann **Begleitnotiz anlegen**. Erst dabei entsteht der Abschnitt oder die Kapiteldatei. Du kannst weiterhin Einträge aus **Freie Gedanken** auf eine Überschrift ziehen. Über die Gliederungsregeln ausgeschlossene Überschriften bleiben reine Navigationsziele.

**Hierarchical Outline** ist der eingebaute Eintragseditor. Er bietet Markdown, Links, Aufgabencheckboxen, Tastaturnavigation, Auswahl, Unterbaum-Verschiebungen und Rückgängig. Unter **Ansicht** kannst du für denselben Begleitabschnitt auch **Mindmap (EOME)** oder **Argumentationswerkstatt** wählen. Im Begleitdokument starten die beiden Seitenpanels der Werkstatt eingeklappt. Klappe **Bausteine** oder **Gliederung, Essay und Prüfung** auf, oder vergrößere das Begleitdokument über das Vollbildsymbol. Vor der Umstellung auf das mehrzeilige Gliederungsformat siehst du eine Vorschau. Die Bearbeitung wird im Begleitabschnitt gespeichert.

Für gewöhnliche Markdown-Notizen stehen beide vollständigen EOME-Editoren über das Dateimenü und die Befehlspalette zur Verfügung, einschließlich Einbettungen und Exporten. EOME ist in Emergence enthalten. Für die zusätzliche Ansicht **Lineage** wird das eigenständige Lineage-Plugin benötigt. [Gemeinsame Entwicklung mit EOME](docs/EOME.md)

Mit **Argumentationsdiagramm als Codeblock einfügen** speicherst du ein Diagramm direkt in der Notiz. Der Stift über dem Block `emergence-argument` öffnet die Werkstatt in einem eigenen Tab mit Vollbildmodus. [Beispiel und Bearbeitung](docs/EOME.md#argumentationsdiagramme-in-notizen)

[Syntax der Argumentationswerkstatt](vendor/eome/docs/argument-workshop/notation.de.md) · [Beispiel](vendor/eome/docs/argument-workshop/denklandschaft.md) · [Tests und Grenzen](docs/EOME-VALIDIERUNG.md)

Einträge können Gedanken, Textauszüge und ihre Herkunft enthalten. Beim Verschieben bleiben Untereinträge zusammen. Im Dokumentmenü liegen Speicher-, Gliederungs- und Dateiaktionen. Vor dem Speichern werden Dateikonflikte geprüft; bestehende Dateien werden nicht unbemerkt ersetzt oder neu angelegt.

Mehr dazu: [Hierarchie-Editor](docs/hierarchy-reader.md) · [Begleitdokumente](docs/companion-presentation.md).

## Graph

Unter **Einstellungen → Emergence → Graph** wählst du eine Inhaltsgruppe direkt in der Anordnung. Oben steht die Überordnung, links die Ähnlichkeit, rechts die Reibung und unten die Unterordnung. Die betrachtete Notiz bleibt in der Mitte. Durch Verschieben ändert sich nur die Darstellung.

Unter **Inhaltsgruppe hinzufügen** wählst du Breadcrumbs-Beziehungen, Frontmatter-Linkfelder, Obsidian Bases oder Markdown. Für „Verknüpfte Personen“ wähle **Frontmatter-Linkfelder → Hinzufügen → Feld hinzufügen**, falls Breadcrumbs das Feld nicht verwaltet. Verweise ohne Zuordnung erscheinen automatisch unter dem Feldnamen.

Die **Verbindungstiefe** gilt für die ganze Inhaltsgruppe. **1** zeigt direkte Treffer und merkt sich die vorige Tiefe. Bei mehreren Breadcrumbs-Feldern kannst du auf jeder Stufe das Feld wechseln oder die Felder getrennt verfolgen.

Bases und Markdown erscheinen unter der Matrix. Eine Base kann eine Datei oder direkt eingegebene Bases-Syntax verwenden. Die kompakte Liste übernimmt Obsidians Ergebnisse. Nutze nur vertrauenswürdige Markdown-Inhalte, da aktivierte Erweiterungen eingebettete Blöcke verarbeiten können. [Anleitung und Grenzen](docs/PREFERENCES.md#graph-konfigurieren)

Mit den Pfeilen **Zurück** und **Vorwärts** oberhalb der Matrix wechselst du zwischen bereits angezeigten Notizen. Das funktioniert auch außerhalb von **Im Graphen erkunden**. Die Schreibnotiz bleibt dabei geöffnet. Das Zielkreuz bringt dich zu ihr zurück. Jede Graphansicht hat einen eigenen Verlauf, der beim Schließen der Ansicht endet.

Wähle eine Notiz, um sie zu öffnen. Im Erkundungsmodus folgst du Verbindungen, während deine Schreibnotiz geöffnet bleibt. Über eine Gruppenüberschrift ergänzt du eine geprüfte Beziehung; durch Ziehen verschiebst du eine bestehende Zuordnung in ein anderes Feld. Diese Aktionen ändern die betreffenden Notiz-Properties.

Ziehe einen Begriff am Griff auf eine markierte Gruppe. Bei mehreren Zielfeldern wählst du das Feld nach dem Ablegen aus. Mit **Esc** brichst du das Ziehen ab.

Wähle **Rückverweise**, um doppelte Treffer auszublenden. Wähle **Tags → Im Graphen anzeigen**, um die Tag-Zeile einzublenden. Lass **Angezeigte Tags** leer, um alle Tags aus den Eigenschaften und dem Text zu sehen. Gib beispielsweise `#Werk, #Ort/Berlin` ein, um diese Tags und ihre Untertags einzubeziehen. Bei `#Werk/Film` öffnet **Werk** den Obertag und **Film** den gesamten Pfad im [Notebook Navigator](https://github.com/johansan/notebook-navigator). Mit **+** oder einem Klick in eine Lücke der Tag-Zeile fügst du der angezeigten Notiz einen Tag hinzu. Ein Doppelklick oder **F2** bearbeitet den vollständigen Tag. Das kleine **×** entfernt ihn aus der Eigenschaft `tags`. Tags in anderen Eigenschaften kannst du an Ort und Stelle umbenennen. Ein Schloss kennzeichnet Tags aus dem Notiztext, die du direkt im Text änderst.

Der grundlegende Graph funktioniert auch mit normalen Obsidian-Links. Breadcrumbs ergänzt die Beziehungssemantik. Je nach installierten Plugins kann die Ansichtsauswahl außerdem den lokalen Obsidian-Graph, Breadcrumbs-Ansichten und ZotLits Literaturverzeichnis enthalten. Automatische Begleitdokument-Zuordnungen werden in Emergence-Rückverweisen standardmäßig ausgeblendet; eigene inhaltliche Links bleiben sichtbar.

Mehr dazu: [Graph-Konfiguration und Einstellungen](docs/PREFERENCES.md).

## Agentur

Wähle **An LLM senden** oder **Ideen vorschlagen**. Beide verwenden den gewählten Zugang über Ollama, Apple-Kurzbefehle, Codex, Antigravity, Gemini oder Claude. Die Verbindungen richtest du unter **Einstellungen → Emergence → Agentur → Modell** ein. Es gibt keinen automatischen Wechsel zu einem Cloud-Anbieter.

### An LLM senden

Gib einen Prompt ein und sende ihn mit Enter; Umschalt+Enter fügt einen Zeilenumbruch ein. Über **+** ergänzt du optional den markierten Text, die gesamte Notiz oder die angezeigte vorherige Antwort. Der Prompt wird automatisch mit dem gewählten Kontext übergeben. Ein Klick auf das Kontext-Label entfernt den Anhang. Ein Kurzbefehl kann über **Nur Kurzbefehl ausführen** auch ohne Eingabe starten.

Im **freien Chat** kannst du Modelle ohne automatischen Verlauf wechseln. **Mit Kontext** bleibt der Verlauf auf diesen Chat begrenzt. Die Gemini CLI kann ihre eigene Sitzung fortsetzen. Mit **← / →** oben blätterst du zwischen Verläufen. **→** am neuesten Verlauf öffnet einen leeren. Über den Modellnamen rufst du die Gemini-Modelle bei Google ab und wählst eines für diesen Verlauf. Die letzte Antwort verwendet Obsidians nativen Markdown-Editor mit Live-Vorschau, Quell- und Leseansicht. Du kannst den Cursor setzen, Text auswählen, normal kopieren oder die Antwort lokal bearbeiten. Änderungen bleiben von der Originalantwort getrennt. Textantworten werden nicht automatisch als Notizen gespeichert; zurückgegebene Bilder haben eine ausdrückliche Download-Aktion.

Mit Codex setzt **Gespräch fortsetzen** die Unterhaltung bis zur angezeigten abgeschlossenen Codex-Antwort fort. Bei einer älteren Antwort entsteht ein Zweig bis zu diesem Punkt. **Vorherige Antwort anhängen** kopiert dagegen nur deren Text in eine neue Anfrage. Die beiden Optionen sind getrennt und schließen sich gegenseitig aus.

### Ideen vorschlagen

Wähle ein Profil und beschreibe die Beziehungsfelder, die als Denkanstöße dienen sollen. Über **+** ergänzt du Notiztext, eine Auswahl, Websuche oder Wikipedia. Notiztext ist optional; Recherchequellen lassen sich also auch ohne den Inhalt der Notiz verwenden. Profil-Prompts und Modelleinstellungen liegen in den allgemeinen Optionen.

Vorschläge erscheinen als gemeinsame Begriffsliste. Sie werden keinem Beziehungsfeld automatisch zugeordnet. Bearbeite oder verwirf einen Begriff und ziehe ihn anschließend auf ein Feld oder verwende die Auswahlbedienung zur Zuordnung. Die Zielfelder bleiben über der scrollbaren Liste sichtbar. Neue Begriffe sind erlaubt; bereits verbundene Ziele lassen sich im Ergebnis ausblenden. Die Übernahme einer Beziehung ändert Notiz-Properties und kann rückgängig gemacht werden. Fehlende Zielnotizen werden nicht automatisch angelegt.

Alle Ausführungswege verwenden dieselbe Prüfung und manuelle Übernahme. Anders als bei normalen Fragen werden keine vorherigen Antworten angehängt und keine Codex-Gespräche fortgesetzt.

### Ausführungsweg verbinden

| Ausführungsweg | Einrichtung | Verfügbarkeit |
| --- | --- | --- |
| Ollama | Ollama lokal starten, ein Modell installieren und in den Modelleinstellungen der Agentur auswählen. | Nur Loopback-Verbindungen. |
| Apple-Kurzbefehle | Unter **Agentur → Apple-Kurzbefehle** den genauen Namen hinzufügen. Eine leere Beschriftung übernimmt diesen Namen. | macOS, iPhone und iPad. |
| Antigravity CLI | Im Terminal mit `agy` anmelden und den Programmpfad prüfen. | Desktop |
| Gemini CLI | `gemini` konfigurieren, optional ein Obsidian-Secret als API-Schlüssel auswählen. | Desktop |
| Gemini API | API-Schlüssel als Obsidian-Secret auswählen. | Desktop und Mobilgeräte |
| Claude Code | Im Terminal mit `claude` anmelden und den Programmpfad prüfen. | Desktop |
| Codex-CLI | Die offizielle CLI installieren, `codex login` ausführen, sie in den Modelleinstellungen aktivieren und die Verbindung prüfen. | Nur Desktop. |

Der Apple-Kurzbefehl muss den vorbereiteten Prompt lesen und sein Ergebnis an Emergence zurückgeben. Codex unterstützt laufende Textausgabe, Gesprächsfortsetzung und Bildgenerierung, soweit Konto und CLI diese anbieten. Die genaue Einrichtung, die Aktionen des empfangenden Kurzbefehls und Rückgabeformate beschreibt [Agentur-Verbindungen](docs/AGENCY.de.md).

## Mermaid

Öffne einen Mermaid-Block über seine Bearbeitungsaktion oder starte im Mermaid-Editor einen Entwurf. Quelltext und Diagramm bleiben verbunden: Bearbeite Text, wähle Knoten, stelle Verbindungen her und verwende die Werkzeugleiste oder Kontextaktionen. Für Flussdiagramme und Mindmaps gibt es gezielte Bearbeitungsfunktionen; Rückgängig, Wiederholen und Vollbild stehen bereit.

**In Notiz einfügen** setzt einen Entwurf in die offene Notiz. Änderungen an einem bestehenden Block werden nach der Konfliktprüfung dort gespeichert. Vorlagen verwaltest du im Editor; sie können aus einem konfigurierten Vault-Ordner stammen. Ein separates Mermaid-Plugin ist nicht nötig.

## Argdown

Argdown verbindet einen Quelltexteditor mit Argumentkarte und Rekonstruktionsansicht. Öffne einen vorhandenen Block oder beginne mit einer Vorlage. Bearbeite Aussagen, Argumente, Beziehungen und die grafische Karte, während der Quelltext zugänglich bleibt. Die Rekonstruktion macht Prämissen und Schlussfolgerungen in ihrem argumentativen Zusammenhang bearbeitbar.

Vorlagen, Auswahl, Navigation, Darstellung, Vollbild und Rückgängig gehören zum Editor. Entwürfe werden ausdrücklich eingefügt; vorhandene, angebundene Blöcke speichern in ihre ursprüngliche Notiz. Vor dem Speichern werden externe Änderungen geprüft.

Mehr dazu: [Argdown-Editor](docs/ARGDOWN_EDITOR.md) · [Unterstützte Funktionen und Grenzen](docs/ARGDOWN_GUIDE_AUDIT.md).

## Tetrader

Tetrader ordnet **Verstärkt**, **Kehrt um in**, **Holt zurück** und **Verdrängt** um einen Gegenstand an. Lege eine Tetrade an, bearbeite Titel und Kernaussagen und ergänze Glossen nach außen in den vier Flügeln. Texte werden direkt im Diagramm mit Obsidians Linkvervollständigung bearbeitet. Einträge lassen sich auswählen, zwischen Flügeln verschieben und rückgängig machen.

**Neue Tetrade** beginnt einen Entwurf; **In Notiz einfügen** setzt ihn in die aktuelle Notiz. Bestehende Diagramme speichern in ihren Markdown-Callout zurück. Unter **Einstellungen → Emergence → Tetrader** wählst du Fettüberschriften oder Überschriften sowie die Darstellungsoptionen. Vorhandene Dateien behalten ihr eigenes Quellformat. Das eigenständige Tetrader-Plugin ist nicht erforderlich.

## Suche

Finde Notizen über Titel, Alias und Tags. Öffne einen Treffer direkt oder erkunde ihn im Graphen. Mit **ZotLit** durchsucht die Suche auch deine verfügbaren Zotero-Bibliotheken einschließlich Gruppen. Treffer bieten je nach vorhandenen Metadaten Aktionen für Zitate, Citekeys, Literaturnotizen und Anhänge. Zur Formatierung einer Referenz muss gegebenenfalls Zoteros konfigurierte lokale API laufen.

## Einstellungen

Die Optionen folgen denselben Bereichen wie die Oberfläche. **Gemeinsam öffnen** bestimmt die Öffnungskombination; auf den Seiten der einzelnen Bereiche aktivierst und konfigurierst du deren Funktionen. Die Agentur enthält Modellverbindungen, Profile, Beziehungsdefinitionen und Datenoptionen. Die Oberflächensprache kann Obsidian folgen oder auf Deutsch beziehungsweise Englisch festgelegt werden; Änderungen wirken sofort.

Diagramm-Vorlagenordner, Begleitdokument-Vorgaben und Graph-Darstellung sind getrennte Einstellungen. Neue Vorgaben schreiben vorhandene Dokumente nicht um. Die [Einstellungsübersicht](docs/PREFERENCES.md) erklärt die Bedienelemente im Detail.

## Datenschutz und Speicherung

Graph, Notizsuche und Diagrammbearbeitung arbeiten lokal. Emergence hat keine Telemetrie. Externe Anfragen hängen von den gewählten Funktionen und Verbindungen ab.

| Verbindung | Verwendete Daten |
| --- | --- |
| Home | Bei aktivierter Verbindung erhält der jeweilige Server beim Öffnen der jeweiligen Einstellungen, beim Anzeigen, bei Rückkehr, beim Aktualisieren und etwa einmal pro Minute den Zugangsschlüssel, gewählte Filter und gegebenenfalls den Kalenderzeitraum. Notiztexte bleiben lokal. Angezeigte Vorschauen bleiben im Arbeitsspeicher. Links übergeben beim Öffnen das Datum oder die jeweilige ID. Im Lesemodus überträgt die ausdrückliche Aktion zum Weiterlesen die Artikel-ID und den Status gelesen an Read. |
| Ollama | Vorbereiteter Prompt und gewählter Kontext an den lokalen Server. |
| Apple-Kurzbefehl | Vorbereitete Eingabe und Rückgabe-Metadaten an deinen Kurzbefehl. Seine Aktionen bestimmen die verwendeten externen Dienste. |
| Antigravity, Gemini, Claude | Google bzw. Anthropic erhalten beim Senden Prompt, ausgewählten Kontext, im Gespräch bisherige Fragen und Antworten sowie bei Ideen Felder und Kandidaten. Kosten und Speicherung hängen vom Zugang ab. |
| Codex | Prompt, gewählter Kontext und gegebenenfalls fortgesetzte Unterhaltung an OpenAI unter dem CLI-Konto. |
| Wikipedia / DuckDuckGo | Die gewählte Rechercheanfrage. Recherchekontext kann anschließend in die gewählte Modellanfrage eingehen. |
| ZotLit / Zotero | Bibliotheks- und Zitationsdaten über die konfigurierte Integration. |

Ideenanfragen können zusätzlich Notiztitel, Feldbeschreibungen, Profilhinweise und Kandidatentitel aus dem gewählten Bereich enthalten. Prüfe deinen Kurzbefehl und die Einstellungen, bevor du private Inhalte übergibst. ChatGPTs Apple-Integration folgt ihren eigenen Konto- und Verlaufseinstellungen; Emergence garantiert keine Inkognito-Verarbeitung.

Emergence hält die **20 zuletzt aktiven Chats** ausschließlich im Arbeitsspeicher. Beim Entladen des Plugins oder Schließen von Obsidian gehen sie verloren. `/clear` leert den aktuellen Chat. Beim ersten Laden entfernt Emergence ältere Chat-Einträge aus `data.json`. Dort bleiben Einstellungen, das Änderungsjournal für Beziehungen und bis zu 20 Ideenaufträge mit ihren Prüfentscheidungen. Externe Dienste und CLIs können eigene Verläufe speichern. Manuell gespeicherte Bilder bleiben erhalten.

Ungesendete Prompts und noch nicht eingefügte Diagrammentwürfe bleiben während der laufenden Plugin-Sitzung im Speicher. Große Kurzbefehl-Eingaben können bei der Übergabe die Zwischenablage ersetzen; die normale Ergebnisrückgabe benötigt sie nicht. Notizen ändern sich durch die jeweiligen Bearbeitungs- oder Übernahmeaktionen.

## Plattformen

Geprüft ist Obsidian am Desktop. Für die experimentelle mobile Unterstützung werden iPhone und iPad priorisiert; Browser-Builds und das Laden ohne verpflichtenden Node-/Electron-Zugriff sind geprüft. Gerätetests auf iPhone/iPad und Android stehen noch aus, darunter Touch-Ziehen, Bildschirmtastatur, eingebettete Fremdeditoren und große Diagramme.

Apple-Kurzbefehle stehen auf Apple-Plattformen bereit. Die Codex-CLI ist auf den Desktop beschränkt. Ollama akzeptiert Loopback-Adressen: `localhost` auf einem Telefon bezeichnet das Telefon, nicht einen Server auf deinem Mac.

## Entwicklung und weitere Dokumentation

Verwende npm und Node.js ab 22.12 in einer unterstützten LTS-Linie:

```sh
npm ci
npm run build
npm test
npm run lint
```

`npm run dev` beobachtet Quelltextänderungen. Native Prüfungen benötigen einen laufenden Entwicklungsvault mit aktivierter Obsidian-CLI; `npm run test:workspace` prüft die nativen Ansichten. `npm run mobile:check` prüft Browser-Kompatibilität und Einstieg.

- [Agentur-Verbindungen und Rückgabeformate](docs/AGENCY.de.md)
- [Einstellungen](docs/PREFERENCES.md)
- [Prüfstand und Kompatibilität](docs/VALIDATION.md)
- [Versionsverlauf](CHANGELOG.md)

Lizenz: [Zero-Clause BSD](LICENSE). Lizenzen der verwendeten Komponenten einschließlich Lucide-Icons liegen unter [third-party](third-party/).
