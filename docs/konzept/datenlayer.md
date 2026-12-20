# Datenlayer am Kontakt

[Issue #29](https://github.com/timjonaswechler/vectorTectonic/issues/29) · [Versuch öffnen](../../README.md#datenlayer-am-kontakt) · [Berechnung](../../src/layers.js) · [Tests](../../test/layers.test.js)

**Ein Punkt, eine Linie und eine Fläche können dieselbe Kontaktlösung unterschiedlich fein beschreiben.** Der Materialpunkt A1 hat eine feste Adresse. Den Druck werten wir entlang der gemeinsamen Fuge aus. Die Dicke mitteln wir über Flächen. Wenn wir die Fuge in mehr Abschnitte teilen, müssen wir dafür weder die Kruste unterteilen noch die Kräfte neu berechnen.

## Welche Daten gehören zusammen?

| Information | Geometrie und Einheit | Gültigkeit in der Probe |
|---|---|---|
| Ausgangsform | Zwei 8 × 8 km große Materialkarten und ein gemeinsames Profil, Maße in m | Das gespeicherte Modell legt die Form fest. A hat einen mittigen Vorsprung oder eine gerade Kante, B eine gerade Kante. |
| Material | Pro Stück Herkunft, Anfangsdicke in m und Elastizitätsmodul in Pa | Bleibt über die Rechnungen erhalten. Das Anfangsvolumen ergibt sich aus der tatsächlichen Ausgangsfläche und der Anfangsdicke. |
| Marken | Punkte mit Kennung und Adresse in m ab der Fuge und entlang der Fuge | Bleiben beim Material. Dieselben Koordinaten auf A und B bezeichnen unterschiedliche Punkte. |
| Mechanik | Verschiebung in m an Knoten, Spannung in Pa auf Dreiecken, Kraft in N für 1 m Tiefe am Rand | Gilt für eine Gleichgewichtslage. Beide Seiten teilen die Randpositionen und haben eigene Verschiebungen. |
| Randdruck | Mittlerer Druck in Pa auf frei gewählten Abschnitten | Folgt aus den Randkräften. Eine gemeinsame Verteilung beschreibt die entgegengesetzten Lasten beider Seiten. |
| Krustendicke | Volumen in m³ geteilt durch verformte Fläche in m² | Folgt je Stück aus der [Materialbilanz](materialbilanz.md). Das Auswertungsnetz darf vom Rechennetz abweichen. |
| Anzeige | Farben, Balken und Netzlinien | Die [Ansicht](../../src/layerView.js) liest die Werte. Ein- und Ausblenden verändert keine Messung. |

Der Build schreibt die **unbelastete Probe** als `dist/kontaktmodell.json`. Das Format `contact-8km-v1` bezeichnet genau diesen Versuchsaufbau. Der Wert `center` ist 0 für den mittigen Vorsprung oder `null` für die gerade Fuge. Die Datei enthält weder Vorschub noch Dreiecke. Nach dem Einlesen erhält [solveLayers](../../src/layers.js) den Vorschub und das gewünschte Rechennetz separat. Wer eine bereits verformte Probe wieder öffnen möchte, braucht wie beim [Netzwechsel](netzwechsel.md) zusätzlich den Verformungszustand.

## Was ändert ein Wechsel der Auflösung?

Wir nehmen den mittigen Vorsprung aus [E2.9](kontaktgenauigkeit.md) mit 3 m Vorschub und örtlicher Verfeinerung. Die Mechanik verwendet 382 Dreiecke je Seite und 77 Randpunkte.

- **Fläche** · Die [Materialrechnung](../../src/material.js) schneidet jede Zielzelle mit den ursprünglichen Lösungsdreiecken. Jedes Schnittstück trägt sein Materialvolumen und seine verformte Fläche bei. Erst nach der Summation teilen wir Volumen durch Fläche. Bei 128 Dreiecken wächst die Dicke in der Zelle um A1 im Mittel um 11,59 m, bei 512 um 14,00 m. Das Volumen von K-A bleibt bei rund 2.047,659 km³.
- **Punkt** · Für A1 interpolieren wir die Verschiebung am festen Ort im ursprünglichen Lösungsdreieck. A1 bewegt sich in beiden Auswertungen um 349,11 mm nach links. Ein Wechsel der Zellnummer hat keine geologische Bedeutung.
- **Linie** · Wir nehmen innerhalb jeder ursprünglichen Randzelle gleichmäßigen Druck an. Überdeckt ein Zielabschnitt ein Viertel dieser Zelle, erhält er ein Viertel der Kraft. Die Summe aller Beiträge geteilt durch Abschnittslänge und 1 m Tiefe ergibt den mittleren Druck. Bei 8 statt 64 Abschnitten sinkt der höchste Mittelwert von 12,392 auf 11,647 MPa. Die Gesamtkraft bleibt bei 40,785 GN.

Die geschätzte Kontaktbreite bleibt bei 4.125 m. Ein grober Balken kann teilweise freie Strecken überdecken. Würden wir alle sichtbaren Balken als vollständig belastet zählen, hinge die Kontaktbreite vom Darstellungsmaßstab ab.

**Gegenprobe mit neuer Rechnung** · Die Option **Ganzer Rand** löst das Gleichgewicht bei 62,5 m Randabstand neu. Jetzt ergeben sich 40,699 GN und 4.312,5 m. Die offenen Genauigkeitsfragen aus E2.9 bleiben bestehen. Die unabhängigen Auswertungen bewahren die Bilanz einer Lösung, sie verbessern deren Genauigkeit nicht.

## Was davon soll auf die Kugel?

Für die Weltkarte schlagen wir vor, [gemeinsame Plattengrenzen](gemeinsame-plattengrenzen.md) über dieselben Bögen zu referenzieren. Flächen mit unterschiedlicher [Materialherkunft](materialgeschichte.md) dürfen eigene Umrisse haben. Ein Wechsel der Platte kann dann die Zuordnung eines Krustenstücks ändern, während seine Entstehung und seine Marken erhalten bleiben.

Für bleibende Verformung brauchen wir zusätzlich einen zeitlich zugeordneten Materialzustand. Ein späterer Prozess muss erkennen können, aus welchem Schritt seine Eingaben stammen. Ob zum Beispiel ein gedehnter Bereich im Hinterland weiter aufreißt, soll von der lokalen Materialgeschichte abhängen. Die ebene elastische Probe kennt bisher nur einzelne Gleichgewichtslagen. Sie erzeugt weder dauerhafte Dehnung noch Gelände oder neue Kruste.
