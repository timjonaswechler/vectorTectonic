# Visueller Prüfstand für zwei Vektorflächen

[Issue #35](https://github.com/timjonaswechler/vectorTectonic/issues/35) · [Versuch öffnen](../../README.md#visueller-prüfstand) · [Antrieb und Umrisse](../../src/bench.js) · [Karte](../../src/benchMap.js) · [Gegenproben](../../test/bench.test.js)

**Behalte A1 im Blick.** Bei 40 % des voreingestellten Laufs berührt die Marke auf der linken Fläche den Rand von B. Bei 60 % bleibt ein Spalt von rund 21 cm. Gleichzeitig ist die gesamte Kontaktkraft gestiegen. Eine Stelle kann sich also entlasten, während sich der Druck an anderen Stellen verstärkt.

## Was ändert sich zwischen den beiden Zeitpunkten?

Die Voreinstellung bewegt B nach oben und gibt maximal 3 m Vorschub vor. Der Vorschub ist die gemeinsame Annäherung beider Außenränder in Querrichtung. Die Werte der beiden Zeitpunkte stammen aus derselben Rechnung mit unterschiedlichem seitlichem Versatz.

| Messung | 40 % | 60 % |
|---|---:|---:|
| Vorschub | 2,52 m | 2,52 m |
| Weg von B nach oben seit dem Start | 1.600 m | 2.400 m |
| Lage der Marke B1 relativ zu A1 | 399,7 m tiefer | 400,2 m höher |
| Spalt an A1 | 0 mm | 208,9 mm |
| Gesamte Kontaktkraft je 1 m Tiefe | 6,54 GN | 12,14 GN |

Die Beschriftungen **A1** und **B1** gehören zu den Materialpunkten, die zu Beginn auf ihrer jeweiligen Fläche 1 km oberhalb der Mitte lagen. Um den Spalt an A1 zu messen, suchen wir auf dem verformten Rand von B die Stelle auf Höhe von A1. Dabei kann B1 schon weitergewandert sein.

## Wie liest man die Ebenen?

- **Druck** zeigt die Druckspannung quer zur Fuge. Für die Farbstufen mitteln wir die vorzeichenbehaftete Spannung der angrenzenden Dreiecke nach ihrer Ausgangsfläche und interpolieren zwischen den Knoten. Die Stufen beginnen bei 1, 2, 4, 6, 9 und 12 MPa. Unterhalb von 1 MPa bleibt die Grundfarbe sichtbar. Die gelben Punkte kennzeichnen die Orte der übertragenen Kräfte. Ihre Anzahl hängt vom Netz ab.
- **Netz** zeigt die Dreiecke in ihrer verformten Lage. Die Flächen besitzen getrennte Netze. Die Kontaktpunkte können auf der jeweils anderen Seite zwischen zwei Knoten liegen.
- **Ohne Widerstand** ergänzt bei Belastung die gestrichelten Randlagen, die der Antrieb allein ergeben würde. Der Abstand zur tatsächlichen Kontur macht das elastische Ausweichen sichtbar.
- **Fugenlupe** streckt den markierten 12 m breiten Streifen waagerecht um den Faktor 400. Auch die Netzlinien darin werden gestreckt. Beide Flächen, Marken und Druckfarben folgen derselben Abbildung. Ohne Lupe haben beide Achsen denselben Maßstab.

## Was gibt der Versuch vor?

Die zwei unregelmäßigen Umrisse sind Testgeometrien. Die [Triangulierung](../../src/gradedMesh.js) übernimmt ihre Konturen als feste Kanten. Die einander zugewandten Ränder sind je 8 km lang in der Projektion entlang der Fuge und haben 250 m Knotenabstand. An den fernen Außenrändern halten wir die Knoten ab mehr als 5,9 km Tiefe in Antriebsrichtung fest. Je ein zusätzlicher Halt verhindert eine freie seitliche Verschiebung relativ zum Antrieb.

Die [Zeitsteuerung](../../src/benchView.js) durchläuft 201 Stellungen. Die Versuchszeit t läuft von 0 bis 1. Der Vorschub in Metern ist −2 + (2 + maximaler Vorschub) × sin²(πt). Bei Aufwärtsbewegung beginnt B 2 km unterhalb der gemeinsamen Mittellage und endet 2 km darüber. Zur Gegenprobe lassen sich die Richtung umkehren und der seitliche Versatz abschalten.

Die [Kontaktrechnung aus E2.14](kontaktwechsel.md) bestimmt für jede Stellung neu, wo Kräfte nötig sind, um die Ränder auseinanderzuhalten. Die Antwort jedes Körpers auf eine Einheitslast pro Randknoten berechnen wir beim Start. Aus diesen Antworten setzen wir die elastischen Wege, Auflagerkräfte und Spannungen für die aktuellen Lasten zusammen. Ein [Vergleich mit der vollständigen Lösung](../../test/bench.test.js) prüft beide Seiten. Die Farben fließen in keine Berechnung zurück.

## Welche Fragen bleiben offen?

Die Probe ist eben, reibungsfrei und elastisch. Nach einer Entlastung bleibt keine bleibende Verformung zurück. Der Zeitregler beschreibt einen Versuch und hat keine geologische Zeitskala. Druckfarbe bedeutet hier weder Geländehebung noch Gebirgsbildung. Für die neuen Umrisse gibt es noch keinen Genauigkeitsnachweis über mehrere Netze. [E2.15](freier-rand.md) prüft den freien Rand der rechteckigen Probe aus E2.14. Im visuellen Prüfstand bleiben die Netze während eines Durchlaufs fest.
