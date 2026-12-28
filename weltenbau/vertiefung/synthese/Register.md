# Rückwärtsregister

[Kurzfassung](README.md) · [Katalog](Katalog.md) · [Änderungen](Aenderungen.md) · [Prüftiefe](Nachweis.md)

**Von der Fundstelle zur Entscheidung** · Die Kennung im passenden Register suchen. Links öffnet die Kennung den gesicherten Befund, rechts führt jede Zielkennung in den neuen Katalog. „Z.“ bezieht sich auf die verlinkte lokale Datei ab Zeile eins. Bei Tabellen oder fehlendem Einzelanker dient die ID als Suchschlüssel. Im Unterfeature stehen die Verweise zurück unter „Zugeordnete Befunde und Prüfpfade“.

| Register | Einträge | Zuordnungen |
|---|---:|---:|
| [TP · Platten und Kartenarbeit](Platten.md) | 101 | 119 |
| [TR · Relief und Gegenproben](Relief.md) | 142 | 154 |
| [TU · Umwelt, Bildgruppen und Wasserwege](Umweltbefunde.md) | 226 | 236 |
| [TV · Folgen, Zusatzkontrollen und Gegenproben](Folgen.md) | 685 | 719 |
| [TS · Literatur einschließlich Nachtrag](Literatur.md) | 118 | 145 |
| [TL · Unabhängige Prüfung](Pruefung.md) | 35 | 65 |
| **Vertiefung** | **1.307** | **1.438** |
| [B, V, G · Ersterhebung](Basis.md) | 299 | 568 |

Die früheren Zuordnungen führen jetzt direkt zu den neuen Unterfeatures. In der Gegenrichtung öffnet „Erstkatalog“ den früheren Abschnitt mit seinen Einzelbelegen. Die 299 Einträge umfassen 186 Blogbefunde, 51 Folgen, 56 GPlates-Kürzel und sechs zusätzliche Prüfkapitel. Die 1.307 neuen IDs umfassen auch Kontext und Kontrollfragen. Eine Zuordnung bezeichnet fachliche Relevanz, Gegenbeleg oder bewusste Abgrenzung. Sie ist keine Zählung unabhängiger Bestätigungen.

## Einstieg ohne Befund-ID

- **Blog** · [Quellen](../inventar/Quellen.csv) → [Überschriften samt Vorspann](../inventar/Abschnitte.csv) → [Prüfung je H](../luecken/Abschnitte.tsv). In „ID“ können mehrere Befunde stehen. Wo es nur einen Ausschlussgrund gibt, bleibt die Spalte leer. Ein Beispiel ist Q08-H004 als Wegweiser gegenüber [TP-08-005](Platten.md#tp-08-005) mit der inhaltlichen Verzweigung.
- **Medien** · [Positionen](../inventar/Medien.csv) → [Sichtungsstand, Befundstelle und Nachprüfung](../luecken/Medien.tsv). „Pfad“ führt zur Bereichsauswertung, „Eigene_Nachprüfung“ zur Ergänzung durch TL. Q15-I012 gehört zu [TR-15-006](Relief.md#tr-15-006) und [TL-35](Pruefung.md#tl-35). Seine fünf Bildstände belegen keine exakte Abrisszeit.
- **Versuche** · [59 Klimastände](../umwelt/Versuche.tsv) über die H-Kennung, [31 Umlaufkontrollen](../umwelt/Umläufe.tsv) direkt über TU. Die [Quellenübersicht](../umwelt/Quellen.md) nennt die ursprünglichen Blogbefunde. Eine Reihe mit angepasstem Strahlungsfluss hat andere Randbedingungen als eine mit festem Fluss.
- **Video** · [Folgen](../luecken/Folgen.tsv) → [Kapitel](../luecken/Kapitel.tsv) → TV und [abweichende Bildzeiten](../luecken/Bildzeiten.tsv). V-017 der ersten Erhebung entspricht Log 16. [TV-16-06](Folgen.md#tv-16-06) ist dessen sechstes Kapitel und führt unter anderem zu [T5b](Tektonik.md#t5b).
- **Studien** · [Literaturangabe N](../studien/Literatur.tsv) oder [Link L](../studien/Links.tsv) → [TS und Zugang](../studien/Befunde.tsv). S entspricht dem gleich nummerierten H. Die [Nachprüfung](../luecken/Nachtrag.tsv) bindet etwa Q09-N079 an [TS-099](Literatur.md#ts-099) und damit an [T5d](Tektonik.md#t5d). Für die fünf zusätzlichen Bildverweise siehe [TL-22](Pruefung.md#tl-22).
- **GPlates** · [Abgleich der Kürzel](../../gplates/Abgleich.md) → [Basis](Basis.md#gplates). Für Verformungsrand, Netzwerk, starre Innenflächen und Polarität außerdem [TL-11](Pruefung.md#tl-11) lesen. Die drei zusätzlichen Modellstellen sind keine weiteren Importkürzel.
