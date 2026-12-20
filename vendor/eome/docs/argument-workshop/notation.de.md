# Die Argumentationswerkstatt in Markdown

[English](notation.en.md) · [Vollständiges Beispiel mit Unterkarten und Fußnote](denklandschaft.md)

```markdown
---
eome-view: workshop
eome-outline-format: 2
eome-notation: de
---
- Ein freier Gedanke
- Kartentyp: Aussage/Arbeitsthese
  ID: a
  Freiheit braucht Alternativen.
- Kartentyp: Beispiel
  ID: b
  Verbindung r1: [Freiheit braucht Alternativen.](#^a)
  Beziehungstyp: Stützung/Veranschaulicht
  Linienbeschriftung: Fall aus dem Alltag
  Ich kann zwischen zwei Wegen wählen.
- Kartentyp: Frage
  Verbindung r2: [Fall aus dem Alltag](#^b "r1")
  Beziehungstyp: Kritik
  Sind beide Wege tatsächlich zugänglich?
```

## Gliederung und Text

Die klassische Mindmap und die Werkstatt bearbeiten dieselbe Liste. `eome-view: workshop` wählt die Werkstatt und impliziert bei fehlender Formatangabe das mehrzeilige Gliederungsformat 2. Beim Öffnen erhalten einfache Gedanken keine technischen Felder. Ein Tab pro Ebene vor dem Listenzeichen erzeugt Unterkarten. Nach denselben Tabs markieren zwei Leerzeichen eine Fortsetzungszeile der Karte, auch für eine leere Zeile, einen weiteren Absatz, eine interne Liste oder einen Codeblock. `- [x] ` und `- [ ] ` gehören zum Prüfstatus der Definition. Die Gliederung bestimmt keine Begründungsrichtung.

Nur `Kartentyp: `, `ID: ` oder `Wiederverwendung: ` am Kartenanfang eröffnen Eigenschaften. `ID` allein impliziert eine Aussage. Schlüssel sind exakt geschrieben, gefolgt von Doppelpunkt und Leerzeichen. Das sind lokale Textzeilen. Nur der Dokumentkopf verwendet YAML. Anführungszeichen, `#` und Doppelpunkte im Freitext behalten ihre Bedeutung als Text.

Die erste andere Zeile gehört bereits zum Inhalt. Das gilt auch für Leerzeilen. Ein unbekannter schlüsselähnlicher Eintrag beendet den Block mit einem Hinweis. Im weiteren Inhalt beginnt er nie erneut. Ein reservierter Anfang lässt sich als `Kartentyp\: Aussage` oder `Ziel\: wörtlich` schreiben. Für einen echten Backslash vor diesem Doppelpunkt einen weiteren ergänzen. Beim Bearbeiten im Karteneditor geschieht das automatisch. Ungültige bekannte Werte und doppelte Einzelfelder stoppen die Verarbeitung.

Für mehrzeiligen Freitext zählt `|N` genau N Folgezeilen mit je zwei **zusätzlichen** Leerzeichen. Das gilt für Bezeichnung, Zitat, Kontext, Zusammenfassung, Merkmal, Quellenart, Kommentar, Linienbeschriftung und Erläuterung. Der Schreiber schützt damit auch führende oder nachgestellte Leerzeichen und wörtliche Werte wie `|2`.

```markdown
- Kartentyp: Quelle
  Quellenart: Publikation
  Zitat: |2
    Erste Zeile
    Zweite Zeile
  Zu vergleichen mit [@autor, S. 12].
```

## Identität und Bearbeitung

