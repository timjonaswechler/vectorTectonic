# E2.14 · Wer liegt einer Materialmarke gegenüber?

[Issue #34](https://github.com/timjonaswechler/vectorTectonic/issues/34) · [Versuch öffnen](../../README.md#e214-wechsel-der-kontaktpartner) · [Berechnung](../../src/sliding.js) · [Gegenproben](../../test/sliding.test.js)

**Eine Spitze kann ihr Gegenüber verlieren, während die Flanke weiter Druck überträgt.** Die Marke an der Spitze bleibt Teil von A. Der gegenüberliegende Punkt auf B wechselt mit der Bewegung und kann ganz entfallen. Die Materialgeschichte beider Seiten bleibt dabei erhalten.

## Wie lässt sich der Wechsel prüfen?

Im einfachsten Fall liegen zwei gerade Ränder von je 8 km Länge nebeneinander. Verschieben wir B um 250 m nach rechts, bleiben 7.750 m gemeinsamer Abschnitt. Der Marke bei 0 m auf A liegt der Punkt mit der Ausgangsadresse −250 m auf B gegenüber. Diese Rechnung gilt ohne elastische Verformung. Bei 1 m Öffnung bleibt derselbe Abschnitt gegenüber, seine Kraft ist null.

Bei 3 m Vorschub verformen sich die Ränder zusätzlich. Mit 250 m Knotenabstand wird der gemeinsame Abschnitt 7.750,69 m lang. Der mittleren Marke auf A liegt jetzt die Adresse −249,76 m auf B gegenüber. Die [Ansicht](../../src/slidingView.js) trennt diese Adresse von der ursprünglichen Marke auf B. Die beiden Streifen zeigen die Projektion entlang der Fuge. Den tatsächlichen Spalt quer dazu gibt die Ansicht als Zahl an.

## Wie finden wir die Kräfte?

1. Wie in [E2.13](druckwanderung.md) beträgt der Elastizitätsmodul von A 30 GPa, der von B 60 GPa. Wir teilen den Vorschub gleich auf beide Außenränder auf. B wird zusätzlich als Ganzes parallel zur Fuge verschoben. Diese starre Bewegung trägt nichts zur Dehnung bei.
2. Wir bestimmen den gemeinsamen Abschnitt aus der aktuellen Lage beider Ränder. Jeder Knick von A oder B darin ist ein Prüfpunkt. Zwischen den Knicken ist der Spalt linear. Für eine einzelne gemeinsame Ecke setzen wir die übertragene Kraft in dieser Probe auf null.
3. Liegt der Prüfpunkt zwischen zwei Knoten, interpolieren wir die Ausgangsadresse und verteilen die Last mit denselben Gewichten. Das erhält Kraft und Hebelarm. Die [elastische Rechnung](../../src/elasticity.js) liefert vorab die Antwort auf 1 GN pro Randknoten. Daraus berechnen wir, wie eine Kraft an einem Prüfpunkt alle Spalte verändert.
4. Wir schließen zuerst den größten rechnerischen Durchtritt und lösen das Gleichgewicht der belasteten Punkte. Würde ein Punkt Zug übertragen, nehmen wir ihn bei Entlastung aus der Rechnung. Eine positive Druckkraft setzt einen geschlossenen Spalt voraus.
5. Mit den neuen Kräften rechnen wir beide Körper durch und suchen die Gegenpunkte erneut. Sobald sich die seitlichen Orte um höchstens 1 nm ändern, prüfen wir die Spalte an der endgültigen Geometrie. Nach 24 erfolglosen Durchläufen bricht die Rechnung ab.

Die Gegenprobe mit zwei geraden Rändern ohne Versatz deckte beim 125-m-Netz ein Pendeln um 0,72 µm auf. Nahezu deckungsgleiche Knoten wechselten dabei ihre Lastanteile. Die innere Kraftrechnung prüft Durchdringungen jetzt bis auf 10⁻¹³ m, während die äußere Grenze bei 1 nm bleibt. Diese Zahlen beschreiben den Abbruch des Rechenverfahrens. Die räumliche Genauigkeit hängt weiterhin vom Netz ab.

## Was ändert sich an der versetzten Spitze?

Die Spitze von A liegt bei +2 km. Alle Werte gelten bei 3 m Vorschub und 1 m mechanischer Tiefe. Die angegebene Adresse auf B stammt aus dem Netz mit 250 m Randabstand.

| Versatz von B | Gegenüber der Spitze | Kraft bei 250 m | Kraft bei 125 m |
|---|---:|---:|---:|
| +1.250 m | +751,09 m | 35,202 GN | 35,102 GN |
| +3.500 m | −1.498,12 m | 32,100 GN | 32,065 GN |
| −3.500 m | keines | 14,109 GN | 13,931 GN |
| −5.000 m | keines | 3,193 GN | 2,790 GN |

Bei −3.500 m unterscheiden sich die Kräfte um **1,26 %**, bei −5.000 m um **12,60 %**, jeweils bezogen auf den größeren Wert vor Rundung. Damit überschreiten diese beiden Fälle die Vergleichsgrenze von 1 % aus [E2.9](../../src/contactStudy.js). Die verbleibende Kraft kommt aus dem Kontakt neben der Spitze. [E2.15](freier-rand.md) untersucht die Kraft und die lokale Druckspannung nach zusätzlicher Verfeinerung am freien Ende.

Eine weitere [Gegenprobe](../../test/sliding.test.js) trennt den Verlust des letzten Kontakts von der Unsicherheit der Kraft. Bei −5.500 m Versatz reicht B nur noch bis −1.500 m. Dort liegt der Rand von A um 3,0625 m zurück. Nach 3 m Vorschub bleiben mindestens 62,5 mm Spalt. Auf beiden Netzen fällt die Kraft auf null, obwohl noch 2,5 km der Ränder einander gegenüberliegen.

## Welche Bilanz bleibt erhalten?

Die beiden Auflagerreaktionen müssen die Kontaktkraft mit entgegengesetztem Vorzeichen auf 0,01 N bestätigen. Für das [Material](../../src/material.js) rechnen wir mit den ursprünglichen Adressen und einer beispielhaften Ausgangsdicke von 32 km. Die Volumina von A und B bleiben bei der versetzten Spitze jeweils 2.047,4027 und 2.048 km³. Ein Ende ohne Gegenüber bleibt Teil seiner Materialkarte.

Der [Versuchsaufbau](../../src/slidingStudy.js) vergleicht voneinander unabhängige elastische Gleichgewichte. Wir geben den starren Versatz vor. Die ebenen Ränder müssen sich eindeutig entlang der Fuge ordnen lassen. Kräfte wirken reibungsfrei in der festen Querrichtung. Die Kontaktprüfung gilt für die geraden Netzsegmente. Zwischen den Knoten kann die mathematische Parabel davon abweichen. Reibung, bleibende Verformung und Kontakt auf der Kugel sind offen.
