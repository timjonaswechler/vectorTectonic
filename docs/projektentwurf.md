# vectorTectonic – eine Weltkarte aus ihrer tektonischen Geschichte

Projektentwurf für den Neustart. Bewegung und Krustenbildung werden von Anfang an auf der Kugel berechnet, nicht nachträglich aus einer ebenen Simulation auf einen Globus projiziert.

Der erste Versuch ist als [interaktiver Three.js-Globus](../globus/README.md) umgesetzt. Die [Ausarbeitung zum Kontinentaufbruch](erster-aufbruch.md) beantwortet die fünf Modellfragen und unterscheidet Quellenwissen, Festlegungen des Versuchs und spätere Erweiterungen.

## Was das Projekt erzeugt

vectorTectonic entwirft nicht zuerst Kontinente, denen es nachträglich eine geologische Geschichte zuschreibt. Es entwickelt eine fiktive Welt zeitlich vorwärts: Kontinente brechen auseinander, Ozeanbecken öffnen sich, Kruste entsteht und wird später anderswo subduziert. Wenn ein Ozean sich schließt, kann die Kollision eine Sutur hinterlassen, die noch sichtbar ist, nachdem die Plattengrenze verschwunden ist.

Das Ergebnis ist eine vektorbasierte **Tektonikkarte mit ablesbarer Geschichte**. Sie zeigt Plattengebiete, Art und Herkunft der Kruste, das Alter des Ozeanbodens, aktive Grenzen und Spuren vergangener Ereignisse. Eine Platte kann kontinentale und ozeanische Kruste tragen. Der Kontinentalrand ist weder automatisch eine Plattengrenze noch eine Küstenlinie. Eine Höhenkarte, ein Meeresspiegelmodell und Mantelphysik gehören nicht zum ersten Ziel.

## Was wir aus den Quellen übernehmen

Die [bisherigen Quellen](quellen.md) bleiben Grundlage: **Worldbuilding Pasta** liefert die erzählerische und visuelle Vorlage, die **geologische Fachliteratur** liefert Befunde und Größenordnungen, **GPlates** dient als Darstellungs- und Begriffsreferenz. vectorTectonic soll plausible Abläufe aus Geometrie und nachvollziehbaren Regeln erzeugen, nicht die Blogkarte oder einen festen Superkontinentzyklus nachspielen. Ein späterer Auslöser für Subduktion ist eine Modellregel, keine Vorhersage aus berechneten Kräften.

## Erster Baustein: Ein Ozean öffnet sich auf der Kugel

Ein Aufbruch und seine Außenränder lassen sich auf einem drehbaren Globus verfolgen. Zwei bewegte Platten grenzen an eine ruhende äußere Ozeanplatte. Die drei Gebiete bedecken gemeinsam die Kugel. Ein Teil des alten Ozeanbodens trägt Altersstreifen aus einer angenommenen früheren Spreizung.