Eine Definition enthält den gemeinsamen Inhalt. `Wiederverwendung: [Titel](#^a)` mit eigener Zeile `Vorkommen: p2` zeigt dieselbe Definition an anderer Stelle. Das Vorkommen hat einen eigenen optionalen Entwurfsstatus. Die Werkstatt ordnet alle Karten und Verbindungsknoten nach der Gliederung an. Gespeicherte Koordinaten und Versätze bleiben beim Öffnen erhalten und haben keinen Einfluss auf das Layout. Beim Original ist seine Kennung standardmäßig die ID der Definition. Eine Kennung beginnt mit einem lateinischen ASCII-Buchstaben, danach sind ASCII-Buchstaben, Ziffern und Bindestriche erlaubt. Großschreibung zählt. Definitionen, weitere Vorkommen, Beziehungen und benannte Kommentare brauchen eindeutige Kennungen im Dokument. Automatische IDs bestehen aus `e-` und 24 zufälligen Hexadezimalstellen. Sie hängen weder vom Typ noch vom Text ab. Einmal gespeicherte IDs bleiben beim Verschieben und beim Entfernen von Beziehungen erhalten. Beim Schreiben von Hand eine ID vor der ersten Referenz vergeben und anschließend beibehalten.

Der erste Schrägstrich trennt Grundtyp und frei wählbare einzeilige Unterbezeichnung ohne äußere Leerzeichen. Weitere Schrägstriche sind erlaubt. Das gilt auch für Beziehungstypen. Vorschläge wie „Einwand“ haben keine festgelegte Wirkung. Die Funktion ergibt sich aus der jeweiligen Verbindung. `Merkmal` ergänzt beliebig viele Klassifikationen. Die Notation ist unabhängig von der Oberfläche. `eome-notation: de` oder `en` hat Vorrang vor `eome-language` und der Voreinstellung. Über **Exportieren → Dokumentnotation** lassen sich Schlüssel und kontrollierte Werte gemeinsam umstellen. Unterbezeichnungen, Beschriftungen und wissenschaftlicher Text bleiben in ihrer Sprache.

### Beziehungen und Verbindungsknoten

Beim Ziehen auf die untere Hälfte einer Karte wird diese zur Elternkarte. Eine bestehende Elternverbindung übernimmt das neue Ziel und behält ihren Typ, bis du einen anderen wählst. Ist das neue Ziel bereits verbunden, bleiben beide Bezüge erhalten. **Neutrale Linie** zeigt eine Verbindung ohne Beziehungstyp. **Ohne Linie** oder die Entf-Taste entfernt die gewählte Verbindung. Die Gliederung bleibt bestehen. Zwischen Elternkarte und Unterkarte erscheint beim Überfahren oder Tastaturfokus eine gestrichelte Hilfslinie. Wähle sie per Klick oder Eingabetaste aus und gib ihr unter **Beziehung** einen Typ. Nach dem Entfernen einer reinen Querverbindung bleibt kein solcher Pfad.

Ziehe die Musterkarte oder direkt einen Kartentyp, eine Beziehung, eine Richtung, eine Linienart oder eine Linienstärke aus **Bausteine**. Der gezogene Baustein bestimmt diese eine Eigenschaft, alle übrigen stammen aus der aktuellen Musterkarte. Ziehe den unteren Griff einer Karte ins Leere, um eine Unterkarte mit den aktuellen Einstellungen anzulegen. Ziehe ihn auf eine vorhandene Karte, um beide zu verbinden.

Markiere mehrere Karten und wähle **Komplex bilden**, um sie frei zu gruppieren. Ein Doppelklick auf den Gruppennamen ändert die Bezeichnung.

Jede Zeile `Verbindung r1: [Titel](#^a)` beginnt eine Beziehung der aktuellen Karte. Weitere Blöcke können auf dasselbe Ziel zeigen. `Ausgehend von` ergänzt weitere Beteiligte. `Keine` oder ein fehlender Typ erzeugt eine untypisierte Verbindung. Standardmäßig zeigen Pfeile zum Ziel, bei `Keine` und `Spannung` entfällt der Pfeil. Die Linienbeschriftung lässt sich unabhängig bearbeiten. Eine Metabeziehung trägt im Linktitel die maßgebliche Beziehungs-ID. Die Adresse davor zeigt auf die Karte mit der Definition. Bei einem Wechsel dieser Karte folgt die Adresse der ID. Mehrere Ziele trennt `, `. Ein optionaler `Bezug` verweist zurück und erzeugt keine weitere Beziehung.

