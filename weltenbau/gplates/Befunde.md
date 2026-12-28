# Einzelbefunde in der Reihenfolge des Auszugs

[Einstieg](README.md) · [Tabellarischer Abgleich](Abgleich.md) · [Prüfung und Widersprüche](Pruefung.md) · [Quellen](Quellen.md)

Jeder Abschnitt beginnt mit dem unveränderten Paar aus der OGR-Tabelle. Die Links führen zu den jeweiligen Zeilen. **PLATES** beschreibt den gesonderten Zeilenleser. **Modell** zeigt dessen Zielklasse mit der Standardgeometrie des aktuellen GPGIM, gegebenenfalls geerbt. Alle weiteren Geometrieoptionen und exakten OGR-Aliase stehen im [Abgleich](Abgleich.md). Ähnliche Namen belegen keine gemeinsame Entstehung. „Leser“ bezeichnet nachfolgend den PLATES-Zeilenleser, sofern OGR nicht ausdrücklich genannt ist.

Die Befunde beschreiben Quellen und statisch nachvollzogene Programmwege. Hinweise auf Farben gelten bei Verwendung der [Typpalette](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/gui/FeatureTypeColourPalette.cc#L118-L157). Die eigenen Schlüsse formulieren Möglichkeiten und offene Fragen für eine autonome Welt aus einem Seed. Sie sind keine aus GPlates übernommenen Prozessregeln.

## G-AR

**Aseismischer Rücken** · [`AR AseismicRidge`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L152)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1548) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L840-L848). Modell → [AseismicRidge](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L1943-L1959) · [Web](https://www.gplates.org/docs/gpgim/#gpml:AseismicRidge) (Geometrie ohne festgelegte Rolle).

Das Modell bezeichnet einen inaktiven Rücken unbestimmter Herkunft. Als Beispiele nennt es zusammenhängende Seeberge einer Hotspotspur und Reste eines erloschenen Spreizungsrückens.

**Eigener Schluss** · Die Entstehung bleibt mehrdeutig. Eine durch Vulkanismus entstandene Kette und eine aufgegebene Spreizungsachse könnten ähnlich aussehen. Die Vorgeschichte müsste sie unterscheiden.

## G-BA

**Bathymetrie, Meerestiefe** · [`BA Bathymetry`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L153)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1549) → [Umriss](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L852-L862). Modell → [Bathymetry](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L1993-L2000) · [Web](https://www.gplates.org/docs/gpgim/#gpml:Bathymetry) (Umriss).

Das Feld beschreibt Tiefen, laut Kommentar meist in Metern. Der Leser übernimmt einen Umriss. Das Erzeugen von Konturen aus Kopfdaten ist als offen markiert.

**Eigener Schluss** · Für eine Tiefenkarte fehlen an der Linie die Höhenreferenz, Werte und räumliche Verteilung. Ein einzelner Umriss legt das Profil des Meeresbodens nicht fest.

## G-BS

**Becken** · [`BS Basin`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L154)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1550) → [Umriss](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L866-L874). Modell → [Basin](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L1979-L1991) · [Web](https://www.gplates.org/docs/gpgim/#gpml:Basin) (Umriss).

Regionale Senke strukturellen oder erosiven Ursprungs. Das Modell erlaubt freie Unterkategorien, etwa für Dehnung oder Erosion. Die Palette färbt den Typ limettengrün.

**Eigener Schluss** · Absenkung und Abtragung können ähnliche Senken hinterlassen. Entstehungsart, Tiefe und spätere Füllung müssten aus getrennten Beobachtungen oder Zuständen folgen.

## G-CB

**Passiver Kontinentalrand** · [`CB PassiveContinentalBoundary`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L155) · Gleiches OGR-Ziel wie CO

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1551) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L890-L898). Modell → [PassiveContinentalBoundary](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2627-L2637) · [Web](https://www.gplates.org/docs/gpgim/#gpml:PassiveContinentalBoundary) (Mittellinie).

Markiert den Wechsel von kontinentaler zu ozeanischer Kruste, auch als offenes Teilstück. Das Modell erlaubt eine innere oder äußere Kante und die Seite der kontinentalen Kruste. Im Zeilenleser auch CM und CO.

**Eigener Schluss** · Die Lage innerhalb des Übergangs muss begründet werden. Eine Küstenverschiebung allein belegt keine Wanderung dieser Krustengrenze.

## G-CF

**Kontinentalfragment** · [`CF ContinentalFragment`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L156)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1552) → [Umriss](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L902-L910). Modell → [ContinentalFragment](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2069-L2079) · [Web](https://www.gplates.org/docs/gpgim/#gpml:ContinentalFragment) (Umriss).

Umriss eines abgetrennten Stücks kontinentaler Kruste. Das Modell kann Alter und Plattenbezug tragen. Eine Herkunftsplatte wird aus dem Kürzel nicht ermittelt.

**Eigener Schluss** · Abtrennungszeit, frühere Nachbarschaft und spätere Bewegung fehlen. Vor der Abtrennung sollte das Fragment räumlich zum Ausgangsbereich passen.

## G-CM

**Passiver Kontinentalrand, abweichende Schreibweise** · [`CM PassiveConinentalBoundary`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L157)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1553) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L890-L898). Modell → [PassiveContinentalBoundary](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2627-L2637) · [Web](https://www.gplates.org/docs/gpgim/#gpml:PassiveContinentalBoundary) (Mittellinie).

Im OGR-Text fehlt in `Continental` das erste t nach dem n. Dafür existiert kein Klasseneintrag. Der PLATES-Leser ruft wie CB und CO den Erzeuger für PassiveContinentalBoundary auf. Im [OGR-Kürzelpfad](Pruefung.md#g-import) ist ein Überspringen zu erwarten.

**Eigener Schluss** · Eine besondere geologische Randart ist dadurch nicht belegt. Derselbe Linienzug mit CM und CB prüft den Einfluss des Dateiformats.

## G-CO

**Passiver Kontinentalrand** · [`CO PassiveContinentalBoundary`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L158) · Gleiches OGR-Ziel wie CB

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1554) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L890-L898). Modell → [PassiveContinentalBoundary](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2627-L2637) · [Web](https://www.gplates.org/docs/gpgim/#gpml:PassiveContinentalBoundary) (Mittellinie).

Wie CB, im Zeilenleser auch wie CM. Die Klasse lässt offene Linien zu. Keiner der drei Aufrufe setzt allein aus dem Kürzel Innen- oder Außenkante bzw. Kontinentseite.

**Eigener Schluss** · Eine Gleichsetzung von CO mit einer bestimmten Kante wäre unbegründet. Bei breitem Übergang sind Seite und gewählte Kante gesondert zu bestimmen.

## G-CR

**Kraton** · [`CR Craton`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L159)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1555) → [Umriss](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L914-L922). Modell → [Craton](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2090-L2101) · [Web](https://www.gplates.org/docs/gpgim/#gpml:Craton) (Umriss).

Relativ wenig gestörter alter Kontinentalbereich einschließlich Schild und Plattform. Das Modell beschreibt den Bereich über Umriss und optionales Alter.

**Eigener Schluss** · Lange interne Stabilität und Bewegung des ganzen Blocks sind vereinbar. Für die Abgrenzung fehlt die regionale Deformationsgeschichte.

## G-CS

**Küstenlinie** · [`CS Coastline`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L160)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1556) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L878-L886). Modell → [Coastline](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2027-L2037) · [Web](https://www.gplates.org/docs/gpgim/#gpml:Coastline) (Mittellinie).

Die Definition bezieht sich auf die Gegenwart. Der Modellkommentar erlaubt, diese Küste als Orientierungshilfe mitzurekonstruieren. Die Typpalette verwendet Sattelbraun.

**Eigener Schluss** · Für eine damalige Küste müssten damaliges Relief und Wasserstand zusammenpassen. Eine bloß mitbewegte heutige Küste kann bei anderem Wasserstand falsch liegen.

## G-EC

**Gedehnte kontinentale Kruste** · [`EC ExtendedContinentalCrust`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L161)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1557) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L926-L934). Modell → [ExtendedContinentalCrust](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2148-L2159) · [Web](https://www.gplates.org/docs/gpgim/#gpml:ExtendedContinentalCrust) (Umriss).

Das Modell beschreibt aufgedehnte, noch kontinentale Kruste und trennt sie von unklarer Übergangskruste. Der [PLATES-Leser](Pruefung.md#g-geometrie) setzt `centerLineOf`. Die Klasse sieht nur outlineOf und unclassifiedGeometry als Geometrien vor.

**Eigener Schluss** · Aus einer Linie folgt keine eindeutige Dehnungsbreite. Zu prüfen wären seitliche Ausdehnung und der Zeitpunkt, an dem tatsächlich neue ozeanische Kruste vorliegt.

## G-FT

**Störung oder Verwerfung** · [`FT Fault`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L162) · Gleiches OGR-Ziel wie RF, SS, TH

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1558) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L730-L738). Modell → [Fault](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2161-L2177) · [Web](https://www.gplates.org/docs/gpgim/#gpml:Fault) (Mittellinie).

Bruch mit beobachtbarem relativem Versatz. Streich- und Fallbewegung, Einfallsseite und benachbarte Einheiten können getrennt beschrieben werden. Der allgemeine Erzeuger setzt keine Bewegungsart. Die Typpalette verwendet Blau.

**Eigener Schluss** · Zwei Seiten und ihr Versatz wären zu bestimmen. Eine Kontaktlinie ohne nachweisbaren Versatz reicht für diese Deutung nicht.

## G-FZ

**Ozeanische Bruchzone** · [`FZ FractureZone`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L163)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1559) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L938-L946). Modell → [FractureZone](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2239-L2249) · [Web](https://www.gplates.org/docs/gpgim/#gpml:FractureZone) (Mittellinie).

Inaktive Spur einer früheren Transformgrenze. Der Modellkommentar beschreibt kurze PLATES-Stücke mit eigenen Zeitfenstern, die zusammen Wachstum darstellen. [Verweise](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L1781-L1786) können Stücke verknüpfen. Die Palette verwendet Violett.

**Eigener Schluss** · Die Spur kann nach Ende der lokalen Bewegung bestehen bleiben. Gegenprobe wäre ein aktives Transformstück zwischen zwei Rücken mit inaktiver Fortsetzung außerhalb.

## G-GR

**Gittermarke des alten PLATES-Formats** · [`GR OldPlatesGridMark`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L164)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1560) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L964-L974). Modell → [OldPlatesGridMark](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2593-L2600) · [Web](https://www.gplates.org/docs/gpgim/#gpml:OldPlatesGridMark) (Mittellinie).

[Künstliche Kartenannotation](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L1935-L1941) aus Linien. Der Leser berücksichtigt getrennte Striche. Ein Kommentar warnt vor vielen Marken bei häufigem Absetzen des Zeichenstifts. Der gemeinsame Pfad hängt Teilgeometrien an ein Objekt an.

**Eigener Schluss** · Es gibt keinen belegten Naturvorgang. Ein zusätzliches Gitterkreuz sollte die geologische Geschichte und Flächenaufteilung unverändert lassen.

## G-GV

**Gravimetrie, Schwerefelddaten** · [`GV Gravimetry`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L165)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1561) → [Umriss](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L950-L960). Modell → [Gravimetry](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2298-L2305) · [Web](https://www.gplates.org/docs/gpgim/#gpml:Gravimetry) (Umriss).

Konturen und Umrisse von Schwerefelddaten, laut Kommentar meist in mGal. Der PLATES-Erzeuger übernimmt einen Umriss und lässt die Konturbildung offen.

**Eigener Schluss** · Messwerte, Bezugsfeld und Massenverteilung wären getrennt anzugeben. Eine Kontur identifiziert keine eindeutige Ursache im Untergrund.

## G-HF

**Ozeanischer Wärmestrom** · [`HF HeatFlow`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L166)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1562) → [Umriss](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L978-L988). Modell → [HeatFlow](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2307-L2314) · [Web](https://www.gplates.org/docs/gpgim/#gpml:HeatFlow) (Umriss).

Das Modell nennt Messungen am Meeresboden und Rücken als Wärmequelle. Der Leser erfasst den Umriss ohne eigene Konturberechnung. Die Palette verwendet Marineblau.

**Eigener Schluss** · Für einen Wärmefluss fehlen quantitative Werte und thermische Geschichte. Ein Messumriss allein kann keine aktive Spreizung nachweisen.

## G-HS

**Hotspot** · [`HS HotSpot`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L167)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1563) → [Einzel- oder Mehrpunktpfad](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L992-L1021). Modell → [HotSpot](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2316-L2330) · [Web](https://www.gplates.org/docs/gpgim/#gpml:HotSpot) (Punkt).

Mantelbezogener Ort starker magmatischer Aktivität. Das Modell kann Spuren referenzieren und lässt Bewegung relativ zu Platten offen. Der [Leser](Pruefung.md#g-geometrie) unterscheidet einen Ort und mehrere Einzelorte. Die Palette verwendet Orange.

**Eigener Schluss** · Die Bewegung der Quelle relativ zur Platte muss feststehen. Nur bei relativer Ortsänderung wäre aus fortgesetzter Aktivität eine räumliche Spur zu erwarten.

## G-HT

**Hotspotspur** · [`HT HotSpotTrail`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L168)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1564) → [Geometrie ohne festgelegte Rolle](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1025-L1033). Modell → [HotSpotTrail](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2332-L2344) · [Web](https://www.gplates.org/docs/gpgim/#gpml:HotSpotTrail) (Geometrie ohne festgelegte Rolle).

Ein eigenes Objekt kann über `mark` Position und Alter, über `evidence` Belege und über `errorBounds` Unsicherheit tragen. Getrennte Spuren lassen sich unabhängig rekonstruieren. Der PLATES-Pfad fügt nur die allgemeine Geometrie und gemeinsame Daten hinzu. Die [geforderten Marken](Pruefung.md#g-geometrie) werden dort nicht erzeugt.

**Eigener Schluss** · Zeitliche Reihenfolge und Lücken wären aus der relativen Bewegung und einzelnen Aktivitätsphasen zu erklären. Die bloße Linienrichtung datiert keine Station.

## G-IA

**Aktiver Inselbogen im PLATES-Leser** · [`IA IslandArc`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L169) · Gleiches OGR-Ziel wie IR, RA

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1565) → [Umriss](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1072-L1078). Modell → [IslandArc](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2360-L2371) · [Web](https://www.gplates.org/docs/gpgim/#gpml:IslandArc) (Umriss).

Das Modell verbindet den Vulkanbogen mit Subduktion und aufsteigendem Magma. Der Zeilenleser setzt isActive auf wahr. Der [OGR-Typ allein](Pruefung.md#g-zeit) unterscheidet die drei Bogenkürzel nicht.

**Eigener Schluss** · Die Lage des Bogens relativ zur abtauchenden und überfahrenden Platte sowie der Zeitraum seiner Bildung bleiben zu bestimmen.

## G-IC

**Isochrone ozeanischer Kruste** · [`IC Isochron`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L170) · Gleiches OGR-Ziel wie IM, IS

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1566) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1092-L1100). Modell → [Isochron](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2373-L2388) · [Web](https://www.gplates.org/docs/gpgim/#gpml:Isochron) (Mittellinie).

Linie gleichen Krustenalters. Das Modell kann die Gegenseite, deren Platte und einen Polaritätschron referenzieren. Der Leser übernimmt die Linie. Die Typwahl allein liefert keine solche Zuordnung.

**Eigener Schluss** · Ein Entstehungsalter ist nötig. Eine Grenze zwischen zwei unterschiedlich alten Flächen ist nicht allein deshalb eine Linie gleichen Bildungsalters.

## G-IM

**Isochrone ozeanischer Kruste** · [`IM Isochron`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L171) · Gleiches OGR-Ziel wie IC, IS

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1567) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1092-L1100). Modell → [Isochron](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2373-L2388) · [Web](https://www.gplates.org/docs/gpgim/#gpml:Isochron) (Mittellinie).

Derselbe Erzeuger wie bei IC und IS. Ältere Darstellungen können frühere Rücken- und Transformabschnitte verbinden. Der Leser setzt aus IM keine eigene Epoche.

**Eigener Schluss** · Ein M im Kürzel genügt hier nicht zur Datierung. Die Geometrie müsste sich mit den zeitgleichen Abschnitten der anderen Flanke vergleichen lassen.

## G-IP

**Sedimentmächtigkeit, Isopachen** · [`IP SedimentThickness`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L172)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1568) → [Umriss](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1104-L1114). Modell → [SedimentThickness](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2864-L2871) · [Web](https://www.gplates.org/docs/gpgim/#gpml:SedimentThickness) (Umriss).

Die Erzeugerfunktion heißt create_isopach. Isopachen verbinden Orte gleicher Mächtigkeit. Im Leser wird ein Umriss übernommen, die eigentliche Konturbildung ist offen.

**Eigener Schluss** · Für eine Schichtmächtigkeit fehlen Ablagerung, Verdichtung und Abtrag. Die Mächtigkeit lässt sich aus dem Umriss eines Beckens allein nicht ablesen.

## G-IR

**Inaktiver Inselbogen im PLATES-Leser** · [`IR IslandArc`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L173) · Gleiches OGR-Ziel wie IA, RA

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1569) → [Umriss](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1082-L1088). Modell → [IslandArc](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2360-L2371) · [Web](https://www.gplates.org/docs/gpgim/#gpml:IslandArc) (Umriss).

Der Zeilenleser setzt wie bei RA isActive auf falsch. Die Bogengeometrie bleibt erhalten. Der Modellwert betrifft die laufende Bildung durch Subduktion.

**Eigener Schluss** · Das Ende der Bildung und das Verschwinden der Form sind getrennt zu datieren. Ein erhaltener Bogen verlangt keine fortdauernde Magmazufuhr.

## G-IS

**Isochrone, historisch auch als Schelfeis diskutiert** · [`IS Isochron`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L179) · Gleiches OGR-Ziel wie IC, IM

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1575) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1092-L1100). Modell → [Isochron](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2373-L2388) · [Web](https://www.gplates.org/docs/gpgim/#gpml:Isochron) (Mittellinie).

Der [historische Kommentar](Pruefung.md#g-is-historie) erwägt Ice Shelf und Isochron sowie eine Überdeckung mit IC und IM. Am 04.09.2012 wurde laut Kommentar Isochron anstelle von UnclassifiedFeature gewünscht. Beide Tabellen wählen Isochron. Der Zeilenleser warnt weiterhin. Das [Handbuch](https://www.earthbyte.org/Resources/GPlates_tutorials/GPlates_Data_Manual.pdf#page=9) zeigt IS bereits im Kopf einer Isochrone.

**Eigener Schluss** · Eine konkrete Altdatei kann mehrdeutig bleiben. Geometrie, Alter und Herkunft müssten zu einer Isochrone passen. Der Kommentar belegt keine allgemeine Schelfeisklasse.

## G-LI

**Geologische Lineation** · [`LI GeologicalLineation`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L181)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1577) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1118-L1126). Modell → [GeologicalLineation](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2267-L2277) · [Web](https://www.gplates.org/docs/gpgim/#gpml:GeologicalLineation) (Mittellinie).

Das Modell lässt die Art des linearen Bereichs offen. Der Leser schreibt eine Mittellinie ohne Kennzeichnung eines Versatzes.

**Eigener Schluss** · Ursprung und Bewegungsart bleiben unbekannt. Für die Deutung als Störung wäre ein unabhängiger Versatzbeleg nötig.

## G-MA

**Magnetfelddaten** · [`MA Magnetics`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L182)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1578) → [Umriss](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1130-L1140). Modell → [Magnetics](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2456-L2464) · [Web](https://www.gplates.org/docs/gpgim/#gpml:Magnetics) (Umriss).

Feld für magnetische Konturen und Umrisse. Die Konturermittlung aus PLATES-Daten bleibt offen. Einzelne interpretierte Anomaliepunkte haben eine [andere Klasse](Befunde.md#g-pa).

**Eigener Schluss** · Zwischen Magnetisierung, Messprofil und ausgewähltem Anomaliepunkt fehlen Mess- und Interpretationsschritte. Eine Feldgrenze allein datiert keine Kruste.

## G-NF

**Abschiebung nach dem Namen des PLATES-Erzeugers** · [`NF gpmlFault`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L183)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1579) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L742-L760). Modell → [Fault](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2161-L2177) · [Web](https://www.gplates.org/docs/gpgim/#gpml:Fault) (Mittellinie).

gpmlFault ist kein Modellname. Der Zeilenleser erzeugt Fault und setzt dipSlip auf Compression. Die [Modelldefinition](Pruefung.md#g-rueckweg) ordnet Abschiebungen Extension zu. Auch das ältere Handbuch nennt Extension für NF.

**Eigener Schluss** · Die Bewegungsart ist widersprüchlich kodiert. Eine Deutung als Dehnung müsste sich an der relativen Bewegung bestätigen lassen.

## G-N1

**Mafische NAVDAT-Probe** · [`N1 NavdatSampleMafic`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L184)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1580) → [Geometrie ohne festgelegte Rolle](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1474-L1482). Modell → [NavdatSampleMafic](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2521-L2528) · [Web](https://www.gplates.org/docs/gpgim/#gpml:NavdatSampleMafic) (Punkt).

Probe mafischer Zusammensetzung aus der [nordamerikanischen Datenbank](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2509-L2519) für vulkanische und intrusive Gesteine. Der Typ erbt Ort und Alter. Der Zeilenleser wählt die freie Geometrie.

**Eigener Schluss** · Probenort und Entstehungsort können auseinanderfallen. Aus einer Probe folgt keine räumliche Ausdehnung des Gesteinskörpers.

## G-N2

**Intermediäre NAVDAT-Probe** · [`N2 NavdatSampleIntermediate`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L185)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1581) → [Geometrie ohne festgelegte Rolle](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1485-L1493). Modell → [NavdatSampleIntermediate](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2530-L2537) · [Web](https://www.gplates.org/docs/gpgim/#gpml:NavdatSampleIntermediate) (Punkt).

Die Zusammensetzung liegt laut Modell zwischen mafisch und felsisch. Der Leser speichert die Klassenzuordnung. Er berechnet kein Mischungsverhältnis.

**Eigener Schluss** · Die Klasse erlaubt keine eindeutige Entstehungsgeschichte. Für eine Einordnung fehlen Messgrößen und Kriterien der Probenauswahl.

## G-N3

**NAVDAT-Probe mit niedriger felsischer Einstufung** · [`N3 NavdatSampleFelsicLow`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L186)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1582) → [Geometrie ohne festgelegte Rolle](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1497-L1505). Modell → [NavdatSampleFelsicLow](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2539-L2546) · [Web](https://www.gplates.org/docs/gpgim/#gpml:NavdatSampleFelsicLow) (Punkt).

Das Modell benennt die Stufe FelsicLow. Der Erzeuger wählt die entsprechende Klasse ohne numerischen Grenzwert oder Analysewerte.

**Eigener Schluss** · Die Einstufung belegt weder einen bestimmten Stoffanteil noch einen Prozess. Ein Grenzfall zu N2 oder N4 bleibt ohne Klassifikationsgrundlage offen.

## G-N4

**NAVDAT-Probe mit hoher felsischer Einstufung** · [`N4 NavdatSampleFelsicHigh`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L187)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1583) → [Geometrie ohne festgelegte Rolle](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1509-L1517). Modell → [NavdatSampleFelsicHigh](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2548-L2555) · [Web](https://www.gplates.org/docs/gpgim/#gpml:NavdatSampleFelsicHigh) (Punkt).

FelsicHigh ist eine eigene Probenklasse mit geerbter Position und möglichem Alter. Der Leser befüllt die freie Geometrie. Eine quantitative Schwelle ist hier nicht angegeben.

**Eigener Schluss** · Für eine reproduzierbare Probenzuordnung fehlen Messskala und Trennkriterium. Die Stufenfolge ist keine belegte zeitliche Entwicklung.

## G-OB

**Orogengürtel, Gebirgsbildungsgürtel** · [`OB OrogenicBelt`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L188) · Gleiches OGR-Ziel wie OR

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1584) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1249-L1257). Modell → [OrogenicBelt](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2616-L2625) · [Web](https://www.gplates.org/docs/gpgim/#gpml:OrogenicBelt) (Mittellinie).

Regionale lineare oder gebogene Zone früherer Kompression. Das Modell erlaubt Angaben zur Polarität und beteiligten Platten, auch wenn die Überfahrungsrichtung offen ist.

**Eigener Schluss** · Verkürzung, Hebung und heutige Reliefhöhe sind zu unterscheiden. Ein abgetragenes Gebirge kann einen Orogengürtel hinterlassen.

## G-OP

**Einfache Gesteinseinheit, im PLATES-Leser Ophiolithgürtel** · [`OP BasicRockUnit`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L189)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1585) → [Umriss](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1227-L1245). Modell → [BasicRockUnit](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L1961-L1977) · [Web](https://www.gplates.org/docs/gpgim/#gpml:BasicRockUnit) (Umriss).

Die allgemeine Klasse beschreibt unter anderem Gesteinseinheiten neben Kontakten. Nur der hier geprüfte PLATES-Erzeuger ergänzt die Unterkategorie Ophiolite. Das XML kennt daneben eine eigene [Klasse Ophiolite](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2602-L2614).

**Eigener Schluss** · Für die spezielle Deutung wären Herkunft aus ozeanischer Kruste und Verlagerung an einen Kontinentalrand zu erklären. Der allgemeine Klassenname reicht nicht.

## G-OR

**Orogengürtel** · [`OR OrogenicBelt`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L190) · Gleiches OGR-Ziel wie OB

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1586) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1249-L1257). Modell → [OrogenicBelt](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2616-L2625) · [Web](https://www.gplates.org/docs/gpgim/#gpml:OrogenicBelt) (Mittellinie).

Wie OB wird eine Mittellinie für eine regional komprimierte Zone angelegt. Der Aufruf setzt weder einen eigenen Aktivitätsstatus noch eine Richtungsangabe.

**Eigener Schluss** · Ein Unterschied des Entstehungsstadiums zu OB ist unbelegt. Die Dauer der Kompression müsste aus der Geschichte der beteiligten Blöcke folgen.

## G-PB

**Erschlossene frühere Plattengrenze** · [`PB InferredPaleoBoundary`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L191)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1587) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1037-L1045). Modell → [InferredPaleoBoundary](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2346-L2358) · [Web](https://www.gplates.org/docs/gpgim/#gpml:InferredPaleoBoundary) (Mittellinie).

Das Modell beschreibt ein von Hand ergänztes Stück einer geologisch nicht mehr erhaltenen Grenze, etwa nach Subduktion. Eine Unsicherheitsgrenze ist möglich.

**Eigener Schluss** · Eine erzeugte Welt könnte auf ältere Zustände zurückgreifen. Bei lückenhafter Überlieferung müssten rekonstruierte Lage und Unsicherheit von beobachteten Resten unterscheidbar bleiben.

## G-PA

**Identifizierter magnetischer Anomaliepunkt** · [`PA MagneticAnomalyIdentification`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L192) · Gleiches OGR-Ziel wie PC, PM

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1588) → [Einzel- oder Mehrpunktpfad](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1144-L1176). Modell → [MagneticAnomalyIdentification](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2402-L2422) · [Web](https://www.gplates.org/docs/gpgim/#gpml:MagneticAnomalyIdentification) (Punkt).

Der interpretierte Ort stammt im Modell aus der Magnetfeldmessung entlang einer Schiffsroute. Der [Leser](Pruefung.md#g-geometrie) prüft Punktgeometrien. Die Übernahme weiterer Angaben aus dem Kopf bleibt ausdrücklich offen.

**Eigener Schluss** · Messort, gemessener Verlauf und Wahl des Merkmals sind verschiedene Informationen. Ein Einzelpunkt bestimmt noch keine durchgehende Isochrone.

## G-PC

**Identifizierter magnetischer Anomaliepunkt** · [`PC MagneticAnomalyIdentification`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L193) · Gleiches OGR-Ziel wie PA, PM

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1589) → [Einzel- oder Mehrpunktpfad](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1144-L1176). Modell → [MagneticAnomalyIdentification](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2402-L2422) · [Web](https://www.gplates.org/docs/gpgim/#gpml:MagneticAnomalyIdentification) (Punkt).

Derselbe Punktpfad wie PA und PM. Die Klasse kann Polaritätschron, Lage innerhalb der Anomalie und Messfahrt beschreiben. Der Erzeuger leitet daraus keinen eigenen PC-Untertyp ab.

**Eigener Schluss** · Eine Zuordnung zu einer bestimmten Epoche aus dem C allein wäre unbelegt. Eine solche Deutung braucht einen unabhängigen Chronbezug.

## G-PL

**Pluton, intrusiver magmatischer Gesteinskörper** · [`PL Pluton`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L194)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1591) → [Geometrie ohne festgelegte Rolle](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1439-L1447). Modell → [Pluton](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2639-L2650) · [Web](https://www.gplates.org/docs/gpgim/#gpml:Pluton) (kein Standard).

Die Klasse hat keinen Standard für die Geometrie. Ort, Umriss und freie Geometrie sind zulässig. Der Leser nimmt die freie Variante.

**Eigener Schluss** · Die räumliche Ausdehnung im Untergrund und die spätere Freilegung bleiben offen. Eine Intrusion kann bestehen, ohne an der Oberfläche sichtbar zu sein.

## G-PO

**Politische Grenze** · [`PO PoliticalBoundary`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L195)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1592) → [Geometrie ohne festgelegte Rolle](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1450-L1458). Modell → [PoliticalBoundary](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2652-L2665) · [Web](https://www.gplates.org/docs/gpgim/#gpml:PoliticalBoundary) (Umriss).

Künstliches Kartenobjekt. Der Klassenstandard ist ein Umriss. Der Leser schreibt allgemeine Geometrie, auch eine Mittellinie wäre im Modell möglich.

**Eigener Schluss** · Der Verlauf benötigt politische oder historische Festlegungen. Ein neu eingezeichneter Grenzverlauf sollte keine Bewegung der Kruste auslösen.

## G-PM

**Identifizierter magnetischer Anomaliepunkt** · [`PM MagneticAnomalyIdentification`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L196) · Gleiches OGR-Ziel wie PA, PC

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1590) → [Einzel- oder Mehrpunktpfad](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1144-L1176). Modell → [MagneticAnomalyIdentification](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2402-L2422) · [Web](https://www.gplates.org/docs/gpgim/#gpml:MagneticAnomalyIdentification) (Punkt).

Der Zeilenleser benutzt denselben Punktpfad wie PA und PC. Das Modell kennt zusätzliche Angaben zu Methode und Vertrauen. Bei [neu erzeugtem PLATES-Kopf](Pruefung.md#g-rueckweg) wird für diese Klasse PM gewählt.

**Eigener Schluss** · Aus PM allein folgt keine Messqualität oder Epoche. Mehrere Punkte auf unterschiedlichen Fahrten benötigen eine begründete Korrelation.

## G-RA

**Inaktiver Inselbogen im PLATES-Leser** · [`RA IslandArc`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L197) · Gleiches OGR-Ziel wie IA, IR

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1593) → [Umriss](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1082-L1088). Modell → [IslandArc](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2360-L2371) · [Web](https://www.gplates.org/docs/gpgim/#gpml:IslandArc) (Umriss).

Der Aufruf ist identisch zu IR und setzt isActive auf falsch. Die OGR-Tabelle weist nur die gemeinsame Klasse IslandArc zu.

**Eigener Schluss** · Eine besondere Art der Stilllegung gegenüber IR ist nicht belegt. Alter und Restform müssten unabhängig vom Kürzel bestimmt werden.

## G-RF

**Aufschiebung nach dem Namen des PLATES-Erzeugers** · [`RF Fault`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L198) · Gleiches OGR-Ziel wie FT, SS, TH

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1594) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L764-L782). Modell → [Fault](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2161-L2177) · [Web](https://www.gplates.org/docs/gpgim/#gpml:Fault) (Mittellinie).

Der Zeilenleser setzt bei Fault den Wert Extension für dipSlip. Laut [Modell und Handbuch](Pruefung.md#g-rueckweg) entspricht eine Aufschiebung Compression. Die umgekehrte Zuordnung findet sich auch beim Neubilden eines PLATES-Kopfes.

**Eigener Schluss** · Ein erfolgreicher Rückexport prüft hier die geologische Bewegungsart nicht. Die Annäherung beider Seiten wäre unabhängig zu belegen.

## G-RI

**Aktiver mittelozeanischer Rücken im PLATES-Leser** · [`RI MidOceanRidge`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L199) · Gleiches OGR-Ziel wie XR

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1595) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1207-L1213). Modell → [MidOceanRidge](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2484-L2495) · [Web](https://www.gplates.org/docs/gpgim/#gpml:MidOceanRidge) (Mittellinie).

Der Leser setzt isActive auf wahr. Die Modellkommentare warnen, dass ältere Rückenlinien auch Transformstücke enthalten können. Ein [Tutorial](Pruefung.md#g-anwendung) zeigt das manuelle Digitalisieren und die Rekonstruktion zwischen zwei Platten. Die Palette verwendet Grün.

**Eigener Schluss** · Für die Bildung neuer Kruste fehlen aus dem Kürzel allein Relativbewegung, aktive Abschnitte und zeitlicher Verlauf. Ein seitlich versetzendes Verbindungsstück kann andere Bewegung zeigen.

## G-SM

**Seeberg** · [`SM Seamount`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L200)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1597) → [Geometrie ohne festgelegte Rolle](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1261-L1269). Modell → [Seamount](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2849-L2862) · [Web](https://www.gplates.org/docs/gpgim/#gpml:Seamount) (Punkt).

Im Modell ein untermeerischer magmatischer Berg. Ein abgeflachter Guyot kann als Unterkategorie erfasst werden. Standard ist ein Punkt, der Leser nimmt freie Geometrie.

**Eigener Schluss** · Gipfelhöhe und Meeresspiegel entscheiden über die Sichtbarkeit als Insel. Ein Punkt allein gibt weder Höhe noch Grundfläche an.

## G-SS

**Blattverschiebung, horizontale Seitenverschiebung** · [`SS Fault`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L201) · Gleiches OGR-Ziel wie FT, RF, TH

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1598) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L806-L824). Modell → [Fault](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2161-L2177) · [Web](https://www.gplates.org/docs/gpgim/#gpml:Fault) (Mittellinie).

Der Störungserzeuger schreibt strikeSlip mit dem Wert Unknown. Die Bewegungsrichtung entlang des Streichens bleibt offen. Der OGR-Typ lautet lediglich Fault.

**Eigener Schluss** · Rechts- und linkssinnige Versetzung brauchen unabhängige Anhaltspunkte. Unbekannter Bewegungssinn bedeutet keinen gemessenen Nullversatz.

## G-SU

**Sutur, tektonische Nahtzone** · [`SU Suture`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L202)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1599) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1366-L1374). Modell → [Suture](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2980-L2992) · [Web](https://www.gplates.org/docs/gpgim/#gpml:Suture) (Mittellinie).

Die Klasse bezeichnet eine durch Kontinentkollision entstandene Struktur, die Kruste ehemals verschiedener Platten trennt. Neben einer Linie kann ein Umriss vorliegen.

**Eigener Schluss** · Frühere Zugehörigkeit und Kontaktgeschichte wären nötig. Eine erhaltene Naht kann inzwischen im Inneren einer gemeinsamen Platte liegen.

## G-TB

**Terrangrenze** · [`TB TerraneBoundary`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L203)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1600) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1378-L1386). Modell → [TerraneBoundary](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L3019-L3027) · [Web](https://www.gplates.org/docs/gpgim/#gpml:TerraneBoundary) (Mittellinie).

Regionaler Kontakt zwischen Gesteinseinheiten. Das Modell erlaubt auch unbestimmte Nachbareinheiten. Der Leser schreibt eine Mittellinie ohne Bestimmung der Gesteine.

**Eigener Schluss** · Ein Kontakt belegt weder Verschiebung noch Kontinentkollision. Entscheidend wären die Geschichten beider Seiten und der Zeitpunkt ihres Kontakts.

## G-TC

**Übergangskruste** · [`TC TransitionalCrust`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L204)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1601) → [Umriss](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1390-L1398). Modell → [TransitionalCrust](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L3130-L3141) · [Web](https://www.gplates.org/docs/gpgim/#gpml:TransitionalCrust) (Umriss).

Das Modell markiert einen Bereich zwischen kontinentaler und ozeanischer Kruste, dessen Zuordnung unscharf ist. Der Leser übernimmt seinen Umriss.

**Eigener Schluss** · Die Breite der Übergangsregion und die Sicherheit ihrer Einordnung fehlen. Unklare Zugehörigkeit allein beweist keine bestimmte Zusammensetzung.

## G-TF

**Transformgrenze** · [`TF Transform`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L205)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1602) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1402-L1410). Modell → [Transform](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L3119-L3128) · [Web](https://www.gplates.org/docs/gpgim/#gpml:Transform) (Mittellinie).

Regionale Plattengrenze mit Seitenverschiebung. Sie kann Rücken- oder Subduktionsabschnitte verbinden. Das Modell erlaubt motion. Der Erzeuger setzt nur die Linie und gemeinsame Daten.

**Eigener Schluss** · Relativbewegung entlang der Grenze und Anschlüsse an Nachbarstücke müssten zusammenpassen. Eine stillgelegte Fortsetzung kann als Bruchzone überdauern.

## G-TH

**Überschiebung** · [`TH Fault`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L206) · Gleiches OGR-Ziel wie FT, RF, SS

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1603) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L786-L802). Modell → [Fault](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2161-L2177) · [Web](https://www.gplates.org/docs/gpgim/#gpml:Fault) (Mittellinie).

Der Zeilenleser übernimmt aus create_reverse_fault den Modellwert Extension und ergänzt die Unterkategorie Thrust. Der [Kommentar zur Klasse](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2161-L2177) beschreibt Thrust als Sonderfall kompressiver Aufschiebung.

**Eigener Schluss** · Für eine Überschiebung wären die Bewegung und die überfahrende Seite nötig. Der widersprüchliche Wert allein eignet sich nicht zur Ableitung.

## G-TO

**Topografie, Geländehöhe** · [`TO Topography`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L207)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1604) → [Umriss](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1414-L1424). Modell → [Topography](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L3039-L3046) · [Web](https://www.gplates.org/docs/gpgim/#gpml:Topography) (Umriss).

Höhenangaben, laut Kommentar meist in Metern. Die Modellklasse behandelt Konturen und Umrisse. Der Leser erstellt keine Höhenkarte aus dem eingelesenen Umriss.

**Eigener Schluss** · Höhenbezug und räumliche Werte fehlen. Derselbe Umriss kann eine flache oder stark gegliederte Oberfläche begrenzen.

## G-TR

**Aktive Subduktionszone im PLATES-Leser** · [`TR SubductionZone`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L208) · Gleiches OGR-Ziel wie XT

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1605) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1326-L1332). Modell → [SubductionZone](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2959-L2978) · [Web](https://www.gplates.org/docs/gpgim/#gpml:SubductionZone) (Mittellinie).

Der Leser setzt isActive auf wahr und subductionPolarity auf Unknown. Die Klasse kann die überfahrende Seite, Konvergenz und Inselbögen beschreiben. Für die Zähnchen an einer Linie benötigt der [geprüfte Zeichenpfad](Pruefung.md#g-anwendung) eine bekannte Seite.

**Eigener Schluss** · Die abtauchende Platte ist aus TR allein nicht bestimmbar. Bei Umkehr der Punktreihenfolge müsste die Seitenangabe mitwechseln, um dieselbe physische Lage zu bewahren.

## G-UN

**Nicht klassifiziertes Objekt** · [`UN UnclassifiedFeature`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L209)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1606) → [Geometrie ohne festgelegte Rolle](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L828-L836). Modell → [UnclassifiedFeature](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/model/Gpgim.cc#L1685-L1750) (Geometrie ohne festgelegte Rolle).

GPlates erzeugt die [Sonderklasse im Programm](Pruefung.md#g-import). Jede im Modell registrierte Eigenschaft darf beliebig oft vorkommen. Standard ist die freie Geometrie. Die Typpalette verwendet Dunkelgrau.

**Eigener Schluss** · Der Befund legt keinen geologischen Vorgang fest. Eine unbestimmte Linie sollte ohne zusätzliche Hinweise keine Platte teilen.

## G-VO

**Vulkan** · [`VO Volcano`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L210)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1607) → [Geometrie ohne festgelegte Rolle](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1428-L1436). Modell → [Volcano](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L3181-L3193) · [Web](https://www.gplates.org/docs/gpgim/#gpml:Volcano) (Punkt).

Das Modell beschreibt eine Austrittsöffnung für Magma. Ein Kommentar nennt einen aktiven Einzelvulkan als Punkt. Der Leser benutzt die freie Geometrie und setzt keinen Aktivitätswert. Die Palette verwendet helles Himmelblau.

**Eigener Schluss** · Aktivitätsphasen, Ausbrüche und Aufbau der Form sind offen. Eine kartierte Öffnung belegt keinen Ausbruch zum betrachteten Zeitpunkt.

## G-VP

**Magmatische Großprovinz** · [`VP LargeIgneousProvince`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L211)

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1608) → [Umriss](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1462-L1470). Modell → [LargeIgneousProvince](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2390-L2400) · [Web](https://www.gplates.org/docs/gpgim/#gpml:LargeIgneousProvince) (Umriss).

Die Klasse beschreibt eine ausgedehnte Basaltregion aus Flutbasaltvulkanismus. Der Leser übernimmt einen Umriss. Die Klassendefinition ist hier auf diesen Fall zugeschnitten.

**Eigener Schluss** · Für die sichtbare Oberfläche fehlen Zahl, Ausdehnung und Mächtigkeit der Ausflussphasen. Der Umriss gibt keine einheitliche Schichtdicke vor.

## G-XR

**Erloschener mittelozeanischer Rücken im PLATES-Leser** · [`XR MidOceanRidge`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L212) · Gleiches OGR-Ziel wie RI

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1609) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1217-L1223). Modell → [MidOceanRidge](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2484-L2495) · [Web](https://www.gplates.org/docs/gpgim/#gpml:MidOceanRidge) (Mittellinie).

Der Erzeuger verwendet dieselbe Klasse wie RI und setzt isActive auf falsch. Der Modellkommentar nennt die Verlagerung der Spreizung als möglichen Zusammenhang. Die Typpalette färbt beide gleich.

**Eigener Schluss** · Eine erhaltene Achse darf allein keine weitere Krustenbildung begründen. Ende der Spreizung und Fortbestand des Reliefs wären zeitlich zu trennen.

## G-XT

**Inaktive Subduktionszone im PLATES-Leser** · [`XT SubductionZone`](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/OgrUtils.cc#L213) · Gleiches OGR-Ziel wie TR

[PLATES](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1610) → [Mittellinie](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/file-io/PlatesLineFormatReader.cc#L1336-L1342). Modell → [SubductionZone](https://github.com/GPlates/GPlates/blob/55f3294a8030b437679624b6838cd69ee1476387/src/qt-resources/gpgim/gpgim.xml#L2959-L2978) · [Web](https://www.gplates.org/docs/gpgim/#gpml:SubductionZone) (Mittellinie).

Der Erzeuger setzt isActive auf falsch und subductionPolarity auf Unknown. Der OGR-Zielname ist wie bei TR SubductionZone. Die alte Grenze bleibt als Geometrie darstellbar.

**Eigener Schluss** · Der Zeitpunkt der Stilllegung und der Verbleib vormals abgetauchten Materials sind offen. Die erhaltene Linie belegt keinen fortgesetzten Verbrauch von Kruste.
