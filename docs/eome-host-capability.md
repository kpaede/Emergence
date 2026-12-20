# Strukturelle Überschriften in eingebetteten EOME-Listen

Emergence bündelt EOME 0.3.0 samt klassischer Mindmap und Argumentationswerkstatt. Die gemeinsame Entwicklung und der Abgleich mit dem eigenständigen Plugin sind in [EOME.md](EOME.md) beschrieben.

Die klassische `MindmapView` besitzt seit EOME 0.2.5 die öffentliche Instanzoption `supportsStructuralHeadings = true`. Emergence setzt sie in `constructHostedView()` auf der eingebetteten Mindmap auf `false`, vor dem Öffnen der Ansicht. Eigenständige Mindmap-Ansichten in Emergence und EOME verwenden den Standardwert `true`.

Bei `false` bietet die Mindmap **Add heading for this tree** nicht an. Auch ein direkter Aufruf von `executeAddHeadingCommand()` verändert keine Abschnittsüberschriften. Markdown-Überschriften innerhalb mehrzeiliger Einträge bleiben verfügbar.

Die Option wird auf der jeweiligen Ansicht gesetzt. Der Speicherschutz des Begleitdokuments prüft zusätzlich jede Änderung an der Abschnittsprojektion.

EOMEs Regressionstests decken Standardverhalten, blockierte Befehle, unabhängige Ansichten und Inhaltsüberschriften ab. Emergence prüft die Instanzgrenze in `tests/companion-hosted-view.test.ts` und die Einbettung in `scripts/companion-outline-size-native-check.mjs`.

Die Datei `eome-host-capability.patch` dokumentiert die frühere Übergabe auf Basis von EOME 0.2.4.
