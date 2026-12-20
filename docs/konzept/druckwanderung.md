# E2.13 · Wandert das Material mit dem Druck?

[Issue #33](https://github.com/timjonaswechler/vectorTectonic/issues/33) · [Versuch öffnen](../../README.md#e213-druck-und-materialbewegung) · [Berechnung](../../src/migration.js) · [Gegenproben](../../test/migration.test.js)

**In dieser Probe bewegen sich die Marken an der Spitze nach rechts, während der Kraftschwerpunkt nach links wandert.** Links kommen über 1,6 km tragende Fuge hinzu, rechts nur 750 m. Dadurch verschiebt sich die Verteilung der Kräfte entlang der Fuge. Kein Materialpunkt muss dafür Hunderte Meter zurücklegen. Für die spätere Simulation müssen wir die Belastung an der Grenze und den Transport von Kruste getrennt verfolgen.

## Was verändern wir?

Wir benutzen die [ebene Kontaktrechnung aus E2.3](../../src/bilateral.js). Die 8 km lange Fuge reicht in der Ansicht von −4 bis +4 km. Die gerundete Spitze von A liegt 2 km rechts der Mitte. B hat eine gerade Kante. Die beiden Außenränder rücken senkrecht zur Fuge jeweils um die Hälfte des Vorschubs vor. An der Mitte jedes Außenrands ist die Bewegung entlang der Fuge gesperrt. Damit sind die seitlichen Wege auf die beiden Haltepunkte bezogen. Wir geben keinen seitlichen Antrieb vor.

Wir berechnen vier elastische Gleichgewichte bei 0, 0,5, 1,5 und 3 m Vorschub ab Berührung. Innerhalb einer Reihe bleiben Profil, Netz und Steifigkeit gleich. Wir vergleichen die Zustände direkt. Die Rechnung speichert keine bleibende Verformung.

## Was wird gemessen?

- **Enden und Mitte** folgen den [tragenden Knotenzellen](../../src/contactStudy.js). Die Mitte ist der Mittelwert der beiden Enden. Wir untersuchen eine einzige zusammenhängende Zone.
- **Kraftschwerpunkt** ist die Summe der mit ihrer Lage gewichteten Knotenkräfte geteilt durch die gesamte Normalkraft. Ohne Druck gibt es weder eine Zone noch einen Schwerpunkt. Alle Lagen beziehen sich auf die undeformierte Fuge.
- **Materialwege** folgen auf beiden Seiten denselben drei Punkten an der Spitze und je 1 km daneben. Rechts ist positiv. Für jeden Punkt ziehen wir den Anfangswert vom Endwert ab. Der Relativweg ist der Weg von B abzüglich des Weges von A. Wenn eine Marke erst später Druck trägt, umfasst ihr Weg auch den druckfreien Teil.

## Was passiert zwischen 0,5 und 3 m Vorschub?

A hat einen Elastizitätsmodul von 30 GPa, B von 60 GPa. Die Tabelle zeigt das Netz mit 62,5 m Randabstand.

| Messgröße | Bei 0,5 m | Bei 3 m | Änderung |
|---|---:|---:|---:|
| Linkes Ende | +1.218,75 m | −406,25 m | −1.625 m |
| Rechtes Ende | +2.593,75 m | +3.343,75 m | +750 m |
| Mitte der Zone | +1.906,25 m | +1.468,75 m | −437,50 m |
| Kraftschwerpunkt | +1.909,35 m | +1.465,51 m | −443,83 m |
| Marke A an der Spitze | +16,2 cm | +100,1 cm | +83,9 cm |
| Marke B an der Spitze | +8,1 cm | +50,1 cm | +42,0 cm |

Die Differenzen sind vor dem Runden berechnet. B bleibt an der Spitze gegenüber A um rund 42 cm zurück. Beide bewegen sich nach rechts.

**Gleiche Steifigkeit** von 30 GPa auf beiden Seiten verringert den Unterschied zwischen den Wegen an der Spitze auf unter 1 mm. Der Kraftschwerpunkt wandert weiterhin rund 444 m nach links. Die gerade und die gekrümmte Kante unterscheiden sich geometrisch, deshalb erwarten wir keine exakte Gleichheit der Wege.

**Mittige Spitze** hält den Kraftschwerpunkt in der Mitte. Die beiden Flankenmarken von A bewegen sich jeweils rund 12,4 cm zur Mitte. **Gespiegelte Spitze** vertauscht die Enden und kehrt die Vorzeichen der seitlichen Wege um.

## Wie belastbar ist der Befund?

Wir erzeugen zwei [gespiegelte Netze](../../src/meshExperiment.js) ohne Vorlast. Bei 125 m Randabstand wandert der Schwerpunkt um 450,98 m nach links. Der Unterschied zum feineren Netz beträgt 7,14 m, beim Relativweg an der Spitze 0,37 mm. Die größte rechnerische Überlappung zwischen den Knoten bleibt unter 0,98 bzw. 0,25 mm. Diese Vergleiche zeigen, wie empfindlich die Messung auf das Netz reagiert. Die umfassende Prüfung über sechs Netze und mehrere Runden aus [E2.12](druckzone.md) steht für diese Lastfälle noch aus.

Die Kontaktrechnung koppelt nur die Bewegung senkrecht zur Fuge. Sie behält dabei die ursprünglichen Punktpaare bei. Der Relativweg zweier Marken ist deshalb nur bei kleinen Bewegungen ein Anhaltspunkt für das Gleiten. Für größere seitliche Wege müssen wir neu bestimmen, welcher Abschnitt der Gegenseite jeweils gegenüberliegt, und prüfen, ob Kraft und Materialbilanz beim Wechsel erhalten bleiben.
