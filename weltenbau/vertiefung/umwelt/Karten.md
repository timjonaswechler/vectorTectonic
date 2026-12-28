# Kugel, Kartennaht und Relief

[Originale und Vorbefunde](Quellen.md). A – Auswahl oder Deutung des Autors. P – unsere Folgen und Gegenproben. Projektionsnamen bezeichnen die im Blog behandelten Varianten.

## TU-3501 · Q35 H000

Flächen lassen sich auf flächentreuer Darstellung bis zur Rasterauflösung zählen. Bei Mollweide muss die unbedeckte Ecke aus dem Nenner, beim flächentreuen Zylinder füllt das Bild die Fläche. Alternativ korrigiert der Autor auf rechteckiger Längen-Breiten-Karte die Farbzählung zeilenweise mit dem Kosinus der Breite. Voraussetzung sind linear abgebildete Winkel, horizontaler Kartenäquator im jeweiligen Aspekt, volle Höhe von Pol zu Pol und keine Ränder. Strecken des Bildes zulässig, Mercator oder Miller trotz Rechteck ungeeignet. Ein Längenausschnitt ergibt den Anteil an diesem Ausschnitt. Werkzeug nur für Raster. Farbe je Klasse ohne Kantenglättung, Auswertung nach erstem Auftreten, Prozent oder Flächen über vorgegebene Gesamtgröße. A – Erdbeispiel grob 70 % Wasser, überzeichnete Inseln und fehlendes Kaspisches Meer ausdrücklich eingeräumt.

P – Zwei kleine gleich breite und gleich hohe Winkelrechtecke um 0 und 60° vergleichen. Polwärts etwa halbe Fläche bei gleicher Pixelzahl. Einen Vektorstreifen über ±180° verschieben, alle Fragmente zusammen nur einmal zählen. Wasser eines abflusslosen Binnensees für Landanteil und Ozeananteil ausdrücklich separat entscheiden. Eine Klassenfarbe mit mehreren unverbundenen Komponenten misst deren Summe, keine einzelne Insel.

## TU-4501 · Q45 H000–H004

Der Autor bespricht Ausgabe bereits erzeugter Geografie. A – getrennte Themenkarten, Ebenen und Masken. Paint.net für schnelle Bildarbeit, GIMP für Präzision und Masken, weitere Editoren teils nur Empfehlungen. Punkte, Linien und eingeschlossene Vektorflächen erlauben präzise Grenzen beim Zoom. Kontinuierliche Höhen oder Satellitenmuster können im Raster kompakter sein. Hohe Koordinatenpräzision liefert noch keine zusätzlichen Straßen. Jede Rasterumprojektion kann Information kosten. A – Karten hier von 15.000 × 7.500 auf höchstens 1.200 Bildpunkte Breite, teils erneut verkleinert.

Bei 10 km Höhenumfang bedeuten acht Graubits ungefähr 39 m, 16 etwa 15 cm Abstufung. RGB mit gleichen Kanälen erhöht diese Präzision nicht. Indexfarben können zusammenfallen, auch bei PNG. JPEG verändert Nachbarn. Kantenglättung beim Zeichnen und bei der Auswahl kann Klassenmischungen erzeugen. Nächster Nachbar erhält vorhandene Farben, verliert kleine Merkmale beim Verkleinern. Bilinear glättet, bikubisch kann zusätzliche Säume bilden. A – Bevorzugt bilinear für Höhe, um neue Rücken und Mulden zu vermeiden. P – Einen niedrigen Küstensattel, eine Insel und eine schmale Landbrücke vor und nach Export vergleichen. Eine Palette darf keine neue Geländeklasse erzeugen. Meerengen aus dem topologischen Bestand prüfen, keine hydrologische Entscheidung aus der geglätteten Vorschau übernehmen.

## TU-4502 · Q45 H005–H007

Distanztreue bezieht sich auf bestimmte Ursprünge oder Achsen, Winkeltreue auf lokale Schnitte, Flächentreue auf relative Flächen. Ein Kompromiss optimiert mehrere Fehler ohne Garantie. Tissot-Kreise sind lokal definiert, vom Autor teilweise durch reprojizierte endliche Kreise angenähert. A – Küste und Bathymetrie der gezeigten Welt noch in Arbeit, Pegel der Seen nicht ausgearbeitet. Meridian plus Gegenmeridian und Äquator bilden Großkreise, andere Breitenkreise Kleinkreise. Gleichbleibender Kurs folgt einer Loxodrome, kann zum Pol spiralen. ±180° ist derselbe Ort. Eine normale Verschiebung des Mittelmeridians ändert die Naht. Transversal liegen Ersatzpole am wirklichen Äquator, schief anderswo. Wahres Gradnetz und Projektionskoordinaten können sich unterscheiden. Die Programme parametrisieren teils durch Zentrum und Drehung, teils durch Ersatzpol und Drehung des Mittelmeridians.

