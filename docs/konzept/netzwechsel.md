# Welche Details müssen beim Netzwechsel bleiben?

[Versuche öffnen](../../README.md#e25-und-e26-netz-vereinfachen-und-auf-der-kugel-prüfen) · [E2.5 auf GitHub](https://github.com/timjonaswechler/vectorTectonic/issues/24) · [E2.6 auf GitHub](https://github.com/timjonaswechler/vectorTectonic/issues/25)

## E2.5 · Was bleibt ohne das feine Netz?

Beim mittigen [Vorsprung](vorsprung.md) schieben die Außenränder zusammen 3 m vor. Die beiden ebenen Proben haben zunächst je 441 Knoten und 818 Dreiecke. In [E2.4](materialbilanz.md) konnten wir aus einer groben Ansicht wieder jedes Detail abrufen, weil die Rechnung im Hintergrund vollständig erhalten blieb. Hier muss die vereinfachte Datei allein genügen.

**Was geschützt ist** · Alle Knoten am Außenrand einschließlich der Kontaktkante behalten ihre Wege. Auch die Dreiecke mit den drei Materialmarken je Seite bleiben erhalten. Das hält die Orte der Marken und den Flächeninhalt des ganzen Stücks bis auf Rundungsfehler fest. Wie in E2.4 gilt konstante Dichte und eine Ausgangsdicke von 32 km.

**Was sich ändern darf** · Die [Vergröberung](../../src/coarsen.js) versucht, jeweils einen inneren Knoten zu entfernen und die Lücke mit einem Fächer aus Nachbardreiecken zu schließen. Sie verwirft umgekehrte oder sehr schmale Dreiecke. Zwei Prüfungen vergleichen jeden Vorschlag mit der ursprünglichen Lösung.

1. Auf jeder [Schnittfläche](../../src/overlay.js) zwischen altem und neuem Dreieck ist die Differenz der Verschiebungsvektoren affin. Ihr größter Betrag wird an einer Ecke erreicht. Wir prüfen auch die Schnittpunkte der neuen und alten Kanten.
2. Für jedes überlappende Paar vergleichen wir die beiden mittleren Krustendicken. Das begrenzt die Abweichung der Zellmittel. Es gibt keine Aussage über einzelne Gipfel oder über die örtliche Spannung.

| Erlaubte Abweichung für Weg und Dicke | Dreiecke A | Dreiecke B |
|---|---:|---:|
| 1 mm und 0,2 m | 818 | 800 |
| 10 mm und 2 m | 316 | 174 |
| 50 mm und 10 m | 124 | 112 |

Die Grenzen sind Versuchsparameter. Bei der mittleren Einstellung erreichten die akzeptierten Schritte auf A bis zu 9,962 mm und 1,990 m, auf B bis zu 9,971 mm und 1,937 m, jeweils gerundet. Bei gleichförmiger Stauchung lassen sich selbst mit 1 nm und 1 µm Toleranz Knoten entfernen. Die Reihenfolge der Versuche beeinflusst das Ergebnis. Wir kennen weder das kleinstmögliche Netz noch den Gesamtfehler über viele Speicherzyklen.

### Erneut laden

Nach `npm run build` liest der folgende Aufruf in einem neuen Prozess beide Dateien. Jede enthält die Formatversion, die Materialangaben, das verbleibende Netz und einen Verschiebungsvektor pro Knoten. Längen sind in Metern angegeben.

```sh
node --input-type=module <<'JS'
import { readFileSync } from "node:fs"
import { decode } from "./src/coarsen.js"
import { projectBalance } from "./src/sphericalMaterial.js"
for (const side of ["A", "B"]) {
  const state = decode(readFileSync("dist/kruste-" + side + ".json", "utf8"))
  const globe = projectBalance(state)
  console.log(side, state.cells.length, globe.volume / 1e9, globe.marks.map(m => m.id))
}
JS
```

Die [Tests zum Laden](../../test/coarsen.test.js) prüfen die ursprünglichen Knoten und Zellschwerpunkte, die Marken, das Volumen und fehlerhafte Dateien. Das Format gilt für diese beiden Proben. Für die Fortsetzung einer ganzen Welt fehlen unter anderem die Antriebe und die Ereignisgeschichte.

## E2.6 · Woher kommt der Flächenanteil?

**Krustenstück K** · Die [Kugelrechnung](../../src/sphericalMaterial.js) beginnt mit dem Dreieck UVW aus der [Materialgeschichte](materialgeschichte.md). In seiner ebenen Materialkarte schneiden wir die alten und neuen Zellen miteinander. Die Eckpunkte jeder Schnittfläche werden aus den Gewichten für U, V und W gebildet und anschließend auf die Einheitskugel normiert. Die Orientierung bleibt bei der Berechnung des [Raumwinkels eines Dreiecks](https://github.com/scipy/scipy/blob/v1.15.3/scipy/spatial/_spherical_voronoi.py#L20-L31) erhalten. Multipliziert mit dem Quadrat des Radius von 6.371 km ergibt er die Kugelfläche.

Wie bei der [konservativen Übertragung zwischen Netzen](https://earthsystemmodeling.org/regrid/) zählt die Überdeckung. Die ursprüngliche Kugelfläche mal 32 km ergibt das Volumen des jeweiligen Anteils. Die aktuelle Kugelfläche bestimmt bei festem Volumen die mittlere Dicke.

- Das Eckstück UMN besitzt 25 % der flachen Karte und **24,3026 % des Volumens**. Die Marke P liegt auf der Kante MW. Beide Zellen finden dieselbe Marke p1 mit Herkunft k1.
- Beim Wechsel zum Innenpunkt D entfallen 61,0846 % auf UVD und je 19,4577 % auf VWD und WUD. P liegt jetzt in UVD. Jeder Randbogen gehört zu zwei entgegengesetzt durchlaufenen Ringen. Die äußere Restfläche schließt die Kugel.
- Wir schieben W um 20 % des Bogens zur Mitte von UV. K wird im Mittel 40,760 km dick. Dieser Weg ist vorgegeben. Die [Gegenproben](../../test/sphericalMaterial.test.js) drehen die Region zum Pol und über den 180. Längengrad und vergleichen alle Aufteilungen in beiden Richtungen. Die unabhängig über die Außenwinkel gemessene Fläche muss bis auf 10⁻¹² Steradiant übereinstimmen.

**Lokale Proben A und B** · Hier ist das Anfangsvolumen bereits durch die ebene Rechnung festgelegt. Wir projizieren die Positionen vor und nach der Belastung aus der Tangentialebene auf die Kugel, indem wir den Vektor (x, y, R) normieren. Den Flächenfaktor (1 + (x² + y²)/R²)⁻³ᐟ² integrieren wir über die gekrümmten Zellen. Die ebene Ausgangsfläche jedes Teilstücks bestimmt weiterhin seine Materialmenge. Deshalb vergleichen wir die Dickenänderung jeweils mit der Anfangsdicke in derselben Geometrie. Die unverformte rechteckige Probe B lässt sich unabhängig durch zwei Kugeldreiecke prüfen.

**Nächste Gegenprobe** · Berechnen wir den Kontakt auf der Kugel selbst, müssen beide Seiten auch zwischen den Kontaktknoten zusammenpassen. Dazu sollten wir die kleinste Lücke entlang der Bögen und die Kräfte beider Seiten bei zunehmender Auflösung messen. Die Projektion der ebenen Lösung allein beantwortet diese Frage noch nicht.