```markdown
- Kartentyp: Verbindungsknoten
  ID: j1
  Bezeichnung: Gemeinsamer Grund
  Ausgehend von: [Wille](#^w), [Handlung](#^h)
  Ziel: [Freiheit](#^f)
  Beziehungstyp: Stützung/Ermöglicht
  Schlussstärke: Stark
```

Die drei Zielkarten müssen für dieses Beispiel existieren. Unter **Bausteine → Karte → Verbindungsknoten** wählen und den Punkt wie eine Karte auf eine andere Karte ziehen. Als Kind erhält er bei gewählter Beziehung eine gewöhnliche Verbindung. Ziehe den Verbindungsgriff einer weiteren Karte auf den Punkt. Per Doppelklick auf den Punkt oder seinen Namen kannst du ihn beschriften. Ein Klick auf eine Linie markiert ihre Eigenschaften unter **Beziehung**. Doppelklick auf die Linie bearbeitet ihren Text. Die oben gezeigte Schreibweise mit gemeinsamen Beteiligten und einem Ziel lässt sich direkt in Markdown verwenden. Neu gezogene Linien sind einzeln änderbare Verbindungen. Der Knoten kann vorerst unvollständig bleiben. Er hat einen eigenen Gliederungspunkt, bleibt bei wechselnden Beteiligten identisch und erscheint im Essay nur über die Beziehungen. Kritik kann ihn direkt adressieren. Die einzelnen gezeichneten Segmente brauchen keine eigenen IDs.

**Linktexte in semantischen Feldern werden automatisch gepflegt.** Beim Speichern zählt zuerst die Bezeichnung, dann der erste Absatz, die Unterbezeichnung und schließlich der Grundtyp. Über 60 Zeichen wird auf höchstens 57 Zeichen und eine Ellipse gekürzt. Für Beziehungen zählt die Linienbeschriftung vor Unterbezeichnung und Typ. Im Linktext werden Markdown-Sonderzeichen maskiert. Individuelle Aliasse in diesen Feldern werden bei der nächsten Synchronisierung ersetzt. Freie Links, Zitate und Linktitel im Kartentext bleiben unverändert. Die Aktualisierung bleibt auf eine Notiz oder einen Begleitabschnitt begrenzt. Bei manuellen Änderungen im Markdown-Editor erfolgt sie nach dem Speichern. Fehlende Ziele werden nicht anhand des Textes erraten.

`ID` ist eine EOME-Kennung. Obsidian registriert native Blockanker in mehrzeiligen Listen mit Unterlisten nicht zuverlässig am richtigen Element. Bei normalen Sprüngen im selben Tab ergänzt das Plugin daher die Navigation zu `#^id`. Native Blockziele haben Vorrang. Ohne Plugin sind solche Sprünge, Blockeinbettungen und native Rückverweise nicht garantiert.

Ein Ring zeigt die Verbindungslinien am Umfang. Das Kommentarsymbol sitzt rechts oben. Der Name wechselt bei Bedarf auf eine freie Seite. Im Essay tragen unbeschriftete, leere Ziele ihren Typ und ihre Position im Dokument.

## Weitere Eigenschaften

`Verknüpfung l1: Beleg [Quelle](#^q)` eröffnet einen formalen Verweis mit optionaler Linienbeschriftung. `Kommentar k1: Text` beginnt eine Anmerkung mit optionaler Kennung, `Erledigt` und `Urteil` gehören dazu. Kartenfelder zuerst schreiben, anschließend beliebig viele Verbindungen, Verknüpfungen und Kommentare mit ihren jeweiligen Eigenschaften. Bei einem Verbindungsknoten stehen dessen eigene Linienfelder vor diesen Blöcken.

