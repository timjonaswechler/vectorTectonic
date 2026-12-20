# E2.9 · Wie genau kennen wir Kraft und Kontaktbreite?

[Issue #28](https://github.com/timjonaswechler/vectorTectonic/issues/28) · [Ansicht öffnen](../../README.md#e29-kontaktkraft-und-kontaktbreite) · [Messreihe](../../src/contactStudy.js) · [Tests](../../test/contactStudy.test.js)

Bei 3 m Vorschub begrenzen drei Netze die Überlappung auf 0,244 mm. Trotzdem unterscheiden sich ihre geschätzten Kontaktbreiten um **187,5 m**. Das Kriterium aus [E2.8](nachverfeinerung.md) erfasst die Form der Fuge. Für die Kraft und das Ende der Druckzone brauchen wir eigene Prüfungen.

## Drei Wege zur gleichen Profilauflösung

Wir verwenden die beiden 8 km langen elastischen Proben aus [E2.3](vorsprung.md). Antrieb, Material und Kontaktregel bleiben pro Lastfall gleich. Alle Messungen beziehen sich auf 1 m Tiefe. Jede Stufe löst das Gleichgewicht neu. Die Stufen sind keine zeitliche Abfolge.

- **Örtlich** startet mit 500 m Randabstand. Die größte zulässige Überlappung sinkt von 16 über 4 und 1 auf 0,25 mm. Eine Überschreitung löst örtliche Nachverfeinerung aus. Freie Abschnitte können grob bleiben.
- **Rand** setzt auf der ganzen Fuge gleichmäßige Abstände von 500, 250, 125 oder 62,5 m. Das [abgestufte Netz](dreiecksnetz.md) im Inneren entsteht jeweils neu.
- **Innen fein** viertelt alle Dreiecke des jeweils nächstgröberen Randnetzes. Die erste Stufe verwendet das 1-km-Ausgangsnetz. Wir prüfen, dass alle Koordinaten auf der Kontaktkante exakt mit der Variante **Rand** übereinstimmen. Andere Knoten und Dreiecke im übrigen Gebiet dürfen abweichen.

Für die Kraft summieren wir die Reaktionen der Kontaktknoten und vergleichen das Ergebnis mit den entgegengesetzten Reaktionen an den beiden Außenrändern. Die zulässige Rundungsabweichung beträgt 0,01 N wie in E2.3. Als tragend zählen Kräfte über 0,01 N pro Knoten. Die Breite schätzen wir bis zur Mitte zwischen dem letzten tragenden und dem nächsten freien Knoten. Bei getrennten Druckzonen summieren wir die einzelnen Breiten. Ohne Druck ist die Breite null.

## Woher kommen 187,5 m Unterschied?

Mittiger Vorsprung, 3 m Vorschub, feinste Stufe. Die Tabelle zeigt eine Flanke ab der Mitte der Fuge. Auf der anderen Seite liegen die Punkte spiegelbildlich.

| Netz | Letzter tragender Punkt | Nächster freier Punkt | Geschätztes Ende | Volle Breite | Kraft |
|---|---:|---:|---:|---:|---:|
| Örtlich | 2.000 m | 2.125 m | 2.062,5 m | 4.125 m | 40,785 GN |
| Rand | 2.125 m | 2.187,5 m | 2.156,25 m | 4.312,5 m | 40,699 GN |
| Innen fein | 2.125 m | 2.187,5 m | 2.156,25 m | 4.312,5 m | 40,513 GN |

Das örtliche Netz lässt bei 2.125 m rund 7,2 mm Abstand zur Gegenseite. Die anderen Netze ermitteln dort noch Druck. Der Unterschied der geschätzten Endposition beträgt 93,75 m je Flanke. Auch bei gleichen Randpunkten ändert die andere Aufteilung des Inneren die Kraft um rund 0,187 GN.

**Zusätzliche Gegenprobe** · Wir halbieren pro Flanke ausschließlich die Kante zwischen dem letzten belasteten und dem ersten freien Punkt und teilen ihr angrenzendes Dreieck. Alle Innenpunkte bleiben erhalten. Die erneut berechnete Breite steigt auf 4.187,5 m, die Kraft auf 40,789 GN. Bei nun gleichem Abstand am Übergang bleiben 125 m Breitenunterschied zum Netz **Rand**. Die Teilung erklärt einen Teil der Abweichung. Sie ist eine Diagnose und fließt nicht in die drei Vergleichsreihen ein.

## Wann gilt ein Ergebnis als stabil?

Vor der Messung haben wir für diesen Versuch 1 % Kraftunterschied und 125 m Breitenunterschied festgelegt. Wir vergleichen die Spannweite der drei Verfahren jeweils bei 125 und 62,5 m. Zusätzlich messen wir je Verfahren die Änderung zwischen diesen beiden Stufen. Die größte Abweichung aus diesen fünf Vergleichen entscheidet für jede Größe einzeln. Für die Kraft teilen wir die Differenz durch den jeweils größten Wert. Bei vollständig entlasteten Proben prüfen wir die absolute Kraft und geben null Streuung an.

| Lastfall | Größte Kraftstreuung | Größte Breitendifferenz | Innerhalb beider Grenzen? |
|---|---:|---:|---|
| Vorsprung, 3 m | 0,675 % | 187,5 m | Nur Kraft |
| Vorsprung, 1,5 m | 1,491 % | 125 m | Nur Breite |
| Vorsprung, 0,1 m | 9,324 % | 125 m | Nur Breite |
| Gerade Fuge, 3 m | 0 % gerundet | 0 m | Ja |
| Entlastet | 0 % | 0 m | Ja |

**Warum zwei Vergleiche nötig sind** · Bei 1,5 m Vorschub verändert die letzte Verfeinerung die Kraft in jedem einzelnen Verfahren um weniger als 0,11 %. Zwischen den drei Verfahren streut die Kraft auf der feinsten Stufe trotzdem um 1,491 %. Bei 0,1 m Vorschub entspricht die absolute Breitengrenze von 125 m bereits rund einem Fünftel der Kontaktzone. Eine eingehaltene Grenze sagt hier wenig über die relative Genauigkeit.

**Was gesichert ist** · Bei gerader Fuge ergeben sich die analytischen 7,5 MPa über 8 km Breite und damit 60 GN. Nach Entlastung bleiben beide Größen null. Am Vorsprung kennen wir die exakte Lösung nicht. Die Streuung zeigt die Empfindlichkeit gegenüber dem Netz. Sie ist keine Fehlerschranke für den tatsächlichen Kontakt.

**Nächste Prüfung** · Vor einer Nutzung als Auslöser geologischer Ereignisse sollten wir die Übergänge und die Verformung im Inneren gezielt nachverfeinern und beide Messgrößen erneut prüfen. Eine Aussage über seitliches Gleiten oder über Kontaktkräfte auf der Kugel liefert diese ebene Probe noch nicht.
