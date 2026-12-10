# Agentur-Verbindungen

[Deutsch](AGENCY.de.md) · [English](AGENCY.md) · [Zurück zur README](../README.de.md#agentur)

Die Agentur bietet **An LLM senden** und **Ideen vorschlagen**. Beide verwenden den gewählten Ausführungsweg. Diese Anleitung erklärt die Einrichtung und den Datenaustausch mit externen Ausführungswegen.

## Lokales Ollama

Starte Ollama und installiere dein gewünschtes Modell. Unter **Einstellungen → Emergence → Agentur → Modell** wählst du Loopback-Adresse und Modell und prüfst die Verbindung. Emergence lädt keine Modelle herunter. Kontextgröße, Timeout und Generierungseinstellungen liegen hier; Profilhinweise und Ausgabeoptionen haben eigene Agentur-Seiten.

Nur Loopback-Adressen sind erlaubt. `localhost` auf einem iPhone bezeichnet nicht deinen Mac. Ein lokaler Auftrag wechselt nicht automatisch zu einem anderen Anbieter.

## Apple-Kurzbefehle

### Kurzbefehl eintragen

Erstelle einen Kurzbefehl in Apples Kurzbefehle-App. Trage seinen genauen Namen unter **Einstellungen → Emergence → Agentur → Apple-Kurzbefehle** ein. Die optionale Beschriftung ändert nur den Namen in Emergence; bleibt sie leer, erscheint der Kurzbefehl-Name.

Wähle ihn in der Modellauswahl der Agentur. Normalerweise werden Prompt und gewählter Kontext beim Senden direkt übergeben. **+ → Nur Kurzbefehl ausführen** übergibt keine Eingabe, etwa für eigene Dialoge, Zeicheneingaben oder Datenquellen im Kurzbefehl.

### Empfangenden Kurzbefehl bauen

Für Apple Intelligences Aktion **ChatGPT verwenden** sieht die Abfolge so aus:

1. **Wörterbuch aus Eingabe abrufen**: Eingabe ist die **Kurzbefehleingabe**.
2. **Wörterbuchwert abrufen**: Schlüssel `requests` aus diesem Wörterbuch.
3. **Mit jedem Objekt wiederholen** aus diesem Wert.
4. Innerhalb der Wiederholung **Wörterbuchwert abrufen**: Schlüssel `prompt` aus **Objekt wiederholen**.
5. **ChatGPT verwenden** mit diesem Wert. Stelle den Ausgabetyp auf **Text**.
6. Wiederholung beenden. Ihr Ergebnis muss die Modellantwort sein.
7. **Text kombinieren**: die **Wiederholungsergebnisse** mit neuen Zeilen verbinden.
8. **Stoppen und ausgeben**: den kombinierten Text ausgeben.

Die letzte Aktion gibt die Antwort an Emergence zurück. **Ergebnis anzeigen** zeigt sie lediglich innerhalb von Kurzbefehle. Eine Zwischenablage-Aktion ist für die Rückgabe nicht nötig.

Eine normale Frage enthält eine Anfrage. Ideen können mehrere vorbereitete Anfragen enthalten; dieser Empfänger verarbeitet sie nacheinander. Im fertigen `prompt` stehen Anweisungen und ausgewählter Kontext. Lies dieses Feld aus, statt das gesamte Eingabe-Wörterbuch an das Modell zu schicken.

### Eingabeformat

Normale Anfragen verwenden diese Struktur:

```json
{
  "schema": "emergence.agency-request.v1",
  "input": "prompt",
  "requests": [{"prompt": "Der vollständig vorbereitete Prompt"}],
  "callbacks": {
    "success": "obsidian://…",
    "error": "obsidian://…",
    "cancel": "obsidian://…",
    "partial": "obsidian://…",
    "progress": "obsidian://…"
  }
}
```

Ideenanfragen verwenden `emergence.field-ideas.v1` und denselben Empfänger für `requests[].prompt`. Zusätzlich enthalten sie Quellmetadaten, Angaben zur Vorbereitung, Modelloptionen sowie Ausgabeschema und Feldbereich jeder Anfrage. Emergence ergänzt das erwartete Ideenformat im Prompt und prüft das zurückgegebene JSON lokal. Bewahre dieses Format beim Bearbeiten der Profilhinweise.

Die native Übergabe lässt doppelte `messages`-Listen weg. Lange Ideenanfragen können mit einem größeren Kontextbudget vorbereitet werden als in der lokalen Ollama-Einstellung; das Modell im Kurzbefehl muss die Eingabe trotzdem verarbeiten können. Große kodierte Eingaben verwenden beim Start die Zwischenablage statt einer übergroßen URL und ersetzen deren bisherigen Inhalt.

### Rückgabe und Status

Der Kurzbefehl startet über Apples x-callback-Verfahren. Reguläres Ende, Fehler und Abbruch kehren über eine erzeugte Kennung samt Token zum passenden Auftrag zurück. Die normalen Callbacks liefern das Endergebnis; sie streamen keine Modell-Token. Die Warteanzeige bedeutet, dass Emergence auf diesen Callback wartet.

Eigene Kurzbefehle können `callbacks.progress` mit einer URL-kodierten `message` oder `callbacks.partial` mit einem URL-kodierten `result` aufrufen. Eine optional aufsteigende Ganzzahl `seq` verhindert doppelte oder veraltete Aktualisierungen. Beende den Kurzbefehl regulär, um sein Endergebnis zurückzugeben.

Text wird direkt angezeigt. Für Text zusammen mit Bildern gib einen JSON-Text zurück:

```json
{
  "schema": "emergence.shortcut-result.v1",
  "text": "Eine Beschreibung",
  "images": [{"name": "Skizze.png", "dataUrl": "data:image/png;base64,…"}]
}
```

Unterstützt werden PNG, JPEG, GIF und WebP. SVG und beliebige externe Bilddownloads werden nicht unterstützt. Für große Bilder kann der Kurzbefehl die Datei in einen gemeinsamen Ordner **innerhalb des Vaults** speichern und statt `dataUrl` einen Verweis wie `{"name":"Skizze.png","path":"Shortcut inbox/Skizze.png"}` zurückgeben. Die Datei muss beim Callback lesbar sein; iCloud-Synchronisation kann das verzögern. Rohe Bild- oder Dateiobjekte lassen sich über einen Text-Callback nicht unverändert transportieren.

Text-Rückgaben sind auf acht Millionen Zeichen begrenzt, Bild-Rückgaben auf acht Bilder je Ergebnis und jedes Bild auf 5 MB. Die gespeicherten Aufträge sind zusammen auf ungefähr zwölf Millionen Zeichen begrenzt. Zu große oder ungültige Ergebnisse erscheinen als Fehler. Ein Vorschaubild dauerhaft als Anhang zu speichern bleibt eine ausdrückliche Aktion.

### Fehler und überlappende Aufträge

Emergence wiederholt fehlgeschlagene Apple-Anfragen nicht automatisch. Pro Plugin-Instanz darf ein Apple-Kurzbefehl auf Rückmeldung warten, gemeinsam über alle eingerichteten Kurzbefehle und beide Agentur-Aufgaben. Fortschritt und Teilantworten halten ihn reserviert; ein abschließender Callback gibt ihn frei. Die Reservierung bleibt nach einem Obsidian-Neustart bestehen.

Wenn der Kurzbefehl in Apple bereits beendet oder abgebrochen ist, aber kein Callback kommt, wähle **Bereits beendeten Kurzbefehl freigeben** in der Agentur. Das beendet nur das Warten in Emergence und stoppt keinen Kurzbefehl in Apple. Gib einen noch laufenden Kurzbefehl nicht frei.

Ein Modell-Verbindungsfehler belegt weder einen Eingabefehler in Emergence noch eine Kontosperre. Tritt er mit einem minimalen Prompt auch direkt in Kurzbefehle oder Siri auf, untersuche die Apple-/ChatGPT-Verbindung. Die Anmeldung der ChatGPT-App ist von Apple Intelligences Verbindung getrennt. Anbieterlimits, Ausfälle und Nutzung durch andere Apps oder Geräte liegen außerhalb dieser Sperre.

## Codex-CLI mit ChatGPT-Konto

1. Installiere die offizielle Codex-CLI und führe `codex login` mit deinem ChatGPT-Konto aus.
2. Aktiviere **Codex-CLI** unter **Agentur → Modell → Modelle und Verbindungen**.
3. Trage `codex` ein, falls es über Obsidians PATH verfügbar ist, oder den vollständigen Programmpfad. Das Feld akzeptiert keine Shell-Argumente.
4. **Codex-Verbindung prüfen** kontrolliert den Kontotyp und listet Modelle auf, ohne einen Prompt abzuschicken. Ein leeres Modellfeld übernimmt die CLI-Vorgabe.
5. Wähle Codex in der Agentur.

Die Anbindung verwendet das lokale App-Server-Protokoll von Codex und dessen eigene Anmeldung. Emergence liest oder speichert keine Konto-Token. Es richtet keine API-Key-Verbindung ein.

Normale Anfragen starten eine neue Unterhaltung, wenn **Gespräch fortsetzen** nicht gewählt ist. Die Fortsetzung verzweigt bis zum angezeigten abgeschlossenen Codex-Turn; bei einer älteren Antwort werden spätere Turns ausgeschlossen. **Vorherige Antwort anhängen** übergibt stattdessen nur den Antworttext. Ideenanfragen verwenden immer getrennte temporäre Unterhaltungen.

Text erscheint während der Generierung im Ergebnisbereich. Bildgenerierung verwendet das native Bildwerkzeug der CLI, soweit installierte Version, Konto und Dienst es unterstützen. Bitte im Prompt um das Bild; zurückgegebene Bilder werden angezeigt und nur auf Wunsch gespeichert. Bei Fehlern bleiben bereits empfangene Inhalte erhalten. Das Schließen der Agentur bricht den Auftrag nicht ab; verwende den Stopp-Schalter oder den Abbruchbefehl.

Für diesen gestarteten CLI-Prozess sind Shell-Werkzeuge, verbundene Apps, konfigurierte MCP-Dienste, Hooks und Delegation deaktiviert. Er verwendet ein eigenes Arbeitsverzeichnis im Plugin-Ordner und eine schreibgeschützte Sandbox. Deine persönliche Codex-Konfiguration wird dabei nicht umgeschrieben. Codex verwaltet seinen eigenen Gesprächsverlauf außerhalb von Emergence; die Grenze von 20 Plugin-Aufträgen löscht diesen Verlauf nicht.

## Referenzen

- [OpenAI: ChatGPT mit Apple Intelligence](https://help.openai.com/en/articles/10269382-setting-up-chatgpt-with-apple-intelligence)
- [Apple: Wörterbücher in Kurzbefehlen](https://support.apple.com/guide/shortcuts-mac/use-dictionaries-apd43b69f337/mac)
- [Codex App Server](https://developers.openai.com/codex/app-server)
- [Prüfstand und Plattformgrenzen](VALIDATION.md)
