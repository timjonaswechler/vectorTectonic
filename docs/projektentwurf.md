# vectorTectonic – eine Weltkarte aus ihrer tektonischen Geschichte

Projektentwurf für den Neustart. Bewegung und Krustenbildung werden von Anfang an auf der Kugel berechnet, nicht nachträglich aus einer ebenen Simulation auf einen Globus projiziert.

Der erste Versuch ist als [interaktiver Three.js-Globus](../globus/README.md) umgesetzt. Die [Ausarbeitung zum Kontinentaufbruch](erster-aufbruch.md) beantwortet die fünf Modellfragen und unterscheidet Quellenwissen, Festlegungen des Versuchs und spätere Erweiterungen.

## Was das Projekt erzeugt

vectorTectonic entwirft nicht zuerst Kontinente, denen es nachträglich eine geologische Geschichte zuschreibt. Es entwickelt eine fiktive Welt zeitlich vorwärts: Kontinente brechen auseinander, Ozeanbecken öffnen sich, Kruste entsteht und wird später anderswo subduziert. Wenn ein Ozean sich schließt, kann die Kollision eine Sutur hinterlassen, die noch sichtbar ist, nachdem die Plattengrenze verschwunden ist.

Das Ergebnis ist eine vektorbasierte **Tektonikkarte mit ablesbarer Geschichte**. Sie zeigt Plattengebiete, Art und Herkunft der Kruste, das Alter des Ozeanbodens, aktive Grenzen und Spuren vergangener Ereignisse. Eine Platte kann kontinentale und ozeanische Kruste tragen. Der Kontinentalrand ist weder automatisch eine Plattengrenze noch eine Küstenlinie. Eine Höhenkarte, ein Meeresspiegelmodell und Mantelphysik gehören nicht zum ersten Ziel.

## Was wir aus den Quellen übernehmen

Die [bisherigen Quellen](quellen.md) bleiben Grundlage: **Worldbuilding Pasta** liefert die erzählerische und visuelle Vorlage, die **geologische Fachliteratur** liefert Befunde und Größenordnungen, **GPlates** dient als Darstellungs- und Begriffsreferenz. vectorTectonic soll plausible Abläufe aus Geometrie und nachvollziehbaren Regeln erzeugen, nicht die Blogkarte oder einen festen Superkontinentzyklus nachspielen. Ein späterer Auslöser für Subduktion ist eine Modellregel, keine Vorhersage aus berechneten Kräften.

## Erster Baustein: Ein Ozean öffnet sich auf der Kugel

Ein Aufbruch und seine Außenränder lassen sich auf einem drehbaren Globus verfolgen. Zwei bewegte Platten grenzen an eine ruhende Außenplatte. Die drei Gebiete bedecken gemeinsam die Kugel. Ein Teil des alten Ozeanbodens trägt Altersstreifen aus einer angenommenen früheren Spreizung.

