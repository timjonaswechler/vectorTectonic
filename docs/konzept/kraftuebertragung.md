# E2.2 · Wie weit wirkt eine örtliche Last?

[Arbeitspaket #21](https://github.com/timjonaswechler/vectorTectonic/issues/21) · [Ansicht öffnen](../../README.md#e22-örtliche-last-und-regionale-details) · [Versuchsaufbau](../../src/localLoad.js) · [Verfeinerung](../../src/refinement.js) · [Gegenproben](../../test/localLoad.test.js)

**Der Druck wirkt nur auf 2 km des linken Rands.** Wie viel von der Stauchung kommt an den Flanken und im Hinterland an? Wir geben den Druck vor und messen die Verkürzung von neun Strecken. Der Ort der Verfeinerung ergibt sich aus der berechneten Verformung.

## Was wir vorgeben

Eine ebene, homogene Probe von 8 × 8 km verwendet die [elastischen Dreiecke aus E2.1](elastizitaet.md) mit 30 GPa Elastizitätsmodul, Querkontraktionszahl 0,25 und 1 m Tiefe. Am rechten Rand verhindern wir Bewegung in Druckrichtung. Ein einzelner Punkt dort hält die seitliche Lage fest. Die übrigen Punkte dürfen seitlich ausweichen. Diese Lagerung beeinflusst besonders die Messung im Hinterland.

Bei 6 MPa auf 2 km Randlänge beträgt die Gesamtkraft 12 GN. Jede belastete Kante verteilt die Kraft nach ihrer Länge zu gleichen Teilen an beide Endpunkte. Das gilt auch bei geteilten Kanten. Für eine um 2 km nach oben versetzte Last erwarten wir auf der Gegenseite zusätzlich ein ausgleichendes Drehmoment von 24 · 10¹² Nm.

Bei **Ganzer Rand** bleibt der Druck gleich und die Kraft steigt auf 48 GN. Dann gilt die gleichmäßige Lösung aus E2.1. Die Verkürzung beträgt 6 MPa / 30 GPa × 1 km = 200 mm auf jeder Messstrecke. Diese Gegenprobe prüft auch, ob eine gleichförmige Verformung das Netz unnötig wachsen lässt.

## Wo das Netz feiner wird

Wir übernehmen den Ablauf aus dem [deal.II-Tutorial zur adaptiven Verfeinerung](https://dealii.org/9.3.3/doxygen/deal.II/step_6.html). Das Maß für die Unterschiede und die Schwelle sind eigene Versuchsannahmen.

1. Wir lösen das Kräftegleichgewicht auf 128 Dreiecken. Aus den Verschiebungen der drei Ecken berechnen wir je Dreieck die Dehnung in beiden Richtungen und die Scherung.
2. An jeder gemeinsamen Kante vergleichen wir beide Dehnungstensoren. Unser Maß ist `√(Δεxx² + Δεyy² + 2 Δεxy²)`. Es berücksichtigt auch seitliche Unterschiede und Scherung. Die Farbe der Ansicht zeigt nur die Komponente in Druckrichtung.
3. Wir markieren beide Nachbarn, wenn der Unterschied mindestens ein Viertel des größten Unterschieds erreicht und über 10⁻¹² liegt. Die Untergrenze filtert Rundungsreste. Diese Regel hat keine geologische Bedeutung. Bei gleicher räumlicher Verteilung und halbem Druck bleibt die Auswahl gleich.
4. Wir teilen die drei Kanten jedes markierten Dreiecks in der Mitte. Beide Nachbarn verwenden denselben neuen Punkt. Bei zwei geteilten Kanten teilen wir auch die dritte. Eine einzelne geteilte Kante halbiert das Dreieck. So bleibt jede Innenkante auf beiden Seiten verbunden.
5. Wir lösen dieselbe Last auf dem verfeinerten Netz erneut. Die ursprünglichen Knoten bleiben erhalten. Wir messen zwischen denselben Materialpunkten wie zuvor. Der Zoom und die Überhöhung der Zeichnung gehen in keine Rechnung ein.

## Was die Messungen zeigen

Jede Strecke verläuft anfangs 1 km in Druckrichtung. Wir messen die Differenz der Verschiebungen ihrer Endpunkte entlang dieser Richtung. Das ist die Verkürzung erster Ordnung bei kleinen Dehnungen. Eine gemeinsame Verschiebung beider Punkte ergibt null. Die Vorzeichen sind positiv für Verkürzung und negativ für Verlängerung.

**Mittige Last von 6 MPa, regionales Netz, Verkürzung in mm**

| Lage entlang des Rands | 0–1 km | 2–3 km | 5–6 km |
|---|---:|---:|---:|
| 2 km oberhalb der Mitte | 5,0 | 47,4 | 51,8 |
| In Druckrichtung hinter der Last | 176,6 | 98,4 | 62,3 |
| 2 km unterhalb der Mitte | 5,0 | 47,4 | 51,8 |

Nahe dem Rand unterscheiden sich Mitte und Flanken stark. Weiter innen nähern sich ihre Werte an. Der Versuch liefert keine allgemeine Entfernung, ab der Kruste unverformt bleibt. Er prüft einen Teil von [B3](../../vectorTectonic-Start.md#b3) bei vorgegebener Geometrie, Last und Lagerung.

**Vergleich mit einem durchgehend feineren Netz aus 512 Dreiecken**

| Belasteter Rand | Dreiecke grob → regional | Quadratische Mittelabweichung über neun Strecken, grob → regional |
|---|---:|---:|
| Mitte | 128 → 236 | 4,74 → 0,88 mm |
| Oben oder unten | 128 → 218 | 3,99 → 0,78 mm |
| Gesamte Kante | 128 → 128 | 0,00 → 0,00 mm |

Die Abweichung ist die Wurzel aus dem Mittel der quadrierten Differenzen. Auch das feinere Netz ist eine Näherung. Bei oberer Last **wechselt an der unteren Flanke das Vorzeichen** der ersten Messstrecke. Regional sind es −0,43 mm, bei 512 Dreiecken +0,52 mm und bei 2.048 Dreiecken +1,51 mm. Die Ansicht zeigt bei widersprüchlichen Vorzeichen ein Fragezeichen. Eine Dehnungszone können wir dort noch nicht belegen.

Für eine Wiederholung nach `npm ci` im Projektordner genügt `node --test test/localLoad.test.js`. Die Tests prüfen auch Spiegelung, Entlastung, gemeinsame Kanten, unveränderte Ausgangsfläche und die zusätzliche Stufe mit 2.048 Dreiecken.

## Vom Rechennetz zur Weltkarte

- **Jetzt** verfeinern wir einmal pro statischer Probe. Bei jeder Laständerung beginnen wir wieder mit der Ausgangsform. Das ist keine dauerhafte Vergröberung eines bewegten Netzes.
- **Am Vorsprung in E2.3** müssen die berührten Abschnitte und die Kräfte beider Seiten aus der Kontaktrechnung folgen. Wir sollten prüfen, ob sich Ort und Breite des Kontakts bei weiterer Verfeinerung stabilisieren. Eine auffällige Flanke braucht eine lokale Gegenprobe, auch wenn der mittlere Fehler sinkt.
- **Bei der Materialbilanz in E2.4** müssen Herkunft, Masse, Fläche und Dicke über eine Netzänderung hinweg nachvollziehbar bleiben. Vor einer späteren Vergröberung brauchen wir zusätzlich eine Prüfung, ob eine bleibende Spur verloren ginge.
- **Auf der Kugel** müssen [gemeinsame Randbögen](gemeinsame-plattengrenzen.md) und die [Materialgeschichte](materialgeschichte.md) erhalten bleiben. Die ebene Probe speichert keine dauerhaften Küsten, Störungen oder Gebirge. Für solche Vektorformen braucht es ein erklärbares geologisches Ereignis und eine Regel dafür, welche Form nach Entlastung bleibt.