P – H005 beschreibt Osten links von Norden und beim Blick von Norden Uhrzeigersinn. Das passt nicht ohne Konventionswechsel zur üblichen nordoben gezeichneten Karte mit Osten rechts und zur Ablenkungsbeschreibung Q11 H019. Auch die Bezeichnung niedriger äquatorialer Breiten als polnah im selben Glossar ist in sich widersprüchlich. Einen markierten Ostpunkt und eine orientierte Küste bei Projektion, Aspektwechsel und Rückkehr verfolgen. Ein Kartenwechsel darf keine physische Polwanderung sein.

Softwareangaben sind Blogstand. G.Projector große Auswahl bei begrenzter Bittiefe und Aspektwahl, MapDesigner Raster/Vektor und Verzerrungsanalyse, projectionpasta beidseitige Umprojektion und Erhalt der Bittiefe, MaptoGlobe Kugelansicht. GPlates Zeichnen auf der Kugel, Wilbur Koordinatenrahmen und Gelände, ReprojectImage Rückweg, Flex Projector Mischformen. QGIS blieb dem Autor beim eigenen Raster unklar. Blender, MMPS und Ableger nennt er für räumliche Ansicht bzw. große Formate. Kein Werkzeugtest.

## TU-4503 · Q45 H008–H013

Alle normalen Zylinder halten Meridiane gerade, lassen die Naht leicht versetzen und strecken den Pol zum Rand. H009 Plate Carrée dient als 2:1-Austauschkarte mit korrektem Meridianmaß, bei 60° doppelte Fläche. Cassini ist die transversale Variante. H010 flächentreuer Zylinder kompensiert dort doppelte Breite durch halbe Höhe. Standardbreiten Lambert 0°, Behrmann 30°, Smyth/Craster 37,071°, Hobo-Dyer 37,5°, Gall-Peters 45°, Balthasart 50°, Tobler 55,654°. Die Formtreue wandert, das Seitenverhältnis ändert sich. H011 Mercator vergrößert beide Richtungen, erhält örtliche Winkel und gerade Kompasskurse, Pole unerreichbar, quadratischer Schnitt um 85,05°. Transversale schmale Streifen für lokale Maßstäbe. H012 Miller reduziert Breite im Rechenschritt auf vier Fünftel des Breitengrads und streckt vertikal zurück. Endliche Pole auf Kosten der Winkeltreue. H013 Gall stereografisch bevorzugt 45°. P – Kartengrenze im Mercatorfall darf keine begehbare Weltgrenze erzeugen.

## TU-4504 · Q45 H014–H024

Scheinzylinder verkürzen hohe Parallelen, krümmen Meridiane und verlagern Scherung zu seitlichen Rändern. Über den Gegenmeridian verlängerte Karten können Steno zweimal zeigen. P – Doppelte Zeichnung muss dieselbe Region referenzieren.

H | Projektion | Nutzen und Verlust
---|---|---
015 | Sinusoidal | flächentreu, korrekte Länge jedes Breitenkreises und gleichmäßiger Parallelabstand, seitliche Meridiane gebogen und länger
016 | Mollweide | flächentreue 2:1-Ellipse, Pol als Punkt, weniger Randverzerrung als sinusoidal. A – für wandernde Kontinente gewählt
017 | Eckert IV | Pole als halbe Äquatorlinien, Rand entlastet, innen mehr Stauchung. Gerade Nummern flächentreu, ungerade mit gleichen Parallelabständen
018 | Equal Earth | flächentreu, etwas weniger äquatoriale Längsstreckung als Eckert IV, mehr seitlicher Winkelfehler in mittleren Breiten
019 | Tobler hyperelliptisch | verstellbare Pol- und Randform bei gleicher Fläche, Beispiel füllt Ecken stärker und begünstigt mittlere Breiten
020 | Robinson | visuell abgestimmte Abstufungen je Breite, je Umsetzung leicht verschieden, polare Flächen wachsen
021 | Kavrayskiy VII | gleichmäßiger Parallelabstand, mehr polare Flächenvergrößerung bei geringerem lokalem Formfehler als Robinson
022 | Natural Earth | etwas mehr meridionale Streckung am Äquator, bessere Winkel in Mittelbreiten. II runder mit kürzerer Pollinie
023 | Ortelius | zentrale Hälfte kreisförmig, außen parallel versetzte Halbkreise. A – nützlich für eine wichtige beleuchtete Hemisphäre
024 | Apian I/II | I glättet den Übergang von der gleichen inneren Hälfte nach außen, II schließt Meridiane in einer Ellipse an den Polen. Zwei Innenhälften denkbar bei zwei Wärmepolen

