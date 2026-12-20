# Argumentationswerkstatt in Emergence

Entwicklungsstand vom 19. Dezember 2026 auf Basis von EOME 0.3.0, Commit `0d828e3`. [Syntax auf Deutsch](../vendor/eome/docs/argument-workshop/notation.de.md) · [English syntax](../vendor/eome/docs/argument-workshop/notation.en.md) · [Patch für EOME](EOME.md)

## Bedienung und Datenmodell

Die klassische Mindmap rendert weiterhin die Listeneinträge einschließlich der sichtbaren Eigenschaften. Der Markdown-Editor zeigt den vollständigen Quelltext. Die Werkstatt stellt dessen Beziehungen, Bewertungen und Vorkommen grafisch dar. Die frühere Versuchssyntax wird weder interpretiert noch migriert. Argdown bleibt ein separater Austauschweg.

| Bereich | Verhalten |
|---|---|
| Struktur | Die bestehende Gliederung verarbeitet Unterbäume, Aufgaben, Einrückung und mehrzeiliges Markdown. Vorschau vor einer erforderlichen Formatumstellung. Ein Verschieben in der Gliederung lässt den Graphen bestehen. |
| Karten | Sechs inhaltliche Grundtypen, freie Unterbezeichnungen mit Vorschlägen, zusätzliche Merkmale, Quellen, Notizen, Kategorien, Prüfpunkte, Kommentare, Schlüsse und Essaykarten. Eine globale Rollenangabe entfällt. |
| Verbindungen | Beliebig viele eigene Beziehungen pro Karte, gemeinsame Beteiligte, untypisierte Linien, Richtung, Stil, Stärke, Beschriftung, Erläuterung, Prozess, Gegenbezüge und Metabeziehungen. Über den Verbindungsgriff gezielt verbinden. Beim Ablegen auf der unteren Kartenhälfte wird die Karte als Kind verbunden. Aus der Gliederung aktiviert Alt diese Zuordnung. |
| Verbindungsknoten | Eigenes Listenelement für gemeinsame Gründe. Als Unterkarte ablegen, Linien an den Punkt ziehen und per Doppelklick beschriften. Linien einzeln über die vorhandenen Bausteine bearbeiten. Fehlende Endpunkte ergeben einen Prüfhinweis. Eine einzelne Kritik darf sich auf den gesamten Knoten beziehen. |
| Rekonstruktion | Prämissen, Konklusionen und Schlussfolgen, Komplexe, Rahmen mit lokalen Mitgliedschaften, Entwicklungsprozesse, Quellen und Belege. Ein Typwechsel mit unvereinbarer Bewertung oder Schlusszuordnung wird abgewiesen. |
| Schreiben und Prüfung | Essay mit Beziehungshinweisen, Einleitung und Schluss, Akzeptanz, Schlussstärke, Zuverlässigkeit, Kommentarstatus und ausblendbare Prüfhinweise. Die Gültigkeit eines Arguments nach einer Textänderung bleibt fachlich zu prüfen. |
| Ansichten | Suche, Auswahl, Gliederung, festes Layout, Zoom, Einbettungen, Export und Begleitdokument. Beide Werkstattseiten starten im Begleitdokument geschlossen. Die kleine Ziehkarte bleibt am oberen Rand. Die linke Seite ersetzt die Kontextmenüs. |

### Verarbeitung

Im gemeinsamen Modul `vendor/eome/src/experimental/argument-workshop` liest `codec.ts` den EOME-Baum. `outline-syntax.ts` trennt den Anfangsblock vom unveränderten Inhalt. `notation.ts` enthält die Wörterbücher. `serialize-card.ts` schreibt geänderte Karten. Mehrzeiliger Text in Eigenschaften erhält eine explizite Zeilenzahl. Die bestehende Option `excerpt-outline-mindmap` im Dokumentkopf verwaltet Ansichtsparameter.

Eine `Card` verbindet den Gliederungseintrag mit Markdown und `Properties`. Eine Definition gehört zu genau einer Entität. Weitere Vorkommen teilen diese Definition und haben eigene Platzierungsdaten. Beziehungen sind Objekte der definierenden Karte. Ein Punkt kann gewöhnliche Verbindungen tragen. Die explizite gemeinsame Beziehung aus der Markdown-Schreibweise liegt direkt in der Definition. Die gezeichneten Teilstrecken sind abgeleitet. `checks.ts` und die Projektion berechnen Hinweise aus dem aktuellen Zustand.

