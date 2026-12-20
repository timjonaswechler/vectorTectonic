# E2.16 · Wie empfindlich ist die Druckspannung gegenüber dem Rechennetz?

[Issue #37](https://github.com/timjonaswechler/vectorTectonic/issues/37) · [Versuch öffnen](../../README.md#e216-druckspannung-auf-festen-messflächen) · [Berechnung](../../src/stressWindows.js) · [Gegenproben](../../test/stressWindows.test.js)

**Fünf der sechs belasteten Fälle erfüllen in den letzten beiden Runden unser 1-%-Ziel.** Bei −5 km Versatz verfehlt das größte Quadrat die Grenze. Eine größere Messfläche garantiert hier also keine bessere Übereinstimmung der Netze.

## Was bleibt gleich?

Wir verwenden die [Kontaktrechnung aus E2.15](freier-rand.md) bei 3 m Vorschub. In der ursprünglichen Materialkarte von B liegt die obere Ecke bei 0 m Abstand zur Fuge und +4 km entlang der Fuge. Von dort reicht jedes Quadrat um seine Seitenlänge ins Innere und nach unten. Wir vergleichen so in jeder Runde dasselbe Stück Material. Die Quadrate wandern auch dann nicht mit, wenn ein anderes Dreieck den größten Wert trägt.

Die [Ansicht](../../src/stressView.js) zeigt für das Startnetz mit 125 m Abstand die höchste Druckspannung eines Dreiecks im Quadrat und das Flächenmittel. Die Tabelle vergleicht die Mittel beider Startnetze. Alle Runden beziehen sich auf dieselbe Belastung. Bei den Materialparametern und den drei Seitenlängen handelt es sich um Testwerte.

## Wie zählen angeschnittene Dreiecke?

Wir teilen das Quadrat in zwei Dreiecke und [schneiden](../../src/overlay.js) beide mit den Lösungsdreiecken. Auf der geraden Platte B entsprechen die Schnittflächen in der Materialkarte den unverformten Flächen. Für jedes Lösungsdreieck multiplizieren wir die Normalspannung in Vorschubrichtung mit der Fläche innerhalb des Quadrats. Die Summe teilen wir durch die gesamte erfasste Fläche. Druck ist positiv, Zug negativ. Wir prüfen, dass die erfasste Fläche bis auf einen relativen Rundungsspielraum von 10⁻¹⁰ der Quadratfläche entspricht.

Eine Gegenprobe schneidet ein Quadrat von 750 m Seitenlänge so, dass zwei Neuntel der Fläche −2 MPa und sieben Neuntel +6 MPa tragen. Das Mittel muss 38/9 MPa ergeben. Gleichmäßiger Zug von −3 MPa bleibt bei einer Unterteilung erhalten.

## Wann gilt das Prüfziel als erreicht?

Die [Kraftprüfung](../../src/freeEdge.js) endet bei −5 km in Runde 5 und bei −3,5 km in Runde 2. Für den Spannungsvergleich rechnen wir in beiden Fällen bis Runde 6 weiter. In Runde 5 und 6 müssen jeweils zwei Zahlen höchstens 1 % betragen.

1. Der relative Unterschied zwischen den Flächenmitteln der beiden Startnetze.
2. Die größere der beiden relativen Änderungen gegenüber der Vorrunde.

Jeden Abstand teilen wir durch den größeren Betrag der beiden verglichenen Werte. Zwei Nullen ergeben Abstand null. Die Entscheidung verwendet ungerundete Werte. Bei −5,5 km bleibt die Fuge offen. Alle Mittel und Spitzen sind null, es gibt keine zweite Runde zur Bestätigung.

| Versatz | Quadratseite | Mittel bei Start 250 m | Mittel bei Start 125 m | Netzunterschied | Änderung zur Vorrunde | Ziel |
|---|---:|---:|---:|---:|---:|---|
| −5 km | 125 m | 19,233 MPa | 19,069 MPa | 0,855 % | 0,237 % | erfüllt |
| −5 km | 250 m | 10,227 MPa | 10,192 MPa | 0,338 % | 0,128 % | erfüllt |
| −5 km | 500 m | 5,275 MPa | 5,335 MPa | **1,122 %** | 0,095 % | verfehlt |
| −3,5 km | 125 m | 30,837 MPa | 30,956 MPa | 0,386 % | 0,224 % | erfüllt |
| −3,5 km | 250 m | 24,481 MPa | 24,692 MPa | 0,855 % | 0,082 % | erfüllt |
| −3,5 km | 500 m | 19,013 MPa | 19,204 MPa | 0,996 % | 0,033 % | erfüllt |

## Was folgt für eine bleibende Verformung?

Die Zahlen in der Tabelle zeigen Runde 6. Bei −5 km Versatz steigt die Spitze im 250-m-Quadrat auf dem feineren Startnetz von 33,354 auf 131,033 MPa. Gleichzeitig ändert sich dessen Mittel von 11,566 auf 10,192 MPa. Der einzelne Spitzenwert bleibt empfindlich gegenüber der Unterteilung.

Beim 500-m-Quadrat steigt der Netzunterschied im selben Versuch von 0,931 % über 1,069 % auf 1,122 % in den Runden 4 bis 6. Beide Einzelrechnungen ändern sich zuletzt wenig und liegen dennoch zu weit auseinander. Die Ursache der Restabweichung ist offen.

Für den nächsten mathematischen Versuch können wir das 250-m-Quadrat als Vergleich nutzen und die Größe variieren. Es gibt bisher keinen Nachweis für eine universelle Messlänge oder einen geologischen Schwellenwert. Die Auswertung gilt für diese ebene Ecke von B. Sie ändert weder die Kontaktkräfte noch den Materialzustand.
