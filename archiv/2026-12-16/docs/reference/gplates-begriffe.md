# GPlates als Begriffs- und Darstellungsreferenz

[GPlates](https://www.gplates.org/) dient zur Darstellung und Bearbeitung von Plattenrekonstruktionen. Das [GPlates-Handbuch](https://www.gplates.org/docs/) ist die Referenz für das Programm und seine Datenbegriffe. Die Beispiele hier ordnen Begriffe für vectorTectonic fachlich ein; sie definieren weder ein internes Schema noch eine Import-/Export-Schnittstelle.

| Begriff | Fachliche Bedeutung |
|---|---|
| Mittelozeanischer Rücken und Subduktionszone | Ein Rücken ist eine ozeanische Spreizungsachse. Eine Subduktionszone ist ein räumlicher Prozess; ein Tiefseegraben markiert seine Spur an der Oberfläche. |
| Transformgrenze und Fracture Zone | Eine Transformgrenze ist eine aktive Plattengrenze. Eine Fracture Zone kann ihre inaktive, mit der Kruste wandernde Fortsetzung sein. |
| Kraton, Kontinentalfragment und Terran | Kontinentale Strukturen oder Herkunftskörper. Ihre Umrisse sind nicht automatisch Plattengrenzen. |
| Küstenlinie und passiver Kontinentalrand | Die Küste folgt dem Meeresspiegel; am passiven Kontinentalrand geht kontinentale in ozeanische Kruste über, ohne dort eine aktive Plattengrenze zu bilden. |
| Isochrone | Linie gleichen Entstehungsalters. Für Ozeanboden unbekannter Herkunft kann keine Altersisochrone abgeleitet werden. |
| Sutur und Orogengürtel | Erhaltene Grenze ehemals getrennter geologischer Einheiten beziehungsweise Zone von Gebirgsbildung. Beides kann nach Ende der aktiven Konvergenz sichtbar bleiben. |
| Hotspot und Hotspotspur | Die vulkanische Quelle und die auf der bewegten Platte zurückbleibende Spur sind verschiedene Dinge. |
| Bathymetrie, Schwerefeld, Wärmefluss, Magnetik | Mess- und Kartenebenen; keine tektonischen Ereignisse. |

Für die Begriffe im Blog siehe [Landmasse, Kruste und Plattengebiet](landmasse-kruste-und-plattengebiet.md); für Geometrien und Größenordnungen siehe die [Fachnotizen zu tektonischen Strukturen](../research/tektonische-kernfeatures.md).

## Was die Kürzel bedeuten

Die [Liste der Kartenobjekte](../features.md#kartenobjekte) ordnet die Typen nach ihrem Einsatz. Die [JSON-Tabelle](gplates-typen.json) ordnet jedem der 56 Kürzel genau einen bereinigten Typnamen ohne das Präfix `gpml:` zu. Das ergibt 41 verschiedene Namen. So liefern `RI` und `XR` beide `MidOceanRidge`. Für die Aktivität braucht man zusätzlich das ursprüngliche Kürzel und den Datenkontext.

**Herkunft** · Alle 56 Paare des Ausschnitts stimmen mit [GPlates 2.5, OgrUtils.cc](https://github.com/GPlates/GPlates/blob/GPlates-2.5/src/file-io/OgrUtils.cc#L114-L188) überein. Das ist eine Übersetzung für den Datenaustausch. Der [OGR-Leser](https://github.com/GPlates/GPlates/blob/GPlates-2.5/src/file-io/OgrReader.cc#L1094-L1123) unterscheidet den vollständigen Typ in `GPGIM_TYPE` vom Kurzcode. Beim [Export](https://github.com/GPlates/GPlates/blob/GPlates-2.5/src/file-io/OgrUtils.cc#L452-L507) heißen die beiden Felder `GPGIM_TYPE` und `TYPE`. Weitere Typen stehen im [GPlates Geological Information Model](https://www.gplates.org/docs/gpgim/). Für die Prüfung diente die [XML-Datei aus GPlates 2.5, Version 1.6.0339](https://github.com/GPlates/GPlates/blob/GPlates-2.5/src/qt-resources/gpgim/gpgim.xml#L1-L10).

### Zwei Schreibweisen im Ausschnitt

| Kürzel | Original in der OGR-Tabelle | In der JSON-Tabelle | Beleg |
|---|---|---|---|
| `CM` | `PassiveConinentalBoundary` | `PassiveContinentalBoundary` | [Gleicher Typ wie CB und CO](https://github.com/GPlates/GPlates/blob/GPlates-2.5/src/file-io/PlatesLineFormatReader.cc#L890-L898) |
| `NF` | `gpmlFault` | `Fault` | [Typ gpml:Fault](https://www.gplates.org/docs/gpgim/#gpml:Fault) |

### Was beim Zusammenfassen verloren geht

Der [PLATES-Leser](https://github.com/GPlates/GPlates/blob/GPlates-2.5/src/file-io/PlatesLineFormatReader.cc#L1543-L1610) kann zusätzliche Eigenschaften setzen. Die einfache OGR-Zuordnung enthält allein den Namen. Deshalb bei einer späteren Übernahme den Originalcode mitführen und bei fehlender Angabe keinen Aktivitätszustand erfinden.

| Typ | Bedeutung im PLATES-Leser |
|---|---|
| [MidOceanRidge](https://github.com/GPlates/GPlates/blob/GPlates-2.5/src/file-io/PlatesLineFormatReader.cc#L1207-L1223) | `RI` aktiv, `XR` erloschen |
| [SubductionZone](https://github.com/GPlates/GPlates/blob/GPlates-2.5/src/file-io/PlatesLineFormatReader.cc#L1326-L1342) | `TR` aktiv, `XT` inaktiv |
| [IslandArc](https://github.com/GPlates/GPlates/blob/GPlates-2.5/src/file-io/PlatesLineFormatReader.cc#L1072-L1088) | `IA` aktiv, `IR` und `RA` inaktiv |
| [Fault](https://github.com/GPlates/GPlates/blob/GPlates-2.5/src/file-io/PlatesLineFormatReader.cc#L730-L824) | `FT` allgemein, `NF` Abschiebung, `RF` Aufschiebung, `SS` Blattverschiebung, `TH` Überschiebung |
| [BasicRockUnit](https://github.com/GPlates/GPlates/blob/GPlates-2.5/src/file-io/PlatesLineFormatReader.cc#L1227-L1245) | `OP` trägt die Unterkategorie `Ophiolite`. Im Informationsmodell gibt es zusätzlich einen [eigenen Typ Ophiolite](https://www.gplates.org/docs/gpgim/#gpml:Ophiolite). |

**Widerspruch bei NF und RF** · Das [Datenhandbuch, Tabelle 1](https://www.earthbyte.org/Resources/GPlates_tutorials/GPlates_Data_Manual/GPlates_Data_Manual.html) und die [Definition von dipSlip](https://github.com/GPlates/GPlates/blob/GPlates-2.5/src/qt-resources/gpgim/gpgim.xml#L418-L427) ordnen der Abschiebung Dehnung und der Aufschiebung Verkürzung zu. Im [PLATES-Leser von 2.5](https://github.com/GPlates/GPlates/blob/GPlates-2.5/src/file-io/PlatesLineFormatReader.cc#L742-L800) stehen die Werte umgekehrt. Auch `TH` ruft dort die Funktion für `RF` auf. Die JSON-Tabelle übernimmt nur den sicheren Grundtyp `Fault`.

- `IS` wird [seit der Änderung von 2012](https://github.com/GPlates/GPlates/blob/GPlates-2.5/src/file-io/PlatesLineFormatReader.cc#L1565-L1575) wie `IC` und `IM` als Isochrone gelesen.
- Für `OB` und `OR` lässt sich aus dieser Tabelle kein Aktivitätsunterschied ableiten. [Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#addingorogenies) unterscheidet aktive und frühere Gebirgsgürtel über getrennte Sammlungen.
- `UN` ist ein [Sonderfall von GPlates](https://github.com/GPlates/GPlates/blob/GPlates-2.5/src/qt-resources/gpgim/gpgim.xml#L242-L244). `UnclassifiedFeature` wird außerhalb der regulären XML-Klassen behandelt.

### Anwendung auf unsere Karte

Ein kurzzeitiger Stopp im [Globus](../../globus/src/illustration.js) kann die Bewegung am Rücken oder Graben unterbrechen. Ob eine Grenze dauerhaft erlischt, ist eine eigene Entscheidung der Simulation. Nach der [Akkretion von M1](../akkretion.md) gibt es außerdem eine Sutur und gegebenenfalls einen neuen Graben. Diese Objekte haben unterschiedliche Entstehungszeiten und Aufgaben.

[Worldbuilding Pasta über Hotspots](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#addinghotspots) verwendet `HotSpot` für die Quelle und `MotionPath` für die Bahn. [Der Abschnitt zu Plattenumrissen](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#addingmidoceanridgesandplatetopologies) nennt `ClosedPlateBoundary`. Das Informationsmodell unterscheidet zwischen einem [starren Polygon](https://www.gplates.org/docs/gpgim/#gpml:ClosedPlateBoundary) und einem [aus beweglichen Grenzstücken gebildeten Umriss](https://www.gplates.org/docs/gpgim/#gpml:TopologicalClosedPlateBoundary). Für Aufgabe 18 ist der zweite Fall entscheidend.
