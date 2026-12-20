# E2.17 · Was bleibt nach der Entlastung?

[Issue #38](https://github.com/timjonaswechler/vectorTectonic/issues/38) · [Versuch öffnen](../../README.md#e217-belasten-und-entlasten) · [Berechnung](../../src/loadCycle.js) · [Gegenproben](../../test/loadCycle.test.js)

**Nach 3 m Vorschub federn 2,5 m zurück. Probe A bleibt 0,5 m kürzer.** Bei 0,5 m Restvorschub berühren sich die Enden noch druckfrei. Kehren die Außenränder in ihre Ausgangslage zurück, öffnet sich ein 0,5 m breiter Spalt.

## Ein Stück Material mit Vorgeschichte

Wir untersuchen die Frage aus [B4](../../vectorTectonic-Start.md#b4) an den zwei gleich langen Proben aus [E2.1](elastizitaet.md). Der Vorschub ist die Summe der beiden Wege der Außenränder ab der ersten Berührung. Jede Seite übernimmt die Hälfte des Antriebs. Wie weit sich jedes Materialstück dabei verkürzt, ergibt sich aus dem gemeinsamen Druck.

Wir wählen eine eindimensionale Regel für Druck. Die bleibende Verkürzung jeder Seite erhöht deren Fließgrenze. Das nennen wir hier lineare Verfestigung. Beim Entlasten geht nur der elastische Anteil zurück. Bei offener Fuge übertragen die Seiten keinen Zug. Ein Schritt entspricht einer monotonen Änderung des Vorschubs. Jeder Richtungswechsel braucht einen eigenen Schritt.

| Testwert | A | B |
|---|---:|---:|
| Ausgangslänge L | 10 km | 10 km |
| Elastizitätsmodul E | 30 GPa | 60 GPa |
| Anfängliche Fließgrenze Y | 4 MPa | 8 MPa |
| Verfestigungsmodul H | 20 GPa | 20 GPa |

Die Parameter sind frei gewählt. Die [Messflächen von E2.16](messflaechen.md) zeigen, wie empfindlich ein örtlicher Spannungswert auf die Auswertung reagiert. Für diese Gegenprobe arbeiten wir deshalb mit gleichförmigem Druck und einer bekannten Handrechnung.

## Wie bestimmt der Löser den Druck?

Für jede Seite bezeichnet b die bisherige bleibende Verkürzung in m. Druck p und Verkürzung zählen positiv. Wir rechnen intern in m und Pa.

```text
Aktuelle Fließgrenze        R = Y + H · b / L
Elastische Verkürzung       e = L · p / E
Neue bleibende Verkürzung   b_neu = b + L · max(0, p − R) / H
```

Ist der Vorschub kleiner als die Summe der bisherigen bleibenden Verkürzungen, ist die Differenz der Spalt. Der Druck ist dann null. Andernfalls müssen beide Verkürzungen zusammen genau den Vorschub ergeben.

```text
Vorschub = e_A + b_neu_A + e_B + b_neu_B
```

Der Löser setzt zunächst nur die elastische Nachgiebigkeit beider Seiten an. Überschreitet der errechnete Druck die niedrigere Grenze, wächst die Nachgiebigkeit für den darüber hinausgehenden Weg um L/H. An der zweiten Grenze gilt dieselbe Regel. So kann auch ein großer Schritt beide Grenzen überqueren. Die Materialwerte und die beiden bleibenden Wege reichen aus, um den nächsten Zustand zu berechnen.

## Handrechnung für eine frische Probe

Bei 1 MPa verkürzen sich beide Proben elastisch zusammen um 0,5 m. Bei 4 MPa sind somit 2 m Vorschub erreicht. Oberhalb davon kommt auf A pro weiterem MPa eine bleibende Verkürzung von 0,5 m hinzu. Der dritte Meter erhöht den Druck daher um 1 MPa auf 5 MPa. Bei 6 m Vorschub erreicht auch B seine Grenze von 8 MPa.

| Schritt in dieser Reihenfolge | Vorschub | Druck | Elastisch gesamt | Bleibend A | Bleibend B | Spalt |
|---|---:|---:|---:|---:|---:|---:|
| Belasten | 3 m | 5 MPa | 2,5 m | 0,5 m | 0 m | 0 m |
| Halten | 3 m | 5 MPa | 2,5 m | 0,5 m | 0 m | 0 m |
| Druck abbauen | 0,5 m | 0 MPa | 0 m | 0,5 m | 0 m | 0 m |
| Außenränder zurückfahren | 0 m | 0 MPa | 0 m | 0,5 m | 0 m | 0,5 m |
| Erneut vorschieben | 1 m | 1 MPa | 0,5 m | 0,5 m | 0 m | 0 m |
| Neues Maximum | 9 m | 10 MPa | 5 m | 3 m | 1 m | 0 m |

Bei 1 m Vorschub trägt eine frische Probe 2 MPa. Im zweiten Durchgang braucht es erst 0,5 m, um den Spalt zu schließen. So lässt sich die frühere Belastung bei identischem Antrieb nachweisen. Die [Ansicht](../../src/loadCycleView.js) berechnet die beiden Vergleichskurven aus getrennten Zuständen. Nur die Bedienung verändert die Vorgeschichte.

## Gegenproben und Grenzen

- Rein elastisch liefert der Löser bei 3 m wieder die 6 MPa aus E2.1. Die ursprüngliche Länge kehrt vollständig zurück.
- Beim Vertauschen der Materialien tauschen die bleibenden Wege ihre Seiten. Gleiche Fließgrenzen erlauben gleichzeitiges Fließen.
- Auch nach Speichern und Laden sowie 100 Wiederholungen bis zum bisherigen Maximum bleibt die Verkürzung bei 0,5 m. Die Rechnung mit 200 Teilschritten je Weg stimmt an den Umkehrpunkten mit der Rechnung in großen Schritten überein.

Die Probe hat keine zeitabhängige Entspannung, keine Scherung und keine räumliche Verteilung innerhalb einer Seite. Eine Verkürzung allein legt weder Fläche noch Krustendicke fest. Für eine örtliche Anwendung müssen wir die bleibende Verformung an Materialadressen führen und ihre Rückwirkung auf die nächste Kontaktrechnung prüfen.