`session-identities.ts` adressiert gewöhnliche Gedanken für die Dauer der Bearbeitung im Speicher. Beim Abschluss entfallen unnötige temporäre Kennungen. Schon vorhandene dauerhafte Kennungen bleiben bestehen. `managed-links.ts` bildet temporäre Zuordnungen für Karten und Beziehungen. Nur erkannte Verweisfelder im Eigenschaftenbereich werden abgeglichen. Der Linktitel einer Metabeziehung bestimmt die Beziehungs-ID und damit die aktuelle Besitzerkarte. Die Texte werden ohne rekursives Verfolgen der Ziele ermittelt. Es gibt keinen gespeicherten Graphindex.

Werkstattoperationen berechnen die neue Fassung einschließlich Verweisen vor dem Schreiben. Der Controller vergleicht den erwarteten Ausgangsstand mit der Datei. Rückgängig und Wiederholen verwenden zusammengehörige Fassungen. Im klassischen Editor erfolgt der Abgleich beim Speichern. Bei direkter Markdown-Bearbeitung einer gekennzeichneten Notiz wird nach der Cache-Meldung 450 ms gewartet und die gespeicherte Fassung geprüft. Bei abweichendem Editorinhalt oder ungültiger Syntax entfällt die automatische Änderung. Das Begleitdokument gleicht Verweise abschnittsweise beim Speichern ab. Bestehende Begleitkennungen werden separat erhalten.

**Grenzen der Bearbeitung.** Beim Teilen am ersten Absatz behält die erste Karte ihre Definition. Bei Codezäunen ist diese Aktion vorsorglich deaktiviert. Zum Zusammenführen eignet sich nur eine direkt folgende einfache Geschwisterkarte ohne Adresse, Unterkarten, Aufgabenstatus oder Rahmenzuordnung. Eine unabhängige Kopie in der Zwischenablage vergibt neue Kennungen innerhalb der Auswahl und lässt Verbindungen nach außen weg.  Beim Löschen einer Definition kann ein anderes Vorkommen nachrücken. Eine verlegte gemeinsame Beziehung behält ihre eigene ID.

Der Argdown-Austausch umfasst unter anderem Beziehungslisten, Bäume, Rekonstruktionen und Teildebatten. Die Prüfung des Austauschmodells kann ungültige Konstruktionen zurückweisen. Der Export weist Verluste aus, etwa bei Verbindungsknoten, Metabeziehungen, zusätzlichen Vorkommen, Beschriftungen, Layout und Bewertungen. Ein Austausch über Argdown eignet sich nicht als vollständige Sicherung der Werkstatt.

## Reproduzierbare Prüfungen

In einer lokalen Kopie mit installierten npm-Abhängigkeiten und Node 22.16.0 ausgeführt. Die Testkopie vermeidet unvollständig lokal verfügbare iCloud-Abhängigkeiten. Für den Vergleich wird ein unveränderter EOME-Checkout mit installierten Abhängigkeiten auf dem oben genannten Stand benötigt. Für die Texttests muss Pandoc erreichbar sein.

```sh
npm run build
npm run lint
npm run mobile:check
npm test
node --expose-gc scripts/eome-benchmark.mjs /pfad/zu/EOME
```

- Produktionsbuild, beide TypeScript-Prüfungen, ESLint, CSS-Prüfung und das Laden der mobilen Einstiegspunkte bestanden. 1.516 Tests bestanden, sechs übersprungen.
- Die neuen Tests in `vendor/eome/tests` prüfen unter anderem beide Sprachen, freie Unterbezeichnungen, fehlerhafte Felder, Zyklen, Verlagerung der Definition, Löschung, Kopien, Markdown, Austausch und konkurrierende Schreibvorgänge. Eine deterministische Folge mit Startwert 412 kombiniert 180 Schritte und prüft nach Änderungen auch Rückgängig und Wiederholen.
- Der unveränderte EOME-Stand besteht 496 Tests. Der [Patch](EOME.md) lässt sich in einem frischen Checkout anwenden und bauen. Die übernommenen Tests des Ausgangsprojekts sind noch nicht vollständig an die neue Grammatik und Oberfläche angepasst. Beim vorigen Abgleich vor der Vereinfachung der Bausteine bestanden alle 44 neu hinzugefügten Tests. Im Gesamtlauf bestanden 333 Tests, 192 schlugen fehl. 24 von 59 Testdateien meldeten Fehler, darunter zwei bereits beim Laden (workshop-basics und workshop-folders). Die bisherigen Tests verwenden unter anderem die entfernte Kartensyntax, erwartete Textkennungen und frühere Bedienelemente. Auch Tests zu Auswahl, Verschieben, Kommentaren und Schreiben schlagen fehl. Ob darüber hinaus funktionale Regressionen vorliegen, lässt sich erst nach der Umstellung dieser Testfälle sicher beurteilen. Das eigenständige Plugin ist damit noch nicht zur Veröffentlichung empfohlen.
- Für echte Obsidian-Tests aus dem Entwicklungsplugin heraus mit aktivierter CLI ausführen. Die Skripte legen Testdateien an und bereinigen diese. Der Ansichtstest lädt das Plugin neu, schaltet ein eventuell aktives eigenständiges EOME vorübergehend ab und stellt den Ausgangszustand wieder her. Laufende eigenständige EOME-Ansichten vorher schließen.