## TU-4505 · Q45 H025–H027

Gleicher Meridianabstand entlang der Naht ermöglicht Zusammensetzen zweier Projektionen ohne Sprung, Richtungen können knicken. Unterbrechungen verschieben lokale Zentren zu den interessierenden Flächen. Schnitte dürfen diagonal, an Breitenkreisen oder entlang Küsten verlaufen, solange keine ungewollte Überlappung entsteht. A – Für Ae nördlich drei Teile mit Zentren 90° W, 30° E und 135° E. Trennlinie bei 35° W bis 60° N, diagonal zu 10° W bei 45° N, dann zum Äquator, um Hutton zu schonen. Weitere Naht bei 102° E. Süden bei 35° E geteilt, Zentren 45° W und 120° E, breiter Ausschnitt für Agassiz. Die Gewichte orientieren sich an der Landverteilung.

Goode verbindet bis 40,737° sinusoidal mit Mollweide darüber. Flächenvergleich gut, Reisebeziehungen über Schnitte schwer lesbar. HEALPix kombiniert flächentreuen Zylinder bis 41,81° mit unterbrochenem Collignon, Beispiel vier Polsegmente je Seite. P – Dieselbe Küste vor und nach Wanderung über die schräge Naht. Anzahl der Darstellungsstücke darf sich ändern, Identität, Fläche und Nachbarschaft bleiben erhalten. Weder Gradnetz noch Darstellungsunterbrechung begründen eine geologische Grenze.

## TU-4506 · Q45 H028–H033

Azimutal stimmt die Richtung vom Zentrum, weiter außen wächst die tangentiale Dehnung. Gegenpunkt kann zum ganzen Rand werden. Zwei Hälften vermeiden den stark verzerrten Außenbereich, erschweren Übergänge. Abstandstreue Variante H029 liefert radiale Weglängen, nicht beliebige Paarabstände. Lambert H030 bewahrt Fläche durch radiale Stauchung und vom Zentrum die räumliche Sehne. Stereografisch H031 erhält örtliche Winkel und Kreisumrisse, außer dem Sonderfall durch den Projektionspunkt. Teilbögen ändern Länge. Orthografisch H032 zeigt eine Hälfte mit starker Randstauchung, bei endlicher Kamerahöhe weniger. Der Autor empfiehlt wechselnde Blickrichtungen. Gnomonisch H033 zeigt Großkreise gerade, ohne Längen- oder Winkelgarantie, Horizont in unendlichem Abstand. P – Eine Route vom Zentrum zu einem Hafen einmal als Bogen, Sehne und Kartenlinie messen. Ein runder Krater kann seine Form behalten und trotzdem falsche Fläche zeigen.

## TU-4507 · Q45 H034–H039

Verkleinerte Winkelbereiche werden projiziert und zurückgestreckt. H035 Hammer halbiert Längen vor Lambert und verdoppelt Breite danach, bleibt flächentreu mit ovalem günstigen Zentrum für langgestreckte Kontinente. H036 Aitoff verwendet stattdessen abstandstreue Azimutalprojektion, nur Hauptachsen behalten Zentrumsentfernung. Analog genannte pseudoorthografische und pseudostereografische Varianten ohne klaren Vorzug. H037 Winkel Tripel mittelt Aitoff und rechteckige Koordinaten mit Höhenanpassung. A – bevorzugter Kompromiss. Winkel I/II und Winkel-Snyder tauschen den ersten Partner. H038 Wagner-Gruppen I–III, IV–VI, VII–IX von Sinusoidal, Mollweide, Hammer. Jeweils erste flächentreu, zweite begrenzt Flächenzuwachs bis 60°, dritte gleichmäßiger Abstand am Mittelmeridian. H039 Strebe 1995 verbindet Eckert IV, inverse Mollweide auf Teilbereich und Hammer flächentreu. Entlastet auf der Erde Alaska und Sibirien zulasten anderer Ränder. P – Bei anderer Kontinentlage dieselbe Verzerrungszone auf Wasser- und Landanteil prüfen.

