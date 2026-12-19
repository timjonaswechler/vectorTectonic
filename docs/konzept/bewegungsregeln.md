# Wo öffnet und schließt sich dieselbe Grenze?

**[Arbeitspaket #17](https://github.com/timjonaswechler/vectorTectonic/issues/17) · Bewegungsregeln auf der Kugel**

Eine kreisförmige Platte A ruht. Die umgebende Platte B dreht sich nach Osten. Im Westen rückt B auf A zu, im Osten entfernt sich B. Am Nord- und Südrand gleiten beide Seiten aneinander vorbei. Alle vier Fälle entstehen aus einer einzigen Drehung.

**[Interaktive Rechenprobe öffnen](randbewegung.html)** · Die HTML-Datei läuft lokal ohne Installation. Wähle **West** und stelle die Grenzgeschwindigkeit von 0 auf −5. Die Annäherung bleibt bei 20 mm/Jahr. Jetzt erreicht auch Material von A die wandernde Linie, obwohl A selbst ruht. Die Anzeige zeigt einen Augenblick. Sie schreibt die Welt nicht in der Zeit fort.

## Welche Angaben brauchen wir?

| Art | Größen |
|---|---|
| Vorgegeben | Kugelradius R, gerichtete Drehachsen und Winkelgeschwindigkeiten beider Platten im selben Bezugssystem, Geometrie der Grenze mit Zuordnung der Seiten A und B. |
| Zusätzlich für die Bewegung relativ zur Linie | Die lokale Geschwindigkeit w der Grenze quer zu ihrem Verlauf. Bei fehlender Vorgabe bleibt w unbekannt. Null bedeutet ausdrücklich eine quer ruhende Linie. |
| Berechnet | Lokale Geschwindigkeiten der Platten, Öffnung oder Annäherung q, Gleiten g. Bei bekanntem w auch die beiden Geschwindigkeiten zur Linie hin. |
| Unabhängig prüfbar | Geschwindigkeit am Drehpol und am Äquator, Länge und Fläche eines starr gedrehten Dreiecks, analytische Werte auf dem gesamten Kappenrand. |

Die Zeit wächst ab Modellstart. Wir verwenden Kilometer und Millionen Jahre. **1 km pro Million Jahre entspricht 1 mm/Jahr.** Drehwinkel rechnen wir in Radiant. In der Probe ist R = 6 371 km. Ein Tempo von 20 mm/Jahr am Drehäquator entspricht 20 / 6 371 rad pro Million Jahre.

## Von der Drehung zum lokalen Pfeil

Ein Einheitsvektor p zeigt vom Kugelmittelpunkt zum Messort. Der Drehvektor ω zeigt entlang der Drehachse nach der Rechte-Hand-Regel. Seine Länge ist die Winkelgeschwindigkeit. Für jede starre Platte gilt

```text
v(p) = R (ω × p)
```

Der Pfeil liegt in der Tangentialebene. Am Drehpol und seinem Gegenpunkt ist er null. Im Winkelabstand θ zur Achse beträgt das Tempo R |ω| sin θ. Unterschiedliche Pfeillängen auf einer starren Platte sind deshalb noch kein Beleg für Verformung.

Für einen starren Zeitschritt drehen wir eine [Materialmarke](materialgeschichte.md) um die Achse ω/|ω| mit Winkel |ω| Δt. Bei ω = 0 bleibt sie stehen. Ändert sich der Antrieb oder die Zuordnung innerhalb des Schritts, teilen wir den Schritt an diesem Zeitpunkt. Die folgende Differenz zweier Geschwindigkeiten gilt **am selben Punkt und zum selben Zeitpunkt**. Sie ersetzt keine Folge endlicher Drehungen.

## Zwei Richtungen an einer Grenze

Wir nehmen die [gemeinsame Kante](gemeinsame-plattengrenzen.md) aus Sicht von A. Die Einheitstangente t läuft so, dass A links liegt. Die Einheitsnormale n zeigt auf der Kugel von A nach B. Zeigt die gespeicherte Tangente andersherum, kehren wir sie zuerst um. Für einen Knick werten wir beide anliegenden Bögen getrennt aus. Fehlt die Richtung, bleibt der Wert ungeklärt.

```text
n  = t × p
Δv = vB(p) − vA(p)
q  = Δv · n
g  = Δv · t
```

- **q > 0** bedeutet Öffnung, **q < 0** Annäherung.
- **g > 0** bedeutet, dass B relativ zu A in Richtung t gleitet. Bei negativem g gleitet B entgegen t.
- Beide Komponenten können gleichzeitig auftreten. Bei q = 0 und g ≠ 0 gleiten die Seiten rein seitlich. Sind beide null, gibt es dort keine Relativbewegung.

Ein passiver Kontinentalrand innerhalb derselben starren Platte hat auf beiden Seiten dasselbe Geschwindigkeitsfeld. Selbst wenn sich die Küste verschiebt, bleiben q und g dort null. Für eine verformte Zone brauchen wir später die tatsächlichen lokalen Materialgeschwindigkeiten.

## Wer erreicht die wandernde Linie?

Wir messen w positiv von A nach B. Die folgenden Werte sind positiv **zur Linie hin** und negativ von ihr weg. Sie sind Geschwindigkeiten. Für eine Materialmenge benötigen wir zusätzlich die Geometrie des betroffenen Stücks, seine Dicke und Dichte.

```text
Zulauf von A = vA · n − w
Zulauf von B = w − vB · n
Summe        = −q
```

| Fall in mm/Jahr | A quer | B quer | w | q | Zulauf A | Zulauf B |
|---|---:|---:|---:|---:|---:|---:|
| Westrand, Linie ruht | 0 | −20 | 0 | −20 | 0 | 20 |
| Westrand, Linie wandert nach A | 0 | −20 | −5 | −20 | 5 | 15 |
| Westrand, Linie folgt B | 0 | −20 | −20 | −20 | 20 | 0 |
| Ostrand, Linie liegt im Geschwindigkeitsmittel | 0 | 20 | 10 | 20 | −10 | −10 |
| Ostrand, Linie schneller als B | 0 | 20 | 25 | 20 | −25 | 5 |

Die letzte Zeile ist eine Gegenprobe außerhalb des Reglerbereichs. Trotz Öffnung läuft von B aus Material auf die Linie zu. Wir dürfen die beiden Beträge hier nicht als Breiten neu entstandener Ozeankruste verbuchen. Die lineare Aufteilung einer Öffnung in zwei wachsende Streifen setzt voraus, dass beide Seiten relativ zur Achse ruhen oder sich entfernen.

Verschieben wir nur die Stützpunkte längs desselben Bogens, kann die Linie dieselbe bleiben. Das ist kein Beleg für seitlichen Materialversatz. Für g zählen die Materialgeschwindigkeiten.

## Prüfwerte auf der 60°-Kappe

Wir blicken von der positiven x-Achse auf A. y zeigt nach Osten, z nach Norden. Der Rand liegt auf dem Kleinkreis x = cos 60°. Der Winkel φ läuft am Rand von Ost über Nord und West nach Süd. Er ist kein geografischer Längengrad. Mit c = cos 60° und s = sin 60° gilt

```text
p = ( c,  s cos φ,  s sin φ)
t = ( 0,   −sin φ,    cos φ)
n = (−s,  c cos φ,  c sin φ)
```

B dreht sich um z mit vorzeichenbehaftetem Äquatortempo V. Durch Ableiten des um z gedrehten Ortes erhalten wir vB = V (−s cos φ, c, 0). Damit lauten die geschlossenen Prüfwerte für A in Ruhe

```text
q =  V cos φ
g = −V cos 60° sin φ
```

| Ort bei V = 20 mm/Jahr | φ | q in mm/Jahr | g in mm/Jahr |
|---|---:|---:|---:|
| Ost | 0° | 20 | 0 |
| Nordost | 45° | 10√2 ≈ 14,14 | −5√2 ≈ −7,07 |
| Nord | 90° | 0 | −10 |
| West | 180° | −20 | 0 |
| Süd | 270° | 0 | 10 |

Im Norden und Süden bewegt sich B nach Osten. Das unterschiedliche Vorzeichen von g entsteht durch die umlaufende Tangente. Bei V > 0 öffnet sich die östliche Hälfte und die westliche schließt sich. Drehen wir B andersherum, kehren sich beide Komponenten um.

**Für die Auswertung eines ganzen Abschnitts** suchen wir die Nullstellen von q und g im Parameterintervall des Bogens. An dieser Kappe liegen sie bei Vielfachen von 90°, sofern V ≠ 0. Bei V = 0 ruht der gesamte Rand relativ zu A. Ein einziger Mittelwert über die Kappe würde die gleich starke Öffnung und Annäherung verschwinden lassen. Bei beliebigen Kurven können auch zwei gleichartige Endpunkte einen Wechsel im Inneren verdecken. Solange wir einen Abschnitt nicht zuverlässig einordnen können, bleibt er offen. Zusätzliche Messstellen verändern weder den Bogen noch die Materialgeschichte.

## Geprüft und noch zu prüfen

Die lokale Funktion `checkCapMotion` in der [Rechenprobe](randbewegung.html) vergleicht die geschlossene Lösung mit einer zweiten Rechnung aus 3D-Kreuz- und Skalarprodukten. Sie prüft 360 Positionen im Abstand von 1°, V aus {−20, 0, 20} und w aus {−5, 0, 5}. Alle 3 240 Kombinationen bestanden. Die numerische Toleranz von 10⁻¹⁰ mm/Jahr lässt Spielraum für Gleitkommarundung und liegt weit unter der Anzeigeauflösung von 0,01 mm/Jahr. Sie legt keine geologische Aktivitätsschwelle fest.

Bei einer separaten lokalen Gegenrechnung blieben q und g auch nach gemeinsamer Drehung der Anordnung, Wechsel in einen rotierenden Bezugsrahmen und Umkehr der gespeicherten Kantenrichtung mit anschließender Ausrichtung an A gleich. Die Probe auf derselben starren Platte ergab null. Eine absichtliche Vorzeichenumkehr bei g ließ die Kontrolle scheitern.

**In der ersten Umsetzung** prüfen die [Geometrietests](../../test/surface.test.js) die 3D-Geschwindigkeiten für die Kappe und an einer gemeinsam genutzten Kante. Dazu kommen die Flächen- und Längenprüfung am starr gedrehten [Kugeldreieck](gemeinsame-plattengrenzen.md#der-erste-ausführbare-test) und die Verfolgung der Marke über Pol und Datumsgrenze. Die Kugelansicht dreht die gesamte Anordnung gemeinsam. Wie sich die Karte bei einer Relativbewegung beider Seiten ändert, ist noch offen.

**Grenze der Aussage** · Die Messung liefert die lokale Bewegungstendenz. Welcher Antrieb die Drehung bewirkt, wie die Grenze wandert und wie die Kruste reagiert, braucht weitere Regeln. Ohne diese Regeln bleibt der Materialübergang offen. Weder ein neuer Ozean noch Subduktion, eine Störung oder ein Gebirge folgt allein aus dem Vorzeichen eines Pfeils.

## Quellen und Anschluss an das Projekt

- [Worldbuilding Pasta, Checking and Finalizing Plate Motion](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#checkingandfinalizingplatemotion) prüft vorgegebene Drehungen anhand ihrer Geschwindigkeiten. Im [Beispiel zur Bucht](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#addingsubductionzonesandislandarcs) kann ein Graben quer zur Bucht verlaufen. Die Unterscheidung zwischen Küste und aktiver Grenze gehört deshalb in die Eingabedaten.
- [Blewitt, GPS and Space-Based Geodetic Methods, S. 24 des PDF](https://geodesy.unr.edu/publications/blewitt_treatise_2015.pdf#page=24) beschreibt die lokale Geschwindigkeit über den Euler-Vektor. [pyGPlates 1.1.0, calculate_velocities](https://gplates.github.io/GPlates/pygplates/stable/generated/pygplates.calculate_velocities.html) rechnet eine Drehung über ein Zeitintervall in Geschwindigkeiten an vorgegebenen Punkten um.
- [pyGPlates 1.1.0, PlateBoundaryStatistic](https://gplates.github.io/GPlates/pygplates/stable/generated/pygplates.PlateBoundaryStatistic.html#pygplates.PlateBoundaryStatistic.convergence_velocity_orthogonal) führt Platten- und Grenzgeschwindigkeit getrennt. Dort ist Annäherung positiv. Unser q hat das umgekehrte Vorzeichen.
- Die Modellproben [C3 zum Ozeanrücken](../../vectorTectonic-Start.md#was-am-ozeanrücken-entsteht) und [D1 zum Graben](../../vectorTectonic-Start.md#was-wir-bei-d1-sehen-wollen) setzen jeweils einen aktiven Prozess voraus. Seine Entstehung ist eine eigene Frage.