```sh
OBSIDIAN_VAULT=Testvault node scripts/eome-anchor-check.mjs
OBSIDIAN_VAULT=Testvault node scripts/eome-native-check.mjs
```

### Tatsächliche Navigation

Der native Cache registrierte einen Anker am Ende eines einzeiligen Listenpunktes. Bei der ersten Eigenschaft mit unmittelbar folgendem Text fehlten die getesteten Anker für die Hauptkarte, Unterkarte und den Verbindungsknoten. Der Versuch mit einem eigenen Anker nach einer internen Liste adressierte das letzte Listenelement. Daher verwendet die Werkstatt das Ausweichfeld `ID` und ergänzt die Navigation über `openLinkText`. Im selben Tab wurden der Sprung zum verschachtelten Knoten sowie die richtige Quelltextzeile nach dem Verschieben geprüft. Die klassische Ansicht behielt den Linktitel `r-one` am gerenderten Link. Die semantische Auswahl der Beziehung erfolgt in der Werkstatt. Native Links springen zur definierenden Karte.

Der Oberflächentest umfasst beide Editoransichten, Wechsel zum Quelltext, externe Umbenennung, Einbettungen, Aufzählungen, verschachtelte Karten und beide Speicherarten des Begleitdokuments. Geprüft wurden dort unter anderem Auswahlwechsel, Kommentare, Essay, Knotenanlage, Undo, Speicherung, Nachbarabschnitt und Panelgrößen. Eine mobile Geräteprüfung, die Navigation in neuen Tabs und sämtliche Kombinationen aus externen Editoren, mehreren Fenstern und Begleitabschnitten bleiben offen. Es gibt keine automatische Aliasänderung über Datei- oder Abschnittsgrenzen.

### Markdown und Laufzeit

Bei Umbenennung eines Knotens und Sprachwechsel blieben die extrahierten wissenschaftlichen Kartentexte und ihre Pandoc-Syntaxbäume mit beiden Readern gleich. Beide ergaben zwei Listenebenen und eine Fußnote. Der Markdown-Reader erkannte zusätzlich die Zitation. Im vollständigen Dokument blieben acht Links und der Beziehungstitel erhalten. Der Markdown-Reader kodierte das Caret als `%5E`, der CommonMark-Reader erhielt `^`. Diese Kontrolle beweist keine identische visuelle Darstellung in jedem Markdown-Programm. EOME unterscheidet im [Beispiel](../vendor/eome/docs/argument-workshop/denklandschaft.md) sechs Karten einschließlich eines Verbindungsknotens von den internen Listen und drei Beziehungen.

Median in Millisekunden nach zwei Aufwärmdurchläufen, elf Messungen pro Schritt, fünf für Layout. Jede zehnte Karte enthält 60 längere Textbausteine, nahezu jede Karte eine Verbindung und jede fünfte davon eine Metabeziehung. Messwerte sind einzelne Vergleichsläufe. Die Zeiten überlappen sich und werden nicht addiert.

| Messung | EOME 100 | Neu 100 | EOME 500 | Neu 500 |
|---|---:|---:|---:|---:|
| Eigenschaften lesen | 0,16 | 0,47 | 0,42 | 1,18 |
| Dokument lesen | 0,34 | 0,73 | 1,02 | 2,19 |
| Zustand mit Graph | 0,86 | 1,20 | 2,95 | 4,79 |
| Text ändern | 0,58 | 1,71 | 2,12 | 7,06 |
| Karten schreiben | 0,15 | 0,31 | 0,75 | 1,19 |
| Verweise abgleichen | – | 0,48 | – | 2,11 |
| Layout | 32,76 | 34,09 | 672,89 | 746,67 |
| Zusätzlicher Heap für Zustand, KiB | 515 | 364 | 769 | 1.150 |

Die Heap-Differenz nach Garbage Collection ist eine Näherung. In Obsidian brauchte ein synchroner Neuaufbau mit Layout für 50 Karten in zwei Testläufen im Median 33,0 und 39,7 ms. Asynchrones Nachladen ist darin nicht enthalten. Bei 500 Karten dominiert das Layout. Vor einer Optimierung sollte man das Verhalten mit großen echten Dokumenten messen.