1. Ein Kontinent aus kontinentaler Kruste enthält zwei Kratone. Ein vorgegebener Rift verläuft zwischen ihnen und teilt den Kontinent in zwei Fragmente.
2. Im Grundversuch rotieren die Fragmente und ihre Kratone starr um eine gemeinsame geneigte Achse. Beide Geschwindigkeiten lassen sich im Lauf unabhängig ändern. An den versetzten Rückenabschnitten entstehen zunächst Teilbecken, die im Lauf der Öffnung zu einem zusammenhängenden Becken wachsen. Automatische Riftwahl oder Kräfteberechnung sind nicht nötig.
3. Im offenen Becken entsteht an einem Spreizungsrücken auf beiden Seiten ozeanische Kruste. Die Geometrie der neuen Streifen folgt aus der aktuellen Relativbewegung auf der Kugel. Wenn die Spreizung ruht, altern die vorhandenen Streifen weiter. Jeder Streifen erhält eine Platte und ein Entstehungsintervall und bewegt sich anschließend mit seiner Platte weiter. Der Rücken ist von den ehemaligen Rifträndern unterscheidbar.
4. Die Rückenlinie läuft an den beiden Kontinentenden weiter ins ältere Meer. Vor den vorlaufenden Flanken taucht Ozeanboden der Außenplatte an zwei vorgegebenen Gräben ab. In Norias Nordbucht bewegt sich alter Ozeanboden mit dem Kontinent. Die [Fallstudie](erster-aufbruch.md#was-passiert-an-norias-nordbucht) erklärt diese Zuordnung.
5. Die Gräben [schneiden die Polygone der Außenplatte](subduktion.md). Ein Streifen kann mehrere voneinander getrennte Reste hinterlassen. Jedes Stück hat eine eigene Kennung und behält seine Herkunft. Ein Stopp beendet den laufenden Flächenverlust. Die bereits abgetauchten Stücke bleiben im Archiv.
6. Am Anfang gibt es keine Gebirgsgürtel. An aktiven Gräben wächst der Verformungsbereich abhängig von der örtlichen Geometrie und der angesammelten Annäherung. Bei einem Stopp wird er allmählich abgetragen. Der [Modellversuch](erster-aufbruch.md#wie-entstehen-gebirge-ohne-vorgezeichnete-flächen) beschreibt diese vereinfachte Regel.
7. Über die Zeitleiste lassen sich frühere Zustände untersuchen und neue Eingriffe setzen. Das Ereignisprotokoll zeigt, wann sich Teilbecken verbinden oder die Gebirgsbildung einsetzt. Man kann Proben zum ersten Aufbau, zur Entstehung oder zum Abtauchen verfolgen, einen Lauf als HTML-Datei sichern und einzelne Ansichten als SVG exportieren.

### Ein Mikrokontinent erreicht Noria

Im Modus **Kollision** trägt die Außenplatte ein zusätzliches Stück kontinentaler Kruste. [M1 trifft zuerst auf den Graben](kollision.md). Der Graben kommt nur dort zum Stehen, wo er den Block erreicht. Der ältere Boden auf Norias Seite wird schmaler. Erst wenn die Kontinentalränder einander erreichen, verkürzt sich auch der Rand von Noria. Die benachbarten Abschnitte subduzieren weiter. Bei vollständigem Kontakt sinkt im Versuch das tatsächliche Tempo von Noria. Das ändert die anschließende Spreizung und den Verbrauch von Ozeanboden.

Die Lage des Blocks und der Plattenantrieb lassen sich unabhängig ändern. Die Kontaktzeiten und die Gebirgsflächen ergeben sich jeweils neu. Im [Vergleich nach 90 Mio. Jahren](../globus/Kollision.svg) ist der gesamte Grabenabschnitt vor M1 blockiert, ein Teil der Kontinentalränder aber noch getrennt.

### M1 kann die Platte wechseln

Die [Akkretion](akkretion.md) erfordert im Versuch den vollständigen Kontakt und ausreichend verkürzte Kontinentalkruste. Beim Wechsel zu Noria behält M1 seine Fläche und seine Proben. Die bisherige Grenze bleibt als Sutur im Inneren der Platte. Ein zweiter Materialwert entscheidet zusammen mit dem weiteren Antrieb, ob der äußere Rand des Blocks aktiv wird. Erst dann kann der [neue Graben](../globus/Akkretion.svg) vorher geschützten Ozeanboden aufnehmen. Mit denselben Umrissen sind auch eine Kollision ohne Plattenwechsel oder eine Akkretion ohne neuen Graben möglich.

Das Modell speichert Linien und Flächen auf der Kugel. Three.js projiziert diesen Zustand in die Kamerasicht. Die sichtbaren Flächen sind geschlossene SVG-Pfade. Die [Quellen zur Kugelgeometrie](research/sphaerische-polygonalgorithmen-und-rust-bausteine.md) helfen bei der späteren Wahl allgemeinerer Algorithmen.

### Woran wir erkennen, dass der Baustein funktioniert

- Im Grundversuch behalten beide Kontinentalfragmente und Kratone bei der Rotation ihre sphärischen Flächen innerhalb einer ausgewiesenen numerischen Toleranz.
- Alle Krustenflächen schließen lückenlos aneinander an. Jeder Streifen gehört genau einer Platte. Im Grundversuch entspricht die an beiden Gräben überstrichene Fläche der gesamten Neubildung einschließlich der Fortsetzungen im Meer.
- Mit M1 ergänzt die horizontale Verkürzung auf Noria die abgetauchte Fläche zur Neubildung. M1 behält seine Fläche. Vor dem ersten Kontakt verläuft der Gebirgsaufbau auf Noria wie im Vergleichslauf ohne Block.
- Beim Plattenwechsel springen weder die Materialpunkte noch die Gebirgsflächen von M1. Die Akkretion und die Aktivierung eines Grabens verbrauchen für sich allein keinen Ozeanboden.
- Direkt am aktiven Rücken liegt die jüngste Kruste. Das Alter einer Probe folgt aus ihrer Lage im Entstehungsintervall.
- Bei jedem Polygon der Außenplatte ergänzen sich Restfläche und abgetauchte Fläche zur Ausgangsfläche. Ein Zeitsprung über mehrere Teilungen liefert dieselben Nachfolger wie das schrittweise Abspielen.
- Zwei Läufe können bei gleicher Endposition und gleicher Endgeschwindigkeit verschieden alte Kruste und unterschiedlich große Gebirge aufweisen. Zeitsprünge und Wiedergabetempo dürfen das Ergebnis eines einzelnen Laufs nicht verändern.
- Die Szene bleibt beim Drehen und Zoomen verständlich: Plattenbewegung, aktive Grenze, Kontinentalrand und Krustenalter sind unterscheidbar. Die Ansicht behauptet keine Küstenlinie, wo nur die Krustenart modelliert ist.

## Was danach sinnvoll ist

Bisher wechselt M1 als ganzer Block die Platte. Offen bleibt, wie Teile seiner Kruste abscheren oder abtauchen können und wie sich eine neue Grenze entlang des Randes ausbreitet. Der junge Boden des neu geöffneten Beckens kann im jetzigen Plattennetz noch keinen Graben erreichen.

Für komplexere Plattennetze braucht es unabhängige Rotationsachsen und eine Behandlung von Grenzwechseln. Die anfängliche Kruste gilt erst dann als ersetzt, wenn sie tatsächlich verbraucht ist. Ob sich am Ende ein neuer Superkontinent bildet, bleibt offen.
