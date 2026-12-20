# E2.1 · Wie viel gibt jede Seite nach?

[Arbeitspaket #20](https://github.com/timjonaswechler/vectorTectonic/issues/20) · [Ansicht starten](../../README.md#e21-elastische-proben-ausprobieren) · [Versuchsaufbau](../../src/compression.js) · [Dreiecksrechnung](../../src/elasticity.js) · [Tests](../../test/compression.test.js)

Wir prüfen den elastischen Anteil von [B2 und B4](../../vectorTectonic-Start.md#wie-weit-sich-die-kruste-verformt) an zwei gleich großen Rechtecken. **Bei 3 m Vorschub verkürzt sich die weichere Probe A um 2 m und B um 1 m.** Durch den Tausch der Steifigkeiten tauschen auch die Verkürzungen ihre Seiten. Das ist eine Kontrolle der Rechenmethode. Die Verteilung einer örtlichen Last in der Kruste ist noch offen.

## Welche Vorgabe kommt von der Kugel?

Beim [Vorsprung aus E1](erstkontakt.md) trifft die Spitze nach 1,5 Mio. Jahren auf einen Bogen. Von einem Schritt über 2 Mio. Jahre bleiben 500.000 Jahre. Am Treffer zerlegen wir die Relativgeschwindigkeit in Annäherung quer zum Bogen und Gleiten entlang des Bogens. In den ersten 100 Jahren ergeben 30 mm/Jahr genau 3 m Annäherung. 499.900 Jahre bleiben unberechnet.

Für diese Probe übernehmen wir nur den relativen Weg. Wir ersetzen die Spitze und die Gegenseite durch zwei ebene Proben, die sich bereits über die ganze Kante berühren. Im mitbewegten Bezugssystem rücken die äußeren Ränder um je 1,5 m ein. Die gemeinsame Kante darf sich verschieben. Ihr Weg und die Bewegung aller inneren Punkte folgen aus der Rechnung. Die Kugelgeometrie bleibt unverändert.

## Wie prüfen wir die Verformung?

Die frei gewählten Proben sind jeweils 10 km lang und 5 km breit. Wir rechnen für 1 m Tiefe mit Elastizitätsmodulen von 30 und 60 GPa und einer Querkontraktionszahl von 0,25. Diese Zahlen sind Testwerte. Wir lösen jedes statische Gleichgewicht ausgehend von der unbelasteten Form.

**Von Hand** haben beide Proben dieselbe Querschnittsfläche und übertragen dieselbe Kraft. Für den Betrag des Drucks gilt bei freier Querdehnung und rein axialer Belastung

```text
p = E_A · Verkürzung_A / Länge_A = E_B · Verkürzung_B / Länge_B
Verkürzung_A + Verkürzung_B = 3 m
```

Daraus folgen 2 m und 1 m, 6 MPa Druck und je 30 GN in entgegengesetzter Richtung. A wird um 0,25 m breiter, B um 0,125 m. Ein eindimensionales Federmodell genügt für die Verkürzung. Für das seitliche Ausweichen und die nächste Prüfung im Hinterland brauchen wir die Bewegung in zwei Richtungen.

**Im Netz** trägt jeder Punkt zwei Verschiebungskomponenten. Wir verwenden [lineare Dreiecke mit konstanter Dehnung, Universität Memphis](https://www.ce.memphis.edu/notes/presentations/chapter_06a.pdf) und einen [ebenen Spannungszustand, FEniCS](https://comet-fenics.readthedocs.io/en/latest/demo/elasticity/2D_elasticity.py.html#constitutive-relation). Benachbarte Dreiecke teilen sich die Knoten. Die Gleichungen aller Dreiecke ergeben gemeinsam das Kräftegleichgewicht. An jedem Außenrand fixieren wir zusätzlich die seitliche Bewegung eines einzigen Punkts in der Mitte. So bleibt die Querdehnung frei.

Bei positivem Vorschub teilen sich gegenüberliegende Knoten an der Fuge nur die Verschiebung quer zum Rand. Die Kräfte bleiben für beide Seiten einzeln messbar. Bei null Vorschub berühren sich die Ränder druckfrei. Bei negativem Vorschub entsteht eine Lücke, beide Proben folgen ihrem Antrieb unverformt. Für diese Geometrie wissen wir vorab, dass die gesamte Kante gleichzeitig schließt. Die [reibungsfreien Kontaktbedingungen von Yastrebov, Gl. 4.38](https://cmet.yastrebov.fr/Lectures/Yastrebov_NMCM_Wiley_ISTE.pdf#page=143) prüfen wir an jedem Knotenpaar. Druck ist hier als positiver Betrag angegeben.

## Was verraten die Gegenproben?

- Bei 2, 4 und 8 Reihen bleiben Druck und Verkürzungen gleich. Die erwarteten Verschiebungen sind linear und lassen sich schon auf dem gröbsten Netz darstellen. Der Test sagt noch nichts über die nötige Auflösung an einer Spitze aus.
- Verdoppeln wir beide Elastizitätsmodule, bleibt die Verteilung gleich und der Druck verdoppelt sich. Beim reibungsfreien Gleiten bleibt der Druck unverändert. Eine gesonderte Scherprobe prüft die Reaktion **innerhalb** eines Dreiecks.
- Halten wir die Außenkanten fest, bleibt der Druck bestehen. Bei halbem Vorschub halbiert er sich. Bei vollständiger Entlastung verschwinden die Verkürzungen. Diese Rückkehr folgt aus der rein elastischen Annahme. Der Versuch enthält keine Zeitentwicklung, bleibende Verformung oder Bruchregel.

## Anschluss für E2.2

`contactDrive(step, years)` erwartet einen einzelnen Treffer Spitze gegen Bogen aus E1 und einen Zeitraum innerhalb der Restzeit. Es gibt den lokal linearisierten Vorschub `approach` und das Gleiten `slide` in Metern sowie `remainingYears` zurück. `compress({ approach, slide, youngA, youngB, poisson, rows })` erwartet absolute Wege ab Berührung und Elastizitätsmodule in Pa. Es liefert die Verschiebungen und Randkräfte beider Proben, den Spalt in m und den mittleren Druck in Pa. Ungültige Eingaben lösen Fehler aus. Die Grenze von 0,1 % der jeweiligen Abmessung ist eine gewählte Beschränkung für kleine Wege. Beim Gleiten halten wir die Knotenpaare der Ausgangsform fest.

Für E2.2 wollen wir nur einen Teil einer Kante belasten und die Abstände von Marken an der Laststelle, seitlich und im Hinterland vergleichen. Die starre Zuordnung der gesamten Fuge aus dieser Probe eignet sich dafür nicht. Der [Gleichungslöser](../../src/elasticity.js) nutzt seit [E2.11](kontaktrunden.md) gemeinsame Arbeitsfelder für die jeweils gekoppelten Zeilen. Der beidseitige Kontakt am Vorsprung und die Bilanz aus Fläche, Dicke und Materialmenge bleiben weitere Schritte.