### Verschieben und Kommentieren

Der Obsidian-Test verschiebt eine bereits verbundene Karte dreimal mit Mauszeigerereignissen. Er prüft den Wechsel von Kritik zu Spannung, die gestrichelte Linie, Löschen, Rückgängig und Entfernen über **Ohne Linie**. Die unsichtbare Verbindung wird per Trefferprüfung in Obsidian ausgewählt, als **Neutrale Linie** wiederhergestellt und anschließend bearbeitet. Der Test prüft auch das Ziehen direkt aus den Bausteinen, das Erstellen über den unteren Kartengriff mit und ohne Linie und die freie Gruppierung über **Komplex bilden**. Die Gliederung ordnet die Karten auch nach dem Löschen weiter an. Nur gespeicherte Beziehungen erscheinen als Linien. Bei einer bestehenden Verbindung zum neuen Ziel bleibt der bisherige Bezug als Querverbindung erhalten.

In beiden Speicherarten des Begleitdokuments prüft der Test, dass ein Klick auf **Kommentar hinzufügen** eine graue Notiz mit Fokus erzeugt. Nach Verlassen des leeren Feldes und erneutem Öffnen erhält dieselbe Notiz ihren Text.

Die native Prüfung misst Schriftfamilie, Größe, Gewicht, Stil und Zeichenabstand der automatischen und manuellen Beschriftungen sowie des Knotennamens. Die klassische Mindmap ändert eine Zielkarte und ihre Linktexte gemeinsam. Beide Begleitkennungen bleiben dabei erhalten. In beiden Speicherarten wird eine erste Begleitnotiz aus der Gliederung und eine weitere in der Werkstatt angelegt. Beim Navigieren entstehen keine Kapiteldateien.

### Ring und Textdarstellung

Der Ring hat einen Außenradius von 16 Layoutpixeln. `ring-routing.ts` berechnet die Anschlüsse aus der jeweiligen Richtung zum Kartenmittelpunkt oder zum nächsten Wegpunkt. Eng benachbarte Linien erhalten getrennte Winkel. Aus den aktiven Winkeln erzeugt `ring-contour.ts` die Außenlinie aus Kreisbögen und zwei kubischen Bézierkurven pro Kerbe. Der Innenkreis bleibt unverändert. Zwischen der bemalten Kerbe und der Spitze liegt ein Layoutpixel. Der Schaft endet innerhalb der Pfeilspitze. Beim Ziehen werden Kerben und Anschlüsse im selben Frame neu gezeichnet. Der Name steht mittig unter dem Ring und weicht bei Platzmangel nach oben aus. Die Linienbeschriftung liegt auf dem Verlauf der Linie und spart den Hintergrund aus. Bei dichter Belegung bleiben Kollisionen möglich. Es gibt keine zusätzlichen Einstellungen oder gespeicherten Portlisten. Karten und Knoten folgen dem Gliederungslayout. Ein Ablegen eines bestehenden Knotens auf leerer Fläche ändert weder Position noch Dokument. Die Beschriftung steht in der Definition und optionale Notizen im Kartentext.

Die Geometrietests prüfen zwölf Winkel, parallele Kontakte, Pfeilspitzen und Textabstand. In Obsidian wurden acht Richtungen, das Andocken während eines simulierten Ziehvorgangs und das Bearbeiten des Namens geprüft. Der Test für Absätze vergleicht die sichtbaren Zeilenpositionen in der Werkstatt und in der klassischen Mindmap. Er speichert außerdem in beiden Begleitvarianten Text mit einfachem Umbruch und Absatz und vergleicht das Ergebnis nach erneutem Öffnen. Im Essay werden leere Ziele mit Typ und laufender Position im Dokument bezeichnet.

### Screenshots aus Obsidian

[Ring mit acht Verbindungen](eome-images/ring.png) · [Detail der Kerben](eome-images/notches.png)

[Gemeinsamer Grund in der Werkstatt](eome-images/junction.png) · [Klassische Mindmap](eome-images/classic.png) · [Schmales Begleitdokument](eome-images/narrow.png) · [Bausteine](eome-images/palette.png)

![Bausteine nach Auswahl einer Linie](eome-images/junction-tools.png)

![Essay und Beziehungshinweis](eome-images/essay.png)

### Referenzen

[Obsidian-Links](https://help.obsidian.md/links) · [Obsidian-Eigenschaften](https://help.obsidian.md/properties) · [CommonMark 0.31.2](https://spec.commonmark.org/0.31.2/) · [YAML 1.2.2](https://yaml.org/spec/1.2.2/) · [Pandoc](https://pandoc.org/MANUAL.html)
