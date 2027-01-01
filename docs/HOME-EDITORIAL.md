# Emergence Home · Editorial

## Nachprüfung von Home und Gliederung am 1. Januar 2027

Unter **Einstellungen → Emergence → Home** sind die acht Unterseiten in **Notizen und Darstellung** und **OpenTodo und Kalender** aufgeteilt. Die beiden Schalter darüber wirken sofort. Jede Unterseite verwaltet einen eigenen Entwurf. Die Einstellungen der Gliederung liegen unter **Begleitdokument → Gliederung**.

| Bereich | Ergebnis der Nachprüfung |
|---|---|
| Einstellungen | Alle acht Seiten in Obsidian geöffnet. Unter Typomagical blieben Read und das aufgeklappte Bereichsformular bei 596, 390 und 300 Pixeln ohne horizontalen Überlauf. Seitenwechsel und Verwerfen mit einem ungespeicherten Entwurf getestet. Speicherfehler und Doppelklick mit einer Kopie im Arbeitsspeicher geprüft. |
| Fortschritt und Gliederung | Getrennte Tests für Notizen mit und ohne Ziel, entfernte Ziele, veraltete Metadaten und Standardziele neuer Begleitdokumente. Verschachtelte Callouts in Obsidian mit einem Testtext ein- und ausgeblendet. Die Darstellung ändert die gespeicherten Abschnitte nicht. |
| Freie Notiz | In der Entwicklungskopie eine leere Datei über die Schaltfläche angelegt, Einbindung in den nativen Editor und gespeicherte Zuordnung geprüft. Danach die ursprüngliche Zuordnung wiederhergestellt und nur die leere Testdatei in den Papierkorb gelegt. |
| Aufgaben, Kalender und Read | Beide eingerichteten Verbindungen lesend geprüft. Listen- und Ordnerwechsel mit Kopien im Arbeitsspeicher getestet. Beim erneuten Abruf unveränderter Daten blieben die Elemente für Aufgabe, Artikel und Editor erhalten. Änderungen des Lesestatus ausschließlich mit simulierten Antworten getestet. |

Produktionsbuild, Typprüfung, ESLint, CSS-Prüfung und mobiler Ladetest bestanden. Der vollständige Testlauf meldete 1.669 bestandene Tests. Die sechs optionalen Ollama-Tests blieben ausgeschaltet. Diese Nachprüfung umfasste keine physischen Mobilgeräte, keinen erneuten Kaltstart und keinen erneuten Durchlauf der übrigen Themes. Die folgenden Abschnitte dokumentieren den vorherigen Gestaltungstest.

## Audit vor dem Eingriff · 31.12.2026

Ausgangsbuild mit Node 22.16 und npm run build erfolgreich. Obsidian 1.16.2, Entwicklungs-Vault, Typomagical 3.2.5 aktiv, Frontlight E Ink Reader 0.4.0 installiert. Style Settings aktiv, ein Snippet aktiv. Fenster 1920 × 1080, Home innen 982 × 1001 CSS-Pixel. Keine Änderung der Theme-Konfiguration. Die Messreihe in Chromium trennt die installierten Theme-Dateien von persönlichen Anpassungen. Sie verwendet eine aus den Plugin-Renderern erzeugte Momentaufnahme mit synthetischen Testdaten, einem dateilosen nativen Editor, Obsidian-Basis-CSS und 986 × 1041 Viewport (986 × 1001 Panel). Default und Typomagical hell/dunkel, Frontlight neutral/weiß/warm jeweils hell/dunkel sowie gleiche Flächen und Akzente. Die Live-Messung enthält nur berechnete Stile und Maße.

