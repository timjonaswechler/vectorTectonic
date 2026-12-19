# E2.4 · Was bleibt beim Netzwechsel erhalten?

[Arbeitspaket #23](https://github.com/timjonaswechler/vectorTectonic/issues/23) · [Ansicht öffnen](../../README.md#e24-materialbilanz-und-krustendicke) · [Berechnung](../../src/material.js) · [Gegenproben](../../test/material.test.js)

Wir verfolgen zwei geschlossene Krustenstücke aus [E2.3](vorsprung.md). Bei gleicher Verformung darf das Einfügen oder Entfernen von Rechenpunkten weder Material erzeugen noch die Marken verschieben. Ein erneutes Lösen der Kontaktaufgabe bei gleichem Vorschub kann dagegen zu anderen Verschiebungen führen. So lässt sich der Einfluss der Auflösung messen.

## Zwei getrennte Eingriffe

1. **Netz wechseln** · Wir behalten die berechneten Verschiebungen und legen ein anderes Dreiecksnetz über das Material. Eine neue Zelle kann Teile mehrerer bisheriger Zellen umfassen. Ihr örtlicher Mittelwert darf sich ändern. Die Bilanz des ganzen Stücks und der Ort einer festen Marke bleiben gleich.
2. **Neue Rechnung** · Die Ansicht übernimmt die für dieses Netz berechnete E2.3-Lösung. Der Vorschub bleibt bei 3 m. Die Näherung für die Kontaktkräfte kann sich ändern. Die Rechnung beginnt bei derselben unbelasteten Form. Es vergeht keine zusätzliche Modellzeit.

**Beispiel A1** · Auf dem zweimal regional verfeinerten Netz liegt A1 bei mittigem Vorsprung in Zelle 413. Ihr Weg beträgt 350,9 mm. Nach dem Wechsel auf das grobe Netz liegt sie in Zelle 65. Ihr Weg bleibt 350,9 mm. Die mittlere Verdickung der Zelle ändert sich von 14,484 auf 11,567 m, weil die neue Zelle einen größeren Bereich umfasst. Erst die neue Kontaktrechnung auf dem groben Netz ergibt für A1 einen anderen Weg von 331,9 mm.

## Wie wir die Fläche bestimmen

Die [Materialkarte](materialgeschichte.md) verwendet hier zwei Koordinaten in Metern. Die Koordinate d läuft von der Fuge bis zum äußeren Rand der Probe bei L = 8.000 m. Die Koordinate y läuft entlang der Fuge von −4.000 bis +4.000 m. Marken tragen eine feste Adresse (d, y), eine Kennung und eine Herkunft. Das Bildungsalter ist unbekannt. Die Nummer der aktuellen Zelle gehört zum Rechennetz.

Für den mittigen Vorsprung ist der Ausgangsspalt g(y) = 1 m · (y / 2.000 m)². Die unbelastete Position auf A ist x = −[d + g(y) · (1 − d/L)]. Auf B gilt x = d. Die Anfangsfläche von A ergibt sich unabhängig vom Netz aus L² abzüglich des Integrals von g über die Randlänge. Das sind 63.989.333,33 m². Bei B sind es 64.000.000 m².

Die geraden Verbindungslinien zwischen Randpunkten schneiden auf A einen Teil der Fläche ab. Auf dem groben Netz fehlen rechnerisch 333,33 m², nach zweimaliger regionaler Verfeinerung noch 36,46 m². **Die Differenz von 296,875 m² entsteht allein durch die Abtastung.** Die Materialbilanz verwendet auf allen Stufen die gleiche Parabel.

- Wir schneiden die Dreiecke der Lastrechnung mit den Zielzellen in der festen Materialkarte. Das Verfahren folgt dem Prinzip der [konservativen Übertragung durch Flächenüberdeckung bei ESMF](https://earthsystemmodeling.org/regrid/).
- Im ursprünglichen Rechendreieck interpolieren wir beide Komponenten der Verschiebung linear. Für jede Schnittfläche berechnen wir die unbelastete und die verformte Fläche über das Randintegral ∮ x dy mit der jeweiligen Orientierung. Entlang einer geraden Kante der Materialkarte ist x höchstens kubisch und y linear. Die Simpson-Regel mit den Endpunkten und der Mitte integriert diese Abbildung bis auf Rundung exakt.
- Die Verformung stammt weiterhin aus der Näherung von E2.3. Dort wird der Kontakt an Knoten geprüft. Die Bilanz des gekrümmten Profils korrigiert keine mögliche Überdeckung zwischen diesen Knoten.

## Wie aus der Fläche eine mittlere Dicke wird

Wir verwenden [B5](../../vectorTectonic-Start.md#b5) als eigene Kontrollrechnung. Wir wählen eine einheitliche Anfangsdicke von 32 km, konstante Dichte und keinen Zu- oder Abfluss. Unter diesen Annahmen genügt die Volumenbilanz zur Prüfung der Massenerhaltung. Jede Zelle erhält den Anteil am Anfangsvolumen, der ihrem Anteil an der ursprünglichen Materialfläche entspricht.

```text
Volumen der Zelle = Anfangsvolumen des Stücks × ursprünglicher Flächenanteil
Mittlere Dicke der Zelle = Volumen der Zelle / verformte Fläche der Zelle
Mittlere Dicke des Stücks = Summe der Zellvolumina / Summe der verformten Flächen
```

Die [Flächenänderung](https://gplates.github.io/GPlates/pygplates/stable/generated/pygplates.Strain.html#pygplates.Strain.get_dilatation) erfasst auch seitliches Ausweichen. Ein 1.000 km² großes Stück mit 32 km Anfangsdicke wird bei Stauchung auf 800 km² im Mittel 40 km dick. Bleiben lediglich 800 km² sichtbar und weitere 200 km² unverformt unter anderem Material, beträgt die Dicke weiterhin 32 km. Die Verdeckung ist hier eine arithmetische Gegenprobe. Der Versuch bewegt keine Schichten übereinander.

**Wichtig für die Interpretation** · Die Dicke zeigt, was sich bei konstantem Volumen aus der berechneten Flächenänderung ergeben würde. Der [ebene Spannungszustand in E2.3](https://comet-fenics.readthedocs.io/en/latest/demo/elasticity/2D_elasticity.py.html#constitutive-relation) mit einer Querkontraktionszahl von 0,25 garantiert keine Volumenkonstanz. Die Bilanz ist eine getrennte Auswertung. Die 32 km beeinflussen die Kontaktkräfte nicht. Aus dem Ergebnis folgen weder eine Gipfelhöhe noch eine bleibende Hebung.

## Messwerte und Grenzen

Mittiger Vorsprung, 3 m Vorschub, Lastrechnung auf dem zweimal regional verfeinerten Netz. Die Werte gelten für alle vier Zielnetze bei reinem Netzwechsel.

| Größe | Kruste A | Kruste B |
|---|---:|---:|
| Flächenänderung | −8.109,5 m² | −4.055,0 m² |
| Mittlere Dickenänderung | +4,056 m | +2,028 m |
| Volumen | 2.047,6587 km³ | 2.048,0000 km³ |

Nach vollständiger Entlastung erreichen beide Stücke wieder 32 km Dicke. Die alternative Lastrechnung auf dem groben Netz ergibt für A bei 3 m Vorschub eine um 45,3 mm größere mittlere Dicke. Diese Differenz zeigt die noch vorhandene Abhängigkeit von der Auflösung.

Die Prüfungen vergleichen die Abdeckung jeder Ausgangs- und Zielzelle, die Summen je Herkunft, die Orte der Marken und den Rückweg ins ursprüngliche Netz. Der Netzwechsel wird auch mit quer verlaufenden neuen Kanten geprüft. Bei widersprüchlicher Herkunft, fehlenden Innenkanten, doppelter Belegung oder umgekehrten Teilflächen bricht die Rechnung ab. Für die verwendeten Dreiecke lassen wir je Zelle 10⁻⁶ m² Abweichung der Abdeckung und für das gesamte Volumen 10⁻¹¹ relative Abweichung zu. Die angezeigte Bilanzabweichung ist der Betrag der Differenz zwischen der Summe der Zellvolumina und dem Anfangsvolumen.

**Offen bleibt die dauerhafte Vergröberung.** Für einen verlustfreien Rückweg behalten wir das Verschiebungsfeld der letzten Lastrechnung im Hintergrund. Damit ist noch keine platzsparende Speicherung nachgewiesen. Die Probe gilt für ebene, zusammenhängende Stücke mit je einer Herkunft. Für eine bewegte Kugel müssen die Überdeckung auf der Kugel, die Übergabe zwischen Platten, die Bilanz mehrerer Schichten und der Umgang mit bleibender Verformung gesondert geprüft werden.
