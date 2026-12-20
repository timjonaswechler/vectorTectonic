# E2.18 · Wo bleibt die Stauchung?

[Issue #39](https://github.com/timjonaswechler/vectorTectonic/issues/39) · [Versuch öffnen](../../README.md#e218-örtliche-stauchung) · [Berechnung](../../src/localCycle.js) · [Gegenproben](../../test/localCycle.test.js)

**Nach 3 m Vorschub und Zurückfahren auf 0 m bleibt am mittigen Vorsprung ein Spalt von 0,531 m.** Bei erneutem Vorschub auf 0,5 m tragen die Platten noch keine Kontaktkraft. Eine frische Probe trägt bei gleichem Vorschub schon 4,787 GN je Meter Tiefe. Die Zahlen gelten für das Rechennetz der Ansicht mit 500 m Knotenabstand.

## Wo liegt die Spur?

Auf der Karte hat jede Seite 8 × 8 feste Materialzellen. Der erste Index entlang des Randes beginnt unten, die Tiefe zählt ab der Fuge ins Hinterland. Das innere Rechennetz lässt sich einblenden. Die [Ansicht](../../src/localCycleView.js) zeigt die Zellen in ihrer Ausgangskarte und daneben die verschobenen Ränder im selben Höhenbereich. Die Breite des Spalts lässt sich am Profil ablesen. Der Zwischenraum der beiden Karten ist nur ein Abstand im Layout.

Bei 3 m Vorschub bleiben 50 Zellen auf A und 2 auf B gestaucht. Die stärkste bleibende Stauchung beträgt auf A 213,2 mm/km und auf B 27,0 mm/km. Auch das Hinterland von A ist betroffen. Zwei gleich weit vom Rand entfernte Stellen können sich unterschiedlich verhalten. Das Material neben der Spitze gibt nach, während die entfernten Randzellen an den Flanken keine bleibende Stauchung zeigen.

Beim Zurückfahren behalten die Zellen ihre bisherige plastische Stauchung. Die elastischen Wege stellen sich neu ein. Selbst wenn die Fuge keine Kraft mehr trägt, können benachbarte Zellen einander noch belasten. In der zunächst markierten Zelle auf A wechselt die mittlere Spannung von 8,264 MPa Druck zu 0,546 MPa Zug. Die Fuge selbst überträgt keinen Zug.

## Welche Modellregel wurde ergänzt?

Wir verbinden den [beidseitigen Kontakt am Vorsprung](vorsprung.md) mit der [Verfestigung aus E2.17](entlastung.md). Der Vorschub wirkt nur in x-Richtung. Die Dreiecke können auch seitlich ausweichen und scheren. Wir erlauben bleibende Verkürzung nur in x-Richtung unter Druck. Die Testwerte der anfänglichen Fließgrenzen Y sind 4 MPa auf A und 8 MPa auf B. Der Verfestigungsmodul H beträgt 20 GPa.

Pro Zelle speichern wir die dimensionslose bleibende Stauchung b. Sie zählt positiv bei Verkürzung. Die spannungsfreie Längsdehnung ist damit −b. Aus der gesamten Dehnung des Dreiecks folgt die Druckspannung in Pa.

```text
D = E / (1 − ν²)
p = −D · (εxx + ν · εyy + b)
```

Entscheidend ist der nach Ausgangsfläche gewichtete Mittelwert der Dreiecke in einer Zelle. Die 1 km großen Quadrate in Materialkoordinaten sind eine Versuchsannahme. Alle Rechennetze unterteilen diese Quadrate entlang gemeinsamer Kanten. Die Flächengewichte berücksichtigen die Form des Vorsprungs. Anders als bei den [Messflächen aus E2.16](messflaechen.md) beeinflusst das Mittel hier die weitere Rechnung.

1. Wir beginnen mit der bisherigen Stauchung jeder Zelle und lösen das [Kontaktgleichgewicht](../../src/bilateral.js).
2. Übersteigt der mittlere Druck die bisherige Grenze Y + H · b, darf die Zelle weiter nachgeben. Beim Fließen muss ihr neuer mittlerer Druck genau Y + H · b_neu betragen.
3. Der [Gleichungslöser](../../src/elasticity.js) berücksichtigt die bleibende Stauchung in den inneren Kräften. Für fließende Zellen ändern wir zusätzlich die Steifigkeit. Wir lösen erneut, bis Kontaktstellen und fließende Zellen mit der Rechnung übereinstimmen. Eine Zelle, die dafür ihre bisherige Stauchung verringern müsste, scheidet aus der fließenden Menge aus.
4. Erst dann übernehmen wir die neuen Werte in die Geschichte. Die Schwelle von 0,001 Pa verhindert erneutes Fließen durch Rundungsreste. Bei einer Schleife oder nach 32 erfolglosen Versuchen bricht die Rechnung mit einem Fehler ab.

## Gegenproben und Auflösungsgrenze

Bei gerader Fuge ergibt derselbe relative Vorschub wie in E2.17 wieder 5 MPa Druck. Die Stücke sind jetzt 8 statt 10 km lang. Deshalb vergleichen wir 2,4 m mit 3 m Vorschub und 0,4 m mit 0,5 m Restspalt. Die rein elastische Gegenprobe kehrt vollständig zur Ausgangsform zurück. Spiegeln des Vorsprungs spiegelt die Spur beider Seiten. Sechs Schritte von je 0,5 m ergeben beim mittigen Vorsprung dieselbe Stauchung wie der direkte Schritt auf 3 m.

| Knotenabstand | Dreiecke je Zelle | Spalt nach Rückkehr auf 0 m | Kraft bei erneutem Vorschub auf 1 m | Kraft frisch bei 1 m |
|---|---:|---:|---:|---:|
| 1 000 m | 2 | 0,501 m | 5,143 GN | 11,059 GN |
| 500 m | 8 | 0,531 m | 4,745 GN | 10,752 GN |
| 250 m | 32 | 0,539 m | 4,579 GN | 10,565 GN |

Alle Kräfte gelten je Meter mechanischer Tiefe. Bei 3 m Last sind auf allen drei Netzen dieselben Zellen betroffen. Die wieder aufgebaute Kraft unterscheidet sich auf den beiden feineren Netzen um **3,49 %** bezogen auf den größeren Betrag. Damit verfehlt sie das bisherige 1-%-Ziel. Welche Rolle die Auflösung der Fuge und die feste Zellgröße dabei spielen, bleibt offen.

Die Probe ist eben und verwendet kleine Wege mit festen Gegenübern entlang der Fuge. Wir simulieren hier weder dauerhaftes Scheren noch Bruch oder Höhenwachstum. Die Zahlen beschreiben den gewählten mathematischen Versuch.