| Rolle | Wirksame Ausgangsregel in styles.css und Befund unter Typomagical |
| --- | --- |
| Root | .em-home.view-content ab Z. 5075, Flex mit Größencontainment und Padding direkt am Messcontainer, 13/16,9 px. Untere Zeile wächst in leeren Raum. |
| Notiz, Aufgabe, letzte Notiz | .em-home button:not(.markdown-source-view *) übernimmt die UI-Schrift, 13/16,9 px, Höhe 30 px. Unterschiedliche horizontale Abstände über .em-home-row und .em-home-item. |
| Titel und Metadaten | .em-home :is(h3,strong) und .em-home-muted, 15/19,5 und 12/15,6 px. Uhr hängt von h2 ab. |
| Template und Graph | .em-home-actions button, 30 px, secondary als Fläche, keine tragende Kontur. |
| Zeitplan | .em-home-track .em-home-event, nur Startkante und sekundäre Fläche. Mindestbreite und gerundete Stundenzahl verfälschen kurze Intervalle und Beschriftung. |
| Read | .em-home-article übernimmt die Editorgröße 16/24 px. Größe über Flex und intrinsisches Minimum der Spalte. |
| Freie Notiz | .em-home-editor, 160 px mit 8 px Innenabstand und primary-alt. Eigene Regeln bis in .cm-line, .cm-sizer und .cm-scroller (144 px). Zusätzlich setzt .em-inline-markdown-source Höhe auto. Native Schrift kommt aus Obsidian .markdown-source-view. |

Renderer in src/home/view.ts, widgets.ts, controls.ts, progress.ts, reader.ts und scratch.ts. Gemeinsame Helfer in src/ui/helpers.ts und src/mermaid/markdown-editor.ts. Das bestehende Home-Endstück von styles.css wird ersetzt. Die Settings-, Probe- und übrigen Plugin-Stile bleiben getrennt. Der direkte Auftrag entfernt abweichend von der Beispielnavigation die oberen drei Links und alle dezentralen Zahnräder.

## Änderungen

- Eine Kopfzeile verbindet Datum, Uhr, Statusgruppen, Kalender, Aktualisieren und Home-Einstellungen. Die beiden Spaltenüberschriften behalten ihre Zugänge zur Original-App. Titel nutzen weiterhin die direkten Aufgaben- und Artikelrouten. Ein Browser-Tab richtet sich nach der Linkbehandlung in Obsidian.
- Der Home-Container misst die ganze Blattbreite. Eine innere Seite scrollt bei Bedarf. Die aktive Spaltenzahl wechselt bei 500, 760 und 900 px. Die mittlere Reihe hat links Vorlagen und Graph, rechts den nativen Editor. Die untere Reihe hat ab 760 px drei gleich breite Spalten. Bis 499 px und bei Touch gelten 48 px für die Bedienelemente. Die Linien verwenden eine Mischung aus Text und Papier. Funktionale Umrisse verwenden die Textfarbe.
- Die Zeitachse berechnet Raster, Beginn und Dauer aus denselben Zeitpunkten. Es gibt höchstens drei sichtbare Spuren, eine ausklappbare Zeitliste für enge und überzählige Einträge sowie bei weniger als 760 px eine kompakte Liste. Ein Termin öffnet den gewählten Kalender, eine Aufgabe die Aufgabenroute. Ungültige Zeitzonen, Fehler und leere Tage haben getrennte Zustände.
- Aktive Bereiche verwenden ein gemeinsames Zeilenformat und einen ausgerichteten Link zur vollständigen Tagansicht. Die Zahl entspricht den gefilterten Home-Treffern. Der Navigator kann weitere Notizen desselben Tags anzeigen. Ohne Tag bleibt das Plus deaktiviert. Der Zeichenzähler behält die Zählweise bei und begrenzt nur die Balkenbreite.
- Der Editor verwendet den vorhandenen Obsidian-Editor ohne Größenklassen des Beschriftungseditors. Home gestaltet nur seinen Host. Standardhöhe 128 px, Minimum 96 px. Die bisherige Höhenwahl bleibt erhalten. Der Dateiname und der Speicherstatus folgen auf den Editor.
- Neue Konfigurationen beginnen in Read mit der Vierzeilenvorschau. Gespeicherte Listen- und Volltextauswahlen bleiben erhalten. Im Volltext misst ein ResizeObserver Panel, obere Abschnitte und Steuerelemente. Der Text erhält 96 bis 240 px. Bei weniger Platz erscheint die Vorschau mit Direktlink. Der Artikel selbst wird nicht beobachtet. Beim Austausch und Entladen werden die Beobachter getrennt. Das Plugin filtert HTML über Obsidian und eine begrenzte Menge von Textstrukturen und HTTP(S)-Links. Externe Bilder, Video und aktive Inhalte werden nicht in Home geladen. Bilder mit Alternativtext zeigen diesen. Als Quelle dient das API-Feld `source`. Bindestriche innerhalb des Namens bleiben erhalten.
- **Gelesen und weiter** setzt nur den aktuellen Artikel nach ausdrücklichem Klick auf gelesen. Erst nach Bestätigung folgt der nächste. Vorabruf, Listenfilter, Weiterblättern, Wiederholung nach Fehlern und der Schutz vor Doppelklick bleiben erhalten. Keine Taste N.
- Beim Aktualisieren bleiben bestätigte Daten sichtbar. Eine leere erfolgreiche Statuszeile erhält beim Nachladen keinen Ladehinweis. Unveränderte Listen, Filter, Zeitblöcke und Artikel behalten ihre Elemente. Neue Antworten mit geändertem Inhalt sowie Fehler werden weiterhin angezeigt.

