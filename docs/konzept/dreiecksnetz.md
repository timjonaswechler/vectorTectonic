# E2.7 · Wie folgt das Netz einer Vektorkontur?

[Issue #26](https://github.com/timjonaswechler/vectorTectonic/issues/26) · [Ansicht öffnen](../../README.md#e27-abgestufte-dreiecksnetze) · [Netzerzeugung](../../src/gradedMesh.js) · [Versuchsaufbau](../../src/meshExperiment.js) · [Tests](../../test/gradedMesh.test.js)

Wir prüfen zwei Fragen getrennt. Kann eine unregelmäßige Grenze bei wechselnder Auflösung erhalten bleiben? Liefert eine neue Anordnung der Dreiecke bei gleicher Belastung noch vergleichbare Kontaktkräfte?

## Freie Konturen

Drei vorgegebene Polygone mit Buchten und Inseln liegen in einem 16 × 8,4 km großen Rechteck. Die Polygonpunkte gehören zur Geometrie. Zusätzliche Punkte auf den geraden Abschnitten und im Inneren gehören zum Rechennetz. Jeder Abschnitt einer Kontur wird einmal geteilt. Die Dreiecke an den beiden Seiten durchlaufen jede Teilkante in entgegengesetzter Richtung. Wir behandeln die drei Flächen hier als Testformen. Die Küsten sind vorgegeben, und an ihnen wirkt keine Kraft.

**Wie bestimmen wir den Punktabstand?** Jeder Punkt und jeder Abschnitt, der eine Verfeinerung erfordert, gibt einen Zielabstand in Metern vor. Mit zunehmender Entfernung darf der Abstand wachsen. An einem Ort gilt der kleinste der örtlichen Vorschläge, höchstens der eingestellte Maximalwert.

```text
Vorschlag = Zielabstand an der Quelle + Wachstumsrate × Abstand zur Quelle
```

Entlang der Kontur beginnen wir bei 130 m. Bei einem Richtungswechsel um den Winkel α verwenden wir am Eckpunkt zusätzlich 130 m / (1 + |sin α|). Der Regler verändert die Wachstumsrate von 0,60 auf 0,18 m pro Meter Entfernung. Kleine Werte ergeben einen breiten Saum. Im Hinterland begrenzen wir den Zielabstand auf 1.500 m. Diese Werte dienen dem Versuch. Der Zielabstand ist keine garantierte Obergrenze für jede Dreiecksseite.

Wir setzen Punkte mit einem festen Zufallsstartwert im Abstand zu ihren Nachbarn. [Delaunator](https://github.com/mapbox/delaunator) trianguliert die Punktmenge. [Constrainautor](https://github.com/kninnug/Constrainautor) erzwingt die vorgegebenen Kanten im Netz. Die [Beschreibung der eingeschränkten Delaunay-Triangulierung bei CGAL](https://doc.cgal.org/latest/Mesh_2/index.html) erläutert, wie sich Kontur, Größenfeld und Formkriterien trennen lassen. Unsere Punktwahl garantiert keinen Mindestwinkel.

Bei schmaler Zone entstehen 1.634 Dreiecke, bei breiter 4.811. Die drei Innenflächen belegen zusammen in allen sieben Einstellungen gerundet 35,337 km². Die Tests vergleichen zusätzlich jede Einzelfläche mit dem ursprünglichen Polygon, prüfen alle Eckpunkte und erzwingen eine Kante, die bei freier Triangulierung fehlen würde.

## Was ändert sich bei der Lastrechnung?

Wir übernehmen Antrieb, Material und [Kontaktregel aus E2.3](vorsprung.md). Der erste Durchlauf auf einem groben Netz liefert für beide Seiten die Dehnung. Die [bisherige Verfeinerung](kraftuebertragung.md) markiert Dreiecke ab einem Viertel des größten Dehnungsunterschieds je Seite. Dadurch kann eine weit entfernte Spitze die Auswahl an einem anderen Ort beeinflussen.

Für das neue Netz messen wir an jeder Innenkante den größeren der beiden Dehnungssprünge Δ aus A und B. Der Zielabstand beträgt dort `1.000 m / (1 + Δ / 0,0001)`, mindestens der gewählte Randabstand. Entlang der Fuge gilt der gewählte Randabstand auch ohne Last. Die Wachstumsrate beträgt 0,32. Alle Angaben sind Versuchsparameter. Die beiden symmetrischen Fälle verwenden eine gespiegelte Netzhälfte. A und B erhalten dieselben Referenzkoordinaten und unabhängige Verschiebungen.

**Gerade Kante** · Bei 3 m Vorschub verkürzen sich A und B um 2 m und 1 m. Aus 30 GPa × 2 m / 8.000 m folgen 7,5 MPa. Bei 8 km Breite und 1 m Tiefe sind das 60 GN. Die analytische Lösung gilt auch auf dem neuen Netz. Hier ist die geometrische Verfeinerung überflüssig. Bei 250 m Randabstand benötigt sie 176 statt 128 Dreiecke pro Seite.

**Mittiger Vorsprung bei 3 m Vorschub** · Beide Netzverfahren lösen das elastische Gleichgewicht neu. Die Breite ist die Summe der tragenden Knotenzellen entlang des Rands.

| Netz | Dreiecke je Seite | Kraft bei 1 m Tiefe | Geschätzte Breite | Größte Überlappung |
|---|---:|---:|---:|---:|
| E2.3 zweimal regional | 818 | 40,551 GN | 4.250 m | 3,906 mm |
| E2.7 mit 500 m Randabstand | 196 | 40,783 GN | 4.500 m | 15,625 mm |
| E2.7 mit 250 m Randabstand | 256 | 40,782 GN | 4.250 m | 3,906 mm |
| E2.7 mit 125 m Randabstand | 390 | 40,699 GN | 4.375 m | 0,977 mm |

Bei 250 m stimmen die geschätzten Breiten überein. Die Kraft liegt um 0,57 % höher. Die Breite schwankt weiterhin mit der Auflösung. Die Tests behalten für den Standardvorschub die Vergleichsgrenzen aus E2.3 von 500 m und 2 % gegenüber dem gleichmäßig unterteilten Netz bei. Für andere Lasten muss die Genauigkeit separat geprüft werden.

**Reiner Netzwechsel** · Übertragen wir das bereits gelöste Feld mit [E2.4](materialbilanz.md) auf das neue Netz, bleiben die sechs Marken, die Fläche und das Volumen je Herkunft erhalten. Dabei bleibt das Lösungsfeld verfügbar. Eine erneute Lösung kann die Wege der Marken und die Fläche ändern. Eine Folge von Lastschritten mit dauerhaftem Verwerfen der alten Felder wie in [E2.5](netzwechsel.md) ist noch offen.

## Liegt zwischen zwei Kontaktknoten noch ein Spalt?

Der Löser prüft den Kontakt an den Knoten. Auf einem geraden Abschnitt zwischen den Knoten 0 und 1 interpolieren wir die Verschiebung linear. Für das tatsächliche parabolische Ausgangsprofil und den Anteil t am Abschnitt der Länge L ergibt sich bei gleicher ursprünglicher Randkoordinate die Lücke

```text
g(t) = (1 − t) g₀ + t g₁ − t (1 − t) × (L / 2.000 m)² × 1 m
```

Sind beide Endlücken null, liegt das Minimum in der Mitte. Bei 250 m ergibt sich −3,90625 mm. Eine Halbierung des Abstands viertelt den Betrag. Bei ungleichen Endlücken prüfen wir auch ein verschobenes Minimum. Das ist eine Diagnose im linearisierten Modell. Sie berücksichtigt keinen endlichen seitlichen Versatz und korrigiert die Kräfte noch nicht.

**Nächste Prüfung** · Die negative Lücke sollte eine örtliche Nachverfeinerung oder einen zusätzlichen Kontakt auslösen. Wir müssen dann das Gleichgewicht erneut lösen und die Wirkung auf die Kräfte messen. Für eine bewegte Kugel, versetzte Vorsprünge und einen langen Verlauf ist das Verfahren noch nicht nachgewiesen.
