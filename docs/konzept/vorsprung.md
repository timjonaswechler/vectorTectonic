# E2.3 · Welche Teile beider Ränder tragen?

[Arbeitspaket #22](https://github.com/timjonaswechler/vectorTectonic/issues/22) · [Ansicht öffnen](../../README.md#e23-kontakt-am-vorsprung) · [Kontaktrechnung](../../src/bilateral.js) · [Elastische Dreiecke](../../src/elasticity.js) · [Gegenproben](../../test/bilateral.test.js)

Wir schieben zwei elastische Proben mit je 8 km Länge und 8 km Breite aufeinander zu. Ab der ersten Berührung geben wir nur den Weg der beiden Außenränder vor. Der Druck, die tragenden Stellen und die Verformung beider Proben ergeben sich gemeinsam aus dem Gleichgewicht. Alle Maße und Steifigkeiten sind Versuchswerte.

## Warum vorne mehr Weg möglich ist, obwohl die Spannung gleich bleibt

In [E2.2](kraftuebertragung.md) drückt eine Last von 6 MPa auf den gesamten Rand einer homogenen Probe. Die gegenüberliegende Kante ist in Druckrichtung gehalten. Der Querschnitt ist konstant und die Probe kann seitlich ausweichen. In diesem statischen Fall überträgt jeder Querschnitt dieselbe Kraft. Es gibt keine zusätzliche verteilte Last, die unterwegs einen Teil davon aufnimmt.

- **Verschiebung** beschreibt den Weg eines einzelnen Punkts. Der vordere Rand wandert 1,60 m, die Mitte 0,80 m und der gehaltene Rand 0 m.
- **Verkürzung** misst, wie viel näher sich zwei Marken kommen. Im ersten Kilometer beträgt die Differenz 1,60 − 1,40 = 0,20 m. Im letzten Kilometer sind es 0,20 − 0 = 0,20 m.
- **Druckspannung** beschreibt die Druckkraft je Fläche senkrecht zur Belastung. In dieser Probe beträgt sie in jedem Querschnitt 6 MPa.

Bei einer örtlichen Last können sich die Kräfte innerhalb der Probe seitlich verteilen. In der Mitte hinter dem Vorsprung nimmt die Druckspannung in unserem Versuch ab. An den Flanken kann sie weiter hinten zunehmen. Eine allgemeine Abnahme mit der Entfernung ist keine Modellregel.

## Vom ersten Treffer zur Belastung

Wir verwenden für den [Erstkontakt auf der Kugel](erstkontakt.md) einen flach gerundeten Vorsprung gegenüber einem geraden Rand. Die Spitze liegt auf dem Äquator. Sie startet 45 km vor der Gegenseite. Die beiden Stücke bewegen sich dort mit 20 und 10 mm/Jahr aufeinander zu. Der Treffer erfolgt nach 1,5 Mio. Jahren. Von der verbleibenden halben Million Jahre nutzen wir für die Standardprobe die ersten 100 Jahre, also 3 m Annäherung. Die gerade Kontrolle verwendet denselben Weg.

Wir wechseln am Treffer in ein lokales ebenes Koordinatensystem. Die x-Achse zeigt von A nach B, die y-Achse verläuft entlang der Fuge. Der Anfangsspalt ist durch das Testprofil gegeben. Bei seitlichem Abstand d zur Spitze gilt `g₀ = 1 m · (d / 2.000 m)²`. Jede Netzstufe tastet dieselbe Parabel neu ab. Die Verschiebung der Spitze nach oben oder unten im Versuchsfenster ändert den Abstand zu den freien Seitenrändern. Bei der geraden Kontrolle ist der Anfangsspalt überall null.

Die äußeren Ränder bewegen sich je um den halben Vorschub nach innen. An jedem Außenrand verhindert eine mittlere Marke die starre seitliche Verschiebung. Alle anderen Marken dürfen seitlich ausweichen. Wie in [E2.1](elastizitaet.md) rechnen wir mit ebenem Spannungszustand, Querkontraktionszahl 0,25 und 1 m Tiefe. Die Elastizitätsmodule sind 30 GPa für A und 60 GPa für B.

## Wie sich die Fuge schließt

Die Rechnung folgt den [reibungsfreien Kontaktbedingungen von Yastrebov, Gleichung 4.38](https://cmet.yastrebov.fr/Lectures/Yastrebov_NMCM_Wiley_ISTE.pdf#page=143) und prüft iterativ die [Menge der aktiven Kontakte](https://cmet.yastrebov.fr/Lectures/Yastrebov_NMCM_Wiley_ISTE.pdf#page=180).

1. Bei jedem Paar gegenüberliegender Randpunkte schätzen wir zunächst, ob der Vorschub allein den Spalt schließen würde.
2. Für geschlossene Paare gilt `g = g₀ + uBx − uAx = 0`. Das koppelt nur den Weg quer zur Fuge. Die tangentialen Bewegungen bleiben unabhängig. Wir lösen beide Körper gemeinsam.
3. Würde ein Paar Zug übertragen, lösen wir es. Würde sich ein offenes Paar durchdringen, schließen wir es. Die Lösung wird wiederholt, bis die Auswahl stabil ist. Bei einer Schleife bricht die Rechnung mit einem Fehler ab.
4. Eine unzulässige Überdeckung über 1 nm oder Zug über 0,01 N zählt als Verletzung. Die Tests prüfen die Kräfte beider Seiten einzeln, die freien Flanken und das Gleichgewicht an den Außenrändern.

Für die **tragende Breite** zählt zu jedem belasteten Knoten der Abschnitt bis zur Mitte zwischen ihm und seinen Nachbarn. Die Summe ist eine Schätzung. Schon ein einzelner tragender Knoten erhält so eine endliche Breite. Die Lage der resultierenden Kraft berechnen wir unabhängig davon als kraftgewichtetes Mittel der y-Positionen.

## Was wir messen

Die weißen Messstrecken liegen in beiden Proben jeweils 0–1, 2–3 und 5–6 km hinter der Fuge im Referenznetz. Für die Verschiebung lesen wir den horizontalen Weg der jeweils fugennäheren Marke ab. Für die Verkürzung verwenden wir die Differenz beider horizontaler Wege in Druckrichtung. Für die Druckspannung mitteln wir die Spannung der Dreiecke nach ihrer Fläche in einem 2 km breiten Streifen um jede Strecke. Im [ebenen Spannungszustand](https://comet-fenics.readthedocs.io/en/latest/demo/elasticity/2D_elasticity.py.html#constitutive-relation) gilt bei positiv angegebener Druckspannung `−E · (εxx + ν εyy) / (1 − ν²)`. Diese Mittelwerte im Material unterscheiden sich vom Kontaktdruck direkt an der Fuge.

**Gerade Kontrolle** · Bei 3 m Vorschub verkürzt sich A um 2 m und B um 1 m. Wegen der Länge von je 8 km ergeben sich 250 und 125 mm pro Kilometer. Die gemeinsame Druckspannung beträgt 7,5 MPa. Anders als bei E2.2 geben wir hier den Weg vor. Die Höhe der Spannung ist ein Ergebnis.

**Mittiger Vorsprung bei 3 m Vorschub, zweimal regional verfeinert, mittlere Messreihe**

| Messgröße | 0–1 km | 2–3 km | 5–6 km |
|---|---:|---:|---:|
| Druckspannung A in MPa | 11,10 | 8,15 | 5,68 |
| Druckspannung B in MPa | 11,10 | 8,15 | 5,68 |
| Verkürzung A in mm | 351,49 | 286,42 | 201,92 |
| Verkürzung B in mm | 175,76 | 143,21 | 100,96 |

**Wie stabil ist der Kontakt?** Die regionalen Durchgänge verwenden die [Dehnungsunterschiede aus E2.2](kraftuebertragung.md). Wir übernehmen die Markierungen beider Seiten in ein gemeinsames Referenznetz. So passen die Abtastpunkte entlang der Fuge zusammen. Die Zahl der Dreiecke umfasst beide Proben.

| Netz | Dreiecke | Geschätzte Breite | Kraft bei 1 m Tiefe |
|---|---:|---:|---:|
| Grob | 256 | 5,00 km | 41,00 GN |
| Einmal regional | 536 | 4,50 km | 40,76 GN |
| Einmal überall | 1.024 | 4,50 km | 40,69 GN |
| Zweimal regional | 1.636 | 4,25 km | 40,55 GN |

Die Kontaktmitte bleibt hier bei y = 0. Die Gesamtkraft ändert sich weniger als die Breite. Nach der zweiten regionalen Teilung ist das Netz am Kontakt feiner und insgesamt größer als das einmal überall geteilte Netz. Die Breite ist noch nicht auf einen eindeutigen Wert eingegrenzt. Für die mittige und die nach oben versetzte 3-m-Probe prüfen wir als vorläufige Vergleichsgrenzen 500 m Breitenunterschied und 2 % Kraftunterschied gegenüber der ersten gleichmäßigen Teilung.

## Grenzen und nächste Prüfung

Die Rechnung gilt für flache Profile und kleine Wege. Sie ordnet die Punkte anhand ihrer ursprünglichen y-Koordinaten zu. Die Zeichnung überhöht horizontale Wege und den Anfangsspalt 300-fach und lässt y auf der Ausgangshöhe. So bleibt die Fuge lesbar. Die berechnete Querbewegung geht in die Spannungen ein.

Jede Laststufe beginnt mit derselben unbelasteten Form. Es gibt keine bleibende Verformung, Subduktion oder Rückwirkung auf die Plattendrehung. Der volle geologische Zeitschritt bleibt offen. E2.4 soll prüfen, wie sich Fläche, Dicke und Herkunft bei einem Netzwechsel verfolgen lassen. Dabei müssen wir auch den Unterschied zwischen einer feineren Abtastung des gekrümmten Rands und einer tatsächlichen Materialänderung erfassen.