## TU-4508 · Q45 H040–H049

H040–043 Kegel mit radialen Meridianen und konzentrischen Parallelbögen eignen sich für einen Breitengürtel. A – Vergleich bei 15/45° N, Holmes separat 25/40°. Abstandstreue Variante erhält Meridianmaß, zwei Referenzbreiten lokal maßhaltig, dazwischen Ost-West gestaucht, außen gestreckt. Für 30–60° nennt der Autor 35/55°. Albers gleicht flächengetreu in Nord-Süd aus, bei einer Referenz Lambert Equal-Area Conic. Lambert Conformal Conic bewahrt Winkel, staucht innen Fläche und dehnt außen. P – Der angegebene Schnitt „150° südlich“ in H043 kann kein gewöhnlicher Breitengrad sein, Bezug offen.

H044 trennt asymmetrische Pseudokegel von gestapelten breitenabhängigen Kegeln. H045 Bonne erhält Fläche und Länge der Breitenkreise, gute Form an Referenzbreite und Mittelmeridian. Werner am Pol herzförmig, gezeichnete geradlinige Richtung zum Pol kann täuschen. H046 Bottomley zugunsten der Ränder elliptisch verändert, Ost-West-Maß geht verloren. H047 Nicolosi zeichnet kreisförmige Hemisphären mit Bogenraster. Die eigene Streckvariante des Autors ähnelt Aitoff. H048 American Polyconic gute Achsenmaße, seitlich starke Streckung. Rectangular mit rechtwinkligen Kreuzungen und Referenzbreite. Van der Grinten I kreisförmig mit starker Polverzerrung. Lambert-Lagrange laut Blog winkeltreu außer Polen, Eisenlohr mit einheitlichem Randmaß und trotzdem hohem Flächenfehler. Seine Aussage zur globalen Winkeltreue steht unter Spannung mit H005, Schnitt und Grenzpunkte bleiben zu klären. H049 Hao ähnelt Winkel Tripel mit besseren Ecken und größerem Flächenfehler, Übersetzung laut Autor unsicher.

## TU-4509 · Q45 H050–H054

Flächenprojektion, Lage des Körpers und Aufschneiden sind unabhängige Entscheidungen. Mehr Seiten reduzieren lokale Verzerrung auf Kosten weiterer Unterbrechungen. Gnomonische Großkreise können über Kanten knicken, Konformität kann an Ecken ausfallen. A – Um zusammenhängendes Land zu erhalten, Ecken möglichst ins Wasser legen. Wiederholte Flächen oder Schnitte durch Seiten ausdrücklich möglich.

- Tetraeder – vier Dreiecke, Dreiecksanordnung oder Rechtecke nach Teilung. Auch obere und untere Kante verbinden Orte. Lee winkeltreu mit Eckvergrößerung, Van Leeuwen flächentreu mit Formverlust, IMAGO nähert Authagraph mit 96 Teilflächen an. Gleiche Gesamtfläche eines Dreiecks garantiert keine lokale Flächentreue.
- Würfel – sechs Quadrate, gnomonisch, Polarflächen in Dreiecke zerlegt ergeben HEALPix-ähnlichen Umriss bei anderer Abbildung.
- Oktaeder – Schmetterling hält eine Hemisphäre zusammen, M-Form verteilt Schnitte. Cahill gegenüber verschobener, anders geschnittener Cahill-Concialdi-Variante. Bei letzterer würde Agassiz’ Südostteil abgeschnitten. Gnomonische Variante knickt, Mittellücke laut Autor Werkzeugfehler. Abgestumpfte Ecken bei Waterman und Cahill-Keyes reduzieren lokale Verzerrung. Dodekaeder nur Randnotiz wegen fehlender Unterstützung.
- Ikosaeder – 20 Dreiecke, zusammenhängender Äquatorstreifen oder Dymaxion mit Erhalt enger Kontinentverbindungen. A – Eigene Orientierung, Schnitte und Drehungen für Ae. Wilbur-Umriss kann aus gestauchter Rechteckkarte entstehen. Im erwähnten hexagonalen Spielraster liegen zwölf Fünfecke an den Ecken. Das ist eine Eigenschaft dieses Rasters, keine Einschränkung für frei begrenzte Vektorregionen.

