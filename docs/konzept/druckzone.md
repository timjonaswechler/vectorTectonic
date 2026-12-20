# E2.12 · Wo endet eine schmale Druckzone?

[Issue #32](https://github.com/timjonaswechler/vectorTectonic/issues/32) · [Versuch öffnen](../../README.md#e212-schmale-druckzonen) · [Endprüfung](../../src/contactEnds.js) · [Gegenproben](../../test/contactEnds.test.js)

**Die bisherige Grenze von 125 m ist für den schwachen Kontakt zu großzügig.** Bei 0,1 m Vorschub tragen etwa 600 m der Fuge Druck. In [E2.11](kontaktrunden.md) ändert sich die geschätzte Breite in der letzten Runde noch um bis zu 70,31 m. Teilen wir zusätzlich lange Nachbarkanten an beiden Enden, sinkt diese Änderung auf 7,81 m.

## Welche Abweichung erlauben wir?

Für diesen Versuch wählen wir **5 % der schmaleren Vergleichsbreite, höchstens 125 m**. Pro Ende lassen wir die Hälfte davon zu. Bei 600 m Breite sind das 30 m für die Breite und 15 m für jedes Ende. Verschieben sich beide Enden um 16 m in dieselbe Richtung, bleibt die Breite gleich. Die [Gegenprobe](../../test/contactEnds.test.js) muss diesen Fall trotzdem ablehnen.

Wir prüfen jede zusammenhängende Druckzone einzeln. Eine breite Nachbarzone darf die Grenze einer schmalen Zone nicht vergrößern. Wir ordnen die Zonen entlang der Fuge und vergleichen überlappende Paare in dieser Reihenfolge. Ändert sich die Anzahl oder überlappt ein zugeordnetes Paar nicht, fehlt die Bestätigung. Zwei druckfreie Rechnungen brauchen keinen Quotienten. Die Zuordnung ist für vergleichbare Netze desselben Zeitpunkts gedacht. Sie verfolgt keine geologischen Ereignisse über die Zeit.

## Wie entstehen die zusätzlichen Punkte?

Ein Ende liegt in der [Schätzung](../../src/contactStudy.js) mittig zwischen dem letzten tragenden und dem nächsten freien Knoten. Am äußeren Probenrand endet der beobachtete Bereich. Der halbe Knotenabstand misst die Auflösung am Übergang. Er darf den Spielraum für ein Ende der aktuellen Zone nicht überschreiten.

Die [Verfeinerung](../../src/contactRounds.js) halbiert weiterhin Lastübergänge und Kanten mit zu großer Profilüberlappung. Wenn sich der Druck nach der Neuberechnung umverteilt, kann die Nachbarkante selbst zum Übergang werden. Deshalb halbieren wir auch die beiden unmittelbar angrenzenden Kanten, sofern sie für diese Zone zu lang sind. Mehrfach markierte Kanten teilen wir nur einmal. Die Innenkanten folgen derselben Dehnungsregel wie in E2.11.

Wir vergleichen die drei Netze paarweise auf jeder der beiden Stufen, jedes Verfahren zwischen beiden Stufen und jedes einzelne Netz mit seiner Vorrunde. Die strengste relative Ausschöpfung entscheidet je Messgröße. Die Grenzen für Kraft, Gesamtbreite, Profil, Auflagerreaktionen und Rechenaufwand aus E2.11 gelten weiter. Zwei aufeinanderfolgende Runden müssen alle Prüfungen bestehen.

## Was ändert sich beim schwachen Kontakt?

| Vergleich in Runde 5 | Verfeinerung aus E2.11 | Mit Nachbarkanten |
|---|---:|---:|
| Kraftstreuung zwischen Netzen | 0,494 % | 0,480 % |
| Breitendifferenz zwischen Netzen | 19,53 m | 21,48 m |
| Größte Breitenänderung zur Vorrunde | 70,31 m | 7,81 m |
| Größte Änderung je Ende zur Vorrunde | 35,16 m | 3,91 m |

Der Vorteil zeigt sich bei der Änderung zur Vorrunde. Zwischen den Netzen ist die Breitendifferenz mit Nachbarkanten sogar etwas größer. Für das Netz **Innen fein** auf der 125-m-Stufe ergeben sich in der fünften Runde mit Nachbarkanten 613,28 m statt zuvor 617,19 m. Jedes Ende rückt um 1,95 m zur Mitte. Das ist eine Änderung der Schätzung bei unverändertem Vorschub.

**Ohne zusätzliche Nachbarkanten** überschreitet Runde fünf die relative Grenze. Ein separater Kontrolllauf mit `contactRounds(input, { relative: true, neighbors: false })` erfüllt die strengeren Kriterien in Runde sechs erstmals. Runde sieben würde 2.515 Punkte je Seite im größten Netz benötigen und scheitert an der Grenze von 2.400. Die Ansicht zeigt zum direkten Vergleich die fünf tatsächlich abgeschlossenen Verfeinerungsrunden von E2.11.

**Mit zusätzlichen Nachbarkanten** erfüllen Runde vier und fünf alle Kriterien. Das größte Netz hat zuletzt 2.007 Punkte je Seite. An der geraden Fuge ergeben sich unverändert 60 GN über 8 km für 1 m Tiefe. Die entlastete Fuge trägt keine Kraft. Beide Gegenproben benötigen keine zusätzlichen Punkte.

## Warum musste die Triangulierung korrigiert werden?

Bei der ersten Messung endete eine symmetrische Druckzone bei −308,59 und +300,78 m. Bereits in Runde zwei fehlten vier gespiegelte Dreiecke trotz spiegelgleicher Punkte. Beim Teilen zweier Dreiecksseiten konnte die Reihenfolge der Ecken bei gleich langen Diagonalen die Wahl umkehren. Jetzt entscheiden in diesem Fall die Tiefe im Material und der Abstand zur Mittelachse. Der [Spiegeltest](../../test/contactEnds.test.js) prüft ein einzelnes Dreieckspaar und die Enden in allen sechs Netzen. Die Tabelle verwendet für beide Verfahren die korrigierte [Triangulierung](../../src/refinement.js).

## Was bleibt offen?

Die Prozentwerte sind gewählte Vergleichsgrenzen. Die genaue physikalische Lage der Enden ist unbekannt. Für die symmetrische Probe ändern sich die Enden spiegelbildlich. Gleichgerichtete Verschiebungen und getrennte Zonen prüfen wir bisher mit vorgegebenen Intervallen. Ein nächster Versuch könnte eine asymmetrische Fuge unter Last berechnen und die Verschiebung der Druckzone mit dem seitlichen Gleiten des Materials vergleichen.
