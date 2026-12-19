# E1 · Erste Berührung auf der Kugel

**[Arbeitspaket #19](https://github.com/timjonaswechler/vectorTectonic/issues/19)** · [Offline-Ansicht starten](../../README.md#e1-erste-berührung-ausprobieren) · [Kontaktsuche](../../src/contact.js) · [Tests](../../test/contact.test.js)

Die Frage ist, **wann und wo sich die Krustenränder zuerst berühren**. Beim kurzen Versuch sind die Stücke anfangs 10 km voneinander entfernt. Ließen wir sie eine Million Jahre ungehindert durchlaufen, wären sie wieder 10 km voneinander entfernt. Dazwischen liegt der erste Kontakt nach 250.000 Jahren. Genau dort endet der Schritt für beide Stücke.

## Wie die Suche arbeitet

Jedes Stück hat eine eigene konstante Winkelgeschwindigkeit und dreht sich starr um eine Achse durch den Kugelmittelpunkt. Wir verwenden die [Bewegungsregeln](bewegungsregeln.md) und die kurzen Großkreisbögen aus der [Kugelkarte](gemeinsame-plattengrenzen.md). Hier prüfen wir einzelne Krustenstücke. Die vollständige Plattenkarte wird dabei noch nicht umgebaut.

- **Zwei Kreise** berühren sich, wenn der Winkel zwischen ihren Zentren gleich der Summe ihrer Bogenradien geteilt durch den Kugelradius ist. Wir vergleichen die quadrierten Sehnenlängen. Zum Zeichnen genutzte Punkte haben darauf keinen Einfluss.
- **Zwei Polygone** prüfen wir in beiden Richtungen. Ein Eckpunkt erreicht die Ebene eines Großkreises, wenn sein Skalarprodukt mit der Ebenennormalen null wird. Zwei weitere Richtungsprüfungen grenzen den endlichen Bogen ein. Ein Treffer auf der Verlängerung zählt nicht.
- **Kreis und Polygon** können sich an einer Ecke oder im Inneren eines Bogens berühren. Für eine Ecke gilt der Kreisvergleich mit einem Radius null. Für den Bogen prüfen wir den Winkelabstand des Kreismittelpunkts zur Ebene.

**Warum ein Intervall verworfen werden darf** · Für zwei rotierende Einheitsvektoren u und v mit Drehvektoren a und b folgt aus der Produktregel für f = u · v die Ableitung f′ = (a − b) · (u × v). Weil die Länge jeder Vektor-Ableitung höchstens dem jeweiligen Drehtempo entspricht, ist |f″| höchstens M = |a − b| (|a| + |b|). Dieselbe Schranke gilt nach Vorzeichenwechsel oder Abzug einer Konstanten.

In einem Intervall mit Mitte m und halber Länge h kann der Prüfwert daher höchstens um |f′(m)| h + M h² / 2 vom mittleren Wert abweichen. Reicht das einschließlich Rundungsspielraum nicht bis zur Null, entfällt das Intervall. Sonst prüfen wir zuerst die frühere Hälfte oder grenzen eine eindeutige Nullstelle durch Halbierung ein. An einem Minimum kann der Abstand null erreichen, ohne das Vorzeichen zu wechseln. Die Suche prüft deshalb auch Extremstellen und die Grenzen der Teilintervalle.

## Was E2 erhält

`advance(pieces, duration)` erhält eine Dauer in Millionen Jahren. Jede Eingabe braucht eine eindeutige Zeichenkette `id`, einen Drehvektor `omega` in rad pro Million Jahre und entweder einen Kreis mit `center` und `radius` in km oder einen geordneten Rand `points` aus Einheitsvektoren. Die Ringinnenseite liegt links. Alle 3D-Vektoren sind Three.js-Vektoren.

| Rückgabe | Bedeutung |
|---|---|
| `time` | Im Schritt verstrichene Zeit bis zum ersten Kontakt, ohne Treffer die ganze Dauer |
| `remaining` | Noch unberechnete Dauer, die E2 ab dem Kontaktzustand übernehmen kann |
| `pieces` | Gemeinsam angehaltener Zustand einschließlich mitbewegter Materialmarken |
| `contacts` | Früheste Treffer mit beiden Kennungen, Kontaktpunkt auf der Einheitskugel, beteiligten Eck- oder Kantenindizes und Zeit relativ zum Schrittbeginn |

Ein Kreiszentrum trägt Index 0. Für ein Polygon kennzeichnet ein Indexpaar einen Bogen. Mehrere Meldungen desselben Paars am selben Ort werden zusammengeführt. Zwei getrennte Spitzen bleiben zwei Treffer. Ein bereits bestehender Kontakt hält bei Zeit null an. Unverändertes Wiederholen des Schritts kann ihn nicht lösen. Dafür ist eine Kontaktregel nötig.

## Referenzen und Grenzen

Die Sollwerte folgen aus den [Projektproben](../../vectorTectonic-Start.md#wann-könnte-die-rechnung-eine-kollision-übersehen) und der [großen Kreisprobe](../../vectorTectonic-Start.md#was-wir-bei-der-ersten-kollision-sehen-wollen). Die Toleranzen betragen 1.000 Jahre und 50 m. Alle Geschwindigkeiten beziehen sich hier auf den Äquator.

| Probe | Unabhängige Erwartung |
|---|---|
| Kleine Kreise | 10 km / 40 km je Mio. Jahre = 0,25 Mio. Jahre, bei halbem Tempo 0,5 |
| Große Kreise | 75 km / 30 km je Mio. Jahre = 2,5 Mio. Jahre. Der Ort liegt 150 km östlich des ersten Startzentrums. |
| Vorsprung | 45 km / 30 km je Mio. Jahre = 1,5 Mio. Jahre. Beide benachbarten Ecken liegen zu diesem Zeitpunkt noch 45 km in äquatorialer Längendifferenz zurück. |
| Streifen | Bei gleicher Länge der Zentren beträgt ihr Abstand genau 10 km. Ein zusätzlicher Meter quer zur Bewegung verhindert den Kontakt. |

Die Rechnung ist für kleine, anfangs getrennte, einfache Krustenstücke mit festen Drehachsen ausgelegt. Sie prüft alle Paare. Ein schmaler Streifen gemeinsamer Kante wird durch Kontaktpunkte repräsentiert. Eine kontinuierliche Druckverteilung, eine Entscheidung über Subduktion und bleibende Verformung fehlen. Die Kennzeichnung `tangent` bezieht sich auf den Kreisvergleich. Bei Polygonen meldet E1 die Berührung ohne eine Aussage über Stauchung.

Die zeitliche Gruppierung von 10⁻⁸ Mio. Jahren (0,01 Jahre) liegt deutlich unter den Prüftoleranzen. Die Suche ist numerisch und keine exakte Garantie für beliebig degenerierte Geometrien. Bei ausgeschöpftem Suchbudget bricht sie mit einem Fehler ab. In diesem Fall muss das Intervall weiter geteilt werden.
