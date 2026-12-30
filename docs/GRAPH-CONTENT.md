# Graph-Inhalte und native Einbettungen

Die [Bedienungsanleitung](PREFERENCES.md#graph-konfigurieren) beschreibt das Einstellungsmenü. Die folgenden Grenzen gelten für die Implementierung und ihre Tests.

## Bestand und Zuständigkeiten

| Inhaltsgruppe | Anfangsposition | Quelle und Verhalten |
| --- | --- | --- |
| Überordnung | Oben | Überbau oder Überordnung, drei Ebenen, hierarchische Begriffspfade |
| Ähnlichkeit | Links | Ähnlichkeit, eine Ebene |
| Reibung | Rechts | Reibung, eine Ebene |
| Unterordnung | Unten | Unterbau oder Unterordnung, eine Ebene |
| Beispiele | Liste | Beispiel oder Beispiele |
| Literatur | Liste | ZotLit, Zitate ohne eigene Notiz und zusätzliche zugeordnete Felder |
| Freie Verweise | Liste | Obsidian-Linkindex mit Fundstellen, einschließlich noch fehlender Ziele |
| Rückverweise | Liste | Eingehende Links mit getrennten Filtern für Begleitdokumente und sichtbare Treffer |
| Tags | Liste, anfangs ausgeblendet | Eigenschaften, Texttags, Untertags, Bearbeitung und Navigation |
| Eigene Feldgruppen | Wählbar | Mehrere Breadcrumbs-Felder, eine benannte Feldgruppe oder mehrere gewöhnliche Linkfelder |
| Bases und Markdown | Liste | Native Einbettungen ohne semantische Kanten |

`graph/service.ts` und `file-index.ts` liefern einen gemeinsamen Snapshot mit einer separaten Projektion für Linkeigenschaften, die der Breadcrumbs-Index nicht als explizite Beziehung enthält. `links.ts` erhält die Fundstellen in Text und Eigenschaften. Beim Wechsel der betrachteten Notiz wird der Vault nicht neu eingelesen. `synopsis.ts` bereitet das Modell in Zeitscheiben vor. Änderungen am Markdown- oder Bases-Text ändern die Adjazenz nicht.

`field-relations.ts` übernimmt explizite Kanten und rekonstruiert einstufige inverse oder symmetrische Verbindungen aus eindeutigen Regeln. Zusätzlich bleiben die beiden konfigurierten Hierarchieseiten invers verknüpft. Transitive Inferenzkanten zählen nicht als direkte Stufen. Die [Breadcrumbs-Regeln](https://breadcrumbs-docs.michaelpporter.com/implied-edge-builders/transitive-implied-relations/) bleiben in der zuständigen Integration. `SynopsisAssignmentIndex` löst Bearbeitungen auf die tatsächlich gespeicherten Kanten zurück. Layoutänderungen lösen keine solchen Schreibvorgänge aus.

## Kompatibilität

`graph/content.ts` liest die bisherigen IDs und Zuordnungen direkt. Es gibt keine schreibende Migration beim Öffnen. Vordefinierte Gruppen behalten ihre IDs. Eigene Gruppen verwenden stabile IDs aus `synopsis.custom`. `sources` unterscheidet Beziehungen, Linkeigenschaften, Literatur, Markdown und Bases. Die Identität der integrierten Gruppen legt deren Typ fest. Ein alter gemischter Feldsatz bleibt im Kompatibilitätsmodus vollständig nutzbar. Neue Gruppen wählen jeweils einen Typ.

Bezeichnungen, Tiefen, alte Aktivierungsflags und Positionen behalten ihre bisherigen Schlüssel. Die ursprüngliche Zuordnung über `graphStructure` bleibt lesbar. Ein altes deaktiviertes Flag ergibt Tiefe 1. Die gespeicherte höhere Zahl oder „Alle“ lässt sich reaktivieren. Sichtbarkeit und Position sind getrennt. Alte Platzierungen mit `hidden` bleiben ausgeblendet und verwenden beim Einblenden die Standardposition, da dort keine frühere Position gespeichert war.

Eine Feldgruppe wird per Label in `GraphSnapshot.groups` aufgelöst. Die Einzelfelder bleiben für den Wechsel zurück erhalten. Bei einer Umbenennung gibt es keine zuverlässige Identität über den Namen hinaus. Fehlende Namen werden nicht automatisch ersetzt. Beim Öffnen, bei Integrationsereignissen und bei einer sichtbaren Referenz alle drei Sekunden prüft Emergence die kleinen API-Beschreibungen. Unveränderte Beschreibungen lösen keine Neuberechnung aus. Fehlt Breadcrumbs, bleiben Obsidian-Verweise und geeignete Linkeigenschaften nutzbar.

Die [gemeinsame Traversierung](https://breadcrumbs-docs.michaelpporter.com/views/codeblocks/#merge-fields) bleibt Standard. Getrennte Traversierung berechnet Distanzen und besuchte Knoten für jedes Feld eigenständig. Zusätzliche inverse Verbindungen, für die keine eindeutige Feldzuordnung existiert, behalten eigene Pfade. Alternative gleich kurze Pfade, Zyklenschutz, iterative Suche und Paginierung bleiben erhalten. Bei getrennter Traversierung kann ein Ziel auf mehreren Feldpfaden stehen. Der Zähler nennt die unterschiedlichen direkten Ziele.

## Native APIs und Kontext

`graph/bases.ts` registriert `emergence-links` über [Plugin.registerBasesView](https://docs.obsidian.md/plugins/guides/bases-view). Obsidian erzeugt den Controller und übergibt ihn dem Konstruktor von `BasesView`. Die [öffentliche Typdefinition](https://github.com/obsidianmd/obsidian-api/blob/master/obsidian.d.ts) bietet keinen allgemeinen Aufruf zum eigenständigen Ausführen eines `QueryController`. Die kompakte Anzeige verwendet `BasesQueryResult.groupedData`, die Gruppenschlüssel und `BasesEntry.file`. Sie benötigt keine selbst berechneten Formeln oder Änderungen über `BasesViewConfig.set`. Sie zeigt die vom Host gelieferten Dateilinks in Seiten von 100 Treffern. Es werden keine beliebigen Tabellenspalten oder Summen nachgezeichnet.

Eine native Dateiansicht verwendet [Obsidians Einbettung](https://obsidian.md/help/bases/create-base) mit optionalem Ansichtsnamen. Für die kompakte Ansicht wird die ausgewählte Definition im Speicher in einen temporären Base-Codeblock übernommen. Nur der Ansichtstyp wechselt. Bei Inline-Syntax erhält Obsidian ebenfalls einen Codeblock. Verwendet werden YAML-Definitionen mit mindestens einer benannten Ansicht und einem Typ. Die Auswahl der Ansichten liest ausschließlich die gewählte Definition. Die Einstellungsseite führt keine Abfrage aus. Für umbenannte oder verschobene Dateien muss der gespeicherte Pfad neu gewählt werden.

`ui/graph-embed.ts` besitzt eine eigene Component je Einbettung. Beim Wechsel werden der alte Renderbaum und seine Dateiereignisse abgemeldet. Eine Revision schützt vor verspäteten Leseergebnissen. In der Vorschau fehlt die App-Bindung absichtlich. Der Renderer erzeugt dort Platzhalter.

Der Prototyp verglich `file.path == this.file.path` mit verschiedenen tatsächlichen Dateien, einer unveränderten aktiven Schreibnotiz und zwei parallelen Renderern. In direkt eingebetteten Bases und Inline-Blöcken entsprach `this` der Graph-Notiz, auch in der Seitenleiste. Innerhalb einer eingebetteten Markdown-Notiz entsprach es der eingebetteten Datei. Dies wurde anhand der zurückgegebenen Dateien geprüft. Es gibt keinen Umschalter für weitere, ungeprüfte Kontexte. Ohne vorhandene Fokusdatei wird keine Abfrage gestartet.

## Prüfstand

- `npm test` deckt die Zuordnungen, beide Traversierungsarten, alternative Pfade, inverse Kanten, Gruppendefinitionen ohne Wechsel des Graphobjekts, alte gemischte Einstellungen, fehlende Integrationen und unveränderte Quellen ab.
- `npm run test:settings-ui -- --graph-only` verwendet einen eigenen Entwurf und einen Speicherersatz. Geprüft wurden Speichern, Verwerfen, Reset, Anordnung, Tastaturbedienung, Sichtbarkeit und Platzhalter. Die Seite wurde bei schmaler und breiter Darstellung visuell kontrolliert.
- `npm run test:synopsis -- --layout-only` und `npm run test:context -- --layout-only` benutzen denselben Layouttest mit zwei Themes, drei Breiten und zwei Schriftgrößen. Für den normalen Aufruf muss die Graph-Ansicht geöffnet sein.
- `npm run test:graph-content` benötigt eine geöffnete Graph-Ansicht und aktivierte Bases. Nur im Test-Vault ausführen. Der Test erzeugt temporäre Notizen und eine Base mit zufälligen Namen und entfernt unveränderte Testdateien anschließend. Er prüft Abfragekontext, Gruppierung, Aktualisierung durch neue Dateien und geänderte Definitionen, Navigation, parallele Ansichten, Markdown, Überschriften, Block-IDs, fehlende Ansichten und Aufräumen.
- Im separaten Prototyp wurden Breadcrumbs-Baum, Mermaid und Argdown gerendert. Dataview war deaktiviert. Die echte ZotLit-Bibliothek war nicht verfügbar. Für Literatur wurden synthetische Kanten und die vorhandenen Regressionstests verwendet.
- Die älteren Gesamtprüfungen für UX und ZotLit setzen eine gemeinsame Workspace-Ansicht voraus, die in dieser Sitzung nicht vorlag. Die Workspace-Prüfung wurde durch den Schutz eines offenen Entwurfs gestoppt. Der mobile Bundle-Test prüft das Laden, keine Bedienung auf einem physischen Gerät.
