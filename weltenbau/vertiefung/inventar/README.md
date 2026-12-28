# Worauf sich die Abdeckungsprüfung bezieht

Stand 26.12.2026. Das Inventar zählt überprüfbare Fundstellen unabhängig davon, ob die Auswertung gelungen ist. Eine Zeile belegt zunächst nur das Vorhandensein der Fundstelle.

## Blog

Die URLs in [Quellen](Quellen.csv) wurden auf Gleichheit mit den XML-Verzeichnissen für [48 Beiträge](https://worldbuildingpasta.blogspot.com/sitemap.xml) und [fünf Seiten](https://worldbuildingpasta.blogspot.com/sitemap-pages.xml) geprüft. Das Datum in der Spalte Stand stammt aus dem [Quellenregister](../../blog/Register.md). Grundlage ist der Artikelkörper mit der CSS-Klasse `.post-body` im abgerufenen HTML. Dynamisch geladene Inhalte, Kommentare und externe Ziele sind darin nur enthalten, soweit der Artikel sie direkt einbettet.

| Bereich | Seiten | Überschriftenelemente | Bilder | Einbettungen |
|---|---:|---:|---:|---:|
| Platten und GPlates | 3 | 98 | 285 | 8 |
| Geologie und Gelände | 3 | 131 | 278 | 2 |
| Weitere Themen | 47 | 666 | 1.478 | 6 |
| Insgesamt | 53 | 895 | 2.041 | 16 |

[Abschnitte](Abschnitte.csv) zählt jedes HTML-Element h1 bis h6 in Dokumentreihenfolge, einschließlich 38 leerer Überschriftenelemente. H000 erfasst auf jeder Seite den Vorspann oder einen ganzen Artikel ohne Überschrift. Mit den 53 H000-Einträgen ergeben sich 948 Prüfpositionen. Die Zählung endet jeweils vor der nächsten Überschrift, auch bei einer Unterüberschrift.

**Weshalb die Textmenge wichtig ist** · Ein einzelner Eintrag kann ein vollständiges Kapitel, eine Quellenliste oder nur eine Zwischenüberschrift sein. 27 Positionen umfassen jeweils mindestens 10.000 Textzeichen. Q19-H000 enthält allein 37.375. Bei langen Einträgen auch die Teilthemen prüfen. Die Spalte Textzeichen zählt Textknoten einschließlich Überschriften, Bildunterschriften und Literaturangaben ohne Leerraum, Skript- und Stilblöcke. Sie ist eine Orientierung, kein Maß für die fachliche Relevanz.

[Medien](Medien.csv) führt jedes Bild als I und jede Einbettung als E in Seitenreihenfolge. Die Zuordnung gilt für die vorausgehende Überschrift und kann von der fachlichen Zuordnung abweichen. Wiederholungen bleiben erhalten. Die Quellkennung entspricht den ersten 16 Hexzeichen der SHA-256-Prüfsumme der src-Angabe. Gleiche Adressen lassen sich damit erkennen. Unterschiedliche Adressen können dasselbe Motiv zeigen. Die Dateiendung allein sagt nichts über Bewegung oder Bildinhalt aus. Für jeden Abschnitt wurden Bild- und Einbettungszahlen gegen die Einzelzeilen geprüft.

## Videos

[Folgen](Folgen.csv) übernimmt alle 51 Folgen mit IDs, Dauer und Kapitelzahl aus dem [Folgenregister](../../video/Register.md). Die 617 Kapitel der [Playlist](https://www.youtube.com/playlist?list=PLduA6tsl3gyiX9fFJHi9qqq4RWx-dIcxO) enthalten Einleitungen und Abspänne. Gesamtdauer laut Register 20 Stunden, 44 Minuten und 42 Sekunden. Ein vollständiger Abgleich braucht auch die Zeiträume ohne Sprachspur oder Bildnachweis. Ein Kapiteltitel allein erklärt keine Entscheidung.
