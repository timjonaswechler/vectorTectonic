# Wie aus einem Kontinent ein Ozean wird

Der [Globus](../globus/README.md) beantwortet die fünf Fragen am Beispiel eines einzelnen Aufbruchs. Man kann einen Punkt im Ozean auswählen, bis zu seiner Entstehung zurückgehen und ihn auf seiner Platte weiterverfolgen. Die [Projektidee](projektentwurf.md) reicht über diesen Versuch hinaus.

Die folgenden Rechnungen gelten für den Grundversuch **ohne Block**. Die [Kollisionsvariante](kollision.md) ergänzt einen Mikrokontinent auf der Außenplatte und berücksichtigt die Verkürzung auf Noria in der Bilanz. Die [Akkretion](akkretion.md) zeigt den anschließenden Plattenwechsel und einen möglichen neuen Graben am äußeren Rand des Blocks.

Die Zeit läuft ab dem Aufbruch vorwärts. Noria und Talas, ihre Umrisse, die Achse, die anfänglichen Plattengrenzen und die Bewegungsrichtungen sind für diesen Versuch gewählt. Unter **Simulation** lässt sich die Bewegung beider Platten unabhängig verändern. Gebirgsgürtel fehlen zu Beginn. Ihre Ausdehnung und ihre Geschichte entstehen im Lauf der Simulation. Die [bisherigen Quellen](quellen.md) liefern Vorbilder, Beobachtungen und mathematische Verfahren. Der Lauf bildet keine bestimmte Erdregion nach.

## 1. Wie teilen sich Flächen eine Grenze auf der Kugel?

