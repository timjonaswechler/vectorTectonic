# E2.20 bis E2.23 · Kollision auf der Kugel

[Issue #41](https://github.com/timjonaswechler/vectorTectonic/issues/41) · [Prüfstand öffnen](../../README.md#e220-bis-e223-kollision-auf-der-kugel) · [Berechnung](../../src/orbitCycle.js) · [Gegenproben](../../test/orbitCycle.test.js)

**Was bleibt, wenn sich die Flächen wieder trennen?** Im Versuch mit mittigem Vorsprung bleiben nach 3 m Vorschub und Rückkehr auf 0 m insgesamt 52 von 128 Materialzellen verkürzt. Die Kontaktkraft ist dann null. Beim nächsten Vorstoß müssen die Flächen erst wieder einen Spalt von rund 54 cm schließen. Die rein elastische Gegenprobe berührt sich bereits bei 0 m.

## E2.20 · Wie kommt die Bewegung in die Rechnung?

Zwei je 8 × 8 km große Vektorflächen haben anfangs 1,5 m Abstand an der Spitze. Die [Erstkontaktsuche](../../src/contact.js) dreht ihre Randpolygone um eine gemeinsame lokale Nordachse gegeneinander. Aus der Entfernung bis zur ersten Berührung folgt der Nullpunkt des Vorschubs. Bei einem relativen Tempo von 30 mm pro Jahr ist er nach 50 Jahren erreicht. Ein Zeitschritt darf ihn überschreiten.

Die Rechnung verwendet eine mitbewegte Kugelkarte mit Radius R = 6 371 km. Auch am geografischen Nordpol liegt die Mitte der Probe auf dem **lokalen** Äquator. Eine gemeinsame Drehung ändert die Weltposition aller Knoten und lässt den Materialzustand unverändert.

In den Kartenkoordinaten x = Rλ und y = Rφ sind u und v die Verschiebungen in Metern. Mit c = cos φ hat ein Weg dx in Längsrichtung die physische Länge c dx. Die [Dreiecke](../../src/elasticity.js) verwenden im Schwerpunkt die linearisierte Dehnung

- εₓₓ = ∂u/∂x − v tan(φ)/R
- εᵧᵧ = ∂v/∂y
- 2 εₓᵧ = c ∂u/∂y + (∂v/∂x)/c

Elastische Steifigkeit und Zellmittel verwenden das Flächenelement c dx dy. Die [Kontaktrechnung](../../src/bilateral.js) koppelt die Längswege gegenüberliegender Knoten derselben Ausgangsbreite. Querbewegung bleibt frei. Der Prüfstand multipliziert den berechneten Kartenspalt mit c und teilt die zugehörige generalisierte Kraft durch c. Die resultierende Kontaktkraft summiert die Beträge der Druckkräfte bei 1 m mechanischer Dicke. Die Kraftbilanz an den Außenrändern wird in den ursprünglichen Kartenkoordinaten geprüft.

## E2.21 · Wann wird das Netz feiner?

1. Eine Vorrechnung auf 182 Dreiecken je Seite liefert die Dehnung beider Flächen, den Randdruck und eine vorläufige Stauchung. Ohne örtliche Dehnungsunterschiede genügt im unbelasteten Fall dieses Netz.
2. Wie in [E2.7](dreiecksnetz.md) erzeugen wir ein neues [Delaunay-Netz](../../src/gradedMesh.js) mit örtlich verschiedenen Punktabständen. An jeder inneren Kante zählt der größere Dehnungssprung Δ beider Seiten. Die Zielweite beträgt 650 m / (1 + Δ / 0,0001), mindestens 125 m. Beim Weg von einer Quelle ins Hinterland darf sie pro Meter um 0,1 m wachsen. Der kleinste örtliche Vorschlag gewinnt.
3. Am Rand tragen die Knotenspannung p und die größte bleibende Stauchung b der angrenzenden Zellen beider Seiten zur Auflösung bei. Ihr Vorschlag für das angrenzende Innere beträgt 250 m / (1 + |p| / 5 MPa + b / 0,0001), mindestens 125 m. Die Randkurve selbst beginnt unter Last mit 250 m und sonst mit 500 m Abstand. So liegt die Spitze immer auf einem Knoten.
4. Die [Profilprüfung aus E2.8](nachverfeinerung.md) sucht zwischen den Knoten die kleinste Lücke der gekrümmten Profile. Bei mehr als 1 mm Überlappung teilen wir die betroffenen Abschnitte und bei Bedarf benachbarte Kanten. Beide Seiten werden bei gleichem Vorschub erneut gelöst. Bei 3 m am mittigen Vorsprung sinkt die Überlappung so von 3,906 auf 0,977 mm. Die Zahl der Dreiecke steigt in dieser Runde von 746 auf 796 je Seite. Schlägt die Prüfung auch an der Auflösungsgrenze fehl, bleibt der letzte gültige Zustand erhalten.

Alle Zwischenschritte beginnen mit der Materialgeschichte vor dem Lastschritt. Nur die endgültige Lösung schreibt sie fort. Beim Entlasten darf das Netz wieder gröber werden. In der plastischen Probe braucht die bleibende Verformung weiter örtliche Auflösung. Die rein elastische Probe kehrt nach dem Öffnen auf 182 Dreiecke je Seite zurück.

Die Zielweiten und Skalierungen sind numerische Versuchsparameter. Für die Gegenprobe durchläuft ein Netz mit durchgängig 250 m Abstand dieselbe Lastfolge mit eigener Materialgeschichte. Beide Rechnungen verwenden die Kugelmetrik und dieselben Zellgrößen.

| Vorschub | Spitze | Dreiecke je Seite | Abgestuft | Durchgehend fein, 2 048 Dreiecke | Unterschied |
|---|---|---:|---:|---:|---:|
| Kraft bei 3 m | mittig | 796 | 34,327 GN | 34,282 GN | 0,13 % |
| Spalt nach Rückkehr auf 0 m | mittig | 618 | 0,537 m | 0,539 m | 0,37 % |
| Kraft bei erneuten 1 m | mittig | 656 | 4,605 GN | 4,579 GN | 0,56 % |
| Kraft bei 3 m | 2 km versetzt | 738 | 27,424 GN | 27,348 GN | 0,28 % |
| Spalt nach Rückkehr auf 0 m | 2 km versetzt | 561 | 0,593 m | 0,595 m | 0,34 % |
| Kraft bei erneuten 1 m | 2 km versetzt | 651 | 3,263 GN | 3,240 GN | 0,70 % |

Die Unterschiede beruhen auf ungerundeten Werten. Das 1-%-Ziel gilt für diese sechs Vergleiche. Es belegt keine allgemeine Genauigkeit einzelner Spannungen oder der geologischen Entwicklung.

## E2.22 · Welche Daten überleben den Netzwechsel?

Je Seite haben 64 Materialzellen von 1 km Seitenlänge je einen Wert für die bleibende Längsstauchung aus [E2.18](stauchung.md). Das freie Rechennetz kann die Zellgrenzen kreuzen. Dazu [schneiden wir jedes Dreieck](../../src/materialCells.js) in der unverformten Materialkarte mit den überdeckten Zellen. Die Flächenanteile gewichten die Beiträge zur Zellspannung und zur Knotenlast. Die Summe aller Anteile eines Dreiecks muss eins ergeben. Jede Zelle behält ihre eigene Stauchung.

Der gespeicherte Lauf enthält Zeit, Vorschub, Orientierung, Materialzustand vor und nach dem letzten Lastschritt und Ereignisse. Dadurch lässt sich der letzte Netzaufbau reproduzieren. Beim Import eines Laufs aus Version 1 dient der dort gespeicherte Materialzustand als Eingang für die neue Rechnung. Spannungen und bleibende Stauchung können sich dabei ändern. Die Ansicht zeigt die Umrechnung an.

Die Gegenprobe vergleicht nach einer Drehung und Entlastung vier weitere Lastwechsel mit einem ununterbrochenen Lauf. Alle Zellwerte, Ereignisse und weiteren Kräfte stimmen überein.

Die Zeiten für Öffnung und erneuten Kontakt folgen aus der freien Gleichgewichtslage mit der jeweiligen Vorgeschichte. Beim Öffnen zählt das zuletzt belastete Netz, beim Schließen das Zielnetz. Das Vergröbern kann den Spalt um wenige Millimeter ändern. Die angezeigten Ereigniszeiten sind entsprechend Näherungen.

## E2.23 · Wie lese ich den Prüfstand?

Die Markierung auf der drehbaren Kugel kennzeichnet die Mitte der Probe. Rechts zeigt eine mitbewegte Kamera die Knoten und Flächen in orthografischer Projektion. Die Option **Längswege ×200** überhöht den Rücksprung am Rand und die Längsverschiebung. Alle Zahlen beziehen sich auf die tatsächlichen Modellwege. Die gelbe Linie markiert die Randabschnitte, die gerade eine Kraft übertragen.

Unter **Beide Netze** zeigen die dunklen Linien die Dreiecke und die hellen Linien die Materialzellen. Die Zahlen zur Nachverfeinerung vergleichen die Runden innerhalb des aktuellen Schritts. Die Farben zeigen je nach Auswahl die mittlere Längsspannung oder bleibende Stauchung jeder Materialzelle. Ein Klick verfolgt dieselbe Zelle beim Netzwechsel. Das Halten des Antriebs lässt die Zeit bei festem Weg weiterlaufen. **Pause** hält die Zeit an. Die Zielknöpfe ändern den Antrieb bis zum gewünschten Vorschub. Die [Rechnung im Hintergrund](../../src/orbitWorker.js) bestimmt in jedem Schritt die Antwort beider Flächen.

## Grenzen

Die Parameter sind Modellannahmen. Die Probe untersucht kleine Verschiebungen zwischen −2 und +6 m bei vorgegebenem Fernantrieb, reibungsfreiem Kontakt und bleibender Stauchung in einer Richtung. Für große seitliche Verschiebungen müssten wir die Kontaktpartner neu bestimmen. Die Größe der Materialzellen bleibt wie in [E2.19](wiederkontakt.md) offen. Freie Plattenbewegung, wechselnde Plattengrenzen und Gebirgsbildung sind weitere Aufgaben.
