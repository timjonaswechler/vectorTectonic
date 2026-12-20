# E2.11 · Wann genügt die Auflösung?

[Issue #31](https://github.com/timjonaswechler/vectorTectonic/issues/31) · [Versuch öffnen](../../README.md#e211-automatische-verfeinerung) · [Rechnung](../../src/contactRounds.js) · [Tests](../../test/contactRounds.test.js)

**Beim schwachen Kontakt mit 0,1 m Vorschub endet die Rechnung nach fünf Runden.** In Runde vier liegen die Unterschiede erstmals innerhalb aller gewählten Grenzen. Runde fünf bestätigt das Ergebnis. Der Vorschub bleibt während des ganzen Versuchs gleich. Eine Runde verfeinert die Rechnung für denselben Zeitpunkt.

## Wie entscheidet die Rechnung?

Wir beginnen mit den drei Netzen aus [E2.9](kontaktgenauigkeit.md) auf den beiden Stufen 125 und 62,5 m. Für jedes der sechs Netze lösen wir das elastische Gleichgewicht beider Körper. Danach entscheiden die aktuellen Messwerte über die nächste Teilung.

1. **Fuge prüfen.** Zwischen einem belasteten und einem freien Punkt halbieren wir die Kante. Zusätzlich prüfen wir [das Profil zwischen allen Randpunkten](nachverfeinerung.md). Auch eine Kante ohne Lastwechsel wird geteilt, wenn die Überlappung das Profilziel überschreitet. Treffen beide Gründe zu, genügt eine Halbierung.
2. **Im Inneren auswählen.** Wie in [E2.10](lastuebergaenge.md) zählt der größere Dehnungssprung beider Körper, gewichtet mit der Kantenlänge. Ab einem Viertel des Spitzenwerts kommt die Kante infrage. Pro Netz und Runde bevorzugen wir die 256 stärksten Kandidaten. Gleichstände an der Grenze innerhalb von 10⁻⁸ relativ nehmen wir mit, damit Rundungsreste keine Flanke bevorzugen.
3. **Neu rechnen.** Alle bisherigen Punkte bleiben erhalten. Die Auswahl der nächsten Kanten folgt aus der neuen Gleichgewichtslage. Für jede Lösung vergleichen wir die Kontaktkraft mit den Reaktionen beider Auflager. Eine Abweichung über 0,01 N bricht die Messung mit einem Fehler ab.

Die Begrenzung auf 256 Innenkanten ist ein Rechenbudget für den Versuch. Ohne Priorisierung würde allein das feinste Innennetz in der vierten Runde von 2.484 auf 5.660 Punkte je Seite anwachsen. Die Teilungen an der Fuge zählen getrennt.

Beim Verfeinern können benachbarte Knoten in der Gleichungsmatrix weit auseinanderliegen. Eine Bandmatrix reserviert dann auch für viele leere Einträge Speicher. Der [Gleichungslöser](../../src/elasticity.js) hält die noch unberührten Zeilen dünn besetzt und verwendet die Arbeitsfelder nach dem Eliminieren einer Zeile erneut. Die Reihenfolge der Gleichungen bleibt erhalten. Eine [Gegenprobe](../../test/compression.test.js) gibt zuerst alle Verschiebungen vor und berechnet die nötigen Kräfte. Mit diesen Kräften muss der Löser die freien Verschiebungen wiederfinden.

## Wann hört die Verfeinerung auf?

- **Zwischen den Netzen** vergleichen wir wie in [E2.9](kontaktgenauigkeit.md) die drei Netze auf jeder Stufe und die beiden Stufen jedes Verfahrens. Für Kraft und Breite zählt jeweils die größte Abweichung dieser fünf Vergleiche.
- **Zur Vorrunde** vergleichen wir jedes Netz einzeln mit seinem Vorgänger. Für jede Größe zählt der größte Unterschied aller sechs Paare. Wir teilen die Kraftdifferenz durch die größere Kraft des jeweiligen Vergleichs. Sind beide Kräfte null, ist der Unterschied null.
- **Für das Profil** gilt bei 125 m Ausgangsstufe höchstens 1 mm Überlappung, bei 62,5 m höchstens 0,25 mm. Diese Prüfung umfasst die ganze Fuge.

Erst wenn zwei aufeinanderfolgende Runden in beiden Vergleichen höchstens 1 % Kraftunterschied und 125 m Breitendifferenz sowie alle Profilziele einhalten, meldet die Rechnung `stable`. Die zweite Prüfung soll verhindern, dass eine einzelne günstige Netzeinteilung den Versuch vorzeitig beendet. Diese Regel und die Rechenlimits sind Versuchsentscheidungen.

Der Start hat keine Vorrunde. Gibt es keine Kanten zum Teilen, endet der Lauf mit `unchanged`. So bleiben bei der geraden Fuge die analytischen 60 GN über 8 km für 1 m Tiefe erhalten. Nach Entlastung sind Kraft und tragende Breite null. Nach acht zusätzlichen Runden oder vor einer Runde mit mehr als 2.400 Punkten je Seite und Netz melden `roundLimit` oder `nodeLimit` den Abbruch. Die letzte vollständige Runde bleibt auswertbar.

## Messreihe am Vorsprung

Die Tabelle verwendet die in [E2.12 korrigierte Diagonalenwahl](druckzone.md#warum-musste-die-triangulierung-korrigiert-werden). Die feste 125-m-Grenze und die Verfeinerungsregel aus E2.11 bleiben für diesen Vergleich erhalten.

| Runde | Kraft zwischen Netzen | Kraft zur Vorrunde | Breite zwischen Netzen | Breite zur Vorrunde |
|---|---:|---:|---:|---:|
| Start | 9,324 % | – | 125 m | – |
| 1 | 4,755 % | 6,382 % | 62,5 m | 125 m |
| 2 | 2,489 % | 2,979 % | 31,25 m | 62,5 m |
| 3 | 1,072 % | 1,543 % | 15,625 m | 31,25 m |
| 4 | 0,740 % | 0,410 % | 78,125 m | 78,125 m |
| 5 | 0,494 % | 0,295 % | 19,531 m | 70,313 m |

Runde eins reproduziert die kombinierte Verfeinerung aus E2.10. Die Kraftstreuung nimmt danach weiter ab. Die Breitendifferenz wächst zwischen Runde drei und vier vorübergehend. Ein einzelner zusätzlicher drucktragender Punkt kann die geschätzte Grenze verschieben. Alle sechs Netze halten durchgehend ihre Profilziele ein.

**Offene Frage** · Bei rund 600 m Kontaktbreite erlauben 125 m Unterschied ungefähr ein Fünftel der Druckzone. Die beobachtete Übereinstimmung ist keine Fehlerschranke für die wirkliche Breite. [E2.12](druckzone.md) prüft die Lage beider Enden relativ zur Zonenbreite. Der Versuch behandelt eine symmetrische, ebene, rein elastische Probe.
