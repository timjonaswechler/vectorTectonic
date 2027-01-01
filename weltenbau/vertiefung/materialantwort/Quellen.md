# Was die Quellen tragen

Stand 01.01.2027. Die Links führen zu den geprüften Originalstellen. Gelesen wurden jeweils die genannten Textauszüge einschließlich der dort angegebenen Gleichungen, keine vollständigen Arbeiten. Keine Bildauswertung und kein Nachlauf der Modelle. Die Übertragung auf den Streifen steht getrennt im [Vergleich](Vergleich.md).

## Geologische Befunde und Modellversuche

| Befund | Quelle und Prüftiefe | Eingriff oder Beobachtung und Grenze |
|---|---|---|
| MAW-01 | [Rey & Coltice 2008, S. 636](https://www.earthbyte.org/Resources/Pdf/ReyColtice-Geology08.pdf#page=2), Absätze vor Results zu Kriechen und dünner Schicht sowie Results zu Abb. 2A, aus TS-041 | Im Modell mit trockenen quarzreichen Gesteinen und Olivin stellen die Autoren für verschiedene thermische Zustände die Randkraft auf die gewünschte Anfangsrate ein. Bei 5 × 10⁻¹⁵ s⁻¹ steigt das Plateau zunächst, später wächst vor allem die Breite. Die feste Kraft je Randlänge wirkt auf wechselnde Dicke. Weder gleiche Spannung zwischen den Versuchen noch eine allgemeine Hebungsdauer folgt daraus. |
| MAW-02 | [Landuyt & Bercovici 2009, PDF-S. 2–3](https://earth.yale.edu/sites/default/files/2024-08/Bercovici%20doc%2016.pdf#page=2), Gl. 1–2 und Erläuterung bis zur Variation von Schadensanteil und Heilrate, aus TS-078 | Im Konvektionsmodell erhöht ein Anteil der Verformungsarbeit die inverse Korngröße. Kornwachstum wirkt entgegen. Mehr Feinheit senkt bei ihrem positiven Exponenten die Viskosität. Schon der wirksame Kriechmechanismus begrenzt diese Aussage. Eine Kartensignatur liefert weder Korngröße noch Heilrate. |
| MAW-03 | [Saunders et al. 2007, Abstract, PDF-S. 1](https://rcn.montana.edu/Publications/Pdf/2007/Saunders%20et%20al_regional%20uplift_mantle%20plumes.pdf#page=1), nur Zusammenfassung der Übersicht aus TS-027 | Die Autoren vergleichen fünf magmatische Provinzen. Sedimente, Geländeformen oder Erosionsspuren begrenzen die Hebung unterschiedlich gut. Sie unterscheiden in drei Fällen vorübergehende thermische und bleibende magmatische Beiträge. Für den Dekkan bleibt der relative Beginn der Dehnung vor der Küste unsicher. Daraus lässt sich keine eindeutige Dehnung aus der Höhe ablesen. |

## Dokumentierte Rechenmodelle

| Befund | Quelle und Prüftiefe | Aussage und Grenze |
|---|---|---|
| MAW-04 | [Bleyer, Elasto-plastic analysis of a 2D von Mises material](https://comet-fenics.readthedocs.io/en/latest/demo/2D_plasticity/vonMises_plasticity.py.html), Introduction und Problem position bis zur Fließbedingung, TECH-05 M4 | Im Zylinderbeispiel erhöht die akkumulierte plastische Dehnung die Fließgrenze linear. Auch die Komponente senkrecht zur Ebene zählt. Das Beispiel kalibriert weder Gestein noch die freien Seiten des Streifens. |
| MAW-05 | [ASPECT, ViscoPlastic](https://aspect-documentation.readthedocs.io/en/latest/doxygen/classaspect_1_1MaterialModel_1_1ViscoPlastic.html), Detailed Description, Gleichungen von Viscous deformation bis zur plastischen Begrenzung, TECH-05 M5 | Die Dokumentation unterscheidet Diffusionskriechen und Versetzungskriechen nach Spannungs- und Korngrößenexponent. Druck und absolute Temperatur gehen in die Viskosität ein. Eine zusätzliche druckabhängige Fließgrenze kann die Spannung beschränken. Die Gleichungen liefern keine Parameter für das Startmaterial. |

Der Abruf von [Allen & Allen 2005, S. 47](https://pages.uoregon.edu/rdorsey/BasinAnalysis/BasinPapers/Allen_%26_Allen_2005.pdf#page=58) (TECH-05 M7) und [Rolf & Tackley 2011, Abs. 9–21](https://jupiter.ethz.ch/~pjt/papers/Rolf2011GRL_PlateTectCont.pdf#page=1) lieferte keinen lesbaren Text. Beide bleiben ohne eigenen Befund. Die Höhenrechnung unten im [technischen Vergleich](Vergleich.md) prüft ausschließlich die vorgegebene Massenbilanz.
