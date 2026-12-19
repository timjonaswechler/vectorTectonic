# Wie behalten zwei Platten dieselbe Grenze?

**Vorschlag für [#14](https://github.com/timjonaswechler/vectorTectonic/issues/14) · Weltmodell**
Wir speichern jeden Abschnitt einer Plattengrenze einmal. Beide Flächen verweisen darauf und lesen ihn in entgegengesetzter Richtung. Wenn an einer Bucht mehr Detail nötig wird, teilt eine gemeinsame Operation den Abschnitt für beide Seiten. Ob sich dort Material bewegt oder verformt, entscheidet eine eigene Regel.

Die [erste Umsetzung](../../src/surface.js) und ihre [Tests](../../test/surface.test.js) prüfen die folgenden Erwartungen mit kurzen Großkreisbögen. Die exakte Kleinkreiskappe wird als eigene Kurve geprüft. Die [Anleitung zur Kugelansicht](../../README.md#vektorflächen-ausprobieren) führt durch Teilung und Drehung.

![Zwei Platten A und B mit Kontinent K, Materialmarke P und dem zusätzlichen Randpunkt M. Rechts stehen die Daten beider Varianten.](plattengrenze.svg)

## Was bleibt gleich, wenn wir M einsetzen?

Wir halten die Zeit an. **A** ist ein Achtel der Kugel, **B** der gesamte Rest. Entlang des Äquators laufen wir von **X** nach **Y**. A liegt links, B rechts. Der Kontinentalrand **K** liegt vollständig innerhalb von A. Wer ihn überquert, wechselt die Krustenart und bleibt auf derselben Platte. **P** markiert ein Stück dieser kontinentalen Kruste.

| Schritt | Zwei getrennte Polygonringe | Gemeinsame Kante mit zwei Richtungen |
|---|---|---|
| Vorher | A speichert X → Y, B speichert Y → X. Die Zuordnung beider Kopien muss bekannt sein oder gesucht werden. | Kante e verbindet X und Y. A nutzt +e, B nutzt −e. Jeder Verweis kennt die eigene Fläche, seinen Gegenverweis und den nächsten Verweis im Ring. |
| Teilen | A fügt Mₐ ein, B fügt Mᵦ ein. Beide Änderungen müssen dieselbe Kurve und dieselbe Position verwenden. | Einmal M anlegen und e durch e₁ von X nach M und e₂ von M nach Y ersetzen. A liest +e₁, +e₂ und B liest −e₂, −e₁. |
| Zusammenführen | Beide Kopien von M finden, ihre Bindungen prüfen und beide Ringänderungen zusammen übernehmen. | Beide Teilstücke auf denselben ursprünglichen Bogen zurückführen. Beide Umläufe erhalten wieder +e bzw. −e. Der Hilfspunkt entfällt. |

**In allen drei Zuständen** sind A und B die einzigen Nachbarn auf diesem Bogen. P hat genau einen Eintrag mit derselben Kennung, Herkunft, Position und Zuordnung zu K und A. K behält seinen Umriss. Ein neues M trägt keine zusätzliche Kruste. Die Platte B umfasst auch nach dem Einfügen sieben Achtel der Kugel. Wer immer die kleinere Polygonseite auswählt, würde hier zweimal A erhalten.

**Warum die gemeinsame Kante?** Mit synchronisierten Kopien ist dasselbe Ergebnis möglich. Bleibt aber nur bei A ein Punkt auf dem Bogen, sehen beide Karten noch identisch aus. Die Aufteilung passt schon nicht mehr zusammen. Eine spätere einseitige Verschiebung kann daraus eine Lücke machen. Gemeinsame Verweise machen den Abgleich zweier Positionskopien überflüssig. Getrennte Ringe eignen sich weiterhin für den Export.

## Wer darf den Rand ändern?

1. **Die Karte** verwaltet Knoten mit 3D-Einheitsvektoren und Kanten mit Kurventyp, Ausgangsbogen und Parameterintervall. Beim Teilen von `[0, 1]` entstehen `[0, ½]` und `[½, 1]` auf derselben Kurve. Der Gegenverweis kehrt die Laufrichtung um. Ein Verweis auf eine alte Kante lässt sich über Ausgangsbogen und Parameter wiederfinden.
2. **Die Änderung** aktualisiert beide Umläufe gemeinsam. Vor der Übernahme prüfen wir geschlossene Ringe, entgegengesetzte Verweise, je einen anderen Nachbarn links und rechts, örtliche Überschneidungen und die Zuordnung aller Marken. Bei einem Fehler gilt weiterhin der vollständige vorige Zustand. Verschiebt sich ein gemeinsamer Knoten, müssen alle angrenzenden Kanten geprüft werden.
3. **Die Rücknahme** ist hier nur für einen unveränderten Hilfspunkt mit genau zwei anschließenden Kanten zulässig. Die Intervalle müssen lückenlos auf demselben Bogen liegen, beide Nachbarn gleich geblieben sein. Bei einem Knick, einem dritten Ast, einer gebundenen Marke oder unterschiedlichen Randregeln bleibt M erhalten. Eine spätere Vereinfachung verformter Kurven braucht eigene Fehlergrenzen.
4. **Das Material** besitzt eigene Kennungen. Eine Marke behält ihre Herkunft, auch wenn ein lokales Rechennetz neue Dreiecke bekommt. Das Netz müsste bei Verformung Kräfte und Bewegung im Inneren abbilden, Zustände übertragen und die Materialbilanz prüfen. Zwei Seiten können am selben Ort unterschiedliche Geschwindigkeiten haben. Ein gemeinsamer geometrischer Punkt darf sie nicht aneinander festschweißen.
5. **Die Darstellung** darf den Bogen zum Zeichnen beliebig unterteilen. Zoom und Kameradrehung erzeugen keine Modellpunkte, Materialmarken oder tektonischen Ereignisse.

## Der erste ausführbare Test

Wir verwenden die [Kugelprobe aus G4](../../vectorTectonic-Start.md#woher-kommt-eine-scharfe-kante). Alle Richtungen sind normiert. Die Koordinaten beziehen sich auf die Einheitskugel. Eine Flächeneinheit in Steradiant (sr) entspricht auf einer Kugel mit Radius R der Fläche R².

- X = (1, 0, 0), Y = (0, 1, 0), Z = (0, 0, 1). A liegt im positiven Oktanten. Die kürzeren Großkreisbögen X → Y → Z → X begrenzen A. B durchläuft sie umgekehrt. M = (1, 1, 0) / √2.
- Für K verbinden wir die normierten Vektoren (3, 1, 1), (1, 3, 1) und (1, 1, 3) mit kurzen Großkreisbögen. P = (1, 1, 1) / √3 erhält die Kennung `p1` und Herkunft `k1`. Der Gegenpunkt −P liegt in B.
- Vor dem Teilen, danach und nach dem Zusammenführen prüfen wir beide Flächen unabhängig. Die Zugehörigkeit eines Prüfpunktes ergibt sich für A aus drei positiven Koordinaten, für B aus mindestens einer negativen. Bei Drehungen wenden wir für diesen Vergleich die inverse Drehung auf den Prüfpunkt an. Auf der Grenze prüfen wir die Nachbarn separat.

| Prüfung | Erwartung oder gezielt eingebauter Fehler |
|---|---|
| Umlauf | Die Plattenebene hat vor, während und nach dem Eingriff 3 → 4 → 3 Knoten und ebenso viele Kanten. Jede Kante hat zwei gegenläufige Verweise. Ein einseitiger Split oder zwei gleichgerichtete Verweise müssen scheitern, auch bei gleicher Fläche. |
| Fläche und Bogen | Acht gleiche Oktanten teilen 4π sr. A hat π/2 sr, B hat 7π/2 sr. XY misst π/2 rad, XM und MY je π/4 rad. M muss auf dem ursprünglichen Bogen liegen. |
| Lücke oder Überdeckung | In absichtlich beschädigten Eingaberingen bleibt A fest. Nur B ersetzt M durch Q(δ) = cos(δ) M + sin(δ) Z. Bei δ = +10⁻⁴ rad gehört Q(δ/2) beiden Platten, bei −10⁻⁴ rad keiner. Ohne Fehler gehört Q(+5·10⁻⁵) nur A und Q(−5·10⁻⁵) nur B. Beide Ringe unabhängig abfragen, bevor die Änderung verworfen wird. |
| Gemeinsamer Fehler | Verschieben wir M auf beiden Seiten gleich, können Nachbarschaft und Abdeckung weiter stimmen. Die Abweichung vom Ausgangsbogen muss trotzdem auffallen. |
| Herkunft | `p1` entfernen, duplizieren oder nur `k1` austauschen. Jeder Eingriff muss die Prüfung des Markenbestands auslösen, selbst wenn alle Flächen stimmen. |
| 180. Längengrad | Alles um 135° nach Osten um Z drehen. X und Y liegen bei 135° Ost und 135° West, M auf dem 180. Längengrad. Es bleibt ein Bogen mit denselben Nachbarn. |
| Pol | Die gesamte Anordnung um die Achse P × Z um den Winkel arccos(P · Z) drehen. P liegt jetzt am Nordpol im Inneren von A und K. Seine Zuordnung ist unabhängig von der Wahl eines Längengrads. |
| Nur Anzeige | Denselben Modellstand mit 8 und 128 Zeichenabschnitten pro Bogen darstellen. Modellkoordinaten, Kennungen, Nachbarschaften und Ereignisliste bleiben exakt gleich. |

**Fehlergrenzen für diese kleine Probe** · Für die unveränderten Kennungen, Reihenfolgen nach Rücknahme, Anzahlen und Zuordnungen erlauben wir keine Abweichung. Für Rechnungen mit 64-Bit-Gleitkommazahlen schlagen wir als absolute Obergrenzen **10⁻¹² rad** pro Winkel bzw. Punktabstand und **10⁻¹² sr** pro Fläche vor. Den Punktabstand messen wir als `atan2(|u × v|, u · v)`. Die kurzen Rechenfolgen mit gut getrennten Punkten lassen damit mehrere tausend Rundungseinheiten um 1 zu. Der eingespritzte Winkel ist hundert Millionen Mal größer. Das sind vorläufige Prüfwerte für diese Geometrie. Sie eignen sich weder als geologische Auflösung noch als Regel zum Verschmelzen naher Punkte.

## Warum der Kurventyp zählt

Für den Äquator oben stimmt die Formel `M = normiert(X + Y)`. Die [60°-Kappe aus A3](../../vectorTectonic-Start.md#kann-sich-dieselbe-grenze-gleichzeitig-öffnen-und-schließen) hat dagegen einen **Kleinkreis** als Rand. Jeder Randpunkt hat x = ½. Zwischen Ost und Nord liegen die Endpunkte (½, √3/2, 0) und (½, 0, √3/2).

- Der richtige halbe Weg auf diesem Rand ergibt (½, √6/4, √6/4).
- Normieren wir einfach die Summe der Endpunkte, wird x = √(2/5). Der neue Punkt liegt rund 9,23° zu weit innen. Bei 6 371 km Radius sind das rund 1 026 km.

Beide Platten könnten denselben falschen Punkt benutzen. Deshalb prüfen wir die Kurve zusätzlich zur Nachbarschaft. Unterstützt der erste Test nur Großkreisbögen, muss er die exakte Kappe ausdrücklich als nicht unterstützt melden. Eine angenäherte Kappe braucht eine separat ausgewiesene Abweichung.

## Was die Quellen tragen

- [Worldbuilding Pasta, Using GPlates, „Adding Mid-Ocean Ridges and Plate Topologies“](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#addingmidoceanridgesandplatetopologies) ordnet Abschnitte von Hand zu einem Umlauf und korrigiert die Reihenfolge bei falschen Schnitten. Daraus übernehmen wir die Frage, wie der Ring zusammenhängt.
- [pyGPlates 1.1.0, Find gaps and overlaps, Details](https://gplates.github.io/GPlates/pygplates/stable/sample-code/pygplates_detect_topology_gaps_and_overlaps.html#details) prüft gemeinsame Abschnitte nach Seite und unterscheidet Platten von überlagerten Netzen. [ResolvedTopologicalNetwork](https://gplates.github.io/GPlates/pygplates/stable/generated/pygplates.ResolvedTopologicalNetwork.html) bietet Zugriff auf Rand, Triangulierung und lokale Dehnungsrate.
- [CGAL 6.2, Halfedge Data Structures, Introduction](https://doc.cgal.org/6.2/HalfedgeDS/index.html) beschreibt die beiden Richtungen einer Kante und trennt Verknüpfungen von geometrischer Interpretation. [S2 Geometry, S2Point und S2Polyline](https://s2geometry.io/devguide/basic_types.html#s2point) beschreibt Einheitsvektoren und geodätische Segmente. Gleiche oder antipodale Endpunkte schließen wir für diesen Versuch aus.

**Offen** bleiben der Umgang mit beinahe zusammenfallenden Knoten, der geologische Auslöser eines Plattenwechsels und die Wahl des Rechennetzes. Die Stichproben erkennen die genannten Fehler, garantieren aber keine lückenlose Abdeckung beliebiger Welten. Der [Modellvorschlag zur Materialgeschichte](materialgeschichte.md) verfolgt P bei einem vorgegebenen Plattenwechsel.
