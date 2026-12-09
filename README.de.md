# Emergence

[English](README.md) · **Deutsch**

Zusammenhänge zwischen Notizen erkunden, neue Ideen entwickeln und Diagramme in Obsidian bearbeiten. Emergence verbindet diese Aufgaben in einem Seitenpanel, während du in deiner Notiz weiterarbeitest.

Das Plugin ist aus philosophischer Begriffsarbeit in einem persönlichen Forschungs-Vault entstanden. Beziehungsfelder und Darstellung sind anpassbar; andere Arbeitsweisen wurden bisher weniger umfassend erprobt.

## Was du damit machen kannst

| Deine Aufgabe | Dein Einstieg |
| --- | --- |
| Gedanken und Textauszüge zu Kapiteln sammeln | [**Begleitdokument**](#begleitdokument) folgt der Gliederung deiner Hauptdatei und bietet Hierarchical Outline, EOME oder Lineage zum Bearbeiten. |
| Beziehungen zwischen Notizen verstehen und ordnen | [**Graph**](#notizen-erkunden-und-ordnen) zeigt die aktuelle Notiz im Zusammenhang mit deinen Breadcrumbs-Feldern und vorhandenen Links. |
| Neue Zusammenhänge finden | [**Agentur**](#neue-zusammenhänge-entwickeln) schlägt mit einem lokalen Sprachmodell Begriffe vor. Du entscheidest, welche Beziehungen du übernimmst. |
| Abläufe, Mindmaps oder Argumentationen darstellen | [**Mermaid** und **Argdown**](#diagramme-neben-ihrem-quelltext-bearbeiten) verbinden grafische Bearbeitung mit einem ständig sichtbaren Quelltexteditor. |
| Vier Perspektiven gegenüberstellen | [**Tetrader**](#tetrader) bearbeitet Tetraden grafisch mit Fettüberschriften oder gleichrangigen Markdown-Überschriften. |
| Notizen und Literatur finden | [**Suche**](#notizen-und-literatur-finden) durchsucht Notiztitel, Aliase und Tags sowie über ZotLit deine Zotero-Bibliothek. |

Die sieben Tabs stehen in der Reihenfolge **Begleitdokument → Graph → Agentur → Mermaid → Argdown → Tetrader → Suche**. Jeden davon kannst du in den Einstellungen deaktivieren.

## Einstieg

### Voraussetzungen

Emergence benötigt **Obsidian ab 1.15.0**. Desktop ist geprüft; iPhone/iPad werden experimentell unterstützt. Die Codex-CLI steht nur am Desktop zur Verfügung.

Welche weiteren Werkzeuge du brauchst, hängt von deiner Nutzung ab:

| Für diese Funktion | Benötigst du |
| --- | --- |
| Typisierte Beziehungen in Graph und Agentur | **Breadcrumbs v4** mit eingerichteten Beziehungsfeldern |
| Zotero-Suche, Literaturangaben und Literaturaktionen | **ZotLit 2.2** mit Verbindung zu deiner Zotero-Datenbank |
| KI in der Agentur | Ein lokales **Ollama**-Modell, ein eingerichteter **Apple-Kurzbefehl** oder am Desktop die **Codex-CLI** mit ChatGPT-Anmeldung |

Mermaid, Argdown und Tetrader funktionieren ohne diese optionalen Integrationen. Graph und Suche brauchen kein Sprachmodell; gewöhnliche Notizlinks und die Notizsuche funktionieren ohne ZotLit.

### Installation

1. Lade `main.js`, `manifest.json` und `styles.css` aus dem [neuesten stabilen Release](https://github.com/kpaede/Emergence/releases/latest) herunter.
2. Lege alle drei Dateien unter `<Vault>/.obsidian/plugins/emergence/` ab.
3. Aktiviere Emergence unter **Einstellungen → Community-Plugins**. Falls Obsidian beim Kopieren bereits geöffnet war, lade es neu.

Die Installation erfolgt derzeit manuell. Zum Prüfen der Dateien liegt dem Release auch `SHA256SUMS.txt` bei.

### Arbeitsbereich öffnen

Öffne eine Notiz und wähle das Netzwerk-Symbol in Obsidians Seitenleiste oder den Befehl **Emergence: Arbeitsbereich öffnen** in der Befehlspalette. Emergence öffnet sich im rechten Seitenpanel.

Unter **Einstellungen → Emergence** wählst du die Sprache und aktivierst die Bereiche, die du brauchst. Die Oberfläche unterstützt Deutsch und Englisch oder folgt Obsidians Sprache. Änderungen wirken sofort.

## Mit Emergence arbeiten

### Notizen erkunden und ordnen

**Graph** stellt die aktuelle Notiz in die Mitte ihrer Beziehungen. In der Voreinstellung stehen übergeordnete Begriffe oben, untergeordnete unten, ähnliche links und Gegenpositionen rechts. Beispiele, Literatur und weitere Verweise haben eigene Bereiche.

Ordne diesen Bereichen deine vorhandenen Breadcrumbs-Felder zu. In der Einstellungsvorschau kannst du Überschriften, Positionen, Reihenfolge und die Anzahl angezeigter Beziehungsebenen verändern. Deine eigenen Feldnamen bleiben erhalten.

Ein Klick öffnet eine Notiz. Im Erkundungsmodus folgst du ihren Verbindungen, während deine Schreibnotiz geöffnet bleibt. Über die Gruppenüberschrift ergänzt du Beziehungen; durch Ziehen verschiebst du eine bestehende Zuordnung in ein anderes Feld. Dabei werden die entsprechenden Notiz-Properties geändert. Bei verfügbaren Integrationen bietet die Ansichtsauswahl außerdem Breadcrumbs’ eigene Matrix und Baumansicht, ZotLits Literaturverzeichnis und Obsidians lokalen Graphen an.

Unter **Einstellungen → Emergence → Graph → Graph konfigurieren** gehören Vorschau und festes Formular zusammen. Die Grafik und die Auswahl **Bereich** steuern dasselbe Formular, auch für ausgeblendete Bereiche. Feldzuordnung, **Anordnung** und **Anzeige** sind getrennt; die Reihenfolge mit **An erster Stelle** bzw. **Nach „…“** betrifft mehrere sichtbare Bereiche an derselben Position. Änderungen werden mit **Änderungen speichern** übernommen.

### Neue Zusammenhänge entwickeln

Die **Agentur** bietet **An LLM senden** und **Ideen vorschlagen** in einer gemeinsamen, themegetreuen Oberfläche. Ein Ergebnis steht über der kompakten Eingabe; mit **← / →** wechselst du zwischen Ergebnissen. Wähle rechts dein lokales Ollama-Modell, einen eingerichteten Apple-Kurzbefehl oder Codex. Emergence lädt keine Modelle herunter.

**An LLM senden:** Gib deinen Prompt ein; Enter sendet, Umschalt+Enter fügt einen Zeilenumbruch ein. Über **+** ergänzt du markierten Text, die gesamte Notiz oder die angezeigte vorherige Antwort. Die Kontext-Labels lassen sich mit einem Klick entfernen; das kleine × erscheint bei Mauszeiger oder Fokus und bleibt auf Touch-Geräten sichtbar. Antworten unterstützen Obsidians nativen Markdown-Editor mit Live Preview, Quell- und Leseansicht, Cursor und Teilauswahl. Bearbeitungen werden getrennt von der Originalantwort gespeichert und legen keine Notiz an.

**Ideen vorschlagen:** Wähle ein gespeichertes Profil und beschreibe deine Breadcrumbs-Felder. Über **+** sind optional markierter Text, die gesamte Notiz, Websuche und Wikipedia verfügbar. Beide Notizoptionen können abgewählt bleiben; dann werden keine Notizabsätze übergeben. Neue Begriffe sind immer erlaubt. Bereits verbundene Ziele lassen sich im Ergebnis ausblenden. Die Vorschläge bleiben unzugeordnet, bis du ein Zielfeld wählst. Die Zielfelder stehen fest über der scrollbaren Begriffsliste. Bearbeite oder verwerfe Begriffe und ziehe sie auf ein Feld; alternativ wählst du erst den Griff und dann das Feld. Fehlende Notizen werden nicht automatisch angelegt; übernommene Beziehungen lassen sich rückgängig machen.

**Apple-Kurzbefehle:** Unter **Einstellungen → Emergence → Agentur → Apple-Kurzbefehle** fügst du den genauen Namen eines Kurzbefehls hinzu. Eine leere Beschriftung übernimmt dessen Namen. Unter **+ → Nur Kurzbefehl ausführen** wird kein Prompt übergeben, etwa für eigene Zeicheneingaben. Für die Apple-Intelligence-Aktion **ChatGPT verwenden** liest dein Kurzbefehl: **Wörterbuch aus Kurzbefehleingabe → requests → mit jedem Objekt wiederholen → prompt → ChatGPT verwenden**. Stelle die Ausgabe dieser Aktion auf **Text**, kombiniere bei mehreren Anfragen die Wiederholungsergebnisse und gib sie mit **Stoppen und ausgeben** zurück. Die Zwischenablage ist für die Rückgabe nicht nötig; sehr große Eingaben können beim Start weiterhin die Zwischenablage benötigen. Status, Fehler und zurückgegebene Bilder erscheinen in der Agentur. Bilder speicherst du ausdrücklich über das Download-Symbol.

**Codex mit ChatGPT-Konto:** Aktiviere die CLI unter **Einstellungen → Emergence → Agentur → Modell → Modelle und Verbindungen**. Melde dich vorher mit `codex login` bei der offiziellen CLI an. Trage `codex` oder den vollständigen Programmpfad ein und prüfe die Verbindung, um verfügbare Modelle auszuwählen. **+ → Gespräch fortsetzen** führt das Gespräch bis zur angezeigten Codex-Antwort weiter; beim Zurückblättern entsteht ein eigener Zweig ohne spätere Antworten. Ohne diese Auswahl beginnt ein neues Gespräch. Ideenvorschläge bleiben isolierte Aufträge. Bildgenerierung nutzt das native Werkzeug der CLI, soweit Konto und CLI dies unterstützen. Shell-Befehle, verbundene Apps und konfigurierte MCP-Dienste sind für diese Verbindung deaktiviert.

Alle Ausführungswege verwenden dieselbe manuelle Prüfung für Ideenvorschläge. Anweisungen, Profil-Prompts, Feldbeschreibungen und Modelleinstellungen bestimmst du selbst. Vorschläge können falsch sein und brauchen dein Urteil. Die ausführliche [Dokumentation zu Kurzbefehlen und Codex](README.md#agency-and-apple-shortcuts) beschreibt Übergabeformate und Grenzen.

### Diagramme neben ihrem Quelltext bearbeiten

**Mermaid** und **Argdown** zeigen Diagramm und Quelltext mit Syntax-Highlighting gleichzeitig. Die Auswahl wird in beiden Richtungen hervorgehoben. Du arbeitest im Seitenpanel oder im Vollbild und kannst grafische Änderungen sowie Codeänderungen gemeinsam rückgängig machen und wiederholen.

**Mermaid** eignet sich für Flowcharts und Mindmaps. Durch Ziehen verbindest du Elemente oder ergänzt einen verbundenen Knoten; per Doppelklick bearbeitest du Beschriftungen. Kompakte Werkzeuge bieten Formen, Farben und verschachtelte Subgraphen. Darstellung und automatische Anordnung übernimmt vollständig Obsidians integriertes Pele. Weitere Pele-Diagrammtypen stehen über Beispiele und Quelltextbearbeitung zur Verfügung; die grafischen Bearbeitungswerkzeuge unterstützen derzeit Flowcharts und Mindmaps.

**Argdown** dient der Arbeit mit Aussagen, Argumenten und ihren Beziehungen. Durch Ziehen ergänzt du unterstützende Gründe, Angriffe oder Unterminierungen. Verschachtelte Gruppen ordnen die Karte. Um Prämissen und Schlussfolgerungen zu bearbeiten, öffnest du die Rekonstruktion eines Arguments in einer eigenen Ansicht mit dem passenden Quelltext. Ob diese Rekonstruktion auch in der Hauptkarte sichtbar ist, entscheidest du unabhängig davon. Darstellung und Anordnung verwenden Argdown und Graphviz.

<details>
<summary>Vorlagen, Speichern und Markdown-Unterstützung</summary>

Beide Editoren haben dasselbe **Neu**-Menü mit mitgelieferten Beispielen, Vorschauen, Favoriten und wiederverwendbaren Vorlagen. Ergänze eigene Vorlagen oder wähle einen Vault-Ordner mit Markdown-Notizen, die Diagramm-Codeblöcke enthalten.

**Speichern:** Ein neues Diagramm bleibt ein Entwurf, bis du **In Notiz einfügen** wählst. Vorhandene Diagramme öffnest du über den Stift neben dem gerenderten Codeblock oder den Editorbefehl für das Diagramm am Cursor. Änderungen werden anschließend automatisch in genau diesen Block gespeichert, auch bei mehreren Diagrammen in einer Notiz. Füge Entwürfe vor dem Entladen des Plugins ein oder speichere sie als Vorlage; nicht eingefügte Entwürfe liegen nur im Arbeitsspeicher.

**Markdown:** Beschriftungsdialoge bieten Obsidians Markdown-Vorschau. Im Diagramm selbst gelten die Formatierungs- und Linkmöglichkeiten von Pele beziehungsweise Argdown; nicht jede Obsidian-Markdown-Erweiterung wird dort unterstützt. Für Syntax ohne grafisches Bedienelement bleibt der Quelltexteditor verfügbar.

</details>

### Tetrader

Der Tab **Tetrader** bearbeitet Tetraden im ursprünglichen Schmetterlingsdiagramm. Öffne eine Tetrade über den Stift am Diagrammrand oder **Tetrade am Cursor bearbeiten**. Ein Klick auf Titel, Kerntext oder Absatz startet die Bearbeitung an Ort und Stelle mit Obsidians Linkvervollständigung. Enter fügt einen Zeilenumbruch ein, Strg/Cmd+Enter oder Verlassen des Feldes übernimmt die Eingabe; Escape bricht ab. Der Titel bleibt einzeilig. Es gibt dafür keine Dialogfenster oder einzelnen Bearbeiten-Schaltflächen.

Der Editor startet mit den vier Kerntexten „Enhances“, „Reverses into“, „Retrieves“ und „Obsolesces“ sowie jeweils „Gloss“ als ersetzbaren Anfangstexten. Alle Bereiche sind sofort unabhängig bearbeitbar. **Neue Tetrade** und **In Notiz einfügen** bleiben getrennte Aktionen. Auch vor dem Einfügen kann eine neue Tetrade begonnen werden; Rückgängig holt den vorherigen Inhalt zurück. Mit **In Notiz einfügen** setzt du es an die Cursorposition der geöffneten Markdown-Notiz; danach werden Änderungen dort automatisch gespeichert. Der Befehl **Neue Tetrade im Editor anlegen** öffnet diesen Einstieg direkt. Vor dem Einfügen zeigt die Kopfzeile die Zielnotiz und **noch nicht eingefügt**.

Ein Klick auf die Einfügelinie ergänzt einen Absatz; die gesamte Breite mit mindestens 24 Pixeln Trefferhöhe ist anklickbar. **+** am äußeren Ende ergänzt den nächsten Absatz. Leere neue Eingaben schließen ohne Fehlermeldung; geleerte Absätze werden entfernt. Ein geleerter Kerntext erhält wieder seine Grundbeschriftung, ohne einen Flügeltext zum Kern zu machen. Die oberen Bereiche wachsen nach oben, die unteren nach unten. Im Diagramm erscheinen die Einträge ohne Aufzählungszeichen. Vorhandene Absätze bleiben direkt bearbeitbar. Zwischen bestehenden Absätzen erscheint beim Überfahren ein weiteres **+**; die Griffe folgen der überfahrenen Textzeile links und rechts am Text. An ihnen lassen sich ganze Einträge auch zwischen Bereichen verschieben. Klick auf den Griff oder Strg/Cmd+Klick markiert Absätze, Umschalt+Klick einen Bereich. **Entf** oder die Löschschaltfläche entfernt die Auswahl. Wie im ursprünglichen Tetrader bleibt ein Zeilenumbruch innerhalb desselben Absatzes; eine Leerzeile beginnt eine neue Erläuterung. Oben werden ganze Absätze umgekehrt angeordnet, ihre Zeilen behalten die normale Reihenfolge. Die sichtbaren Zeilen werden automatisch umgebrochen und innerhalb jedes Quadranten schräg nach außen gestaffelt, auch wenn ein Absatz im Markdown nur eine einzige Zeile belegt. Zusätzliche Absätze erhalten einen Absatzabstand. Der Versatz und die automatischen Umbrüche ändern den gespeicherten Text nicht. Die Einfügeflächen erzeugen keinen zusätzlichen Zeilenabstand. Vorhandene Markdown-Listen und ihre Unterinhalte bleiben als Einheiten erhalten. Rückgängig, Wiederholen, Darstellung und Vollbild stehen in der Werkzeugleiste.

Die Griffe sind auch während des Bearbeitens erreichbar. Ihre Trefferfläche schließt direkt an den Text an; beim Anfassen bleibt der Griff stehen. Nach **Esc** navigieren die Pfeiltasten zwischen den Texten: links/rechts zum gegenüberliegenden Eintrag, oben/unten entlang der sichtbaren Anordnung. Ganze Quadranten sind keine Fokusziele. Fokus und Auswahl werden am Text statt als rechteckige Flächen angezeigt.

Beim Verschieben markiert eine einzige Linie die Einfügeposition. Beide angrenzenden Absätze und der Zwischenraum verwenden dieselbe Position. Eine laufende Texteingabe wird vor dem Verschieben übernommen; der angefasste Griff bleibt währenddessen bestehen.

Unter **Einstellungen → Emergence → Tetrader → Schreibweise neuer Tetraden** legst du **Fett gesetzte Titel** oder Überschriften mit einem bis sechs `#` fest. Die Vorgabe gilt für neue Diagramme im Editor und beim Einfügen per Befehl. Bestehende Diagramme behalten ihre Schreibweise aus der Datei. Innerhalb eines Diagramms müssen alle vier Bereichstitel dieselbe Schreibweise und Überschriften dieselbe Ebene verwenden. Die vier Bereiche bleiben Enhances, Reverses into, Retrieves und Obsolesces; englische Aliasnamen und die deutschen Titel Verstärkt, Kehrt um in, Holt zurück und Verdrängt werden erkannt. Sichtbare Beschriftungen sind in der Darstellung konfigurierbar und gelten gemeinsam für Diagramm und Editor.

Unter **Einstellungen → Emergence → Tetrader** platzierst du mit **Position der Legende** die Legende unten links oder rechts oder blendest sie aus. Standard ist wie im ursprünglichen Tetrader unten rechts. **Anzeige in der Mitte** bietet unabhängig davon nichts, Beschriftungen oder eine Legende. Das Einstellungssymbol im Editor ändert dieselben allgemeinen Vorgaben für Editor und gerenderte Notizen.

Beispiel für fett gesetzte Bereichstitel:

```markdown
> [!tetrad] Internet
>
> **Enhances**
>
> Kommunikation mit [[Medientheorie]].
>
> **Reverses into**
>
> Permanente Erreichbarkeit.
>
> **Retrieves**
>
> Gemeinschaft über Entfernungen hinweg.
>
> **Obsolesces**
>
> Bestimmte ortsgebundene Kommunikationsformen.
```

Der erste Absatz ist die Kernaussage; die folgenden Absätze erläutern sie von innen nach außen. Die ursprüngliche Anordnung bleibt erhalten. Beide Schreibweisen bleiben normales Markdown im Callout: Links und Einbettungen werden von Obsidian für seine Verknüpfungen erkannt. Einzelne Bearbeitungen werden vor der Übernahme validiert und bei einer gebundenen Tetrade gespeichert, bevor die normale Diagrammansicht wieder erscheint. Bei einem Schreibkonflikt bleibt die externe Fassung geschützt; die aktuelle Tetrade kann aus der Notiz neu geöffnet werden. Es entstehen keine Sicherungs- oder Entwurfskopien. Früher gespeicherte eigene Callout-Kennungen bleiben lesbar; die frühere Musterverwaltung wird nicht mehr angeboten.

Das eigenständige Tetrader-Plugin ist nicht erforderlich. Der Renderer basiert auf Tetrader 0.2.3, Commit `77a502800ccc924ece5b6c027ca1b99794205b45`; die Lizenz liegt unter `third-party/Tetrader-LICENSE.txt`. Es kommen keine Netzwerkzugriffe hinzu.

Die drei Buchvorlagen liegen als normale Markdown-Beispiele unter [Crowd](examples/tetrads/Crowd.md), [Microphone](examples/tetrads/Microphone.md) und [Newspaper](examples/tetrads/Newspaper.md). Ihre Erläuterungen stehen jeweils als eine Quelltextzeile pro Absatz; Umbruch und diagonaler Verlauf entstehen ausschließlich bei der Darstellung.

### Begleitdokument

Der Tab **Begleitdokument** sammelt Einträge entlang der Überschriften eines Hauptdokuments. Das Hauptdokument bekommt keine Kennungen, Metadaten oder automatisch geänderten Überschriften. Öffne es in Obsidian und wähle **Begleitdokument anlegen** im neuen Tab oder über die Befehlspalette.

Du kannst mehrere unabhängige Begleitdokumente zum selben Hauptdokument anlegen und über die Dateiauswahl wechseln. Bei geöffnetem Begleitdokument stehen **Weiteres Begleitdokument anlegen** und **Anderes Begleitdokument auswählen** im Dokumentmenü. Die Kopfzeile bietet dafür keine zusätzlichen Symbole. Die Dateiauswahl zeigt Begleitdokumente mit Zuordnungsmetadaten; gewöhnliche Markdown-Notizen werden nicht automatisch umgewandelt. Bei gelöschten, fehlenden oder beschädigten Dateien bietet die Ansicht Neuanlegen, Auswahl und erneutes Prüfen nach einer Wiederherstellung an. Fehlende Abschnittsdateien werden nicht automatisch durch leere Dateien ersetzt. Fehlt das Hauptdokument, bleiben Einträge lesbar und eine neue Hauptdatei kann zugeordnet werden. Nicht gespeicherte Änderungen an einer fehlenden Datei werden abgelehnt; es entstehen keine Ansichtskopien.

Die **Dateiaufteilung für ein neues Begleitdokument** wählst du direkt in der Startansicht: **Alle Kapitel in einer Begleitdatei** oder **Eine Datei je Kapitel**. Diese Auswahl bleibt auch im Anlagedialog bei Verwendung der allgemeinen Ablagevorgaben frei wählbar. Bestehende Begleitdokumente zeigen ihre gespeicherte Aufteilung neben der Auswahl **Ansicht** an. Die Auswahl für neue Dokumente stellt vorhandene Dateien nicht um. Im Frontmatter speichert `emergence-storage.mode` die Variante (`document` oder `sections`); `emergence-companion-role` unterscheidet gemeinsame Datei (`document`), Kapitelübersicht (`index`) und Kapiteldatei (`section`). Kapiteldateien verweisen über `emergence-parent-companion-id` auf ihre zugehörige Übersicht. Eindeutige ältere Dateien ohne explizite Rolle bleiben lesbar; widersprüchliche Angaben stoppen den Abgleich.

Unter **Einstellungen → Emergence → Begleitdokument** legst du Vorgaben fest: eine gemeinsame Begleitdatei oder eine Datei je Überschrift, jeweils neben der Originaldatei, in einem festen Vault-Ordner oder in einem benannten Unterordner bei der Originaldatei (Vorgabe: `Companions`). Beim Anlegen wählst du **Allgemeine Vorgaben verwenden** oder **Für dieses Dokument festlegen**. Die Ablage wird je Dokumentpaar gespeichert; spätere Änderungen an den Vorgaben gelten für neue Paare. Fehlende Ordner werden angelegt. Bei Abschnittsdateien enthält eine zusätzliche Markdown-Indexdatei die Gliederung, Dateiverbindungen und Zuordnungsinformationen; Einträge stehen ausschließlich in den Abschnittsdateien. Dateinamen bleiben bei Überschriftenänderungen stabil. Relative Ablagen folgen Ordnerwechseln des Hauptdokuments; ein fester Zielordner bleibt bestehen.

**Gliederung konfigurieren** steht beim Anlegen und im Dokumentmenü zur Verfügung. Trage vollständige Überschriftentitel ohne `#` ein; der Abgleich beachtet Groß-/Kleinschreibung, aber nicht die Überschriftenebene. Ausgeschlossene Überschriften bleiben mit ihrer normalen Hierarchie zur Navigation sichtbar und erhalten keine neuen Begleitabschnitte oder Kapiteldateien. Vorhandene Notizen bleiben unter **Ohne Kapitel** erreichbar und werden beim Entfernen eines Ausschlusses wieder zugeordnet; bestehende Dateien bleiben erhalten.

**Aufgabenmarken** verwenden Markdown-Checkboxen wie `- [ ]` und `- [x]` im Hauptdokument. Die Gliederung zeigt sie als anklickbare Linien an ihrer relativen Textposition, auch ohne Begleitdokument. Standardmäßig erscheinen offene Aufgaben; unter **Einstellungen → Emergence → Begleitdokument** kannst du erledigte Aufgaben einblenden und für beide Zustände getrennte Farben wählen. Besondere Überschriftentitel wie „Bin hier“ werden als normale Überschriften behandelt. Aufgabenmarken lesen den Text; sie verändern weder die Checkbox-Darstellung noch das Layout deines Dokuments.

Unter **Einstellungen → Emergence → Begleitdokument** gibt es außerdem Vorgaben für Markennamen, ausgeschlossene Titel und eine optionale Zielzeichenzahl für neue Begleitdokumente sowie Einfügeebene und Aktualisierungsintervall der Marken. Bestehende Begleitdokumente behalten ihre eigenen Regeln und Ziele. Die beiden Titellisten stehen einmal im Frontmatter der gemeinsamen Begleitdatei beziehungsweise der Kapitelübersicht:

```yaml
emergence-outline:
  ignore:
    - Literatur
  markers:
    - Bin hier
```

Die Kapitelnavigation verwendet Obsidian-Überschriftenmetadaten und den Syntaxbaum des offenen Editors sowie die Theme-Klassen der Outline. Sie folgt der Schreibposition; das Fadenkreuz schaltet diese Funktion um. Einträge bleiben von der Kapitelgliederung getrennt. Die Auswahl **Ansicht** liegt direkt unter der Gliederung beim Bearbeitungsbereich und bietet die installierten Originalansichten von **Excerpt Outline Mindmap Editor** und **Lineage** an derselben Stelle. **Hierarchical Outline** benötigt kein zusätzliches Plugin. Die Ansicht zeigt die vollständigen Texte einer Ebene zwischen kurzen Vorschauen des übergeordneten Eintrags und seiner Untereinträge, mit Pfeiltastennavigation, Enter zum Bearbeiten, Markdown-Editor, Aufgabencheckboxen und Unterbaum-Verschiebungen. Die Anlegekürzel folgen EOME: Strg/Cmd+←/→ fügt Einträge davor oder danach hinzu, Strg/Cmd+↓ einen Untereintrag. ↑/↓ wechselt zwischen Einträgen derselben Ebene, ← zum übergeordneten Eintrag, → zu den Untereinträgen. Neue Einträge werden direkt an ihrer Einfügeposition bearbeitet. Die freie Fläche unter der Liste nimmt per Drag-and-drop Einträge samt Unterbaum als letzte Einträge auf derselben Ebene auf; eine Markierung zeigt das Ablageziel. Rückgängig stellt die vorherige Struktur wieder her. Das Eingabefeld beginnt einzeilig und wächst mit dem Text; Bestätigen und Abbrechen stehen als Symbolschalter rechts in der Zeile. Escape verwirft auch bei Fokus auf diesen Schaltern; offene Linkvorschläge werden zuerst geschlossen. **Abgehakte ausblenden** blendet erledigte Zweige aus; nötige Verbindungen zu offenen Nachkommen bleiben sichtbar. Im Editor übernimmt Enter außerhalb von Listen; Shift+Enter fügt einen Zeilenumbruch ein. Linkvorschläge kommen direkt aus Obsidian. Escape verwirft. Einträge werden als Markdown mit Einrückungen gespeichert; Kennungen stehen nur an den Kapitelüberschriften. Fehlgeschlagene Reader-Änderungen werden abgelehnt und der aktuelle Dateistand angezeigt; es entsteht kein Sicherungsdokument. Alle drei Ansichten verwenden dieselben Begleitdateien. **Hierarchical Outline** ist die Standardansicht und steht zuerst in der Auswahl. Unter **Einstellungen → Emergence → Begleitdokument → Standardansicht** lässt sich die Vorgabe ändern. Eine ausdrücklich je Begleitdokument gewählte Ansicht bleibt erhalten. Deaktivierte Plugins können ausdrücklich aktiviert werden. Die Haupt-Tabs bleiben einzeilig und horizontal scrollbar; Suche und Bearbeitungsfunktionen liegen im jeweiligen Originaleditor unterhalb der Kapitelnavigation.

In **Hierarchical Outline** erscheint beim Überfahren zwischen Einträgen sowie am Listenanfang und -ende eine über die ganze Breite anklickbare Einfügelinie. Sie ergänzt einen Eintrag auf derselben Ebene. Drag-and-drop verwendet dort dieselbe Position, unabhängig davon, welcher angrenzende Eintrag zuvor überfahren wurde. Abgehakte Einträge sind zusätzlich durchgestrichen; notwendige Verbindungseinträge bleiben beim Ausblenden erledigter Einträge erhalten.

Im Modus **Eine Datei je Kapitel** zeigt die Gliederung den Dateistatus direkt am Kapitel an: **Datei fehlt** oder **Datei prüfen**. Die Dateischaltfläche öffnet die jeweilige Kapiteldatei in einem Obsidian-Tab und verwendet einen bereits offenen Tab erneut. Bei fehlenden Dateien ist sie deaktiviert. Fehlende oder nicht lesbare Kapitel blockieren die übrige Gliederung und die Bearbeitung vorhandener Kapitel nicht. Auch Überschriftenänderungen werden weiter abgeglichen; nicht verfügbare Dateien werden dabei weder als leer behandelt noch automatisch neu angelegt. Wiederhergestellte Dateien werden erneut eingelesen. Für eine fehlende Datei bietet die Ansicht **Vorhandene Datei auswählen** oder **Neue leere Kapiteldatei anlegen** nach dem gespeicherten Ablagemuster.

Beide Originalansichten verwenden die registrierten Komponenten der installierten Plugins, einschließlich ihrer ursprünglichen Texteditoren, Tastaturnavigation, Teilbaumoperationen und Rückgängig-Funktionen. EOMEs Checkbox-Bedienung ist bei neuen Ansichten beim Überfahren sichtbar und bleibt in dessen Einstellungen konfigurierbar. Es entstehen keine Arbeitskopie und kein zusätzlicher Workspace-Tab. Ansichtsoptionen werden lokal je Abschnitt gespeichert. Das Hauptdokument wird keinem der beiden Editoren zum Schreiben übergeben.

Neue Companion-Abschnitte verwenden EOMEs Markdown-Format 2: Struktur-Tabs kennzeichnen Einträge, zwei zusätzliche Leerzeichen ihre Textfortsetzungen. Absätze, interne Listen, Zitate, Überschriften und Code gehören zum selben Eintrag, bis ein tatsächlicher Untereintrag angelegt wird. Bestehende ältere Abschnitte werden anhand ihrer bisherigen Hierarchie dargestellt und beim Speichern eines geänderten Abschnitts ins neue Format übertragen. Nicht unterstützter älterer Fließtext stoppt die Umstellung zur Prüfung. Unbearbeitete Abschnitte behalten ihren ursprünglichen Text. Die Formatregeln sind aus EOME adaptiert (MIT; `third-party/companion-outline-LICENSE.txt`).

Innerhalb von Emergence übergibt der Lineage-Adapter vollständige Inhalte an dessen natives Knotenmodell und speichert dieses ohne Abschneiden von Rand-Leerzeichen. Dadurch bleiben auch führende und abschließende Leerzeilen sowie Codebeispiele mit Abschnittskommentaren erhalten. Diese Anpassung gilt für die eingebettete Ansicht; das eigenständige Lineage behält seine eigenen Formatgrenzen. Bei Schreibkonflikten wird die Änderung abgelehnt und der tatsächliche Dateistand erneut geladen. Ansichtswechsel warten auf das Abschließen einer offenen EOME-Bearbeitung.

EOME und Lineage bleiben separat installierte Originalplugins. Emergence setzt keine lokal veränderte Ausgabe voraus. Das gemeinsame Begleitformat folgt EOMEs mehrzeiligem Markdown-Format; Lineage wird über sein natives Knotenmodell angebunden. Die benötigten Editorfunktionen werden beim Laden geprüft. Bei einer inkompatiblen Plugin-Version bleibt die Begleitdatei als Markdown erreichbar.

Darstellungsunterschied: Lineage 0.8.5 kann eingegebene Absätze außerhalb des Bearbeitens in der geprüften Konfiguration zusammenziehen. Der gespeicherte Text bleibt erhalten. Emergence übernimmt die originale Textdarstellung; Eintragshierarchie und Markdown-Speicherung sind davon unabhängig.

Die Darstellung der beiden Originalansichten folgt dem Obsidian-Theme, einschließlich Texteditoren und neuer Einträge. Gemeinsame Ausgangsschrift, kompaktere Karten und ein Startzoom von 100 Prozent werden einmalig als lokale Originaloptionen gesetzt; spätere bewusste Änderungen bleiben erhalten. Die Trennlinie zur Kapitelgliederung lässt sich ziehen oder mit den Pfeiltasten bewegen. In breiten Ansichten liegt die Gliederung daneben. [Gestaltungsregeln und Integrationsgrenze](docs/companion-presentation.md) beschreiben die Zuständigkeiten und die verbleibenden versionsgebundenen Schnittstellen.

Ein aus dem Companion-YAML und Obsidian-Metadaten wiederhergestellter Rückwärtsindex findet die Begleitdateien beim Öffnen des Hauptdokuments auch nach einem Neustart. Er ist unabhängig von der Backlink-Seitenleiste und ergänzt keine Metadaten im Hauptdokument.

Die Verbindung zum Hauptdokument liegt im Companion-YAML unter `emergence-main-document`. Gespeicherte Abschnittskennungen stehen ausschließlich im Begleitdokument. Einzelne Einträge erhalten keine gespeicherten Kennungen; ihre Arbeitsreferenzen gelten nur während der Sitzung. Der Abgleich reagiert auf Editor- und Dateiereignisse, bündelt Gliederungsänderungen und prüft keine Dateien im Leerlauf. Normale Fließtexteingaben lösen keinen Companion-Schreibvorgang aus. Bei mehrdeutigen Änderungen bleibt ein früherer Abschnitt mit seinen Einträgen unter **Zuordnung prüfen** erhalten. Dort kann er einem aktuellen Abschnitt zugeordnet oder **ohne Abschnitt** behalten werden. Entfernte oder doppelte Abschnittskennungen stoppen den automatischen Abgleich, bis die Zuordnung korrigiert ist.

Bei gleichzeitigen Änderungen bleibt die externe Fassung geschützt. Eine veraltete Änderung wird mit Fehlermeldung abgelehnt und die gespeicherte Fassung angezeigt. Es gibt keine Ansichtsentwürfe, Exportkopien oder Verwerfen-Zeile. Mehrdatei-Operationen werden mit einem lokalen Wiederherstellungsprotokoll abgesichert. Bei einem unterbrochenen Vorgang versucht **Wiederherstellung versuchen**, bereits ausgeführte Schritte nur dann zurückzunehmen, wenn keine neuere Fremdänderung überschrieben würde. Bei einem Konflikt zeigt der Wiederherstellungsdialog den vorherigen und den geplanten Dateiinhalt. Nach deren Prüfung kann der aktuelle Stand ausdrücklich beibehalten werden; dabei werden keine Dateien überschrieben. Dieses Protokoll ist kein geräteübergreifender Schreib-Lock; gleichzeitige Cloud-Konfliktkopien benötigen weiterhin Klärung.

Im **…**-Menü des Dokuments liegen **Begleitdatei öffnen** (im Abschnittsmodus die ausgewählte Abschnittsdatei) und **Verbindung ändern**. Bearbeitet wird direkt in der Begleitdokument-Ansicht. EOME und Lineage bleiben eigenständige, optionale Plugins. Die Adapter wurden mit EOME 0.2.4 und Lineage 0.8.5 geprüft; EOME ab 0.2.3 ist erforderlich. Es kommen keine Netzwerkzugriffe hinzu.

### Notizen und Literatur finden

**Suche** findet Notizen anhand von Titel, Alias und Tags. Mit ZotLit durchsucht sie außerdem deine verfügbaren Zotero-Bibliotheken einschließlich Gruppenbibliotheken. Die Ergebnisse sind unabhängig vom Suchbereich für Agentur.

Öffne eine Notiz direkt oder erkunde sie im Graphen. Literaturtreffer verwenden ZotLits Zitationsformatierung und bieten Aktionen für den Bibliothekseintrag, die Literaturnotiz, den Zotero-Eintrag, den Anhang, die Fundstelle und den Citekey. Manche Aktionen setzen passende Metadaten voraus. Für die Formatierung bisher nicht in der aktuellen Notiz zitierter Literatur muss Zotero gegebenenfalls mit aktivierter lokaler API geöffnet sein.

## Mobiler Stand

Seit **0.0.12** kann Emergence auf iPhone/iPad geladen werden. Browser-Build und Einstieg ohne Node-/Electron-Module sind geprüft; echte Gerätetests für Touch-Ziehen, Bildschirmtastatur, eingebettete Fremdplugin-Ansichten und große Diagramme stehen noch aus. Android wurde nicht auf einem Gerät getestet. Auf iPhone/iPad können Apple-Kurzbefehle unabhängig von Ollama verwendet werden. Der lokale Ollama-Endpunkt bleibt auf Loopback beschränkt: `localhost` bezeichnet auf dem iPhone das iPhone selbst und nicht deinen Mac. Die Codex-CLI läuft ausschließlich am Desktop.

## Datenschutz und Speicherung

Graph, Notizsuche und Diagrammbearbeitung arbeiten lokal. KI-Anfragen verwenden den ausdrücklich gewählten Ausführungsweg: lokales Ollama, einen Apple-Kurzbefehl oder die Codex-CLI. Prompt und ausgewählter Kontext werden dorthin übergeben. Kurzbefehle bestimmen die verwendeten externen Dienste; Codex sendet die Anfrage unter seinem ChatGPT-Konto an OpenAI. Es gibt keine Telemetrie und keinen automatischen Cloud-Fallback.

Wikipedia und DuckDuckGo sind optionale externe Quellen. Wenn du sie aktivierst, wird der gewählte Suchbegriff an den jeweiligen Dienst geschickt, nicht dein Notiztext. Bei DuckDuckGo werden die Suchergebnisseiten abgefragt; verlinkte Webseiten werden nicht automatisch geöffnet. Die Literaturformatierung kann auf Zoteros konfigurierte lokale API zugreifen.

Übernommene Beziehungen und eingefügte Diagramme liegen in deinen Notizen. Einstellungen, Vorlagenpräferenzen und das Änderungsjournal für Beziehungen speichert das Plugin in `data.json`. Vorlagen können außerdem als Markdown-Notizen in deinem gewählten Vault-Ordner liegen. Die Agentur speichert bis zu 20 Aufträge mit Prompts, Antworten, Bildern und Prüfentscheidungen lokal in data.json. Codex verwaltet fortsetzbare Gespräche zusätzlich in seinem eigenen lokalen Verlauf. Nicht abgeschickte Prompts und nicht eingefügte Diagrammentwürfe bleiben im Arbeitsspeicher.

## Mehr erfahren

- [Einstellungen, Graph-Darstellung und Vorlagenordner](docs/PREFERENCES.md)
- [Argdown-Editor: Bedienung und Funktionsumfang](docs/ARGDOWN_EDITOR.md)
- [Argdown-Leitfadenabgleich und verbleibende Grenzen](docs/ARGDOWN_GUIDE_AUDIT.md)
- [Prüfergebnisse und Kompatibilität](docs/VALIDATION.md)

Die [Versionsgeschichte](CHANGELOG.md) beschreibt die Änderungen je Release. Integrationen mit anderen Plugins hängen von deren verfügbaren Schnittstellen ab; die Prüfdokumentation nennt getestete Versionen und bekannte Grenzen.

<details>
<summary>Aus dem Quellcode bauen</summary>

Verwende Node.js ab 22.12 innerhalb der unterstützten 22er- oder 24er-LTS-Reihen und npm. So baust du die veröffentlichte Version:

```sh
git clone --branch 0.0.8 https://github.com/kpaede/Emergence.git
cd Emergence
npm ci
npm run build
```

Kopiere `main.js`, `manifest.json` und `styles.css` in den oben beschriebenen Pluginordner. Zur Entwicklung dient `npm run dev`; `npm test` und `npm run lint` prüfen Änderungen. Native Oberflächentests benötigen zusätzlich einen laufenden Obsidian-Test-Vault mit aktivierter CLI.

</details>

Lizenz: [Zero-Clause BSD](LICENSE). Lizenzen und Hinweise zu eingebundenen Komponenten stehen unter [third-party](third-party/).
