# Wie bleibt die Herkunft eines Krustenstücks erhalten?

**Modellvorschlag für [#16](https://github.com/timjonaswechler/vectorTectonic/issues/16)**

Eine Platte übernimmt ein Stück Kruste. Was erfährt ein Spiel, wenn es diese Stelle später auswählt? Im Beispiel bewegt sich die Kruste jetzt mit **B**, stammt weiterhin aus **K** und ist genauso alt wie vor dem Wechsel. Auch wenn die Dreiecke für die Berechnung inzwischen ausgetauscht wurden, finden wir dieselbe Marke **P** wieder.

Dafür bekommt P eine dauerhafte Kennung und eine feste Adresse im ursprünglichen Material. Welches Rechendreieck sie gerade enthält und welche Platte das Stück trägt, kann sich unabhängig voneinander ändern.

## Ein Stück, drei Eingriffe

Wir übernehmen das [Kugeldreieck K aus #14](gemeinsame-plattengrenzen.md#der-erste-ausführbare-test) mit den Ecken U, V und W in der dort angegebenen Reihenfolge. K ist hier ein **Krustenstück innerhalb von A**. Die äußere Plattengrenze XY liegt außerhalb von K. Der Versuch hält die Bewegung an. Wir geben die Übernahme von K durch B vor und setzen eine dazu passende neue Plattenzuordnung voraus. Wo die neue Grenze geologisch entsteht, wird hier nicht berechnet.

| Zustand nach dem Schritt | Marke / Herkunft | Aktives Stück | Platte | Kugelort | Rechennetz und Zelle | Neuer Eintrag zur Kruste |
|---|---|---|---|---|---|---|
| Ausgangslage | p1 / k1 | K | A | P₀ | Netz 1 · UVW | Anfangszustand |
| 1 · Rand XY unterteilen | p1 / k1 | K | A | P₀ | Netz 1 · UVW | keiner |
| 2 · Innenpunkt D einfügen | p1 / k1 | K | A | P₀ | Netz 2 · UVD | keiner |
| 3 · K vollständig übergeben | p1 / k1 | K | B | P₀ | Netz 2 · UVD | einmal A → B für K |

Der Vergleich isoliert die drei Änderungen. Bei echter Bewegung kann sich der Kugelort von P ändern. Bei einem Plattenwechsel kann zugleich ein neues Netz nötig werden. Der Netzwechsel allein zählt dann weiterhin als technischer Schritt.

## Wie finden wir P im neuen Netz?

Wir beschreiben eine Stelle auf K durch drei Gewichte `(u, v, w)` mit Summe 1. Sie beziehen sich auf das **ursprüngliche** Dreieck. In der Ausgangslage ist der Kugelort der auf Länge 1 normierte Vektor `u U + v V + w W`. Die Gewichte im Material bleiben bei dieser Probe fest. Die Gewichte im jeweiligen Rechendreieck werden neu bestimmt.

- P hat die Materialadresse (⅓, ⅓, ⅓). Damit ist P₀ = (1, 1, 1) / √3.
- D erhält die Materialadresse (⅕, ⅕, ⅗). Verbinden wir D mit allen drei Ecken, liegt P in UVD. Dort lauten die lokalen Gewichte (2/9, 2/9, 5/9), denn 2/9 U + 2/9 V + 5/9 D ergibt in der **Materialkarte** wieder (⅓, ⅓, ⅓).
- Wir prüfen zuerst die Adresse in der Materialkarte und projizieren dann auf die Kugel. Wer dieselben lokalen Gewichte direkt auf die bereits normierten 3D-Punkte U, V und D anwendet und das Ergebnis normiert, verschiebt P in der Kontrollrechnung um rund 0,0142 rad. Diese Reihenfolge ist eine eigene Gegenprobe.

Eine Netzreferenz besteht aus Netzversion und Zelle. Nach dem Austausch verwerfen wir die alte Referenz, suchen die Zelle zur Adresse und prüfen den rekonstruierten Ort. Zwei Zellen dürfen sich eine Kante teilen. Liegt P darauf, verweisen beide auf dieselbe Marke. Eine feste Sortierung der Zellkennungen genügt für die technische Auswahl einer Zelle.

## Was wird dauerhaft gespeichert?

| Gegenstand | Vorschlag |
|---|---|
| Herkunft | `k1`, Bildungszeit und ursprüngliche Materialkarte. Für schon vorhandene Kruste kann die Bildungszeit unbekannt sein. |
| Materialstück | Eigene Kennung, belegter Teil der Materialkarte, Gültigkeitszeitraum und Vorgänger. Die aktuelle Platte ergibt sich aus der zeitlichen Zuordnung. |
| Marke | `p1`, Herkunft `k1` und Materialadresse. Ein Anzeigename darf sich ändern. Die Marke steht für einen Ort im Material und trägt selbst keine Masse. |
| Ereignis | Kennung, Modellzeit, betroffener Bereich, Vorgänger und Nachfolger, alte und neue Zuordnung, Auslöser und Beleg. Beobachtung, Vorgabe und berechnete Regel bleiben unterscheidbar. |

Ein **vollständiger Wechsel** behält die Stückkennung K. Zum Zeitpunkt t endet die Zuordnung zu A und die zu B beginnt. Ein Abruf unmittelbar vor t liefert A, ein Abruf bei t bereits B. Beispiel für den einzigen neuen Eintrag der Probe:

```json
{
  "id": "e1",
  "zeitMioJahreSeitStart": 12,
  "art": "Plattenwechsel",
  "stueck": "K",
  "bereich": "ganzes Stück",
  "von": "A",
  "nach": "B",
  "ausloeser": "Versuchsvorgabe",
  "beleg": "Schritt 3"
}
```

Der Zeitpunkt ist frei gewählt. Derselbe Eintrag darf beim Fortsetzen eines Laufs kein zweites Mal angewandt werden. Eine bloße Überdeckung, eine neue Zellnummer oder ein geänderter Name begründen keinen Wechsel. Das Verbergen einer Marke in der Ansicht lässt ihre Spur im Material bestehen.

## Was passiert bei einer Teilung?

![Flache Materialkarte mit neuem Rechennetz und zwei alternativen Teilungen. P liegt einmal im übernommenen Stück und einmal auf der Trennlinie.](materialgeschichte.svg)

Als **Alternative zu Schritt 3** übernimmt B nur einen Teil. In der Materialkarte verbinden wir die Mittelpunkte von UV und UW. Das ergibt die Linie u = ½. Wir erfassen Teilung und Zuordnung gemeinsam. K endet als aktives Stück, bleibt aber als Vorgänger beider Teile auffindbar. Beide erben `k1` und die Bildungszeit.

| Teil | Lage | Platte danach | Enthält P? | Anteil an der Masse von K |
|---|---|---|---|---|
| K₁ an Ecke U | u > ½ | A | nein | 24,3026 % |
| K₂ auf der Seite VW | u < ½ | B | ja, u = ⅓ | 75,6974 % |

Die Kante selbst hat hier keine Fläche. Um P nach der Teilung zu finden, folgen wir von K aus den Nachfolgern und prüfen die gespeicherte Materialadresse gegen ihre Bereiche. Die Abfrage liefert **p1 in K₂ auf B**. Fehlt für eine innere Marke ein Treffer oder treffen zwei Innenbereiche zu, verwerfen wir die Änderung. Das Netz kann die neue Trennlinie später nachzeichnen. Für den Wechsel ist die Lage im Material entscheidend.

**Grenzfall** · Schneiden wir stattdessen entlang u = v, liegt P genau auf der Trennlinie. Die Marke bleibt einmal mit beiden angrenzenden Stücken verknüpft. Ohne Beleg für die Seite ist die Plattenzuordnung dieser Marke offen. Meldet eine spätere Regel eine Trennung, muss sie die Seite mitliefern oder die Ungewissheit fortführen. Die Reihenfolge der Stücke im Speicher darf darüber nicht entscheiden.

## Wie prüfen wir die Bilanz?

Wir setzen wie bei [B5](../../vectorTectonic-Start.md#b5) eine dünne Schicht mit konstanter Dichte und Dicke voraus. In dieser Probe sind die Massenanteile daher gleich den **Flächenanteilen auf der Kugel**. Die flache Materialkarte liefert für das Eckstück 25 %. Auf der Kugel sind es rund 24,30 %.

Für ein kleines Kugeldreieck mit Einheitsvektoren a, b und c verwenden wir die [Raumwinkelformel nach Van Oosterom und Strackee in SciPy 1.15.3](https://github.com/scipy/scipy/blob/v1.15.3/scipy/spatial/_spherical_voronoi.py#L20-L31). Das Ergebnis ist in Steradiant angegeben.

```text
Ω(a,b,c) = 2 atan2(|a · (b × c)|, 1 + a · b + b · c + c · a)
```

Die lokale Kontrollrechnung ergibt Ω(K) = 0,372520607153 und Ω(K₁) = 0,090532086373. Wir haben die Werte unabhängig mit der Summe der Innenwinkel minus π nachgerechnet. Diese Zahlen sind Referenzwerte für den späteren Test am Simulator.

Beim Netzwechsel verteilen wir die Masse jeder alten Zelle nach dem Anteil ihrer Kugelfläche, den die jeweilige neue Zelle überdeckt. Für UVD, VWD und WUD ergibt das rund **61,0846 %, 19,4577 % und 19,4577 %**. Bei mehreren Herkünften müssen wir je Herkunft getrennt bilanzieren. Die vereinfachte Aufteilung setzt gleichmäßige Masse pro Fläche in der jeweiligen Ausgangsregion voraus.

Für die Bilanz summieren wir nur die gleichzeitig aktiven Stücke. Die Zellwerte sind eine zweite Darstellung derselben Masse. Nach der Teilung zählen wir K₁ und K₂, niemals zusätzlich K. Wir prüfen die Summe, jeden Anteil und die räumliche Abdeckung getrennt. Sonst könnten sich zwei Fehler gegenseitig aufheben.

## Gegenproben für den ersten Test

| Eingriff | Erwarteter Befund |
|---|---|
| `p1` entfernen, duplizieren oder durch `p2` ersetzen | Die Liste dauerhafter Kennungen einschließlich Häufigkeit weicht ab. Die Masse kann trotzdem stimmen. Nur den Anzeigenamen zu ändern ist zulässig. |
| Bei unverändertem `p1` Herkunft oder Bildungszeit überschreiben | Vergleich mit dem ursprünglichen Datensatz scheitert. |
| Nach dem Netzwechsel die alte Zelle behalten oder D zu früh normieren | Netzversion oder rekonstruierter Ort weicht ab. Der Wechsel zurück zu UVW muss wieder P₀ ergeben. |
| Nur K₂ erfassen oder zusätzlich den Vorgänger K mitzählen | Die Marke stimmt, die Summe beträgt rund 75,70 % bzw. 200 %. |
| 25 % und 75 % aus der flachen Karte übernehmen | Die Summe stimmt. Beide einzelnen Massenanteile sind falsch. |
| Zellen oder Nachfolger in umgekehrter Reihenfolge durchsuchen | Dieselbe Marke, derselbe Ort und dieselbe Zuordnung, auch im ungeklärten Grenzfall. |
| Vor und nach t laden und denselben Wechsel erneut einlesen | Genau ein Wechsel, die ursprüngliche Herkunft und genau eine aktive Zuordnung für das ganze K im Vollwechsel. |

Kennungen, Häufigkeiten und Ereignisfolgen müssen exakt übereinstimmen. Für diese wenigen gut getrennten Punkte übernehmen wir aus [#14](gemeinsame-plattengrenzen.md#der-erste-ausführbare-test) 10⁻¹² rad für den Winkelfehler und 10⁻¹² sr pro Fläche. Für die Anteile erlauben wir 10⁻¹¹ absolute Abweichung vom ungerundeten Quotienten. Das deckt die Fehler beider Flächen bei einem Nenner von rund 0,37 sr ab. Gedruckte Prozentwerte sind gerundet. Für fast entartete Dreiecke und Punkte nahe einer Trennlinie brauchen wir gesonderte Verfahren.

## Was wir aus den Quellen übernehmen

- [Worldbuilding Pasta, Colliding Continents](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#collidingcontinents) beendet einen Inselbogen und legt gleichzeitig das angelagerte Gebiet mit der Platten-ID des aufnehmenden Kontinents an. Unser Vorschlag verbindet beide Zustände über die Herkunft.
- [pyGPlates 1.1.0, get_geometry_points](https://gplates.github.io/GPlates/pygplates/stable/generated/pygplates.ReconstructedGeometryTimeSpan.html#pygplates.ReconstructedGeometryTimeSpan.get_geometry_points) lässt inaktive Punkte standardmäßig aus. Der Index in der sichtbaren Liste wäre daher als dauerhafte Kennung ungeeignet.
- [W3C PROV-DM, Abschnitt 5.2.1](https://www.w3.org/TR/prov-dm/#concept-derivation) beschreibt, wie Ergebnisse auf Vorgänger und Tätigkeiten zurückgeführt werden können. Darauf stützt sich die Idee der verknüpften Materialstücke.
- [ESMF, First-order conservative](https://earthsystemmodeling.org/regrid/) beschreibt die Übertragung über Flächenüberdeckung unter Erhalt des Integrals. Wir wenden das Prinzip in dieser Probe auf die Masse je Kugelfläche an.

**Noch offen** ist, woran die Simulation die Übernahme erkennt. Im [Teilkontakt](../../vectorTectonic-Start.md#welche-kruste-wächst-am-anderen-kontinent-an) können übereinanderliegende Schichten verschieden weiterwandern. Dafür brauchen wir zusätzlich eine Schichtzuordnung, eine nachgewiesene Trennung und eine Regel für die weitere Bewegung. Eine Materialadresse allein beantwortet diese Fragen nicht.
