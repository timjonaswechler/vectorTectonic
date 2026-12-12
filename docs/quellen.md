# Quellen und Fachwissen

Diese Quellen bilden die Grundlage für den [Projektentwurf](projektentwurf.md). Die Notizen erklären Prozesse, Messwerte und Begriffe. Sie sind keine Vorgabe für konkrete Schwellen, Ereignisregeln, Simulationszeiten oder die Softwarearchitektur.

Die [Ausarbeitung zum ersten Aufbruch](erster-aufbruch.md) zeigt an jedem Modellschritt, welcher Befund aus welcher Quelle stammt und was wir im Versuch vorgeben. Die [Ausarbeitung zur Subduktion](subduktion.md) führt die Regeln für abtauchende Polygone und einzelne Materialpunkte zusammen.

| Quelle | Wofür sie nützt |
|---|---|
| [Worldbuilding Pasta – An Apple Pie From Scratch, Part Va](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html) | Hauptvorlage für geologische Abläufe und ihre Darstellung. Der [Leseführer](research/worldbuilding-pasta.md) ordnet die Beispiele ein und erklärt die Nummerierung der 107 Abbildungen. |
| [Worldbuilding Pasta – Part V Supplement, Using GPlates](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html) | Ergänzung zur Hauptvorlage. Die Abschnitte „Making Flowlines“, „Adding Ocean Crust“ und „Adding Subduction Zones and Island Arcs“ zeigen, wie der Rücken wandert, wie neue Ozeanpolygone an den älteren Boden anschließen und wie Gräben vor Buchten verlaufen können. [Umsetzung an Norias Nordbucht](erster-aufbruch.md#was-passiert-an-norias-nordbucht). „Adding Orogenies“ beschreibt die [Zuordnung aktiver und ehemaliger Gebirge](research/worldbuilding-pasta.md#gebirge-an-aktiven-gräben). |
| [Garzione et al. 2017, Tectonic Evolution of the Central Andean Plateau](https://pubs.usgs.gov/publication/70198471) | Die zeitlich und räumlich unterschiedliche Entwicklung des zentralen Andenplateaus verdeutlicht die Grenzen einer einfachen [Wachstumsregel](erster-aufbruch.md#wie-entstehen-gebirge-ohne-vorgezeichnete-flächen). |
| [Fachliteratur: Platten- und Superkontinentzyklus](research/platten-und-superkontinentzyklus.md) | Euler-Kinematik, Kontinentaufbruch, Erzeugung und Verbrauch von Ozeankruste sowie Grenzen der Vorhersagbarkeit. |
| [Fachliteratur: Tektonische Strukturen](research/tektonische-kernfeatures.md) | Rücken, Gräben, Vulkanbögen, Transformgrenzen, Fracture Zones, Suturen und Gebirgsgürtel. Enthält Literatur und Referenzdatensätze. |
| [GPlates](https://www.gplates.org/) | Referenz für Rekonstruktion und Darstellung. Die [Begriffseinordnung](reference/gplates-begriffe.md) trennt geologische Objekte, Kartenansichten und Messdaten; [Landmasse, Kruste und Plattengebiet](reference/landmasse-kruste-und-plattengebiet.md) erklärt die Konturen aus dem Blog. |
| [Schmid et al. 2023](https://se.copernicus.org/articles/14/389/2023/) | Ergänzung zur bisherigen Riftliteratur. Experimente zur Wechselwirkung und Verbindung wachsender Riftsegmente. |
| [pyGPlates, Primer](https://gplates.github.io/GPlates/pygplates/stable/pygplates_primer.html) | Vertiefung zur bestehenden GPlates-Referenz. Rotationen, lokale Geschwindigkeiten, gemeinsame Grenzstücke und zeitliche Zuordnung von Objekten. |
| [pyGPlates Primer 1.0, Abschnitt „Deactivating points“](https://gplates.github.io/GPlates/pygplates/1.0/pygplates_primer.html) | Ein Materialpunkt auf abtauchender Ozeankruste kann bei einer Vorwärtsrekonstruktion seine Gültigkeit an der Oberfläche verlieren. Das Schneiden der Polygone im Prototyp ist eine eigene Umsetzung. |
| [Technische Quellen: Sphärische Geometrie](research/sphaerische-polygonalgorithmen-und-rust-bausteine.md) | Referenzen für geodätische Kanten, robuste Polygonoperationen und gemeinsame Grenzen. Keine Festlegung auf S2, Rust oder andere Bibliotheken. |
| [Perche et al. – Vector-based Terrain Modelling](https://hal.science/hal-05104719v1) | Vektorbasierte Geländebearbeitung. Relevant für eine mögliche spätere Geländestufe, nicht als Quelle für Tektonikregeln. |

Artikel, Abbildungen und PDF sind bei den jeweiligen Originalquellen verlinkt. Für den Globus sind keine Downloads dieser Materialien nötig. Der Ordner `sources/` bleibt für lokale Recherchekopien reserviert und wird von Git ignoriert.
