# Wenn der Graben auf einen Mikrokontinent trifft

Im [Globus](../globus/README.md) kannst du unter **Kollision** den Mikrokontinent M1 vor Noria einsetzen. Er gehört zur Außenplatte. Bei **Block am Graben** liegen zwischen M1 und dem Kontinent noch rund 647 km älterer Meeresboden auf Norias Seite. Springe zu **Erste Kollision**. Die beiden Kontinentalränder erreichen sich viel später und an einer anderen Stelle.

[Die Vektoransicht nach 90 Mio. Jahren](../globus/Kollision.svg) zeigt drei Zustände gleichzeitig. An den blauen Zacken taucht Ozeanboden ab. Gelb markiert den Graben, den M1 bereits aufhält. Am korallenroten Abschnitt liegt der Kontinentalrand von Noria unmittelbar am Block. Hier entsteht bei weiterer Verkürzung ein zweiter Gebirgsgürtel.

## Was die Quellen für diesen Fall hergeben

- In [Worldbuilding Pasta, Part Va, „Subduction Jumping“](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#subductionjumping) gelangt ein Mikrokontinent an eine Subduktionszone. Die Kollision kann den bisherigen Graben schließen und ein Gebirge erzeugen. Einen neuen Graben hinter dem Block behandelt der Autor als mögliche Fortsetzung. Die [Skizzen 033 und 034](research/worldbuilding-pasta.md#ein-mikrokontinent-vor-dem-graben) zeigen beide Stadien. Die [GPlates-Anleitung](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html) zeigt, wie ein Graben vor einem Kontinentalrand liegen kann.
- [Boutelier, Oncken und Cruden 2012](https://doi.org/10.1029/2011TC003060) untersuchen im Labor den seitlichen Übergang zwischen Subduktion und einer Bogen-Kontinent-Kollision. Benachbarte Abschnitte beeinflussen sich. Die Experimente behandeln eine andere Anordnung und liefern für die zwei Versätze an M1 keine festgelegte Form.
- [Erdős, Buiter und Tetreault 2025, Abschnitt 5.1](https://doi.org/10.1029/2024JB029509) untersuchen in numerischen Modellen, wie die Festigkeit eines Mikrokontinents und die Ablösung seiner Kruste den Ausgang verändern. Kontinentale Kruste kann abtauchen, teilweise abgeschert oder weitgehend an die Oberplatte angefügt werden.

Für **diesen Versuch** wählen wir einen widerständigen Block, dessen gesamte Fläche an der Oberfläche bleibt. M1 ist rund 71.736 km² groß. Im Vergleichslauf mit fest gebundener Basis behält der Block seine Materialkennung und seine Platte. Wer [Akkretion](akkretion.md) auswählt, kann die Bindung ändern. Beim Wechsel der Ansicht bleiben diese Materialwerte erhalten. Die Grabenposition, die Form von M1 und die Bewegungsrichtungen sind Anfangsbedingungen. Die Kontakte, ihr Ort, die Gebirgspolygone und die Zeitpunkte folgen aus dem Verlauf.

## Was sich durch einen Eingriff ändert

Alle Zahlen in der Tabelle sind berechnete Modellzeiten in Mio. Jahren seit dem Aufbruch. Der Startabstand ist der Abstand zum Graben im Querschnitt der ersten Berührung bei 48° Eulerbreite. Ein Strich bedeutet, dass das Ereignis bis 100 Mio. Jahre ausbleibt.

| Lauf | Erster Grabenkontakt | Ganzer Abschnitt blockiert | Erste Kontinentkollision | Vollkontakt |
|---|---:|---:|---:|---:|
| 223 km | 18,2 | 32,3 | 66,8 | 86,7 |
| 372 km | 30,3 | 44,4 | 78,9 | 98,8 |
| 372 km, Noria ruht von 20 bis 30 | 40,3 | 54,4 | 88,9 | – |
| 818 km | 66,7 | 80,7 | – | – |
| 372 km, Noria ruht ab 20 | – | – | – | – |

Wähle bei 90 Mio. Jahren den Querschnitt bei 48° und wechsle auf **Ohne Block**. Bei gleicher Kameraposition zeigt die Karte den freien Graben. Er ist in diesem Querschnitt rund 1.105 km vorgerückt. Mit M1 beträgt sein Weg nur 372 km. Die restlichen 733 km verteilen sich auf die Verkürzung des vorgelagerten Bodens und des Kontinentalrands.

Der Startabstand verschiebt M1 für die gesamte Rechnung. Ein Eingriff unter **Simulation** gilt dagegen erst ab dem gewählten Zeitpunkt. Stoppe Noria bei 89 Mio. Jahren. Die Kontaktstrecke bleibt gleich, die Gebirgsflächen nehmen ab. Beim Neustart bleibt die vorherige Verkürzung erhalten.

## Wie der Kontakt entsteht

Die [Geometrie](../globus/src/collision.js) verwendet die Länge `λ` um die gemeinsame Drehachse und `u = sin φ` für die Eulerbreite. Die Bewegung Norias nach Westen hat die positive Winkelstrecke `d`. Für jeden Querschnitt zwischen 46° und 51° Eulerbreite liegen vier Ränder vor. Von Westen nach Osten sind das die Rückseite `F` und die Vorderseite `B` von M1, der anfängliche Graben `T` und Norias anfänglicher Kontinentalrand `C`.

```text
Grabenkontakt bei             d = T − B
Kontinentkollision bei        d = C − B
Aktueller Graben              max(B, T − d)
Aktueller Kontinentalrand     max(B, C − d)
```

Die Kanten sind zwischen zwei Stützpunkten linear in `u`. Der Simulator betrachtet alle Knicke beider Ränder und fügt die Schnittpunkte innerhalb der Kanten ein. Das Minimum von `T − B` liegt bei 48°, das Minimum von `C − B` bei 49,98°. Die Maxima bestimmen, wann alle Querschnitte den jeweiligen Kontakt erreicht haben. Der [Zeitintegrator](../globus/src/simulation.js) sucht in den Antriebsintervallen, wann Noria die dazu nötige Strecke zurücklegt.

1. **Vor dem Block** zerlegt die [Subduktion](subduktion.md) den alten Ozeanboden wie im Grundversuch. Der Block ersetzt beim Start genau die Fläche unter seinem Umriss. Der Streifen vor M1 trägt im betroffenen Abschnitt das Kürzel `WK`, der hinter M1 das Kürzel `WR`. Die ursprünglichen Alterslinien bestimmen weiter die Entstehungszeit jeder erhaltenen Probe.
2. **Am Graben** bleibt die Grenze dort stehen, wo sie M1 erreicht hat. In diesen Querschnitten ist der vorgeschaltete Ozeanboden der Außenplatte aufgebraucht. Der ältere Boden zwischen Graben und Noria gehört zur Oberplatte. Er wird nun entlang des Breitenkreises gleichmäßig verkürzt. Bei Breite null verliert eine dort gewählte Probe ihren Ort an der Oberfläche. Hinter M1 bleibt Ozeanboden erhalten.
3. **Bei direktem Kontinentkontakt** verkürzt sich stattdessen der Rand von Noria. Ein innerer Bezugspunkt vor der nächsten Bucht bewegt sich weiterhin mit der Platte. Dazwischen werden Materialpositionen linear umgerechnet. Die Nachbarabschnitte können weiter subduzieren. Zwei seitliche Scherzonen nehmen im Modell die unterschiedliche Bewegung auf. Ihre sichtbare Länge folgt aus dem Versatz. Wähle die gestrichelte Linie, um den Beginn und die aktuelle Länge zu prüfen. Die Markierung behält ihren relativen Platz auf dem wachsenden Grenzabschnitt. Eine Gesteinsprobe folgt dagegen ihrem Materialpunkt.
4. **Bei Vollkontakt** sinkt die tatsächliche Geschwindigkeit Norias auf 25 % des eingestellten Antriebs. Der Simulator teilt den laufenden Zeitschritt am berechneten Kontakt. Dadurch ändern sich auch Spreizung, Krustenbildung und spätere Ankünfte an den weiter aktiven Gräben. Dieser Faktor ist eine frei gewählte Rückkopplung für den Versuch. Talas behält seinen Antrieb.

## Wann Berge wachsen

Bis zum örtlichen Grabenkontakt gilt auf Noria die [bisherige Regel für Gebirge an aktiven Gräben](erster-aufbruch.md#wie-entstehen-gebirge-ohne-vorgezeichnete-flächen). Sobald die Subduktion dort endet, baut sich der vorhandene Gürtel langsam ab. Bei großem Startabstand kann er bis dahin beträchtlich gewachsen sein. Seine Reste verformen sich mit der Kruste.

Der neue Gürtel auf M1 reagiert auf die Bewegung nach dem Grabenkontakt. Für das Kollisionsgebirge auf Noria zählt nur die zusätzliche Bewegung nach direktem Kontinentkontakt. Im ersten Moment der jeweiligen Berührung ist die neue Fläche null. Der Beitrag eines Winkelwegs `Δd` zum lokalen Aufbau ist `R cos(φ) Δd`. Wenn Noria ruht, sinkt der bisherige Aufbau im Zeitintervall `Δt` um den Faktor `exp(−Δt / 26 Mio. Jahre)`. Die Breite folgt einer Sättigungskurve `1 − exp(−Aufbau / L)`.

Die [Versuchsparameter](../globus/src/scenario.js) setzen `L` auf 235 km für M1 und 275 km für Noria. Die maximale Breite auf M1 beträgt 78 % seiner örtlichen Breite. Auf Noria sind es höchstens 315 km und höchstens 88 % des verbleibenden Randbereichs. Die dunkleren Stufen markieren stärkere Verformung. Die Flächenangabe zählt den äußeren Umriss einmal. Wo der neue Gürtel den alten überdeckt, geht nur der sichtbare Rest des alten Gürtels zusätzlich in Norias Fläche ein. Das Diagramm unter **Simulation** zeigt die Gebirgsflächen von Noria und Talas. Der Gürtel auf M1 gehört zur Außenplatte. Die Kollisionsansicht weist beide neuen Gürtel einzeln aus.

## Wie sich die Bilanz prüfen lässt

Im Lauf mit 372 km Startabstand berühren sich die Kontinentalränder nach 90 Mio. Jahren auf **416 von 556 km**. Der Balken summiert die Nord-Süd-Ausdehnung der betroffenen Breitenintervalle als `R Δφ`. Die Länge der gewundenen Kontaktlinie kann davon abweichen. Auf M1 bedeckt der neue Gürtel rund 52.650 km², auf Noria rund 37.464 km².

Die gleichflächige Darstellung liefert das Flächenelement `R² dλ du`. Für denselben Zeitpunkt ergeben sich gerundet

```text
57.382.253 km² Neubildung am Rücken
57.019.780 km² abgetauchte Außenplatte
   323.235 km² Verkürzung zwischen Graben und Noria
    39.238 km² Verkürzung des Kontinentalrands
```

Die drei letzten Werte addieren sich zum ersten. Das ist eine Bilanz der horizontalen Belegung auf der Kugel. Sie sagt nichts über das Volumen, die Dicke oder die Höhe der Kruste aus.

Die [Modelltests](../globus/test/collision.test.js) vergleichen die Polygonflächen mit den integrierten Querschnitten und prüfen getrennt die lückenlose Belegung an den seitlichen Übergängen. Die [Bedienungstests](../globus/test/collision.browser.js) öffnen einen gespeicherten Lauf erneut und prüfen den SVG-Export. Dort enthält `kollision` die Flächen und Kontaktmaße. In `kontaktgeschichte` stehen die bereits eingetretenen Ereignisse mit ihren Koordinaten. Die darin gespeicherten Winkel sind im Bogenmaß angegeben, `u` ist der Sinus der Eulerbreite.

## Grenze des Versuchs

Die Regeln gelten für einen Block, eine gemeinsame Drehachse und monotonen Vorschub. Die seitliche Kopplung, die Reibung in der Tiefe und die Kräfte im Mantel werden nicht berechnet. Der [Versuch zur Akkretion](akkretion.md) führt die Rechnung mit einem möglichen Plattenwechsel, der Erhaltung der Sutur und einem neuen Graben hinter M1 fort.