### Geänderte Dateien dieser Iteration

| Bereich | Dateien |
| --- | --- |
| Darstellung und Bedienelemente | `styles.css`, `src/home/view.ts`, `controls.ts`, `progress.ts`, `widgets.ts` |
| Kalender | `src/home/timeline.ts`, `schedule-view.ts` |
| Editor | `src/home/scratch.ts`, `src/mermaid/markdown-editor.ts` |
| Read und Einstellungen | `src/home/reader.ts`, `reader-layout.ts`, `article.ts`, `model.ts`, `connections.ts`, `api.ts`, `src/i18n/locales/{de,en}/home.ts` |
| Tests | `tests/home-editorial.test.ts`, `tests/home-reader.test.ts`, `tests/home-refresh.test.ts` |
| Dokumentation | `README.md`, `README.de.md`, `docs/VALIDATION.md`, `docs/HOME-EDITORIAL.md`, `.gitignore` für die Dokumentationsfreigabe |

Dateinamen ohne Verzeichnispfad beziehen sich auf das zuletzt genannte Verzeichnis. Die Änderungen gehören zu Version 0.0.22. Das Home-Datenformat bleibt auf Schema 2.

## Prüfung nach der Änderung

Vergleichsbilder, Messreihen und Protokolle liegen lokal im Prüfverzeichnis `docs/home-editorial-check/` und sind von der Versionskontrolle ausgeschlossen.

| Rolle im aktiven Typomagical | Schriftgröße / Zeilenhöhe in px | Höhe in px |
| --- | --- | --- |
| Notiz, Aufgabe, letzte Notiz | 13 / 18,2 | 32 |
| Abschnittstitel | 16,5 / 21,45 | Kopf mindestens 32 |
| Metadaten | 12 / 16,8 | 16,8 |
| Template, Graph, Zeitblock | 13 / 17,55 | 32, Zeitblock 44,34 |
| Read | 13 / 19,5 | Vorschau maximal 78, Volltext im aktiven Tab 212 |
| Nativer Editor | 16 / 23,2 | Host 128, nativer Scroller innen 110 |

Die Vergleichstabelle verwendet CSS-Pixel. Die JSON-Dateien enthalten je Rolle die berechneten Eigenschaften und die im isolierten Dokument ermittelten Regelquellen. Die Kaskade wurde über parallel markierte Deklarationen im Testdokument erfasst. Browser-Vorgaben, Vererbung und Kurzschreibweisen sind dabei teilweise nur näherungsweise zuordenbar. Die Live-Dateien enthalten die tatsächlich aufgelösten Werte mit dem aktiven Snippet.

