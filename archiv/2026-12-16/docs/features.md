# Welche Objekte gehören auf die Tektonikkarte?

[Grenzen und Spuren](#rücken-gräben-und-störungen) · [Kontinente](#kontinente-becken-und-gebirge) · [Vulkanismus](#vulkanismus-und-magmatismus) · [Daten](#kartenebenen-messungen-und-austausch) · [Ohne Kürzel](#weitere-gplates-typen-ohne-kürzel-in-der-tabelle) · [25 Arbeitsaufgaben](#versuche-und-arbeitsaufgaben)

## Kartenobjekte

**56 Kürzel stehen für 41 Grundtypen.** Worldbuilding Pasta wählt im GPlates-Zusatz sieben dieser Typen ausdrücklich aus. Für 14 weitere haben wir Beispiele gefunden. Die übrigen 20 führen wir als GPlates-Referenz. Die [Zuordnung als JSON](reference/gplates-typen.json) und die [Hinweise zu Varianten und Schreibweisen](reference/gplates-begriffe.md#was-die-kürzel-bedeuten) gehören zusammen.

- **GPlates** verlinkt die Typdefinition. **Typ** in der Blogspalte bedeutet, dass Worldbuilding Pasta den Typ im GPlates-Zusatz ausdrücklich auswählt. **Beispiel** verweist auf einen verwandten Vorgang oder eine Darstellung. Ein Strich bedeutet, dass wir in [Teil Va][wp-aufbruch] und dem [Zusatz][wp-kraton] keinen passenden Fall zugeordnet haben.
- **Vorhanden** bedeutet, dass das Objekt im [Globus](../globus/README.md) oder [Labor](../labor/README.md) erkennbar ist. **Teilweise** benennt die Lücke. **Offen** ist ein möglicher Ausbau. **Daten** und **Technik** sind optionale Ebenen und Austauschformate. Die Zahlen in Klammern verweisen auf die [Arbeitsaufgaben](#versuche-und-arbeitsaufgaben).

**Zum Ausprobieren** · Im Globus unter **Platten** den gelben Versatz und seine gestrichelte Verlängerung anklicken. Die Transformgrenze liegt zwischen zwei Rückenspitzen. Die Bruchzone außerhalb wandert mit ihrer Platte. [Bedienung](../globus/README.md#die-karte-erkunden) · [Berechnung](../globus/src/model.js) · [Darstellung](../globus/src/illustration.js)

### Rücken, Gräben und Störungen

| Kürzel | GPlates und Bedeutung | Blog | Stand in vectorTectonic |
|---|---|---|---|
| `RI` `XR` | [`MidOceanRidge`][gp-MidOceanRidge] · Spreizungsrücken | [Typ][wp-ruecken] | **Teilweise** · Am aktiven Rücken RI entsteht neuer Boden. Ein dauerhaft erloschener Rücken XR fehlt noch (08). |
| `TF` | [`Transform`][gp-Transform] · Transformgrenze | [Beispiel][wp-ruecken] | **Vorhanden** · Am Versatz zwischen zwei Rückenspitzen gleiten die Platten aneinander vorbei. |
| `FZ` | [`FractureZone`][gp-FractureZone] · Bruchzone | – | **Vorhanden** · Die inaktive Fortsetzung der Transformgrenze wandert mit der Kruste. |
| `TR` `XT` | [`SubductionZone`][gp-SubductionZone] · Subduktionszone | [Typ][wp-insel] | **Teilweise** · TR verbraucht Ozeanboden. Ein dauerhaft stillgelegter Abschnitt XT fehlt als eigene Spur (13, 20). |
| `FT` `NF` `RF` `SS` `TH` | [`Fault`][gp-Fault] · Störung | [Beispiel][wp-aufbruch] | **Teilweise** · An den Enden von M1 gibt es seitlichen Versatz. Ein allgemeines Modell für einzelne Störungen fehlt (05, 09). |
| `SU` | [`Suture`][gp-Suture] · Sutur | [Beispiel][wp-aufbruch] | **Vorhanden** · Beim Anwachsen von M1 bleibt die Naht auf Noria erhalten (22). |
| `TB` | [`TerraneBoundary`][gp-TerraneBoundary] · Terrangrenze | [Beispiel][wp-kollision] | **Offen** · Grenzen zwischen angelagerten Krustenstücken einzeln verfolgen (12, 24). |
| `PB` | [`InferredPaleoBoundary`][gp-InferredPaleoBoundary] · Erschlossene frühere Plattengrenze | – | **Offen** · Eine rekonstruierte Grenze mit unsicherem Verlauf getrennt von einer im Lauf entstandenen Naht speichern. |
| `AR` | [`AseismicRidge`][gp-AseismicRidge] · Aseismischer Rücken | – | **Offen** · Als eigene Struktur führen. Ein erloschenes Spreizungszentrum hat bereits den Code XR. |

### Kontinente, Becken und Gebirge

| Kürzel | GPlates und Bedeutung | Blog | Stand in vectorTectonic |
|---|---|---|---|
| `CR` | [`Craton`][gp-Craton] · Kraton | [Typ][wp-kraton] | **Vorhanden** · Die vorgegebenen Kerne von Noria und Talas bewegen sich mit ihrem Kontinent. |
| `CF` | [`ContinentalFragment`][gp-ContinentalFragment] · Kontinentalfragment | [Beispiel][wp-m1] | **Vorhanden** · M1 kann die Platte wechseln. Seine Abtrennung vor dem Start bleibt offen (21). |
| `CB` `CM` `CO` | [`PassiveContinentalBoundary`][gp-PassiveContinentalBoundary] · Passiver Kontinentalrand | [Beispiel][wp-aufbruch] | **Teilweise** · Die Materialgrenze am jungen Ozean ist erkennbar. Ihr Wechsel zum aktiven Rand ist offen (20). |
| `EC` | [`ExtendedContinentalCrust`][gp-ExtendedContinentalCrust] · Gedehnte kontinentale Kruste | [Beispiel][wp-rollback] | **Offen** · Vor dem Aufbruch die Ausdünnung räumlich verfolgen (06, 21). |
| `TC` | [`TransitionalCrust`][gp-TransitionalCrust] · Übergangskruste | – | **Offen** · Breite Übergänge zwischen kontinentaler und ozeanischer Kruste abbilden. |
| `BS` | [`Basin`][gp-Basin] · Becken | [Beispiel][wp-rollback] | **Teilweise** · Die Fläche des jungen Ozeans wird berechnet. Die Form einer geologischen Senke fehlt (23). |
| `IC` `IM` `IS` | [`Isochron`][gp-Isochron] · Isochrone | [Beispiel][wp-alter] | **Vorhanden** · Eine Streifenkante verbindet Punkte mit gleichem Bildungsalter. Bei unbekanntem Alter bleibt die Zuordnung offen. |
| `OB` `OR` | [`OrogenicBelt`][gp-OrogenicBelt] · Gebirgsgürtel | [Typ][wp-gebirge] | **Vorhanden** · Gürtel wachsen, werden abgetragen und bewegen sich mit der Kruste (04, 10, 11). |
| `OP` | [`BasicRockUnit`][gp-BasicRockUnit] · Gesteinseinheit | [Beispiel][wp-beispiel] | **Offen** · Für OP setzt der PLATES-Leser die Unterkategorie Ophiolith. Solche Reste von Ozeankruste können am Kontinentalrand erhalten bleiben. |
| `LI` | [`GeologicalLineation`][gp-GeologicalLineation] · Geologische Lineation | – | **Offen** · Lineare Gesteinsstrukturen unabhängig von aktiven Plattengrenzen erfassen. |

### Vulkanismus und Magmatismus

| Kürzel | GPlates und Bedeutung | Blog | Stand in vectorTectonic |
|---|---|---|---|
| `IA` `IR` `RA` | [`IslandArc`][gp-IslandArc] · Inselbogen | [Typ][wp-insel] | **Offen** · Einen aktiven Bogen IA bilden und nach Ende der Aktivität als IR oder RA erhalten (23, 24). |
| `HS` | [`HotSpot`][gp-HotSpot] · Hotspot | [Typ][wp-hot] | **Offen** · Eine vulkanische Quelle mit eigenem Ort und Zeitraum anlegen. |
| `HT` | [`HotSpotTrail`][gp-HotSpotTrail] · Hotspotspur | [Beispiel][wp-hot] | **Offen** · Die Altersfolge der Vulkane auf der bewegten Platte verfolgen. Der Blog nutzt dafür MotionPath. |
| `SM` | [`Seamount`][gp-Seamount] · Unterseeischer Berg | – | **Offen** · Untermeerische Gipfel als eigene Objekte erfassen. |
| `VO` | [`Volcano`][gp-Volcano] · Vulkan | [Beispiel][wp-aktuell] | **Offen** · Einzelne Vulkane getrennt von der Fläche eines Inselbogens führen. |
| `VP` | [`LargeIgneousProvince`][gp-LargeIgneousProvince] · Magmatische Großprovinz | [Typ][wp-lip] | **Offen** · Die Ausdehnung und das Alter großflächiger magmatischer Ereignisse bewahren. |
| `PL` | [`Pluton`][gp-Pluton] · Pluton | – | **Offen** · In der Tiefe erstarrte Magmenkörper erfassen. |

### Kartenebenen, Messungen und Austausch

| Kürzel | GPlates und Bedeutung | Blog | Stand in vectorTectonic |
|---|---|---|---|
| `CS` | [`Coastline`][gp-Coastline] · Küstenlinie | [Beispiel][wp-beispiel] | **Daten** · Für eine berechnete Küste fehlen Gelände und Meeresspiegel. |
| `BA` | [`Bathymetry`][gp-Bathymetry] · Bathymetrie | – | **Daten** · Tiefen des Meeresbodens. |
| `TO` | [`Topography`][gp-Topography] · Topografie | [Beispiel][wp-beispiel] | **Daten** · Geländehöhen. Die Farben eines Gebirgsgürtels geben keine Gipfelhöhen an. |
| `IP` | [`SedimentThickness`][gp-SedimentThickness] · Sedimentmächtigkeit | – | **Daten** · Dicke der abgelagerten Sedimente. |
| `HF` | [`HeatFlow`][gp-HeatFlow] · Wärmefluss | – | **Daten** · Wärmefluss durch die Oberfläche. |
| `GV` | [`Gravimetry`][gp-Gravimetry] · Gravimetrie | – | **Daten** · Schwerefeldmessungen. |
| `MA` | [`Magnetics`][gp-Magnetics] · Magnetik | – | **Daten** · Magnetfeldwerte und Konturen. |
| `PA` `PC` `PM` | [`MagneticAnomalyIdentification`][gp-MagneticAnomalyIdentification] · Magnetische Anomalie | – | **Daten** · Einzelne identifizierte Anomalien in Messprofilen. |
| `N1` | [`NavdatSampleMafic`][gp-NavdatSampleMafic] · Mafische Probe | – | **Daten** · Gesteinsprobe aus NAVDAT. |
| `N2` | [`NavdatSampleIntermediate`][gp-NavdatSampleIntermediate] · Intermediäre Probe | – | **Daten** · Gesteinsprobe aus NAVDAT. |
| `N3` | [`NavdatSampleFelsicLow`][gp-NavdatSampleFelsicLow] · Felsische Probe, niedrige Stufe | – | **Daten** · Gesteinsprobe aus NAVDAT. |
| `N4` | [`NavdatSampleFelsicHigh`][gp-NavdatSampleFelsicHigh] · Felsische Probe, hohe Stufe | – | **Daten** · Gesteinsprobe aus NAVDAT. |
| `PO` | [`PoliticalBoundary`][gp-PoliticalBoundary] · Politische Grenze | – | **Daten** · Optionale Kartenebene. |
| `GR` | [`OldPlatesGridMark`][gp-OldPlatesGridMark] · Gittermarke | – | **Technik** · Beschriftung aus dem alten PLATES-Format. |
| `UN` | [`UnclassifiedFeature`][gp-UnclassifiedFeature] · Unklassifiziertes Objekt | – | **Technik** · Auffangtyp. Bei unbekannten Eingaben das Originalkürzel behalten. |

### Weitere GPlates-Typen ohne Kürzel in der Tabelle

Der GPlates-Zusatz nennt sechs weitere Typen ausdrücklich, darunter beide Krustenarten und das kontinentale Rift. Für unsere Versuche ergänzen wir fünf weitere Typen. Keiner dieser elf Typen hat ein Kürzel in der oben verwendeten OGR-Tabelle.

| GPlates und Bedeutung | Blog | Stand in vectorTectonic |
|---|---|---|
| [`ContinentalCrust`][gp-ContinentalCrust] · Kontinentale Kruste | [Typ][wp-kraton] | **Vorhanden** · Noria, Talas und M1 tragen kontinentale Kruste. |
| [`OceanicCrust`][gp-OceanicCrust] · Ozeanische Kruste | [Typ][wp-alter] | **Vorhanden** · Alte und neu entstandene Flächen haben unterschiedliche Herkunft. |
| [`ContinentalRift`][gp-ContinentalRift] · Kontinentales Rift | [Typ][wp-rift] | **Teilweise** · Die Bruchlinie ist vorgegeben. Ein verzweigter Riss soll wachsen oder erlöschen können (06). |
| [`OceanicAge`][gp-OceanicAge] · Alter des Meeresbodens | [Beispiel][wp-alter] | **Vorhanden** · Die Probe kennt das lokale Alter, soweit die Entstehung bekannt ist. |
| [`Flowline`][gp-Flowline] · Bahn ab dem Rücken | [Typ][wp-bahn] | **Offen** · Zusammengehörige Punkte auf beiden Seiten eines wandernden Rückens verfolgen (08). |
| [`MotionPath`][gp-MotionPath] · Bewegungsbahn | [Typ][wp-hot] | **Teilweise** · Im Labor gibt es Spuren einzelner Materialpunkte. Eine frei wählbare Bahn fehlt. |
| [`ClosedPlateBoundary`][gp-ClosedPlateBoundary] · Starrer Plattenumriss | [Typ][wp-ruecken] | **Teilweise** · In 01 dreht sich ein starres Polygon. Im Globus wandern die Plattengrenzen relativ zum Material. |
| [`TopologicalClosedPlateBoundary`][gp-TopologicalClosedPlateBoundary] · Aus Grenzstücken gebildeter Plattenumriss | [Beispiel][wp-ruecken] | **Teilweise** · Die Nachbarschaften im Globus sind weitgehend vorgegeben. Wechselnde Nachbarn bleiben offen (18). |
| [`TopologicalNetwork`][gp-TopologicalNetwork] · Verformbares Netz | – | **Offen** · Die gekoppelten Reihen aus 04 mit einem frei verformbaren Netz vergleichen (05). |
| [`CrustalThickness`][gp-CrustalThickness] · Krustendicke | – | **Teilweise** · Versuch 04 liefert relative Dicken im Schnitt. Eine weltweite Dickenkarte fehlt. |
| [`StrainMarker`][gp-StrainMarker] · Messpunkt für Verformung | – | **Teilweise** · In 04 vergleichen wir die Breite ganzer Abschnitte. In 05 brauchen wir lokale Messpunkte. |

Die [GPlates-Begriffe](reference/gplates-begriffe.md) erklären, welche Geometrien und Eigenschaften wir auseinanderhalten. Die Zuordnung vergleicht Inhalte. Im Projekt gibt es bisher keinen GPlates-Import oder -Export.

**Für Versuch 05** · Das Netz beschreibt, wie die Kruste sich verformt. Messpunkte zeigen, wo sie sich staucht oder seitlich ausweicht. Eine einzelne Störung braucht einen nachweisbaren Versatz.

## Versuche und Arbeitsaufgaben

**Vorschlag für Versuch 05** · Wie weicht die Kruste an den Ecken eines Hindernisses seitlich aus? Das hilft uns, die gerade Kerbe neben dem Mikrokontinent M1 zu untersuchen.

[Labor](#einzelversuche-im-labor) · [M1 und Noria](#zurück-zu-m1-und-noria) · [Anzeige](#anzeigen-im-globus-verbessern) · [Weltgeschichte](#eine-welt-über-längere-zeit-simulieren) · [Weitere Ideen](#weitere-ideen-aus-worldbuilding-pasta)

Ein Haken gilt für den genannten Versuch. Der [Globus](../README.md#was-im-globus-funktioniert) hat eine eigene Rechnung. Ab 05 sind die Nummern Vorschläge für die gemeinsame Planung. Zu jedem neuen Versuch halten wir die [Quelle](quellen.md), eine Gegenprobe und ein messbares Ergebnis fest.

## Einzelversuche im Labor

- [x] **[01 · Drehung](../labor/README.md#01-drehung)** – Bei starrer Bewegung auf der Kugel bleiben Fläche und Abstände erhalten.
- [x] **[02 · Plattengrenze](../labor/README.md#02-plattengrenze)** – Eine gekrümmte Grenze kann sich an einer Stelle öffnen und anderswo gleichzeitig schließen. Die seitliche Bewegung ist getrennt messbar.
- [x] **[03 · Verformung](../labor/README.md#03-verformung)** – Nachbarbereiche reagieren auf ein Hindernis. Beim Entlasten zeigt sich, welche Verformung bleibt.
- [x] **[04 · Gebirge](../labor/README.md#04-gebirge)** – Die 300-km-Abschnitte zeigen die örtliche Stauchung beider Platten. Im Schnitt sind Unterschiebung und Krustenwurzel sichtbar. Der [Rastertest](../labor/README.md#rastertest) zeigt, wie beim Zeichnen ein falscher Keil entstehen kann.

### Nächste Versuche

- [ ] **05 · Seitliches Ausweichen** – Zwei einfache Platten an einem schmalen Vorsprung frontal und schräg kollidieren lassen. Die Gitterpunkte können sich frei auf der Kugel bewegen.
  - Bei gleichem Vorschub die Materialwege vor und neben dem Vorsprung mit [Versuch 04](../labor/README.md#wie-weit-die-stauchung-ins-innere-reicht) vergleichen. Wie viel Kruste weicht seitlich aus, wie viel staut sich auf?
  - Bei gemeinsamer Drehung bleiben Abstände und Dicken gleich. Beim Zusammenstoß dürfen Zellen weder umklappen noch überlappen. Ohne Abtrag bleibt die Materialmenge erhalten.
- [ ] **06 · Ein Riftarm bleibt stecken** – Den Antrieb an einer Verzweigung ändern. Ein Riss öffnet ein Becken, der andere bleibt als Spur im Kontinent erhalten. [Worldbuilding Pasta, Bilder 001–014](research/worldbuilding-pasta.md#beispiele-und-bildgruppen)
- [ ] **07 · Graben vor einer Bucht** – Je eine Probe am Kap, in der Bucht und vor dem Graben verfolgen. Wo entsteht Boden, wo wandert er mit und wo taucht er ab, wenn sich die Bewegung ändert? [Nordbucht](erster-aufbruch.md#was-passiert-an-norias-nordbucht)
- [ ] **08 · Rücken trifft auf Graben** – Einen jungen Streifen von der Bildung bis zum Abtauchen verfolgen. Ermitteln, wann die Neubildung am betroffenen Rückenabschnitt endet. Restfläche und abgetauchte Fläche müssen zusammen die Ausgangsfläche ergeben. [Ocean i](research/worldbuilding-pasta.md#was-vom-ozeanboden-übrig-bleibt)

## Zurück zu M1 und Noria

Der Referenzglobus simuliert bereits [Grabenkontakt und Kollision](kollision.md) sowie [Anwachsen, Naht und möglichen Grabensprung](akkretion.md). Die beiden Auffälligkeiten aus der Karte bleiben offen.

- [ ] **09 · Gerade Kerbe an den Enden von M1** – Beide Ecken mit 03 und 05 vergleichen. Wie viel Versatz entsteht durch die Bewegung, wie viel durch die getrennt berechneten Streifen? Die Flächen müssen lückenlos anschließen.
- [ ] **10 · Schmaler Gebirgsrest auf Noria** – Dieselbe Stelle mit feinerem und verschobenem Raster prüfen. Eine alte Spur muss sich auf früher gestauchtes Material zurückführen lassen. Den Zeichenfehler getrennt messen. [Gebirgsregel](kollision.md#wann-berge-wachsen)
- [ ] **11 · Beide Kontinentalränder verformen** – Die örtliche Stauchung auf die unregelmäßigen Umrisse übertragen. Materialbilanz und Vergleichslauf ohne M1 prüfen.
- [ ] **12 · Teile von M1 lösen sich ab** – Herkunft und Verbleib jedes Teilstücks verfolgen. Heute kann M1 nur als Ganzes anwachsen.
- [ ] **13 · Ein neuer Graben breitet sich aus** – Lokale Aktivierung, Ausbreitung und Stillstand vergleichen. Nur aktive Abschnitte dürfen Ozeanboden verbrauchen. [Heutige Schwelle](akkretion.md#wann-der-neue-graben-aktiv-wird)

## Anzeigen im Globus verbessern

Diese Punkte lassen sich unabhängig vom nächsten Versuch bearbeiten. [Beispiele mit Zeiten und Einstellungen](../README.md#was-beim-ablesen-täuschen-kann)

- [ ] **14 · Ereigniszeit** – Auch bei gerundeter Zeit zeigen, ob die Akkretion schon stattgefunden hat.
- [ ] **15 · Gebirgsfläche** – Den Wechsel vorhandenen Gebirges von M1 zu Noria im Diagramm markieren. Die Gesamtfläche bleibt beim Wechsel gleich.
- [ ] **16 · Kontaktlänge** – Nord-Süd-Ausdehnung und Länge entlang des gewundenen Randes getrennt benennen und messen.
- [ ] **17 · Ausbleibender Grabensprung** – Zeigen, welche Bedingung im Lauf noch fehlt und welche Einstellungen beim Ansichtswechsel erhalten blieben.

## Eine Welt über längere Zeit simulieren

Diese Aufgaben gehören zum [Fahrplan für den Globus](../README.md#weiterer-plan). Jede neue Regel zuerst an einer einfachen Grenze prüfen.

- [ ] **18 · Bewegliche Plattengrenzen** – Unabhängige Drehachsen und wechselnde Nachbarn zulassen. Auch nach einem Wechsel gehört jede Fläche genau einer Platte.
- [ ] **19 · Rückwirkung der Kollision** – Die Bewegung bei Teilkontakt und Vollkontakt vergleichen. Die heutige feste Bremsung von ganz Noria dient als Gegenprobe.
- [ ] **20 · Ozeane schließen** – Einen im Lauf neu entstandenen Ozean wieder schließen. Alter und Herkunft seines Bodens bleiben bis zum Abtauchen abfragbar.
- [ ] **21 · Neue Rifte und Fragmente** – Prüfen, ob ein zweiter Bruch aus einem zuvor abgetrennten Kontinent ein Fragment wie M1 herauslösen kann.
- [ ] **22 · Mehrere Aufbrüche und Kollisionen** – Kratone, alte Gebirgsspuren und Nähte über Plattenwechsel hinweg verfolgen. Dieselben Eingriffe müssen beim erneuten Abspielen dieselbe Geschichte ergeben.

## Weitere Ideen aus Worldbuilding Pasta

Für diese Beispiele aus dem [Leseführer](research/worldbuilding-pasta.md#beispiele-und-bildgruppen) ist die Reihenfolge offen.

- [ ] **23 · Zurückweichender Graben** – Untersuchen, wann sich hinter einem Vulkanbogen ein Becken öffnet (Bilder 025–029).
- [ ] **24 · Inselbogen trifft auf einen Kontinent** – Anwachsen, Verlagerung des Grabens und Wechsel der abtauchenden Seite getrennt untersuchen (Bilder 030–042).
- [ ] **25 · Neue Platte am Tripelpunkt** – Prüfen, wie sich die drei angrenzenden Grenzen verändern und ob die Flächenbilanz aufgeht (Bilder 043–045).

[Höhen, Meeresspiegel und Küsten](reference/landmasse-kruste-und-plattengebiet.md) bleiben eine spätere Kartenaufgabe. Die Krustenwurzel in Versuch 04 liefert dafür noch keine Höhenkarte.

[gp-MidOceanRidge]: https://www.gplates.org/docs/gpgim/#gpml:MidOceanRidge
[gp-Transform]: https://www.gplates.org/docs/gpgim/#gpml:Transform
[gp-FractureZone]: https://www.gplates.org/docs/gpgim/#gpml:FractureZone
[gp-SubductionZone]: https://www.gplates.org/docs/gpgim/#gpml:SubductionZone
[gp-Fault]: https://www.gplates.org/docs/gpgim/#gpml:Fault
[gp-Suture]: https://www.gplates.org/docs/gpgim/#gpml:Suture
[gp-TerraneBoundary]: https://www.gplates.org/docs/gpgim/#gpml:TerraneBoundary
[gp-InferredPaleoBoundary]: https://www.gplates.org/docs/gpgim/#gpml:InferredPaleoBoundary
[gp-AseismicRidge]: https://www.gplates.org/docs/gpgim/#gpml:AseismicRidge
[gp-Craton]: https://www.gplates.org/docs/gpgim/#gpml:Craton
[gp-ContinentalFragment]: https://www.gplates.org/docs/gpgim/#gpml:ContinentalFragment
[gp-PassiveContinentalBoundary]: https://www.gplates.org/docs/gpgim/#gpml:PassiveContinentalBoundary
[gp-ExtendedContinentalCrust]: https://www.gplates.org/docs/gpgim/#gpml:ExtendedContinentalCrust
[gp-TransitionalCrust]: https://www.gplates.org/docs/gpgim/#gpml:TransitionalCrust
[gp-Basin]: https://www.gplates.org/docs/gpgim/#gpml:Basin
[gp-Isochron]: https://www.gplates.org/docs/gpgim/#gpml:Isochron
[gp-OrogenicBelt]: https://www.gplates.org/docs/gpgim/#gpml:OrogenicBelt
[gp-BasicRockUnit]: https://www.gplates.org/docs/gpgim/#gpml:BasicRockUnit
[gp-GeologicalLineation]: https://www.gplates.org/docs/gpgim/#gpml:GeologicalLineation
[gp-IslandArc]: https://www.gplates.org/docs/gpgim/#gpml:IslandArc
[gp-HotSpot]: https://www.gplates.org/docs/gpgim/#gpml:HotSpot
[gp-HotSpotTrail]: https://www.gplates.org/docs/gpgim/#gpml:HotSpotTrail
[gp-Seamount]: https://www.gplates.org/docs/gpgim/#gpml:Seamount
[gp-Volcano]: https://www.gplates.org/docs/gpgim/#gpml:Volcano
[gp-LargeIgneousProvince]: https://www.gplates.org/docs/gpgim/#gpml:LargeIgneousProvince
[gp-Pluton]: https://www.gplates.org/docs/gpgim/#gpml:Pluton
[gp-Coastline]: https://www.gplates.org/docs/gpgim/#gpml:Coastline
[gp-Bathymetry]: https://www.gplates.org/docs/gpgim/#gpml:Bathymetry
[gp-Topography]: https://www.gplates.org/docs/gpgim/#gpml:Topography
[gp-SedimentThickness]: https://www.gplates.org/docs/gpgim/#gpml:SedimentThickness
[gp-HeatFlow]: https://www.gplates.org/docs/gpgim/#gpml:HeatFlow
[gp-Gravimetry]: https://www.gplates.org/docs/gpgim/#gpml:Gravimetry
[gp-Magnetics]: https://www.gplates.org/docs/gpgim/#gpml:Magnetics
[gp-MagneticAnomalyIdentification]: https://www.gplates.org/docs/gpgim/#gpml:MagneticAnomalyIdentification
[gp-NavdatSampleMafic]: https://www.gplates.org/docs/gpgim/#gpml:NavdatSampleMafic
[gp-NavdatSampleIntermediate]: https://www.gplates.org/docs/gpgim/#gpml:NavdatSampleIntermediate
[gp-NavdatSampleFelsicLow]: https://www.gplates.org/docs/gpgim/#gpml:NavdatSampleFelsicLow
[gp-NavdatSampleFelsicHigh]: https://www.gplates.org/docs/gpgim/#gpml:NavdatSampleFelsicHigh
[gp-PoliticalBoundary]: https://www.gplates.org/docs/gpgim/#gpml:PoliticalBoundary
[gp-OldPlatesGridMark]: https://www.gplates.org/docs/gpgim/#gpml:OldPlatesGridMark
[gp-UnclassifiedFeature]: https://github.com/GPlates/GPlates/blob/GPlates-2.5/src/qt-resources/gpgim/gpgim.xml#L242-L244
[gp-ContinentalCrust]: https://www.gplates.org/docs/gpgim/#gpml:ContinentalCrust
[gp-OceanicCrust]: https://www.gplates.org/docs/gpgim/#gpml:OceanicCrust
[gp-ContinentalRift]: https://www.gplates.org/docs/gpgim/#gpml:ContinentalRift
[gp-OceanicAge]: https://www.gplates.org/docs/gpgim/#gpml:OceanicAge
[gp-Flowline]: https://www.gplates.org/docs/gpgim/#gpml:Flowline
[gp-MotionPath]: https://www.gplates.org/docs/gpgim/#gpml:MotionPath
[gp-ClosedPlateBoundary]: https://www.gplates.org/docs/gpgim/#gpml:ClosedPlateBoundary
[gp-TopologicalClosedPlateBoundary]: https://www.gplates.org/docs/gpgim/#gpml:TopologicalClosedPlateBoundary
[gp-TopologicalNetwork]: https://www.gplates.org/docs/gpgim/#gpml:TopologicalNetwork
[gp-CrustalThickness]: https://www.gplates.org/docs/gpgim/#gpml:CrustalThickness
[gp-StrainMarker]: https://www.gplates.org/docs/gpgim/#gpml:StrainMarker
[wp-aktuell]: https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#earthtoday
[wp-aufbruch]: https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#extroversion
[wp-rollback]: https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#slabrollback
[wp-m1]: https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#subductionjumping
[wp-beispiel]: https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#theobsessivelydetailedapproach
[wp-kollision]: https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#collidingcontinents
[wp-kraton]: https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html
[wp-gebirge]: https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#addingorogenies
[wp-ruecken]: https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#addingmidoceanridgesandplatetopologies
[wp-insel]: https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#addingsubductionzonesandislandarcs
[wp-lip]: https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#addinglips
[wp-hot]: https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#addinghotspots
[wp-alter]: https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#addingoceancrust
[wp-rift]: https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#makingarift
[wp-bahn]: https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#makingflowlines