P – Küste durch eine Ecke und Route über zwei geschnittene Seiten legen. Je Kantenübertritt Anschluss, Richtung und gemeinsamen Endpunkt prüfen. Benachbarte Regionen dürfen keine künstliche Strecke entlang der Blattkante bekommen. Das Erhalten einer Landverbindung in der Zeichnung belegt keine offene Schiffsroute.

## TU-4510 · Q45 H055–H060

Peirce zerlegt quadratische Halbkugeln und erlaubt periodische Wiederholung mit besonderen Mittelpunkten der Seiten. Adams variiert Lage, Guyou stellt zwei Quadrate nebeneinander, Spilhaus bevorzugt zusammenhängende Meere, Gringorten Fläche. Loximuthal zeigt Kurs und Länge konstanter Peilung vom gewählten Hafen. Zweipunktprojektion gibt Großkreisentfernung von zwei Zentren, nicht notwendig Richtung. Chamberlin nähert drei Entfernungen über Paarlösungen, fern sind Überdeckungen möglich. Elastische Netze werden nach Schnitten abgeflacht und nach Fehlermaßen optimiert. Danseiji N balanciert, I gewichtet Fläche, II Winkel und Distanz. Elastic I bevorzugt Land, II Ozeane mit Schnitten an großen Wasserscheiden. Erdspezifische Optimierungen sind nicht übertragbar. P – Ein Flussgebiet mit Mündung und ein Meeresbecken zusammen lesen. Ein Schnitt entlang der Wasserscheide kann beide schonen, bei Flussanzapfung aber veralten. Kartenlage an Zeitstand binden, physische Einzugsgebiete unabhängig bewahren.

## TU-4511 · Q45 H061–H065

Höhenwerte linear und möglichst präzise erhalten. A – Farbkarte für Nordwest-Wegener dagegen mit stärkeren Abstufungen in Tieflagen, meist Obergrenzen in Metern 25 mal Stufennummer zum Quadrat an Land, 100 mal deren Quadrat im Meer. Gleiche Farbe am Übergang zweier Verläufe, gestufte Darstellung hebt Grenzen hervor, verliert Innenunterschiede. Separat möglich sind Land unter Meeresspiegel, Seen und aufliegendes Eis. Letzteres im Beispiel Steno, sonst weitgehend weggelassen. Grün und Weiß müssen keine Vegetation oder Schnee bedeuten. Wilbur unterscheidet absolute Höhenbindung und Texturausgabe, elevpasta wird als editierbare Farb- und Ebenenzuordnung beschrieben.

H063 äquidistante Konturen alle 250 m, Tausender hervorgehoben, Dichte als Hanghinweis. Geschlossene Kontur ohne Werte unterscheidet Gipfel und Becken schlecht. A – Einzelne Mulden durch reduzierte Auflösung und fehlende Seen eingeräumt. H064 Schummerung durch konstante Beleuchtung zeigt lokale Neigung, Texturschattierung hellt relative Spitzen auf, Kombination per Multiplikation. Diffuse Beleuchtung, Generalisierung und Hervorheben großer Kämme sind alternative Darstellungen, an Steilküsten mögliche Artefakte. H065 3D-Perspektive verdeckt Layout, Beispiel laut Autor vermutlich zehnfach überhöht. P – Ebene bei 5.000 m und an der Küste unter identischem Licht vergleichen. Gleiche Schummerung darf weder gleiche Temperatur noch gleiche Entwässerung bedingen. Ein künstlich geglätteter Pass darf keine Flussumleitung bewirken.

## TU-4512 · Q45 H066–H068

Weitere Programme für stilisierte Spielkarten, Kugelansicht, Netze, politische Bestandsgrenzen und Kachelzoom sind Hinweise zur Ausgabe ohne Herleitung von Weltgeschichte. H067 vertagt Hydrologie, echte Farben und Verkehrsnetze ausdrücklich. H068 diskutiert Wirkung der Bildauswahl. Mercator vergrößert beide hohen Breiten, ungleiche Landverteilung, Beschnitt der Antarktis, Orientierung und Pazifiknaht verändern die Wahrnehmung. Die historische Kontroverse ist für eine Berechnung nachrangig. P – Nord und Süd tauschen sowie den Mittelmeridian versetzen. Flächenstatistik und Zugehörigkeit müssen identisch bleiben.
