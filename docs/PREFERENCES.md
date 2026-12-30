# Allgemeine Einstellungen

Unter **Einstellungen → Emergence** liegen die Sprache und die sieben Bereiche Begleitdokument, Graph, Feldideen, Mermaid, Argdown, Tetrader und Suche, in derselben Reihenfolge wie im Seitenpanel. Die Modell-, Beziehungs-, Profil- und Datenkonfiguration bleibt unter Feldideen.

## Bereiche aktivieren

Jeder Bereich hat einen eigenen nativen Schalter **Aktiviert**. Eine Änderung wird unabhängig von anderen Einstellungsentwürfen gespeichert. Verwerfen eines Graph- oder Modell-Entwurfs setzt den Aktivierungsschalter nicht zurück.

Deaktivierte Register, ihre spezifischen Befehle und Diagramm-Bearbeitungsaktionen werden ausgeblendet. Die Tastaturnavigation überspringt diese Register; die verbleibenden Register nutzen die verfügbare Breite. Wird der aktuelle Bereich ausgeschaltet, öffnet sich der erste aktive Bereich. Sind alle ausgeschaltet, erscheint ein entsprechender Hinweis. Die Einstellungsseiten bleiben erreichbar. Einstellungen, eigene Vorlagen und bestehende Diagrammentwürfe samt Auswahl und Undo-Verlauf bleiben erhalten. Noch nicht geöffnete deaktivierte Editoren werden nicht aufgebaut.

Bei ausgeschaltetem Graphen bietet die Suche weiterhin **Öffnen**; **Erkunden** wird erst mit dem Graphen wieder verfügbar. Hintergrundaktualisierungen des Wissensgraphen pausieren, wenn Graph, Feldideen und Suche sämtlich deaktiviert sind. Vorlagenordner deaktivierter Editoren werden nicht gelesen. Das Anzeigen bereits gespeicherter Diagramme in Notizen bleibt vom Zugriff auf ihre Editoren getrennt.

## Graph konfigurieren

[Technischer Hintergrund und Prüfstand](GRAPH-CONTENT.md)

Unter **Einstellungen → Emergence → Graph** wählst du eine Inhaltsgruppe in der räumlichen Anordnung oder der Liste. Die Überordnung steht anfangs oben, Ähnlichkeit links, Reibung rechts und Unterordnung unten. Es folgen Beispiele, Literatur, freie Verweise und Rückverweise. Tags sind zunächst ausgeblendet. **Beispiel mit Testdaten** verwendet den Graph-Renderer. Für Markdown und Bases erscheinen dort Platzhalter.

1. Wähle unter **Inhaltsgruppe hinzufügen** einen Inhaltstyp und gegebenenfalls eine Position. Klicke auf **Hinzufügen**.
2. Gib einen Namen ein oder übernimm die Vorgabe. Bei eigenen Feldgruppen übernimmt ein leeres Namensfeld die gewählten Feldnamen.
3. Wähle die Quelle. Um etwa „Verknüpfte Personen“ separat anzuzeigen, wähle **Frontmatter-Linkfelder → Feld hinzufügen**, sofern Breadcrumbs das Feld nicht selbst verwaltet.
4. Ziehe eine Gruppe vor eine andere oder in eine der vier Richtungen. Alternativ nutze **Position**, die Pfeile oder **Alt + ↑/↓** auf einer ausgewählten Gruppe. Markdown, Bases, Tags und Rückverweise gehören zur Liste.
5. Mit **Im Graphen anzeigen** kannst du eine Gruppe ausblenden und wieder einblenden. **Inhaltsgruppe löschen** entfernt nur die Konfiguration dieser eigenen Gruppe. Notizen und Base-Dateien bleiben erhalten. Nicht zugeordnete Linkfelder erscheinen automatisch unter ihrem Feldnamen.
6. **Änderungen speichern** übernimmt den Entwurf. **Entwurf verwerfen** lädt die gespeicherte Konfiguration. **Graph-Darstellung zurücksetzen** stellt Namen, Positionen, Sichtbarkeit der Beziehungsgruppen, Reihenfolge und Tiefen zurück. Quellen, Inhalte und Tag-Filter bleiben erhalten. Die Modulaktivierung wird unabhängig gespeichert.

### Felder und Begriffspfade

