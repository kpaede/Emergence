# Allgemeine Einstellungen

Unter **Einstellungen → Emergence** liegen die Sprache und die sieben Bereiche Begleitdokument, Graph, Feldideen, Mermaid, Argdown, Tetrader und Suche, in derselben Reihenfolge wie im Seitenpanel. Die Modell-, Beziehungs-, Profil- und Datenkonfiguration bleibt unter Feldideen.

## Bereiche aktivieren

Jeder Bereich hat einen eigenen nativen Schalter **Aktiviert**. Eine Änderung wird unabhängig von anderen Einstellungsentwürfen gespeichert. Verwerfen eines Graph- oder Modell-Entwurfs setzt den Aktivierungsschalter nicht zurück.

Deaktivierte Register, ihre spezifischen Befehle und Diagramm-Bearbeitungsaktionen werden ausgeblendet. Die Tastaturnavigation überspringt diese Register; die verbleibenden Register nutzen die verfügbare Breite. Wird der aktuelle Bereich ausgeschaltet, öffnet sich der erste aktive Bereich. Sind alle ausgeschaltet, erscheint ein entsprechender Hinweis. Die Einstellungsseiten bleiben erreichbar. Einstellungen, eigene Vorlagen und bestehende Diagrammentwürfe samt Auswahl und Undo-Verlauf bleiben erhalten. Noch nicht geöffnete deaktivierte Editoren werden nicht aufgebaut.

Bei ausgeschaltetem Graphen bietet die Suche weiterhin **Öffnen**; **Erkunden** wird erst mit dem Graphen wieder verfügbar. Hintergrundaktualisierungen des Wissensgraphen pausieren, wenn Graph, Feldideen und Suche sämtlich deaktiviert sind. Vorlagenordner deaktivierter Editoren werden nicht gelesen. Das Anzeigen bereits gespeicherter Diagramme in Notizen bleibt vom Zugriff auf ihre Editoren getrennt.

## Graph konfigurieren

Die Vorschau und das zugehörige Formular bilden einen gemeinsamen Abschnitt auf der normalen Graph-Einstellungsseite. Bei genügend Platz stehen sie nebeneinander, bei schmaler Breite untereinander. Es öffnet sich kein zusätzliches Fenster und keine weitere Unterseite. Die Vorschau verwendet denselben Renderer wie der Graph, mit synthetischen Beispieldaten; es werden keine Notizinhalte dafür gelesen.

Ein Klick auf einen Bereichsnamen in der Grafik und die Auswahl **Bereich** steuern dasselbe, dauerhaft sichtbare Formular. Ausgeblendete Bereiche bleiben dort auswählbar. Unter **Anzeige** schaltest du mit **Ebenen verwenden** die Tiefe für den ausgewählten Bereich ein. Im Seitenpanel und in der Vorschau erscheinen dann ein kleines Ebenensymbol und die eingestellte Zahl.

- **Breadcrumbs-Felder**: zugeordnete Felder und Wiederherstellung der Standardzuordnung. Literatur behält zusätzlich ZotLit als Quelle; freie Verweise stammen aus dem Notiztext.
- **Anordnung**: Position **Oben**, **Links**, **Rechts**, **Unten**, **Liste unter dem Graphen** oder **Ausgeblendet**. Nur wenn mehrere sichtbare Bereiche dieselbe Position haben, erscheint **Reihenfolge an dieser Position** mit **An erster Stelle** und **Nach „…“**. Das ordnet ganze Bereiche innerhalb ihrer Position an und hat mit der Schreibweise ihrer Überschrift nichts zu tun.
- **Anzeige** bestimmt die Überschrift und optional die **Hierarchieebenen**. Eine leere Überschrift verwendet die übersetzbare Vorgabe.

Ohne Ebenen siehst du die direkten Treffer. Standardmäßig ist die Tiefe nur für die Überordnung aktiv. Zuvor gespeicherte Tiefen über 1 bleiben aktiv, bis du sie ausschaltest. Beim Wiedereinschalten bleibt die ausgewählte Zahl erhalten.

Jede Ebene folgt erneut derselben Beziehungsart. Bei einer Unterordnung von Tier über Vogel zu Amsel zeigt 1 den Vogel und 2 zusätzlich die Amsel. Bei Ähnlichkeit zeigt Ebene 2 die ähnlichen Begriffe der direkten Treffer. Daraus folgt keine direkte Ähnlichkeit zum Ausgangsbegriff. Weitere Beispiele erscheinen nur, wenn die verlinkten Beispiele selbst Beispiele haben. **Alle** folgt den erreichbaren Stufen bis zum Ende und verhindert ein endloses Durchlaufen von Zyklen. Die Zahl neben der Überschrift zählt weiterhin die direkten Treffer.

Zusatzfelder wie **Verknüpfte Personen** folgen dem kompakten Punktlayout der freien Verweise und Rückverweise. Für Literatur bleibt das ZotLit-Verzeichnis erhalten.

Überschriften lassen sich weiterhin auf andere Überschriften oder die beschrifteten Zielbereiche unter der Vorschau ziehen. Die Formularauswahl bietet dieselben Änderungen ohne Ziehen. Die Anordnung verändert die Darstellung; eine nach rechts verschobene Überordnung bleibt fachlich eine Überordnung. Feldnamen und Properties werden nicht umbenannt.