| Abnahme | Ergebnis |
| --- | --- |
| Theme, Raster, Schrift und Kontrast | 12 Zustände × 5 Breiten × 2 UI-Größen × 3 Textgrößen, 360 Kombinationen. Keine horizontalen Seitenüberläufe, keine Abweichungen der geprüften Schriftrollen, Kopfzeilen oder Fußkanten über 1 px. 390/500/760/986/1200 px ergaben 1/2/3/4/4 aktive und 1/2/3/3/3 untere Spalten. UI 13/16 und Editor 16/20/24 px. Kleinster gemessener Kontrast der normalen Schrift und funktionalen Umrisse 11,48 zu 1, Metadaten 6,69 zu 1. Gleichfarbige Hintergründe und Akzente nur im Testdokument. Die entfernte obere Navigation hat keine aktive Tab-Linie mehr. |
| Zeitplan | 939 px für 12 Stunden. 150 Minuten belegten 195,625 px, eine Minute 1,297 px. Bei vier parallelen Einträgen drei Spuren und Zugriff über die vollständige Liste. Jetzt-Linie ohne Zeigerereignisse. Getrennte Klickziele mit abgefangenen Aufrufen. Tagesgrenzen, DST und ungültige Zeiten durch Tests. |
| Sammlungen und Integration | 0/2/4/9 Treffer und fehlender Tag geprüft. Die echte Navigator-Tagansicht öffnete sich und die vorherige Auswahl wurde wiederhergestellt. Eine synthetische Templater-Vorlage erstellte eine Notiz. Datei und Graph öffneten am Ziel, Home blieb erhalten. Testdateien anschließend entfernt. Kompakte Listen, Sortierung, Graph-Standard und Basename in ungespeicherten Entwürfen geprüft. |
| Freie Notiz | Live Preview, Quellmodus, Formatierung, Rückgängig, Wikilink-Auslöser, Linkdarstellung, Frontmatter, Dateikontext und Editor-Änderungslistener geprüft. Direkte Speicherung und externe Änderung mit synthetischer Datei. 150 Absätze, nur `.cm-scroller` scrollte. Kein Textarea. |
| Read | Liste, Vorschau und Volltext geprüft. 100 und 10.000 Wörter bei gleichem Titel in zehn Panelgrößen in Obsidian. Identische Außenhöhe und Spaltenpositionen. Vorschau ohne Scrollweg. Bei 986 × 1001 px waren 223 px verfügbar, bei 1200 × 1220 px 240 px. Die Schaltfläche blieb beim Scrollen stehen. Fehler, Bestätigung und Doppelklick mit simulierten Serverantworten. |
| Refresh vor dem Feinschliff | Vor dem Fix schwankte die Statuszeile von 0 bis 34 px, der Reader von 199 bis 166 px. Nach dem Fix in isolierter Obsidian-Ansicht mit den eingerichteten Leseverbindungen, 986 × 1001 px und 10.000 Testwörtern in der Darstellung blieben aktive Bereiche bei y = 168, Editorbereich bei 430, Read bei 636, Leserhöhe bei 199 und Scrollstand bei 120 px. Keine Verschiebung beim manuellen oder programmgesteuerten Hintergrundabruf. Drei Tests mit verzögerten Antworten prüfen alle Read-Modi einschließlich Fokus und echter Datenänderungen. |
| Tastatur, Touch und Lebenszyklus | Tastaturdurchlauf im synthetischen Desktop-Dokument mit sichtbaren 2-px-Fokuskonturen. Touch-Simulation bei 390 px mit sichtbaren Kontextaktionen. Observer-Abmeldung im Komponententest, Entladen der Widgets mit abgebrochenen Anfragen und erneutes Laden des Plugins im Entwicklungs-Vault geprüft. |
| Build und Tests | `npm run build`, `npm run lint`, `npm run mobile:check`, `git diff --check` erfolgreich. 75 Home-Tests bestanden. Gesamtsuite 1.646 bestanden, sechs übersprungen. |

## Editorial-Feinschliff