**Feld hinzufügen** durchsucht einzelne Felder. **Feldgruppe auswählen** verwendet den aktuellen Inhalt einer in Breadcrumbs benannten Gruppe. **Einzelne Felder verwenden** stellt die bisherige Einzelauswahl wieder her. Fehlende Namen bleiben gespeichert und sind im Formular gekennzeichnet. Bei älteren gemischten Zuordnungen bleiben die Felder gemeinsam erhalten. Die Beziehungsregeln bearbeitest du weiterhin in Breadcrumbs bzw. der Beziehungsverwaltung. Das Verschieben einer Inhaltsgruppe schreibt keine Notiz. Das Hinzufügen und Verschieben einzelner Begriffe im echten Graphen kann dagegen Eigenschaften ändern.

**Verbindungstiefe** gilt pro Inhaltsgruppe. **1** zeigt direkte Treffer. Die vorherige mehrstufige Tiefe lässt sich wiederherstellen. **2**, **3** und **Alle** verfolgen weitere Stufen. Die Überordnung beginnt mit drei Ebenen. Die übrigen Gruppen beginnen mit einer. Oben erscheinen Oberbegriffe als alternative Begriffspfade. Gleich kurze Wege bleiben erhalten. Wege zurück zu früheren Stufen erzeugen keine zusätzlichen Pfade.

Bei mehreren Breadcrumbs-Feldern und mehr als einer Ebene darf ein Pfad mit **Gemeinsam** zwischen Feldern wechseln. **Je Feld getrennt** folgt pro Durchlauf genau einem Feld. Beide Modi berücksichtigen direkte symmetrische und inverse Beziehungen. Transitiv abgeleitete Kanten verkürzen keine Pfade. Frontmatter-Linkfelder ohne Breadcrumbs zeigen zunächst direkte Links. Höhere Tiefen verfolgen nur tatsächlich vorhandene Verweise. Bearbeite diese Felder in den Notizeigenschaften.

**Literatur** verbindet ZotLit mit den zugeordneten Feldern. **Freie Verweise** kommen aus Obsidians Linkindex. Reine Feldverweise und bereits als Zitation erfasste Paare werden getrennt dargestellt. Ein im Text zusätzlich gesetzter Link auf ein Feldziel bleibt sichtbar.

### Obsidian Bases und Markdown

Aktiviere für **Obsidian Bases** die gleichnamige Obsidian-Erweiterung. Nach einer Aktivierung im laufenden Betrieb lade Emergence neu. Wähle eine `.base`-Datei und eine Ansicht oder gib unter **Direkt eingeben** die [Bases-Syntax](https://obsidian.md/help/bases/syntax) ohne Codezaun ein. Ein Beispiel für die gerade betrachtete Notiz ist

```yaml
filters: file.path == this.file.path
views:
  - type: table
    name: Treffer
    order:
      - file.name
```

**Native Ansicht** verwendet die Obsidian-Darstellung. **Kompakte Verweisliste** zeigt die Dateilinks und Gruppenschlüssel der gewählten Ansicht. Filter, Formeln, Sortierung, Gruppierung und Begrenzung berechnet Obsidian. Die kompakte Ansicht zeigt keine zusätzlichen Tabellenspalten. Die Datei wird für die Umstellung nicht verändert.

Bei direkter Einbettung bezieht sich `this` auf die im Graphen betrachtete Datei. Beim Erkunden kann sie von der Schreibnotiz abweichen. Bei einer Base innerhalb einer eingebetteten Markdown-Datei ist diese Markdown-Datei der Kontext. Für fehlende Zielnotizen wird keine Abfrage mit einer Ersatznotiz gestartet.

**Markdown** rendert eingegebenen Text oder bettet eine Datei ein. Das optionale Feld akzeptiert eine Überschrift oder `^block-id`. Verwende nur vertrauenswürdige Inhalte. Obsidian kann eingebettete Bilder laden und aktive Erweiterungen ausführen. In der Entwicklungskopie wurden Bases, Breadcrumbs-Bäume, Mermaid und Argdown gerendert. Dataview war deaktiviert und ist ungeprüft. Markdown und Bases erzeugen keine semantischen Kanten.

### Tags und Rückverweise

Wähle **Rückverweise**, um automatisch erzeugte Begleitdokument-Verweise oder bereits in anderen Beziehungsgruppen angezeigte Treffer auszublenden. Eigene Textlinks aus einem Begleitdokument bleiben erhalten. Wähle **Tags → Im Graphen anzeigen** für die Tag-Zeile. **Angezeigte Tags** schließt Untertags ein. Bleibt der Filter leer, siehst du alle Tags.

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
