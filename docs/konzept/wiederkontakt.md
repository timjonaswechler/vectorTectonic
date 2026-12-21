# E2.19 · Welche Verfeinerung hilft beim Wiederkontakt?

[Issue #40](https://github.com/timjonaswechler/vectorTectonic/issues/40) · [Versuch öffnen](../../README.md#e219-wiederkontakt) · [Berechnung](../../src/recontact.js) · [Gegenproben](../../test/recontact.test.js)

**Ein 1 km breiter Streifen entlang der Fuge genügt in diesem Versuch für weniger als 1 % Kraftunterschied.** Auf jeder Seite braucht das Netz dafür 720 Dreiecke. Das durchgehend feine Vergleichsnetz hat 2 048. Zusätzliche Punkte nur auf der Fuge erhöhen die Abweichung.

## Was wird verglichen?

Wir wiederholen die [örtliche Stauchung aus E2.18](stauchung.md) am mittigen Vorsprung. Wir belasten bis 3 m, fahren auf 0 m zurück und schieben erneut auf 1 m vor. Der Spalt ist der kleinste Abstand der Randknoten bei 0 m. Alle Kräfte gelten bei 1 m erneutem Vorschub je Meter mechanischer Tiefe. Die Materialwerte und die Richtung der bleibenden Stauchung bleiben gegenüber E2.18 unverändert.

### Erste Belastung und Wiederkontakt trennen

Die Zeile legt fest, auf welchem Netz die Stauchung bei 3 m entsteht. Für jede Spalte übernehmen wir dieselben bleibenden Werte je Materialzelle aus dieser Zeile. Auf dem Netz der Spalte berechnen wir sowohl die Entlastung als auch den erneuten Kontakt. Die Materialzellen sind hier 1 km groß. In keinem der beiden Schritte kommt eine weitere bleibende Stauchung hinzu.

| Netz bei 3 m | Netz bei 0 und 1 m | Spalt bei 0 m | Kraft bei 1 m |
|---|---|---:|---:|
| 500 m | 500 m | 0,531 m | 4,745 GN |
| 500 m | 250 m | 0,534 m | 4,643 GN |
| 250 m | 500 m | 0,536 m | 4,681 GN |
| 250 m | 250 m | 0,539 m | 4,579 GN |

Der Wechsel von 500 auf 250 m allein für die erste Belastung senkt die Kraft um 0,064 GN. Wechseln wir nur für Entlastung und erneuten Kontakt, sinkt sie um 0,102 GN. Beide Vergleiche gehen von der ersten Tabellenzeile aus. Der Einfluss der einzelnen Phasen hängt vom Netz der jeweils anderen Phase ab.

### Wie weit reicht die Verfeinerung?

Wir beginnen mit 500 m Knotenabstand und halbieren [gemeinsame Kanten](../../src/refinement.js) auf beiden Platten. Im Streifen liegen die Knoten 250 m auseinander. Auch die angrenzenden Dreiecke übernehmen die geteilten Kanten. Für jede Variante rechnen wir den gesamten Zyklus auf demselben Netz.

| Verfeinerung | Dreiecke je Seite | Kraft bei 1-km-Zellen | Unterschied | Kraft bei 500-m-Zellen | Unterschied |
|---|---:|---:|---:|---:|---:|
| Keine | 512 | 4,745 GN | 3,489 % | 4,558 GN | 2,909 % |
| Nur Fuge | 528 | 4,788 GN | 4,359 % | 4,635 GN | 4,520 % |
| 1 km auf jeder Seite | 720 | 4,612 GN | 0,718 % | 4,460 GN | 0,780 % |
| 2 km auf jeder Seite | 912 | 4,585 GN | 0,134 % | 4,431 GN | 0,121 % |
| Durchgehend 250 m | 2 048 | 4,579 GN | Referenz | 4,426 GN | Referenz |

Für jede Spalte vergleichen wir die Kraft mit der letzten Zeile bei gleicher Materialzellgröße. Wir teilen die absolute Differenz durch den größeren Betrag und runden erst zum Anzeigen. Das 1-%-Ziel beschreibt die Übereinstimmung mit der Referenz. Auch die Referenz ist eine Näherung. Die Anzahl der Dreiecke ist kein Laufzeitmaß.

### Welche Rolle spielen die Materialzellen?

Die [Materialregel](../../src/localCycle.js) mittelt die Spannung über eine feste Fläche und speichert dort einen gemeinsamen Wert für die bleibende Stauchung. Bei 500 m Seitenlänge haben vier kleinere Bereiche jeweils eine eigene Geschichte. Deshalb beginnen wir bei einer anderen Zellgröße mit frischem Material. Auf dem durchgehend feinen Netz ändert sich die Kraft dadurch um 3,35 %. Die Wahl einer geeigneten Fläche bleibt offen.

## Gegenproben und Grenzen

- Bei gerader Fuge bleiben nach 3 m Belastung 0,7 m Verkürzung. Erneuter Vorschub auf 1 m staucht die Proben um 0,3 m elastisch. Aus 0,75 MPa auf 8 000 m² folgen 6 GN. Beide Zellgrößen reproduzieren das Ergebnis beim Wechsel vom groben Netz auf den 2-km-Streifen.
- Die Rechnung prüft in jedem Schritt Spalt, Druckrichtung und beide Auflagerkräfte mit den Toleranzen aus E2.18. Die Tests prüfen außerdem die Abdeckung der Ausgangskarte, gemeinsame Kanten und das Laden älterer Materialzustände.
- Die [interaktive Probe](../../src/localCycleView.js) behält ihre 1-km-Zellen. Sie bietet die örtlichen Netze für eigene Lastfolgen an. Die [Vergleichsansicht](../../src/recontactView.js) verwendet beim Build berechnete Ergebnisse für beide Zellgrößen.
- Die Streifenbreiten sind hier vorgegebene Varianten. Der Versuch bestimmt keine allgemeingültige Verfeinerung für beliebige Randformen, Lastfolgen oder die Kugel.