**Graph-Darstellung zurücksetzen** setzt Überschriften, Positionen, Reihenfolge und Tiefen zurück und erhält Feldzuordnungen. Änderungen gehören zum gemeinsamen Einstellungsentwurf und werden erst mit **Änderungen speichern** übernommen.

### Tags und Rückverweise

Mit **Doppelte Rückverweise ausblenden** entfallen Dateien, die an anderer Stelle der Ansicht bereits sichtbar sind. **Tags unter Rückverweisen anzeigen** berücksichtigt Eigenschaften und Notiztext. Der Filter **Angezeigte Tags** schließt Untertags ein. Bleibt er leer, siehst du alle Tags.

Bei `#Werk/Film/Drama` öffnet **Werk** den Obertag, **Film** den Pfad `#Werk/Film` und **Drama** den vollständigen Tag im Notebook Navigator.

- **+** zeigt alle Tags der im Graphen betrachteten Notiz und öffnet die Eingabe direkt in der Zeile. Du kannst auch vor, zwischen oder hinter Tags klicken. Neue Tags landen immer unter `tags`. Wähle einen Vorschlag oder bestätige einen neuen Tag mit **Enter**. Auch beim Verlassen übernimmt das Obsidian-Feld eine gültige Eingabe. **Esc** verwirft den aktuellen Entwurf.
- Ein Doppelklick auf einen Bestandteil, **F2** oder das Kontextmenü öffnet den ganzen Tag zur Bearbeitung. Das kleine runde **×** erscheint beim Zeigen oder bei Tastaturfokus und entfernt den Eintrag aus `tags`.
- Bei ausdrücklich mit `#` markierten Tags aus anderen Eigenschaften steht der Feldname daneben. Beim Umbenennen bleibt der übrige Feldinhalt erhalten.
- Ein Schloss kennzeichnet Tags aus dem Fließtext. Diese bearbeitest du nur im Text. Kommt derselbe Tag im Text und im Frontmatter vor, bleiben beide Vorkommen getrennt.

Die Eingabe verwendet nach Möglichkeit Obsidians eigenen Eigenschaften-Editor. Bei fehlender Unterstützung erscheint eine einfache Eingabe mit Vorschlägen aus dem Vault.

## Mermaid- und Argdown-Vorlagenordner

Jeder Editor kann einen eigenen vorhandenen Ordner im Vault verwenden. Die native Ordnerauswahl unterstützt Vorschläge. Leer verwendet die bisherige interne Bibliothek. Fehlt ein eingetragener Ordner, wird dies angezeigt; die bisherigen Bibliotheksvorlagen bleiben verfügbar.

Gelesen werden Markdown-Dateien im gewählten Ordner und seinen Unterordnern. Versteckte Ordner und Obsidians Konfigurationsordner sind ausgeschlossen. Eine Notiz kann mehrere passende Codeblöcke enthalten:

````markdown
# Kleines Flowchart

```mermaid
flowchart LR
  A[Start] --> B[Ergebnis]
```

# Zweites Diagramm

```mermaid
mindmap
  root[Thema]
    Zweig
```
````

Mermaid verwendet `mermaid`-Blöcke, Argdown `argdown`- oder `argdown-map`-Blöcke. Die vorangehende Markdown-Überschrift und der Dateiname bilden den Vorlagennamen; Überschriften innerhalb eines Codeblocks zählen nicht mit. Längere Backtick-Zäune, Tilden und CRLF werden unterstützt. Mehrere Diagramme unter derselben Überschrift erhalten einen Zähler.

Vorlagen erscheinen direkt im bestehenden Menü **Neu**, neben mitgelieferten und internen eigenen Vorlagen. Hover-Vorschau, Favoriten, Öffnen und Einfügen funktionieren weiterhin. Das Notizsymbol öffnet die Quelldatei am Codeblock. Der Papierkorb blendet eine Ordner-Vorlage aus der Bibliothek aus, ohne die Notiz zu löschen; die Bibliotheks-Rücknahme kann dies wiederherstellen. Änderungen und Entfernen der Quelldatei werden automatisch übernommen. **Vorlagen aktualisieren** liest den Ordner erneut.

Mit **Aktuelles Diagramm als Vorlage speichern** wird bei gewähltem Ordner eine neue Markdown-Datei mit passendem Codeblock angelegt. Namenskollisionen erhalten einen Zahlenzusatz; bestehende Dateien werden nicht überschrieben. Ohne Ordner bleibt die bisherige Speicherung in den Plugin-Daten bestehen. Ordnerinhalte werden nicht zusätzlich in `data.json` kopiert. Die Kennung einer Ordner-Vorlage basiert auf Pfad, vorangehender Überschrift und Vorkommensnummer; reine Codeänderungen erhalten ihre Favoritenzuordnung.

## Sprache

**Obsidian folgen**, **Deutsch** und **English** wirken sofort. Bestehende CodeMirror-Instanzen, Quelltexte, Auswahl und Rückgängig-Verläufe werden erhalten. Eigene Überschriften, Feldnamen, Notizen, Profile und Vorlagen werden nicht übersetzt. Die KI-Ausgabesprache bleibt unabhängig. Aufbau der lokalen Übersetzungen: [Lokalisierung](LOCALIZATION.md).
