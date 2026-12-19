# Arbeit an vectorTectonic

## GitHub und Code zusammenhalten

- Bei der Weiterarbeit zuerst die [Roadmap #15](https://github.com/timjonaswechler/vectorTectonic/issues/15) und die [laufenden Issues](https://github.com/timjonaswechler/vectorTectonic/issues?q=is%3Aissue%20is%3Aopen%20label%3Ain-arbeit) samt letzten Kommentaren lesen. Das [Projektdokument](vectorTectonic-Start.md) enthält Ziel, Quellen und Feature-Kürzel.
- Für ein Arbeitspaket das passende Issue fortführen oder bei Bedarf eines anlegen und in der Roadmap verlinken. Nur begonnene Arbeit mit `in-arbeit` markieren. Frage, Gegenprobe und erwartetes Ergebnis auf Deutsch formulieren.
- Bei einem Befund, einer Richtungsänderung oder einer Unterbrechung den neuen Stand im Issue festhalten. Was wurde beobachtet? Was folgt daraus? Welche Prüfung kommt als Nächstes? Vermutungen und Messwerte unterscheiden. Identische Statusmeldungen vermeiden.
- Im Code nicht offensichtliche Modellannahmen, Einheiten und Vorzeichen direkt bei der Berechnung erklären. Die Gegenprobe als benannten Test mit erwarteten Werten und begründeter Toleranz ablegen. Bei Fehlern den kleinsten reproduzierbaren Fall sichern.
- Bei beauftragten Commits das zugehörige Issue im Footer mit `Refs #<Nummer>` verknüpfen. In Pull Requests die relevanten Tests und offenen Grenzen nennen. `Closes #<Nummer>` nur verwenden, wenn der Merge das Arbeitspaket abschließt.
- Sobald Änderungen auf GitHub verfügbar sind, im Issue auf den konkreten Commit, die betroffenen Code- und Teststellen oder den Pull Request verweisen. Lokale Ergebnisse als solche kennzeichnen. Beim Abschluss Ergebnis und offene Folgefragen festhalten, das Label entfernen und die Roadmap aktualisieren.

Das Repository ist öffentlich. Nur projektbezogene Ergebnisse veröffentlichen. Private Chatverläufe, lokale Pfade und Zugangsdaten bleiben außen vor.