- Die Kalenderwahl in `src/home/settings.ts` zeigt **Automatisch** und mobil **Wie oben**. Vorhandene Muster bleiben erhalten. Nur die eigene Adresse benötigt eine Eingabe. Im isolierten Einstellungsentwurf waren beide Felder verborgen, die Google-Vorlage und der Wechsel zur eigenen Adresse funktionierten. Home bleibt vom Sammelbefehl unabhängig.
- `src/home/links.ts`, `schedule.ts` und `widgets.ts` nutzen eine geprüfte Google-Terminadresse, sofern vorhanden. Bei Google-Kennung wird sonst das Datum an Google Kalender übergeben, bei anderen Terminen an die OpenTodo-Tagesroute. Die Kennung kann von einer Einladung stammen. Die Daten der installierten Verbindung enthielten keine Originaladressen. Die [OpenTodo-Typen](https://github.com/OpenTodoApp/OpenTodo/blob/6c9996c76c60308c745f6905b511fbba51e0a568/web/src/lib/types.ts#L1636-L1657) verwenden `link` als Aufgabenreferenz. Die [Tagesroute](https://github.com/OpenTodoApp/OpenTodo/blob/6c9996c76c60308c745f6905b511fbba51e0a568/web/src/app/router.ts#L229-L243) adressiert den Kalendertag. Die [Google-Dokumentation](https://developers.google.com/workspace/calendar/api/v3/reference/events) unterscheidet iCalUID und Event-ID. Die [Google-Tagesansicht](https://support.google.com/calendar/thread/405625813/find-a-specific-date?hl=en) erhält nur das Datum. Der Test prüfte die URL-Zuordnung und Datenform, keinen angemeldeten Klick durch das Google-Konto.
- `src/home/schedule-view.ts` und `styles.css` zeigen die Uhrzeiten unter dem Titel, sofern die Breite ausreicht. Vergangenes trägt Kursivschrift und eine doppelte Startkante, Laufendes Fettdruck und eine starke Startkante. Künftige Einträge bleiben regulär. Die Schaltflächen für Vorlagen und Graph nutzen flexible gleich breite Grid-Spalten. In allen 360 Testfällen waren die Schaltflächen innerhalb ihrer Gruppe gleich breit und die Inhaltsanfänge der drei Spalten ausgerichtet. Für die freie Notiz gibt es keine Home-eigenen Scrollbar-Regeln.
- `src/home/reader.ts` und `reader-layout.ts` platzieren die kompakte Aktion und das Artikelsymbol gemeinsam rechts vor dem Inhalt. Bei 986 px Breite und 790, 830, 850 oder 1001 px Höhe zeigte die Vorschau 1, 2, 3 oder 4 Zeilen. Unterhalb des sichtbaren Panels gilt die normale Vierzeilenvorschau. Nur der optionale Volltext scrollt intern. `src/home/api.ts` und `source-names.ts` gleichen Quellen-IDs mit separat gelieferten kürzeren Namen ab. Im geprüften Ausschnitt waren keine abweichenden Namen verfügbar. Synthetische Daten prüfen Kürzung, Bindestriche und Zwischenspeicherung. Die Leseverbindungen zeigten nach dem Feinschliff bei beiden Refresh-Arten konstante Positionen.
- Weitere Anpassungen betreffen die deutschen und englischen Home-Texte, die Reader- und Editorial-Tests sowie beide Anleitungen.

## Grenzen der Prüfung

- Die Vorher-/Nachher-PNGs stammen aus isoliertem Chromium mit lokal installierten Original-Styles, gerendertem Plugin-Markup und synthetischen Inhalten. Nur das aktive Typomagical wurde zusätzlich im laufenden Obsidian vermessen. Kein Umschalten des persönlichen Themes. Keine vollständige Prüfung aller Style-Settings-Varianten, Hochkontrastoptionen, anderer Snippets oder aller Kompositschichten des Betriebssystems.
- Die Breiten und Panelhöhen wurden direkt variiert. Kein manueller Test jeder Seitenleistenkombination und kein physisches iOS-, Android- oder E-Ink-Gerät. Die Touch-Prüfung erfolgte per Emulation.
- Keine Änderung eines echten Read-Lesestatus. Die Direktlinkformate und die Zuordnung der Aktionen wurden geprüft. Ein erneuter angemeldeter Durchlauf jedes Ziels im Web Viewer, eine unabhängige Kontrolle aller Google-Termine sowie echte Fehler des Servers waren nicht Teil des Live-Tests.
- Externe Editor-Erweiterungen, sämtliche Properties-Interaktionen, das Öffnen aller Wikilink-Arten, Templater-Dialoge und konkurrierende Sync-Dienste sind nicht vollständig geprüft. Der native Editor verwendet weiterhin interne Obsidian-Schnittstellen. Kein Langzeit-Speicherprofil. Kaltstartmessungen aus der vorigen Iteration stehen in VALIDATION.md. Der Startcode blieb unverändert und die Aktivierungstests liefen erneut.
