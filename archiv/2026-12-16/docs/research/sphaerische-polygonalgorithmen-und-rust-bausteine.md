# Technische Quellen zur sphärischen Geometrie

Diese Notizen erhalten die technischen Befunde aus der bisherigen Recherche. Sie treffen keine Wahl für eine Bibliothek, Programmiersprache oder Topologie.

- **Kanten auf der Kugel:** Google S2 repräsentiert Kanten als kürzere Großkreisbögen. Eine Rotationsbahn um einen Eulerpol ist im Allgemeinen ein Kleinkreis, kein Großkreis. Rotierte Momentaufnahmen und eine zwischen ihnen überstrichene Fläche sind deshalb unterschiedliche geometrische Aufgaben. ([S2 Basic Types](https://s2geometry.io/devguide/basic_types.html), [Morgan 1968](https://doi.org/10.1029/JB073i006p01959))
- **Robuste Operationen:** Nahezu kollineare, sich berührende oder überlappende Kanten verlangen konsistente Orientierungs- und Schnittentscheidungen. Die S2-Prädikate kombinieren schnelle Fehlerabschätzungen mit exakteren Rückfällen; S2Builder dokumentiert sphärisches Snap-Rounding und gemeinsam verarbeitete Layer. ([S2-Prädikate](https://github.com/google/s2geometry/blob/4b624b27714e462cceca71a1670816c7f0059fa9/src/s2/s2predicates.h), [S2Builder](https://github.com/google/s2geometry/blob/4b624b27714e462cceca71a1670816c7f0059fa9/src/s2/s2builder.h))
- **Gemeinsame Grenzen:** Unabhängig gerundete Randstücke garantieren keine gemeinsame Kante. Eine Flächensumme reicht nicht: Lücken und Überlappungen können einander ausgleichen. Halb offene Randsemantik ist eine Möglichkeit, bei gemeinsamen Rändern eindeutige Punktzuordnung zu definieren. ([S2 Degenerate Geometry](https://s2geometry.io/devguide/degenerate_geometry.html))
- **Algorithmusgrenzen:** S2 stellt boolesche Polygonoperationen auf der Kugel bereit; CGAL dokumentiert exakte sphärische Arrangements und Nef-Polygone. Die booleschen Operationen von `geo` und GEOS sind planar. GeographicLib kann geodätische Flächen messen, ist aber keine Overlay-Engine. H3 diskretisiert die Oberfläche; Zellüberdeckung ersetzt kein exaktes Vektorgebiet. Die früher gesichteten Bibliotheksversionen wurden nicht als Simulationskern ausgewählt.

## Technische Quellen aus der bisherigen Recherche

Die Versionslinks sind historische Fundstellen, keine Aussage zum heutigen Bibliotheksstand.

- [Google S2: `s2predicates.h`](https://github.com/google/s2geometry/blob/4b624b27714e462cceca71a1670816c7f0059fa9/src/s2/s2predicates.h) — Primärquellcode zu Fehlergrenzen, Exact-Fallback und symbolischer Perturbation.
- [Google S2: `s2boolean_operation.h`](https://github.com/google/s2geometry/blob/4b624b27714e462cceca71a1670816c7f0059fa9/src/s2/s2boolean_operation.h) — Primärquellcode zu Operationen, Eingabeanforderungen, Randmodellen, Präzision und Degenerierungen.
- [Google S2: `s2builder.h`](https://github.com/google/s2geometry/blob/4b624b27714e462cceca71a1670816c7f0059fa9/src/s2/s2builder.h) — Primärquellcode zu sphärischem Snap-Rounding, Topologiegarantien, gemeinsamen Layern und Mesh-Gegenkanten.
- [S2 Degenerate Geometry](https://s2geometry.io/devguide/degenerate_geometry.html) — offizielle Semantik für Degenerierungen und lücken-/überlappungsfreie semi-offene Kachelung.
- [S2 Basic Types](http://s2geometry.io/devguide/basic_types.html) — offizielle Repräsentation und Einschränkungen sphärischer Kanten/Polygone.
- [`s2rst` Release-Commit](https://github.com/torgebo/s2rst/tree/9d3df96d358b6beb0f879601a15e9daa19f25d7d) und [Rustdoc 0.4.0](https://docs.rs/s2rst/0.4.0/s2rst/s2/index.html) — Primärquellen zu Umfang, Implementierung und explizitem Beta-Status.
- [`rust-s2` 0.1.0 am untersuchten Commit](https://github.com/yjh0502/rust-s2/tree/76486fba58355158046a3bdbf00408400826813f) — Primärquelle zum ausdrücklich unvollständigen Polygonstatus.
- [CGAL Nef_S2](https://doc.cgal.org/latest/Nef_S2/index.html), [Arrangement Traits](https://doc.cgal.org/latest/Arrangement_on_surface_2/classCGAL_1_1Arr__geodesic__arc__on__sphere__traits__2.html), [Paketlizenz](https://doc.cgal.org/latest/Nef_S2/group__PkgNefS2Ref.html) — offizielle Fähigkeiten, Arithmetik und Lizenz.
- [`geo` 0.33.1 Boolean-Ops](https://docs.rs/geo/0.33.1/geo/algorithm/bool_ops/index.html) und [`geos` 11.1.1](https://docs.rs/geos/11.1.1/geos/) — offizielle Abgrenzung der planaren Algorithmen.
- [`geographiclib-rs` 0.2.7](https://docs.rs/geographiclib-rs/0.2.7/geographiclib_rs/) und [GeographicLib PolygonArea](https://geographiclib.sourceforge.io/C++/doc/classGeographicLib_1_1PolygonAreaT.html) — offizieller Funktionsumfang, kein behauptetes Overlay.
- [`h3o::geom` 0.10.0](https://docs.rs/h3o/0.10.0/h3o/geom/index.html), [`subsphere` 0.7.1](https://docs.rs/subsphere/0.7.1/subsphere/) — offizielle diskrete/Tessellationsfähigkeiten und deren Scope.
- [`cxx` 1.0.197](https://docs.rs/cxx/1.0.197/cxx/) — offizielle Rust/C++-Interop-Eigenschaften.
