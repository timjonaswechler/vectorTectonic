# E2.8 · Wie viele Randpunkte braucht die Kontaktrechnung?

[Issue #27](https://github.com/timjonaswechler/vectorTectonic/issues/27) · [Ansicht öffnen](../../README.md#e28-automatische-nachverfeinerung) · [Algorithmus](../../src/adaptiveContact.js) · [Gegenproben](../../test/adaptiveContact.test.js)

An zwei benachbarten Randpunkten kann die Lücke genau null sein, obwohl der gekrümmte Vorsprung dazwischen in die Gegenseite ragt. In [E2.7](dreiecksnetz.md) haben wir diesen Fehler gemessen. Jetzt entscheidet er darüber, an welchen Stellen beide Ränder weitere Punkte brauchen.

## Ein Lastfall, mehrere Rechnungen

Wir beginnen mit der [ebenen Kontaktprobe](vorsprung.md) und dem abgestuften Netz aus E2.7. Die äußersten Knoten bewegen sich bei 3 m Vorschub je 1,5 m nach innen. Dieser Weg bleibt in allen Durchgängen gleich. Es vergeht keine zusätzliche Modellzeit.

1. Wir lösen das elastische Gleichgewicht beider Seiten. An jedem Knotenpaar kennen wir die Lücke und die Kontaktkraft.
2. Wir [berechnen das Minimum der Lücke](../../src/meshExperiment.js) auf jedem Randabschnitt. Die angenommene Ausgangsform ist eine Parabel. Die Verschiebungen ändern sich zwischen Knoten linear. Das Minimum kann daher auch abseits der Mitte liegen. Eine negative Lücke bedeutet Überlappung.
3. Übersteigt der Betrag einer negativen Lücke die Toleranz, halbieren wir den betroffenen Abschnitt. Damit die Punktdichte am Rand allmählich abnimmt, teilen wir nötigenfalls auch Nachbarabschnitte. Benachbarte Längen dürfen sich höchstens um den Faktor zwei unterscheiden.
4. Beide Seiten erhalten dieselben neuen Randkoordinaten. Hinter den Enden der geteilten Strecke setzen wir im Abstand einer halben ursprünglichen Kantenlänge weitere Stützpunkte, sofern dort Platz ist. Alle bisherigen Materialkoordinaten bleiben erhalten. Die Punkte kommen örtlich hinzu. Die [Triangulierung](../../src/gradedMesh.js) und die [Gleichgewichtsrechnung](../../src/bilateral.js) laufen für das ganze Versuchsgebiet erneut.
5. Wir prüfen wieder die **gesamte Fuge**. Mit der neuen Lastverteilung kann eine andere Stelle die Toleranz überschreiten. Erfüllen alle Abschnitte die Vorgabe, endet die Rechnung erfolgreich. Sind alle verbleibenden Überschreitungen am kleinsten erlaubten Abstand angelangt, meldet der Versuch das verfehlte Ziel und den Restfehler.

Die voreingestellte Toleranz von 1 mm und der Mindestabstand von 62,5 m sind Versuchsparameter. Die Untergrenze begrenzt die Größe der dichten Gleichungssysteme. Bei 500 m Startabstand kann ein einzelner Abschnitt dreimal halbiert werden. Weitere Runden an anderen Stellen sind möglich.

## Messung am mittigen Vorsprung

3 m Vorschub, 1 mm Toleranz. Die letzte Tabellenzeile zeigt die unabhängige Vergleichsrechnung aus E2.7 mit durchgehend 125 m Randabstand.

| Rechnung | Randpunkte je Seite | Dreiecke je Seite | Größte Überlappung | Kraft bei 1 m Tiefe | Geschätzte Kontaktbreite |
|---|---:|---:|---:|---:|---:|
| Start | 17 | 196 | 15,625 mm | 40,783 GN | 4.500 m |
| Runde 1 | 25 | 222 | 3,906 mm | 40,827 GN | 4.500 m |
| Runde 2 | 43 | 278 | 0,977 mm | 40,805 GN | 4.250 m |
| Durchgehend 125 m | 65 | 390 | 0,977 mm | 40,699 GN | 4.375 m |

Zuerst werden acht Abschnitte geteilt. In der zweiten Runde überschreiten 16 Abschnitte die Toleranz. Zwei weitere werden für den Übergang zu den offenen Flanken geteilt. Der äußere Kilometer an jedem Ende bleibt grob. Bei zwei geschlossenen Endpunkten ist die größte Überlappung in der Mitte gleich `1 m × (L / 4.000 m)²`. Jede Halbierung der Länge L viertelt diesen Fehler.

Die örtliche Rechnung benötigt in diesem Fall 112 Dreiecke weniger je Seite. Gegenüber der durchgehend fein abgetasteten Fuge liegt die Kraft um rund 0,26 % höher, die geschätzte Kontaktbreite um 125 m niedriger. Beide liegen innerhalb der Vergleichsgrenzen aus E2.3. Da mehrere Lösungen nötig sind, lässt sich aus der Dreieckszahl allein keine Zeitersparnis ableiten.

## Was die Gegenproben zeigen

- **0,1 m Vorschub und 4 mm Toleranz** · An beiden Endpunkten und in der Mitte wäre die Lücke akzeptabel. Das tatsächliche Minimum liegt seitlich versetzt. Dort überschreiten rund 4,279 mm die Toleranz.
- **1,5 m Vorschub und 0,25 mm Toleranz** · In Runde 3 bleiben zwei Abschnitte an den Flanken über der Grenze. Die größte Überlappung beträgt weiterhin 0,977 mm. Erst die vierte Runde erreicht 0,244 mm. Ein Abbruch allein wegen des gleich gebliebenen Höchstwertes wäre hier falsch.
- **Gerade Kante, Entlastung und Öffnung** · Das Startnetz genügt. Die belastete gerade Kante liefert bei 3 m Vorschub wie zuvor 60 GN pro Meter Tiefe.
- **0,1 mm Toleranz bei 3 m Vorschub** · Am Mindestabstand bleiben 0,244 mm. Die Ansicht meldet die verfehlte Toleranz.
- **Material und Kräfte** · Wir prüfen in jeder Standardrunde die Volumina je Herkunft, die Zuordnung aller sechs Marken, die entgegengesetzten Kontaktkräfte und die Reaktionen an den Außenrändern. Durch die neue Lastrechnung können sich die Wege der Marken ändern.

Die Prüfung gilt für kleine Verschiebungen bei gleicher ursprünglicher Randkoordinate. Bei endlichem seitlichem Gleiten müssen wir die tatsächlich gegenüberliegenden Stellen neu bestimmen. In [E2.9](kontaktgenauigkeit.md) prüfen wir die Stabilität von Kraft und Kontaktbreite auf mehreren Netzen. Die Kontaktrechnung auf der Kugel bleibt offen.