1. Ein Kontinent aus kontinentaler Kruste enthält zwei Kratone. Ein vorgegebener Rift verläuft zwischen ihnen und teilt den Kontinent in zwei Fragmente.
2. Die Fragmente und ihre Kratone rotieren starr um eine gemeinsame geneigte Achse. Beide Geschwindigkeiten lassen sich im Lauf unabhängig ändern. An den versetzten Rückenabschnitten entstehen zunächst Teilbecken, die im Lauf der Öffnung zu einem zusammenhängenden Becken wachsen. Automatische Riftwahl oder Kräfteberechnung sind nicht nötig.
3. Im offenen Becken entsteht an einem Spreizungsrücken auf beiden Seiten ozeanische Kruste. Die Geometrie der neuen Streifen folgt aus der aktuellen Relativbewegung auf der Kugel. Wenn die Spreizung ruht, altern die vorhandenen Streifen weiter. Jeder Streifen erhält eine Platte und ein Entstehungsintervall und bewegt sich anschließend mit seiner Platte weiter. Der Rücken ist von den ehemaligen Rifträndern unterscheidbar.
4. Die Rückenlinie läuft an den beiden Kontinentenden weiter ins ältere Meer. Vor den vorlaufenden Flanken taucht Ozeanboden der Außenplatte an zwei vorgegebenen Gräben ab. In Norias Nordbucht bewegt sich alter Ozeanboden mit dem Kontinent. Die [Fallstudie](erster-aufbruch.md#was-passiert-an-norias-nordbucht) erklärt diese Zuordnung.
5. Die Gräben [schneiden die Polygone der Außenplatte](subduktion.md). Ein Streifen kann mehrere voneinander getrennte Reste hinterlassen. Jedes Stück hat eine eigene Kennung und behält seine Herkunft. Ein Stopp beendet den laufenden Flächenverlust. Die bereits abgetauchten Stücke bleiben im Archiv.
6. Am Anfang gibt es keine Gebirgsgürtel. An aktiven Gräben wächst der Verformungsbereich abhängig von der örtlichen Geometrie und der angesammelten Annäherung. Bei einem Stopp wird er allmählich abgetragen. Der [Modellversuch](erster-aufbruch.md#wie-entstehen-gebirge-ohne-vorgezeichnete-flächen) beschreibt diese vereinfachte Regel.
7. Über die Zeitleiste lassen sich frühere Zustände untersuchen und neue Eingriffe setzen. Das Ereignisprotokoll zeigt, wann sich Teilbecken verbinden oder die Gebirgsbildung einsetzt. Man kann Proben zum ersten Aufbau, zur Entstehung oder zum Abtauchen verfolgen, einen Lauf als HTML-Datei sichern und einzelne Ansichten als SVG exportieren.

Das Modell speichert Linien und Flächen auf der Kugel. Three.js projiziert diesen Zustand in die Kamerasicht. Die sichtbaren Flächen sind geschlossene SVG-Pfade. Die [Quellen zur Kugelgeometrie](research/sphaerische-polygonalgorithmen-und-rust-bausteine.md) helfen bei der späteren Wahl allgemeinerer Algorithmen.

### Woran wir erkennen, dass der Baustein funktioniert

- Beide Kontinentalfragmente und Kratone behalten bei der Rotation ihre sphärischen Flächen innerhalb einer ausgewiesenen numerischen Toleranz.
- Alle Krustenflächen schließen lückenlos aneinander an. Jeder Streifen gehört genau einer Platte. Die an beiden Gräben überstrichene Fläche entspricht der gesamten Neubildung einschließlich der Fortsetzungen im Meer.
- Direkt am aktiven Rücken liegt die jüngste Kruste. Das Alter einer Probe folgt aus ihrer Lage im Entstehungsintervall.
- Bei jedem Polygon der Außenplatte ergänzen sich Restfläche und abgetauchte Fläche zur Ausgangsfläche. Ein Zeitsprung über mehrere Teilungen liefert dieselben Nachfolger wie das schrittweise Abspielen.
- Zwei Läufe können bei gleicher Endposition und gleicher Endgeschwindigkeit verschieden alte Kruste und unterschiedlich große Gebirge aufweisen. Zeitsprünge und Wiedergabetempo dürfen das Ergebnis eines einzelnen Laufs nicht verändern.
- Die Szene bleibt beim Drehen und Zoomen verständlich: Plattenbewegung, aktive Grenze, Kontinentalrand und Krustenalter sind unterscheidbar. Die Ansicht behauptet keine Küstenlinie, wo nur die Krustenart modelliert ist.

## Was danach sinnvoll ist

Die Gräben treffen bisher ausschließlich auf Ozeanboden der Außenplatte. Als nächster Fall bietet sich ein Inselbogen oder ein Mikrokontinent auf der ankommenden Platte an. Sein Kontakt mit einem Graben kann örtlich den Grenztyp ändern. Damit der junge Boden des neuen Beckens selbst abtauchen kann, müsste sich das Plattennetz ändern. Darauf können die Schließung des Beckens, eine Kontinentkollision und eine bleibende Sutur aufbauen.

Für komplexere Plattennetze braucht es unabhängige Rotationsachsen und eine Behandlung von Grenzwechseln. Die anfängliche Kruste gilt erst dann als ersetzt, wenn sie tatsächlich verbraucht ist. Ob sich am Ende ein neuer Superkontinent bildet, bleibt offen.