**Aus den Quellen.** GPlates unterscheidet Objekte, deren Geometrie mit einer Platte rotiert, von Plattengebieten, die zu einem Zeitpunkt aus Grenzabschnitten zusammengesetzt werden. An einem gemeinsamen Abschnitt zählt, welche Fläche auf welcher Seite anliegt. Zwei Flächen auf derselben Seite bedeuten zugleich eine Überlappung und eine Lücke auf der anderen Seite. [GPlates, Topology Tools § 1](https://www.gplates.org/docs/user-manual/TopologyTools/) · [pyGPlates, Shared sub-segments und Gaps and overlaps](https://gplates.github.io/GPlates/pygplates/stable/primer/pygplates_primer_topologies.html)

**Im Beispiel.** Der [Szenarioentwurf](../globus/src/scenario.js) enthält eine Bruchlinie. Beide Kontinentfragmente verwenden dieselben Punkte in entgegengesetzter Richtung. Beim Aufbruch erhält jede Seite ihre eigene bewegte Randlinie. Ein Kraton ist eine markierte Teilfläche seines Fragments. Seine Fläche ist in der Kontinentalfläche schon enthalten.

Für diesen Fall wählen wir die Rotationsachse als Pol. Ein Punkt auf der Einheitskugel hat die Koordinaten `λ` (Winkel um diesen Pol) und `u = sin φ` (Skalarprodukt mit der Polrichtung). In diesem Bezugssystem gilt

```text
p = (√(1−u²) sin λ, u, √(1−u²) cos λ)
dA = R² dλ du
```

Die Achse steht schräg zum sichtbaren geografischen Gradnetz. Eine Drehung um diese Achse ändert nur `λ`. Alle Linien sind abschnittsweise linear in `(λ, u)`. Ein Stück mit konstantem `u` folgt exakt einem Kleinkreis, am Äquator einem Großkreis. Das ist eine eigene Wahl für diese Szene. [S2](https://s2geometry.io/devguide/basic_types.html) liefert den Vergleich für Einheitsvektoren, [die S2-Randmodelle](https://s2geometry.io/devguide/degenerate_geometry.html) für eindeutige Grenzfälle. Wir verwenden keine S2-Bibliothek.

Die [Punktabfrage](../globus/src/model.js) bestimmt aus der Kugelposition die zuständige Fläche. Am Übergang zweier Abschnitte gilt die nördliche Zeile, auf einer Alterslinie im jungen Becken der jüngere Streifen, genau auf der Achse die östliche Seite. Sichtbare Grenzsymbole können separat ausgewählt werden. Die [Three.js-Projektion](../globus/src/projection.js) überführt die Kugelpunkte in die orthografische Kamerasicht. Der [Renderer](../globus/src/surface.js) schließt verdeckte Teile eines Umrisses entlang des sichtbaren Kugelrands und zeichnet Kontinente, Kratone und Streifen direkt als SVG-Pfade. Beim Zoomen unterteilt er lange Kanten feiner. Der SVG-Export enthält dieselben sichtbaren Pfade, gruppiert nach Platte.

**Grenze des Verfahrens.** Jeder Querschnitt zwischen den beiden Eulerpolen trifft einen öffnenden Abschnitt und zwei Gräben. Die Grenzlinien treffen sich an beiden Polen. Dort verschwinden alle Geschwindigkeiten und die geographische Lage ist unabhängig vom gewählten Winkel um die Achse. Für die Flächenrechnung läuft die Außenplatte über den Winkelsprung bei ±180° hinweg. Ihre westliche Abschlusskante wird um eine ganze Umdrehung versetzt gespeichert. Für Schleifen, Verzweigungen und beliebige Plattennetze braucht es eine allgemeinere Darstellung gemeinsamer Kanten und robuste Flächenschnitte. Siehe [technische Quellen](research/sphaerische-polygonalgorithmen-und-rust-bausteine.md).

## 2. Wie wird aus einem unregelmäßigen Rift ein segmentierter Rücken?

**Aus den Quellen.** In [Worldbuilding Pasta, Part Va](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html) verläuft der Aufbruch zwischen Kratonen. Die Bilder [063](https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgvq5L-GXGKEQc-UyCakHSJosU9U_DUxX_WRWI3E6vDweEpN_-MiOyOPBfu7QguPcjUxkFMcgNFHUpCjthsrxM240uswm0Zc_yE5sZJRTVWbGzKl2lGKd4Rlz8TUFWdDjBpg4jP4qQWJDLm/s1600/850+ma+names.png), [064](https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgzr8m-MD1hbsm0LoG5rZzPJPB8rOL4uWyj8SYSzn2Dj_GUbir4QyHuHNt-eZBj4vkuqwIcDvgwCm0n7vaNQLFFvDmMUGUxabLEPb_ET585PkTDCZbJfyJGct4AyBZvIO_9Zt2rYFZhEbFe/s1600/800+ma+names.png) und [065](https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiJC1sIULqxj30PgdgkOBpNhCkUfY_6rS1ZqTb0iRl0lapoTXnufSFU2eivYIqcqWhC8JPnLsgj52MEobhbf3PkHnhMB8vlkGqX_xhsugsPUax1Jv71300vGS3Yf5IAidIjqT7xNKm5Ef64/s1600/image_949.99Ma18-59-51.png) zeigen Risse, einen jungen Ozean und weitere Aufbrüche nebeneinander. In den Experimenten von [Schmid et al. 2023](https://se.copernicus.org/articles/14/389/2023/) können sich wachsende Riftsegmente gegenseitig ablenken. [Carbotte et al. 2016, Zusammenfassung](https://scholars.duke.edu/publication/1057307) beschreiben unterschiedliche Arten von Unterbrechungen an ozeanischen Rücken. Daraus folgt keine eindeutige Vorschrift für die spätere Achse.

**Im Beispiel.** Wir setzen am Ende der kontinentalen Dehnung an. Bei 0 Mio. Jahren liegt eine zusammenhängende Bruchlinie zwischen zwei intakten Kratonen. Danach öffnen sich sechs vorgegebene, teils schräge Abschnitte zwischen den Kontinentfragmenten. Die äußersten Achsen setzen sich über die beiden Enden hinaus in das ältere Meer fort. Fünf Verbindungen verlaufen genau in Bewegungsrichtung. Dort gleiten die Seiten aneinander vorbei. Im Globus zeigen rote Linien die Spreizungsachsen und gelbe Linien die aktiven Transformstörungen.

Zuerst entstehen einzelne Teilbecken. Zwei benachbarte Teile berühren sich, sobald die volle Winkelbreite der Öffnung den Versatz erreicht. Danach wächst die gemeinsame Öffnung. Der größte Versatz beträgt im Beispiel 4,8°. Ohne Eingriffe ist die letzte Schwelle nach **10,67 Mio. Jahren** erreicht. Stoppt man beide Platten bei 5 Mio. Jahren und startet sie bei 15 wieder, verschiebt sich der Kontakt auf 20,67 Mio. Jahre. Bei dauerhaftem Stillstand entfällt er. Die anfänglichen Absätze sind beabsichtigte Kontakte der Platten. Es entstehen keine unzugeordneten Löcher zwischen den jeweils getrennten Kontinenträndern.

**Offen bleibt**, welche Risse sich durchsetzen, welche vor dem Aufbruch erlöschen und wo sich ein Rücken später neu organisiert. Eine Erweiterung könnte zunächst mehrere Verläufe als Szenarien vergleichen. Eine Vorhersage des Bruchs würde ein zusätzliches Modell der Deformation erfordern.

## 3. Wo entsteht bei schräger Bewegung neue Kruste?

**Aus den Quellen.** An derselben Kugelposition `p` ergibt sich die Relativgeschwindigkeit zweier starrer Platten aus der Differenz ihrer Winkelgeschwindigkeitsvektoren. Ihre Komponenten quer und entlang der Grenze haben verschiedene Wirkungen. [pyGPlates, Velocities](https://gplates.github.io/GPlates/pygplates/stable/primer/pygplates_primer_velocities.html) · [Convergence and obliquity](https://gplates.github.io/GPlates/pygplates/stable/primer/pygplates_primer_topologies.html)

```text
v_rel = R ((ω_Talas − ω_Noria) × p)
Öffnung = v_rel · n       n zeigt von Noria zu Talas
Versatz = v_rel · τ       τ ist die lokale Tangente
```

Hier bedeutet positive Öffnung Divergenz. GPlates zählt bei seiner Konvergenzgröße Schließung positiv. Die Anzeige zeigt die Beträge der beiden Komponenten. Bei reiner Verschiebung entlang der Grenze ist die Öffnung null. Die weißen Pfeile stellen die Bewegung relativ zum Rücken dar. Die hellblauen Pfeile am Graben zeigen die Bewegung des abtauchenden Bodens aus der Sicht des Grabens.

**Im Beispiel.** Die Kugel hat 6.371 km Radius. Beide Platten drehen sich um dieselbe Achse. Zu Beginn sind alle Winkel null. Zwischen zwei Eingriffen bleiben die Geschwindigkeiten konstant. Für eine Zeitspanne Δt in Mio. Jahren und die eingestellten Faktoren f zwischen 0 und 2 gelten folgende Winkel in Grad. Die Rechnung verwendet intern Radiant.

```text
Noria             A_neu = A_alt − 0,165 f_Noria Δt
Talas             B_neu = B_alt + 0,285 f_Talas Δt
Volle Öffnung     D = B_neu − A_neu
Lage des Rückens  C = (A_neu + B_neu)/2
```

Der [Simulator](../globus/src/simulation.js) integriert bis zum Eingriff mit der bisherigen Geschwindigkeit. Erst dann setzt er die neuen Geschwindigkeiten ein. Gleichzeitige Eingriffe verarbeitet er gemeinsam. Er berechnet die Zeitpunkte für die Verbindung von Teilbecken und den ersten Gebirgsaufbau innerhalb des Intervalls. Ein Sprung über das gesamte Intervall hat dieselbe Wirkung wie schrittweises Abspielen. Beim Zurückspulen geht die Berechnung vom letzten gültigen Zwischenstand aus. Eine Änderung in der Vergangenheit lässt alle späteren Eingaben bestehen und berechnet deren Folgen neu.

Der Rücken wandert in diesem Bezugssystem. Beide Seiten produzieren gleich viel Kruste. Diese Annahme folgt der Idee einer halben Relativrotation in [GPlates, Reconstruction](https://gplates.github.io/GPlates/pygplates/stable/primer/pygplates_primer_reconstruction.html). [Seton et al., Datensatz v1.1](https://zenodo.org/records/6782543) führen Alter, Rate, Richtung, Asymmetrie und Schrägstellung getrennt. Symmetrie ist hier eine Vereinfachung.

**Rechenprobe.** Ohne Eingriffe beträgt die volle Winkelgeschwindigkeit 0,45° pro Mio. Jahre. Am Euleräquator sind das rund 50,0 mm/Jahr. Auf 60° Eulerbreite sind es wegen des kleineren Kreisradius rund 25,0 mm/Jahr. Der Anteil quer zur Grenze kann jeweils geringer sein. Beim Anklicken einer gelben Verbindung ist er null.

Die Fläche eines neuen Streifens ergibt sich aus den Bahnen der Achse. Sei `x₀` ein Punkt des anfänglichen Bruchs, `Q_P` die Rotation einer Platte, `Q_R` die des Rückens und `b` der Entstehungszeitpunkt. Für `t ≥ b` gilt

```text
im Plattenbezug    m(b)   = Q_P(b)⁻¹ Q_R(b) x₀
auf der Kugel      x(t,b) = Q_P(t) m(b)
```

Bei der Geburt liegt der Punkt genau auf dem damaligen Rücken. Danach bleibt `m(b)` fest. Zwei benachbarte Entstehungsintervalle teilen sich die Kurve am gemeinsamen Zeitpunkt. Der älteste Rand folgt dem jeweiligen Kontinentalrand oder dem schon vorhandenen Ozeanboden, der jüngste dem aktuellen Rücken. Die Transformstücke besitzen keine eigene Krustenfläche.

## 4. Wie kann eine Grenze wandern, während die Kruste erhalten bleibt?

**Aus den Quellen.** Eine Transformstörung verbindet zwei gegeneinander versetzte Rückensegmente. Jenseits der Spitzen kann sich die Spur auf derselben Platte fortsetzen. Auch solche Bruchzonen können später wieder seismisch aktiv werden. [Hensen et al. 2019, Marine Transform Faults and Fracture Zones](https://www.frontiersin.org/journals/earth-science/articles/10.3389/feart.2019.00039/full)

**Im Beispiel.** In der Ansicht **Kruste** entspricht die Farbe jedes neuen Streifens seinem mittleren Alter. Das Alter einer ausgewählten Probe wird genauer berechnet. In **Platten** tragen Kontinent und angrenzender Ozeanboden dieselbe Plattenfarbe. Das Material der Kontinente behält seine Fläche. Die den Platten zugeordnete Fläche wächst durch den neuen Boden. Die helle Kontur bezeichnet den Wechsel der Krustenart. Eine Küstenlinie würde zusätzlich Höhen und Meeresspiegel voraussetzen.

Solange sich die Platten trennen, bleibt die gelbe Linie zwischen den beiden Spitzen aktiv. Bei ruhender Spreizung zeigt der Globus die Grenze grau gestrichelt. Die gestrichelten Fortsetzungen sind Spuren auf der jeweils durchgehenden Platte. Wähle eine solche Spur und gehe zur Entstehung zurück. Der Punkt trifft die Spitze, an der er entstanden ist. Dieselbe Unterscheidung zwischen aktueller Grenze und erhaltenem Material gilt bei der [Kollision](kollision.md).

### Was passiert an Norias Nordbucht?

**Im Blog.** [Worldbuilding Pasta, Part Va](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html) beschreibt in „Earth Today“ und „Extroversion“ einen möglichen Fall mit einem wachsenden inneren und einem schrumpfenden äußeren Ozean. Auf der vorlaufenden Seite kann vor dem Kontinent ein Graben liegen. Auf der oberen Platte kann ein Gebirgsgürtel entstehen. In der [GPlates-Anleitung](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html) zeichnet der Autor den Graben bei Bedarf über eine Bucht hinweg. Für neue Kruste verfolgt er beide Seiten der Öffnung und den wandernden Rücken. [Der Leseführer](research/worldbuilding-pasta.md#bewegte-kontinentalränder-und-buchten) nennt die einzelnen Arbeitsschritte.

**Im Versuch.** Wähle **Nordbucht** und blende **Ausgangslage** ein. Die gestrichelten Umrisse bleiben am Ort des Aufbruchs. Drei benachbarte Bereiche verhalten sich verschieden.

- An der Ostflanke von Norias Nordkap läuft die Spreizungsachse zunächst direkt am Kontinentalrand weiter. Auf der Gegenseite liegt schon Ozeanboden von Talas. Die Öffnung erzeugt zwei neue Streifen. Ohne Eingriffe liegt die rote Achse nach 70 Mio. Jahren 4,2° östlich des Anfangs, während Noria um 11,55° nach Westen und Talas um 19,95° nach Osten gewandert sind. Die Weglänge der Achse auf einem Kleinkreis ist `R · cos φ · Σ |ΔC|` mit den Winkeländerungen in Radiant. Die Summe zählt auch eine Rückbewegung, etwa wenn nur noch Noria aktiv ist.
- Beide Vorsprünge der Bucht und der ältere Boden dazwischen gehören zu Noria. Ihr Abstand bleibt gleich. Die frühere Position des Kontinentalrands allein sagt daher wenig darüber aus, welcher Boden dort später liegt.
- Vor der Bucht liegt ein Graben. Er bewegt sich mit Noria über eine ruhende äußere Ozeanplatte. Die blauen Zacken zeigen zur oberen Platte. Auf dem Kontinent kann ein Gebirgsgürtel wachsen. Seine ockerfarbenen Polygone markieren verformte Teile der schon vorhandenen Kruste. Die Rechnung fügt dem Kontinent dadurch keine zusätzliche Fläche hinzu.

Die beiden Gräben, eine gemeinsame Achse und eine einzige ruhende Außenplatte sind Annahmen für ein geschlossenes Rechenbeispiel. Aus der bloßen Bewegung einer roten Linie folgt noch keine Subduktion. Dafür kommt es auf die benachbarten Platten und ihre Relativbewegung quer zur Grenze an. Andere Anordnungen wären möglich.

**Probe zum Nachrechnen.** Der westliche Graben liegt auf 58° Eulerbreite anfangs bei −40° Länge. Eine Probe der Außenplatte bei −53,2° bleibt ortsfest, bis `A(t) = −13,2°` gilt. Ohne Eingriffe geschieht das nach genau 80 Mio. Jahren. Wird Noria vorher für zehn Mio. Jahre angehalten, erreicht der Graben die Probe nach 90 Mio. Jahren. Dann liegt die Probe im Graben. Danach ist sie auf der Oberfläche verschwunden. Beim Zurückspulen wird dieselbe Probe wieder sichtbar. Die blaue Linie auf der anderen Seite des Globus folgt entsprechend Talas.

**Bei einem Plattenwechsel** ändern sich die Plattenkoordinaten, während Herkunft und Lage zum Übergabezeitpunkt erhalten bleiben. Für eine Übergabe bei `t*` lautet die Umrechnung `m_neu = Q_neu(t*)⁻¹ Q_alt(t*) m_alt`. Im Grundversuch bleibt die Zuordnung fest. In der [Akkretionsvariante](akkretion.md#wann-m1-die-platte-wechselt) setzt der Globus das für M1 um. Bei der gemeinsamen Drehachse genügt die Differenz der Drehwinkel.

### Wie entstehen Gebirge ohne vorgezeichnete Flächen?

**Vorbild und Grenzen.** In [Worldbuilding Pasta, „Adding Orogenies“](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html) zeichnet der Autor Gebirgsgürtel vom Andentyp auf die obere Platte an einem aktiven Graben. Er datiert sie auf den Beginn der Subduktion und unterscheidet aktive und ehemalige Gürtel. [Part Va](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html) nennt für einzelne Andenabschnitte Breiten von 80 bis 200 km. Der Blog liefert eine Zeichenmethode. Die [Übersicht von Garzione et al. 2017](https://pubs.usgs.gov/publication/70198471) zeigt am zentralen Andenplateau, wie stark sich der Aufbau regional und zeitlich unterscheidet. Aus diesen Quellen folgt keine allgemeine Gleichung für Gebirgshöhen oder Wachstumszeiten.

**Eigene Regel für den Prototyp.** Bei 0 Mio. Jahren sind die Flächen leer. Die [Berechnung der Gebirgsbildung](../globus/src/orogeny.js) betrachtet entlang beider Gräben Querschnitte im Abstand von 0,5° Eulerbreite.

1. Vom Graben aus zählt der erste zusammenhängende Abschnitt kontinentaler Kruste. Die Berechnung berücksichtigt die Ecken der Kontinentalpolygone zwischen den Querschnitten. Sie endet am nächsten Einbruch des Meeres oder am Kraton. Wo der Platz nicht reicht, entsteht kein Gürtel.
2. Am Graben liefert nur die Annäherung quer zur Grenze einen positiven Beitrag. Ihre Summe über die Zeit ist der Konvergenzweg K in km. Sobald K den örtlichen Abstand g zwischen Graben und äußerem Kontinentalrand auf dem Breitenkreis erreicht, setzt der sichtbare Aufbau ein. Diese Verzögerung ist eine Modellannahme. Der Graben behält seine Lage auf der oberen Platte. Er fährt dabei nicht über den Kontinent.
3. Der Zustand L misst den wirksamen Anteil des weiteren Konvergenzwegs. Bei Bewegung wächst L um den neu zurückgelegten Weg oberhalb der Schwelle g. In einer Ruhephase bleibt K erhalten und L nimmt gemäß `L_neu = L_alt · exp(−Δt / 26 Mio. Jahre)` ab. Beim Neustart bleibt der Rest wirksam. Die Abtragung ist damit vereinfacht und während des Aufbaus nicht separat modelliert.
4. Die relative Stärke ist `S = 1 − exp(−L / 410 km)`. Die lokale Breite ist S mal dem verfügbaren Platz, höchstens S mal 240 km. Zu beiden Seiten des möglichen Gürtels bleiben mindestens 55 km frei. Die benachbarten Querschnitte bilden geschlossene Vektorflächen. Wenn sich zwei wachsende Abschnitte treffen, vereinigen sich ihre Umrisse. Die dunkleren Flächen beginnen bei S über 0,38 und 0,72. Für die Flächenbilanz zählt nur die äußere Kontur.

Die Zahlen in dieser Regel sind frei gewählte Parameter. Ocker und Braun zeigen den modellierten Grad der Verformung. Die angezeigte Gebirgsfläche ist der betroffene Teil des Kontinents. Sie misst weder eine Höhe noch ein Gesteinsvolumen.

**Zwei verschiedene Zeitpunkte.** Das Ereignis „Gebirgsbildung beginnt“ nennt die erste erreichte Schwelle einer ganzen Platte. Die betroffene Fläche wächst von null aus. Ein Klick auf das Ereignis zentriert die Kamera auf dem auslösenden Querschnitt. Sie folgt dem Materialpunkt und zeigt die aktuelle Breite. Bei einer einzelnen Probe sucht **Zum ersten Aufbau hier** im bisherigen Lauf den ersten Zeitpunkt, zu dem der errechnete Gürtel genau diesen Materialpunkt erfasst hat. So lässt sich auch nach Abtragung und erneutem Aufbau zum ersten Ereignis zurückkehren.

## 5. Wie bleibt die Vergangenheit abfragbar?

**Aus den Quellen.** In der [Bloggeschichte](research/worldbuilding-pasta.md) bleiben ältere Ereignisse bis zur [Karte der Gebirgsbildungsphasen](https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgpd6NsCyaIj-svIygTSWSiTCbEbHBtXiPmnld554mHv7Ob-Etie3hJevUZjmSe3AimsKWaUAIMnm3u-s-COCrg6i2lQjfwur8UBal6N8hw0CxDvo16L_umQpcrPGmYtdQH6N-N9Aze3ymX/s1600/orogenies+map.png) nachvollziehbar. GPlates unterscheidet die [ID, die Gültigkeitszeit und die Platte eines Objekts](https://gplates.github.io/GPlates/pygplates/stable/generated/pygplates.Feature.html). Das ist das Vorbild für die Trennung von Material und zeitgebundener Rolle.

**Im jungen Becken** hat jeder Streifen eine feste Kennung, eine Seite und zwei Entstehungsgrenzen im Plattenbezug. Ein Intervall umfasst höchstens fünf Mio. Jahre und endet bei einer Änderung der Plattenbewegung. Der jüngste Streifen enthält nur den bereits entstandenen Teil. Wenn beide Platten ruhen, bildet sich kein neuer Streifen. Der vorhandene Boden altert weiter. Bei erneuter Spreizung beginnt ein neues Intervall. Eine einzelne Probe speichert zusätzlich den Abschnitt, ihre Koordinate auf der Platte und den Geburtszeitpunkt. Dieser wird innerhalb des Intervalls aus der bekannten Bewegung bestimmt. Das Alter ist `t − b`. Vor `b` wird die Probe ausgeblendet. Die Berechnung ist unabhängig von Kamerawinkel, Bildrate und der Reihenfolge der Zeitsprünge.

**Auf der Außenplatte** liegen auch Streifen aus einer angenommenen früheren Spreizung. Die [Subduktion](subduktion.md) verändert ihre Umrisse und kann sie in mehrere Stücke zerlegen. Bei jeder Teilung werden Vorgänger, Nachfolger und Zeitpunkt gespeichert. Der Globus kann den abgetauchten Anteil getrennt einblenden. Eine einzelne Probe verschwindet nach dem Überqueren des Grabens. Der junge Boden im Inneren erreicht in diesem Plattennetz keinen Graben. Auf der Außenplatte kann dagegen [M1 mit Noria kollidieren](kollision.md). Wächst M1 an, bleibt die frühere Kontaktlinie als [Sutur](akkretion.md) erhalten.

Unter **Simulation → Lauf** speichert der Globus eine eigenständig ausführbare HTML-Datei. Sie enthält das Modell, den Zeitpunkt, die Eingriffe, gegebenenfalls die Lage von M1 und den gewählten Querschnitt oder den beobachteten Streifen samt Einstellung der Schraffur. Beim Öffnen berechnet sie die Geschichte neu. Kameraposition, Rückgängig-Verlauf und ausgewählte Probe werden beim Öffnen zurückgesetzt. Der **SVG**-Export dagegen enthält die aktuell sichtbaren Pfade, den Zeitpunkt und die bis dahin erfolgten Eingriffe im Attribut `data-events`.

## Was die Tests nachweisen

Die [Tests zur Ereignisgeschichte](../globus/test/simulation.test.js) vergleichen zwei Läufe. In beiden bewegt sich Talas unverändert. Noria bewegt sich jeweils 50 Mio. Jahre lang mit doppelter Anfangsgeschwindigkeit und ruht am Ende. Im ersten Lauf bewegt sie sich in der ersten Hälfte, im zweiten Lauf in der zweiten Hälfte. Nach 100 Mio. Jahren stimmen Plattenpositionen, Geschwindigkeiten und Krustenbilanz überein. Im ersten Lauf sind auf Noria nach langer Abtragung rund 0,42 Mio. km² Gebirgsfläche übrig, im zweiten rund 1,57 Mio. km². Ein Punkt 8° östlich der Achse am Euleräquator ist im ersten Lauf etwa 52,8 Mio. Jahre alt, im zweiten etwa 26,0 Mio. Jahre. Die Werte hängen von den Modellparametern ab.

Die [Geometrietests](../globus/test/model.test.js) vergleichen die Flächen starr rotierter Kontinente und Kratone mit der Ausgangslage. Sie verwenden unter anderem die orientierten Raumwinkel derselben Dreiecke vor und nach der Rotation mit einer Toleranz von `10⁻¹⁰` Steradiant. Für die eigenen Kurven in der flächentreuen Parametrisierung gilt eine Flächentoleranz von `10⁻⁵ km²`.

Für die neue Kruste prüfen wir gemeinsame Kanten und separat die Belegung von Querschnitten. Eine Flächensumme allein würde Fehler mit gleicher Lücken- und Überlappungsfläche übersehen. Ohne Eingriffe ist die volle Öffnung nach 100 Mio. Jahren 45°. Die Fläche zwischen den Enden bei −31° und 62° Eulerbreite beträgt `R² · π/4 · (sin 62° − sin(−31°))`, rund **44,57 Mio. km²**. Das ist nur der Teil zwischen den ursprünglichen Kontinentenden. Die [Tests zu den Außenrändern](../globus/test/margins.test.js) beziehen die Fortsetzungen bis zu den beiden Polen ein.

```text
Neubildung                2 R² D(t)
Verbrauch am Westgraben  −2 R² A(t)
Verbrauch am Ostgraben    2 R² B(t)
```

Alle Winkel stehen in Radiant. Ohne Eingriffe ergeben nach 100 Mio. Jahren die einzelnen Streifen zusammen **63,76 Mio. km²**. Die beiden Gräben haben bis dahin rund **23,38** und **40,38 Mio. km²** der Außenplatte überstrichen. Der [Test für die Subduktion](../globus/test/subduction.test.js) summiert die einzelnen abgetauchten Polygone und vergleicht sie mit der vom jeweiligen Graben überstrichenen Fläche. Die [Flächentests der Außenränder](../globus/test/margins.test.js) vergleichen die Ergebnisse mit den Formeln. Zusätzlich schneiden die Tests die Polygone entlang ganzer Breitenkreise und überprüfen jeden Übergang einschließlich des Winkelsprungs.

Die [Quellen](quellen.md) für diese Ausarbeitung wurden am 12. Dezember 2026 zusammengestellt. Die Datensätze dienen der Einordnung. Es wurden keine Messraster an das fiktive Becken angepasst.