`Schluss` verlangt Prämissen und eine Konklusion. `Argument` kann über `Schlüsse` mehrere Schritte bündeln. Die Rahmenfelder ordnen Mitglieder lokal zu. `Logik` verwendet `==`, `><`, `!` oder `|` vor einem Leerzeichen und der Zielliste. `Teilfrage` enthält ebenfalls eine Liste. `Essayteil` kennzeichnet Einleitung oder Schluss einer Essaykarte. `Prüfung auslassen` ist pro Regelkennung wiederholbar. Akzeptanz gilt für Aussagen und ihre Varianten, Zuverlässigkeit für Quellen, Schlussstärke für Schlüsse, Verbindungsknoten, Aussagen und Argumente. Position und Versatz verwenden `x, y`, der Versatz ganze Zahlen. Nur eines der beiden Felder verwenden. Die Breite ist eine positive ganze Zahl.

## Feldverzeichnis

| Schlüssel | Wert |
|---|---|
| Kartentyp | Aussage · Argument · Begriff · Beispiel · Sachverhalt · Frage · Verbindungsknoten · Schluss · Quelle · Prüfpunkt · Essay · Kategorie · Kommentar · Notiz |
| ID | ID |
| Vorkommen | ID |
| Wiederverwendung | Ein Verweis |
| Bezeichnung | Freitext |
| Entwurf | Ja · Nein |
| Position | x, y |
| Versatz | x, y |
| Breite | 1, 2, … |
| Eingeklappt | Ja · Nein |
| Zusammenfassung | Freitext |
| Zitat | Freitext |
| Kontext | Freitext |
| Quellenart | Quelle · Eigene Annahme · Behauptung · Definition · Fallstudie · Allgemeine Ansicht · Daten · Ereignis · Beispiel · Expertenurteil · Gesetz · Medien · Erfahrung · Publikation · Zitat · Statistik · Webquelle · oder Freitext |
| Merkmal | Freitext |
| Struktur | Visueller Rahmen · Komplex · Argumentationskomplex · Entwicklungskomplex |
| Mitglieder | Verweisliste |
| Prämissen im Rahmen | Verweisliste |
| Konklusion im Rahmen | Verweisliste |
| Ausgang | Verweisliste |
| Moment | Verweisliste |
| Resultat | Verweisliste |
| Prämissen | Verweisliste |
| Konklusion | Ein Verweis |
| Schlüsse | Verweisliste |
| Schlussrichtung | Stützung · Angriff · Erwiderung |
| Essayteil | Einleitung · Schluss |
| Akzeptanz | Akzeptiert · Unsicher · Abgelehnt |
| Schlussstärke | Stark · Schwach · Ohne Stärke |
| Zuverlässigkeit | Zuverlässig · Fraglich · Unzuverlässig |
| Prüfung auslassen | ID |
| Kommentar [ID] | Freitext |
| Erledigt | Ja · Nein |
| Urteil | Positiv · Überarbeiten · Problem |
| Verbindung ID | Ein Verweis |
| Verknüpfung ID | Stützung · Angriff · Schlusskritik · Beleg · Anmerkung · Bewertung · Essay zu + Verweis |
| Bezug | Verweisliste |
| Ausgehend von | Verweisliste |
| Ziel | Ein Verweis |
| Beziehungstyp | Keine · Stützung · Kritik · Bestimmung · Fundierung · Erschließung · Spannung · Entwicklung |
| Richtung | Zum Ziel · Vom Ziel · Beidseitig · Ohne Pfeil |
| Linienbeschriftung | Freitext |
| Erläuterung | Freitext |
| Linienstärke | Dünn · Mittel · Dick · Sehr dick |
| Linienstil | Gestrichelt · Gepunktet · Durchgezogen |
| Prozess | Ein Verweis |
| Logik | Operator und Verweisliste |
| Teilfrage | Verweisliste |
