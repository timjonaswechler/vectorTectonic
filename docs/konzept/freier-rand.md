# E2.15 · Wie fein muss das Netz am freien Rand sein?

[Issue #36](https://github.com/timjonaswechler/vectorTectonic/issues/36) · [Versuch öffnen](../../README.md#e215-lokale-verfeinerung-am-freien-rand) · [Berechnung](../../src/freeEdge.js) · [Gegenproben](../../test/freeEdge.test.js)

**Die gesamte Kraft lässt sich auf beiden Startnetzen reproduzieren. Der höchste Druckwert am Rand bleibt unsicher.** Bei −5 km Versatz unterscheiden sich die Kräfte aus [E2.14](kontaktwechsel.md) zunächst um 12,60 %. Fünf örtliche Verfeinerungen senken den Unterschied auf 0,094 %. Gleichzeitig steigt die höchste Druckspannung in einem einzelnen Dreieck von B weiter an.

## Welche Netze benutzen wir?

- **Rechennetz** · Jede Platte hat ihr eigenes Dreiecksnetz. Die [Kontaktrechnung](../../src/sliding.js) liefert Wege an den Knoten, eine Spannung je Dreieck und Kräfte an der Fuge. Die Spannung in der Karte ist die Normalspannung in Vorschubrichtung, mit positivem Vorzeichen für Druck.
- **Materialnetz** · Herkunft und Volumen gehören zum Material. Wir werten dieselbe Lösung auf 128 oder 512 festen Dreiecken je Platte aus. Die [Materialrechnung](../../src/material.js) schneidet jede Zelle mit den Lösungsdreiecken. Die mittlere Spannung gewichtet sie nach der ursprünglichen Fläche der Schnittstücke. Das Vorzeichen bleibt erhalten. Die mittlere Dicke ist das Volumen der Zelle geteilt durch ihre verformte Fläche. Angezeigt wird die Änderung gegenüber 32 km Ausgangsdicke.
- **Randdruck** · Entlang der Fuge haben wir in der [Datenlayer-Probe](datenlayer.md) eine separate Auswertung auf Linienabschnitten. Die beiden Karten in E2.15 zeigen Größen im Inneren der Flächen. Die Kontaktkraft kommt direkt aus der Randrechnung.

Die [Ansicht](../../src/freeEdgeView.js) richtet beide Ausschnitte am Ende von B aus. Die Karten verwenden die ursprünglichen Materialkoordinaten samt vorgegebenem Versatz. Das macht die zusätzliche Unterteilung erkennbar. Der Trennstrich zeigt keine Spaltweite. Die Darstellung der verformten Konturen mit beweglichen Marken gibt es im [visuellen Prüfstand](pruefstand.md).

## Wo entstehen zusätzliche Dreiecke?

Wie in E2.14 ist die Spitze von A um 2 km versetzt. Der Vorschub beträgt 3 m. Für jede Rechnung suchen wir die Enden des Abschnitts, auf dem sich beide verformten Ränder gegenüberliegen. Trägt ein Ende Kraft, bestimmen wir seine Materialadresse auf jeder Seite per Interpolation. Bei −5 km Versatz liegt es auf A nahe −1 km und auf B bei +4 km.

Wir vierteln jedes Dreieck, von dem mindestens eine Ecke im Umkreis von drei örtlichen Schrittweiten um diese Adresse liegt. Der Radius ist eine Versuchsannahme. Die Schrittweite beginnt bei 250 oder 125 m und halbiert sich pro Runde. Angrenzende Dreiecke übernehmen die geteilten Kanten. Nach jeder Runde lösen wir das Gleichgewicht erneut und bestimmen die Partner neu. Die Materialnetze bleiben unverändert.

## Wann endet der Versuch?

Die [1-%-Grenze aus E2.9](../../src/contactStudy.js) gilt für den Unterschied der beiden Gesamtkräfte und für die größte Änderung eines einzelnen Netzes zur Vorrunde. Wir teilen die absolute Differenz jeweils durch den größeren Betrag. Beide Kriterien müssen zwei Runden in Folge erfüllt sein. Spätestens nach sechs Verfeinerungen endet der Versuch auch ohne Bestätigung. Bei fehlender Last verfeinern wir keine Kante.

| Versatz von B | Unterschied zu Beginn | Letzte Runde | Kraft bei Start 250 m | Kraft bei Start 125 m | Unterschied zuletzt | Größte Änderung zur Vorrunde |
|---|---:|---:|---:|---:|---:|---:|
| −3,5 km | 1,263 % | 2 | 13,972 GN | 13,856 GN | 0,826 % | 0,311 % |
| −5 km | 12,601 % | 5 | 2,613 GN | 2,610 GN | 0,094 % | 0,170 % |
| −5,5 km | druckfrei | 0 | 0 GN | 0 GN | druckfrei | – |

Alle Kräfte gelten je Meter mechanischer Tiefe. Die Verhältnisse sind vor dem Runden berechnet. Bei −5 km liegt der Netzunterschied schon in Runde 3 bei 0,405 %. Die Änderung zur Vorrunde beträgt dann noch 1,167 %. Das erklärt die zwei weiteren Runden. Bei −5,5 km bleiben wie in E2.14 genau 62,5 mm Spalt.

## Warum bleibt die Spitze unsicher?

Bei −5 km Versatz und 125 m Startabstand steigt das Maximum der Druckspannung auf B von 33,35 MPa in Runde 0 auf 103,64 MPa in Runde 5. In derselben letzten Runde beträgt der höchste Zellmittelwert auf dem festen Materialnetz mit 512 Zellen 8,73 MPa, mit 128 Zellen 4,82 MPa. Eine kleine Zelle kann einen hohen Wert haben, der über eine größere Fläche gemittelt deutlich kleiner ausfällt.

Die 1-%-Grenze vergleicht Rechnungen. Sie garantiert keine absolute Genauigkeit. Für eine spätere Regel zur bleibenden Verformung bleibt zu klären, über welche räumliche Ausdehnung wir die Belastung messen und wie empfindlich dieser Mittelwert auf das Rechennetz reagiert.
