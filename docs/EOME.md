# Gemeinsame Entwicklung mit EOME

Emergence bündelt den Editor aus EOME 0.3.0. Der genaue Git-Stand und die übernommenen Pfade stehen in `src/eome/upstream.json`. Unter `vendor/eome` haben alle Dateien denselben relativen Pfad wie im Originalprojekt. Der gemeinsame CSS-Abschnitt steht zwischen den EOME-Markierungen in der von Obsidian geladenen `styles.css`. Der Patch-Export stellt daraus die eigenständige EOME-Stylesheet-Datei wieder her. Hier gehören Änderungen an Editoren, Argumentmodell, Darstellung und Export hin, die auch das eigenständige Plugin verwenden kann. Die Standardeinstellungen der öffentlichen Einbettungsoptionen gelten für die eigenständige Installation.

`src/eome/host.ts` registriert den Editor unter Emergence, verwendet die Sprache von Emergence und bindet beide Ansichten an den Begleitabschnitt. Die Registrierungen für ursprüngliche Markdown-Codeblöcke wechseln beim Aktivieren und Deaktivieren des eigenständigen Plugins mit dessen jeweiliger Ansicht. Emergence verwendet eigene View-IDs. Abschnittsspeicherung, Konfliktprüfung und Begleit-IDs liegen in `src/companion`. Die gemeinsame Codebasis ist im Repository enthalten und benötigt weder beim Build noch im Vault einen GitHub-Abruf.

## Argumentationsdiagramme in Notizen

Mit **Argumentationsdiagramm als Codeblock einfügen** entsteht eine erste Karte. Ein Beispiel mit einer zweiten Karte und einem eingerückten Grund sieht so aus.

```emergence-argument
- ID: these
  Meine These
	- Verbindung r1: [Meine These](#^these)
	  Beziehungstyp: Stützung
	  Mein Grund
```

Der Stift öffnet den gewählten Block in einem eigenen Tab. Dort kannst du ins Vollbild wechseln. Die Werkstatt schreibt Änderungen in den Block zurück. Zum Öffnen aus der Quellansicht setze den Cursor in den Block und wähle **In der Argumentationswerkstatt bearbeiten**. Bei parallelen Änderungen am gleichen Block schützt die Zuordnungsprüfung die Fassung der Notiz. Kopiere in diesem Fall eigene Änderungen vor dem erneuten Öffnen.

Ein Block mit `argument-workshop-eome` und dem Pfad einer Werkstattnotiz öffnet diese separate Datei. Wenn das eigenständige EOME die Einbettung übernimmt, steuert es auch deren Bedienelemente. `emergence-argument` bleibt bei Emergence.

## Änderungen aus Emergence in EOME prüfen

Im Emergence-Checkout erzeugt dieser Befehl einen Patch gegen den festgehaltenen EOME-Stand. Er erfasst auch neue Dateien und noch nicht eingecheckte Änderungen am Editor.

```sh
node scripts/eome-patch.mjs /pfad/zu/EOME > /tmp/eome-editor.patch
git -C /pfad/zu/EOME apply -p2 --check /tmp/eome-editor.patch
```

Auf einem Arbeitsbranch im EOME-Checkout übernimmt `git apply -p2 /tmp/eome-editor.patch` den geprüften Patch. Anschließend dort `npm test` und `npm run build` ausführen. Für einzelne Editoränderungen nach diesem ersten Abgleich kann auch ein einzelner Emergence-Commit mit `git show --format= --relative=vendor/eome COMMIT -- vendor/eome` als Patch mit normalen EOME-Pfaden exportiert werden.

## Einen neueren EOME-Stand nach Emergence übernehmen

Im EOME-Checkout den Unterschied zwischen dem gespeicherten Stand und dem gewünschten Commit für die Pfade aus `upstream.json` erzeugen. Beispiel für den aktuellen Pfadsatz:

```sh
git diff --binary ALTER_STAND NEUER_STAND -- src LICENSE tsconfig.json docs/argument-workshop/{freedom,denklandschaft}.md > /tmp/eome-update.patch
```

Im Emergence-Checkout mit `git apply --directory=vendor/eome --check /tmp/eome-update.patch` prüfen und anschließend ohne `--check` anwenden. Bereits gemeinsam übernommene Änderungen oder überlappende Hunks gegen beide Stände abgleichen. Für Stylesheet-Änderungen den Diff von `styles.css` separat auf den markierten EOME-Abschnitt in der Hauptdatei übertragen. Neue Importe, Beispieldateien und Paketabhängigkeiten im Build berücksichtigen. Nach erfolgreichem Build und Tests Commit, Version und gegebenenfalls die Pfadliste aktualisieren. Der nächste Patch-Export zeigt die noch verbleibenden Unterschiede.

## Neue Werkstattnotation

Die [deutsche Referenz](../vendor/eome/docs/argument-workshop/notation.de.md), die [englische Referenz](../vendor/eome/docs/argument-workshop/notation.en.md), die Beispieldateien und die neuen Editortests reisen im Patch mit. Die frühere unveröffentlichte Werkstattgrammatik ist entfallen. Vor einer eigenständigen Veröffentlichung müssen die bisherigen EOME-Tests mit den neuen Beispielen und Bedienelementen abgeglichen werden. Der [Prüfbericht](EOME-VALIDIERUNG.md) trennt Ergebnisse für Emergence und das gepatchte Ausgangsprojekt.
