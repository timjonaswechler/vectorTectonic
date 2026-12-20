# E2.10 · Wo helfen zusätzliche Punkte?

[Issue #30](https://github.com/timjonaswechler/vectorTectonic/issues/30) · [Versuch öffnen](../../README.md#e210-lastübergänge-und-verformung-im-inneren) · [Berechnung](../../src/contactRefinement.js) · [Tests](../../test/contactRefinement.test.js)

**Bei 3 und 1,5 m Vorschub hilft die Kombination aus feineren Lastübergängen und feineren Innenkanten.** Bei 0,1 m Vorschub bleibt die Kraft empfindlich gegenüber dem Netz. Eine einzelne zusätzliche Runde genügt also noch nicht als allgemeine Regel für schwache Kontakte.

## Was wird verfeinert?

Wir verwenden dieselben drei Ausgangsnetze und die beiden feinsten Stufen aus [E2.9](kontaktgenauigkeit.md). Ein Lastübergang liegt zwischen einem drucktragenden und einem freien Knoten der Fuge. Die Kraftgrenze für einen tragenden Knoten bleibt bei 0,01 N je Meter Tiefe.

1. **Ohne** übernimmt die unveränderte Lösung aus E2.9.
2. **Nur Übergänge** halbiert jede Kante mit Lastwechsel einmal. Hier darf ein Abstand von 62,5 m für diese zusätzliche Messung auf 31,25 m sinken. Die Untergrenze der [automatischen Profilprüfung](nachverfeinerung.md) bleibt unverändert.
3. **Nur Inneres** misst an jeder gemeinsamen Dreieckskante den Unterschied der Dehnungen zwischen den beiden Nachbarn. Wir nehmen den größeren Wert der beiden Körper und multiplizieren ihn mit der Kantenlänge in der Materialkarte. So erhält eine lange Kante bei gleichem Dehnungsunterschied mehr Gewicht. Ab einem Viertel des Spitzenwerts teilen wir die Kante. Das ist eine Versuchsannahme. Dehnungssprünge bis 10⁻¹² behandeln wir als Rundungsreste. Die [Unterteilung](../../src/refinement.js) erhält alle Randpunkte.
4. **Beides** übernimmt genau die beiden Punktmengen aus derselben Ausgangslösung. Die Auswahl erfolgt vor der Neuberechnung. So können wir die Wirkung der beiden Eingriffe vergleichen.

Jedes veränderte Netz erhält eine eigene Gleichgewichtslösung bei unverändertem Vorschub. Die [Datenlayer](datenlayer.md) für die Anzeige bestimmen keine dieser Änderungen. Der [Gleichungslöser](../../src/elasticity.js) speichert die Kopplungen der Dreiecke dünn besetzt und die freie Matrix nach Zuordnung der Kontaktpaare als Bandmatrix. Die Kontaktregel bleibt gleich.

## Ergebnisse der kombinierten Verfeinerung

| Vorschub am Vorsprung | Kraftstreuung vorher | Kraftstreuung danach | Breitendifferenz vorher | Breitendifferenz danach |
|---|---:|---:|---:|---:|
| 3 m | 0,675 % | 0,277 % | 187,5 m | 93,75 m |
| 1,5 m | 1,491 % | 0,797 % | 125 m | 93,75 m |
| 0,1 m | 9,324 % | 4,755 % | 125 m | 62,5 m |

Für jede Variante gilt die [Auswertung aus E2.9](../../src/contactStudy.js). Wir messen die Spannweite zwischen drei Netzen je Stufe sowie die Änderung von 125 auf 62,5 m je Netz. Von diesen fünf Vergleichen nehmen wir für Kraft und Breite jeweils den größten Unterschied. Die Grenzen bleiben bei 1 % und 125 m. Bei der Kraft teilen wir durch den größten Betrag im jeweiligen Vergleich.

**Wie stark ändert die Verfeinerung eine einzelne Lösung?** Bei 3 m Vorschub auf der feinsten örtlichen Stufe verschiebt sich das geschätzte Ende der Druckzone von 2.062,5 auf 2.187,5 m ab der Mitte. Über beide Flanken wächst die Breite von 4.125 auf 4.375 m. Diese Änderung um 250 m ist größer als die verbleibende Streuung von 93,75 m zwischen den verfeinerten Netzen. Die Übereinstimmung der Netze allein belegt daher keine genaue Lösung.

## Warum beide Prüfungen nötig sind

**Nur die Übergänge** zu halbieren lässt bei 3 m Vorschub eine Breitendifferenz von 187,5 m bestehen. Bei 1,5 m streut die Kraft weiterhin um 1,485 %. Der Abstand der Randpunkte allein erklärt die Unterschiede nicht.

**Nur das Innere** zu teilen senkt bei 1,5 m Vorschub die Kraftstreuung auf 0,819 %. Im örtlichen Netz auf der 125-m-Stufe dehnt sich die Druckzone dabei auf einen zuvor freien Abschnitt aus. Die geschätzte Breite steigt von 2.750 auf 3.500 m. An einer 250 m langen Kante erreicht die rechnerische Überlappung 3,906 mm. Das Profilziel beträgt dort 1 mm. Die größte Breitendifferenz beträgt 625 m. Auch bei 3 m Vorschub verfehlt das örtliche Netz auf der feinsten Stufe mit 0,977 mm das Ziel von 0,25 mm.

**Nach der Kombination** bleiben die Überlappungen bei allen fünf Lastfällen innerhalb der jeweiligen Profilziele. Die Reaktionen an beiden Auflagern stimmen jeweils bis 0,01 N mit der Kontaktkraft überein. Bei gerader Fuge und 3 m Vorschub ergeben sich 60 GN über 8 km für 1 m Tiefe. Bei Entlastung sind Kraft und tragende Breite null. Beide Gegenproben lösen keine zusätzlichen Teilungen aus.

## Was bleibt offen?

Nach jeder neuen Gleichgewichtslage müssen wir die ganze Fuge erneut prüfen. Als Nächstes bietet sich der schwache Kontakt bei 0,1 m an. Bleibt die Kraftstreuung über 1 %, wenn wir die Dehnungssprünge und Lastübergänge nach jeder Runde neu bestimmen? Dabei sollten wir auch die Änderung von Runde zu Runde messen. Die Ergebnisse dieser ebenen, elastischen Probe sind noch keine Regel für bleibende Verformung oder für den Kontakt auf der Kugel.
