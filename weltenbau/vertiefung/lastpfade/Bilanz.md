# Vom tiefen Fortsatz zum Schnitt in der Matrix

[Übersicht](README.md) · Technischer Vergleich vom 01.01.2027. Grundlage sind [TECH-04](../../../TECTONIC_DRIVERS.md), [TECH-06](../../../SIMULATION_LOOP.md), die [Einlaufprobe](../synthese/Antrieb.md#subduktion) und die [Quellenbefunde](Quellen.md). Alle Rechnungen nach der Archivlesung sind bedingte Prüfungen. Es wurde keine Bewegung simuliert.

## Was der Start tatsächlich enthält

Auf main bei `25d6c9f0e0b9195b05c777ab537d755d42d385af` im Projektstamm nach der [Anleitung](../../../README.md) ohne Fenster ausgeführt.

```sh
d=$(mktemp -d)
cargo run --locked -p tectonic-host -- --headless 64 --save "$d/64.vts" > "$d/save"
cargo run --locked -p tectonic-host -- --headless --load "$d/64.vts" > "$d/load"
diff "$d/save" "$d/load"
```

Die Ausgaben stimmen überein. Modell model-c-vector-v9, sieben Regionen, Jahr und Revision 0. Ort q₀ und Marke m₀ melden Fläche 1000, Material 20002, Platte 0, kontinental, Boden 240 m. Die Seedangabe bleibt Metadatum. Die folgenden Einzelheiten stammen aus dem JSON nach der Kopfzeile des gespeicherten Archivs, nicht aus weiteren Host-Abfragen.

1. `identity` 589888, Zweig 0. `zones` und `slabs` enthalten jeweils drei Einträge. Inherited(0) verweist auf Slab 0 und dieselbe lokale Unterplatte wie dieser. Erster Abschnitt vorwärts auf Kante 87, Bogenanteil [0,6147953015319357 bis 1]. Links oben 20005 auf lokaler Oberseite von Platte 0, rechts unten 20006. Die Front läuft über 88 und einen Teil von 77 weiter. Nur der markierte Abschnitt zählt.
2. `surface` enthält auf 87 die Endpunkte 133 und 134 ohne Zwischenpunkt. Mit ihren Einheitsrichtungen u, v und Radius 6 000 000 m ergibt sich für den ersten Teilbogen `L = 6 000 000 m × acos(u·v) × (1 − 0,6147953015319357) ≈ 961 877 m`. Die Rundung auf Meter dient der Anzeige. L ist weder Kontaktfläche noch Länge des tiefen Fortsatzes.
3. `surface.faces[].loops` zeigt den möglichen Weg 1030 → 1020 über 87, dann etwa über die gemeinsame Kante 8 nach 1000. Die inneren Ringe von 1000 grenzen an die Kerne 1003/20003 und 1004/20004. Ziel ist ein gedachter Schnitt durch 20002 zwischen diesen Kernen. Alle drei Marken dort liegen auf Platte 0 bei 240 m. Nachbarschaft belegt weder tragfähige Bindung über 8 noch den Verlauf einer Kraftlinie durch eine Marke.
4. `materials` meldet für beide Ozeananteile 20005 und 20006 unbekannte globale Zugehörigkeit. Auch am fernen −X bleibt nach [TECH-04](../../../TECTONIC_DRIVERS.md#fixed-starting-observation) Ozeanmaterial ohne Front erhalten. [E-011](../../../DECISIONS.md#e-011) erlaubt weder eine feste Fernseite noch die Gleichsetzung oder Trennung der lokalen Unterplatten. Fernbewegung, davon abhängiger Schlupf und Reaktionen bleiben offen.
5. In 20002 sind Vorverformung und Festigkeit unbekannt, gespeicherte Spannung ist als Skalar 0 Pa angenommen. `thermal` und `properties` liefern relative Größen. H ist nach TECH-04 ein Mittel von zwölf Sinuswerten in [−1,1], W hier bei angenommener felsischer Zusammensetzung und diffusem Schaden entlang +Y in [0,3 bis 0,8]. Beide sind dimensionslos. Es fehlen eine Temperatur in K und eine belastbare Festigkeit in Pa. Leere Ereignislisten belegen keine spannungsfreie Vorgeschichte.

## Welche Größen an jeder Station fehlen

Alle Größen gelten zunächst nur für diesen Zustand. Planetenfest mit +X am Ursprung der Längen, +Y ostwärts und +Z nordwärts. Lokal zeigt r radial hinaus, n von unten nach oben **in der Tangentialebene** (auf 87 gerundet [0,891259, −0,384977, 0,239690]), s = r × n. Im geraden Prüfstreifen ist +n landeinwärts. Auf der Kugel jede Kraft zuerst in gemeinsame kartesische Achsen bringen. Die lokale Richtung am Schnitt eigens festlegen. Spannung positiv bei Zug. „Offen“ bedeutet durch Archiv und Quellen ohne endliche belegte Grenzen, auch ohne gesichertes Vorzeichen bei gerichteten Größen.

| Station und Herkunft | Größe, Richtung und Geltung | Fehlende Eingabe oder Grenze |
|---|---|---|
| Verbundener tiefer Anteil, Ansatz TECH-04 | Für einheitlichen Dichteüberschuss Δρ > 0 in kg/m³, g > 0 in m/s² und zugeordnetes Volumen V > 0 in m³ lokal −Δρ g V entlang r in N, geteilt durch L in N/m | Alle drei Werte offen. Bei Variation über das verbundene Volumen integrieren, gemeinsame Anteile einmal zählen. LPF-01 belegt keinen horizontalen Anteil |
| Unterseite 20006, tiefer Zug P | Über den tragenden Querschnitt übertragene Kraft in N, Komponenten n,s,r offen. Nur bei Verbindung zulässig | Einfallen, Querschnitt, Biegung, Widerstand am Mantel, übrige Ränder und Abstützung fehlen. Entweder tiefen Körper mit Gewicht bilanzieren oder P am Freischnitt ansetzen |
| Kontakt mit 20005 | Traktion t auf die Oberseite in Pa, −t auf die Unterseite am selben Ort. T = ∫ t dA in N, mittlere Linienlast T/L in N/m, alle Komponenten offen | Wahre Fläche in m², Normale der geneigten Fläche, Druck, Relativbewegung und Kopplung fehlen. Freies Gleiten schließt Schub auf dieser Fläche aus, lässt Normaldruck zu |
| Basis und Flanken, mögliche Wege nach LPF-01/02 | Basale Traktion b in Pa auf den betrachteten Körper, Gegenkraft auf den Partner. Integrierte Basislast B und seitliche Kräfte S in N, radialer Halt positiv nach außen, übrige Komponenten vorzeichenoffen | Verteilung, Strömung, Kontaktbreite und Hebelarme offen. Flacher Plattenkontakt darf nicht zugleich als dieselbe basale Strömungslast erscheinen |
| Übergang 8 und Matrix | Schnittkraft C in N auf das randseitige Stück, gegenüber −C. Mittlere Axialspannung Cₙ/A in Pa für bekannte Schnittfläche A > 0 in m² | Bindung, Mächtigkeit, Breite, Umwege um Kerne sowie Reaktion R hinter dem Schnitt in N offen. Oberfläche eines Materials ersetzt A nicht |
| Vorgeschichte und Gesamtbilanz | Anfangstensor in Pa im Materialrahmen, vor Addition von Inkrementen drehen. Kräfte in N und Momente in N m um den Mittelpunkt, positiv nach rechter Hand | Tensor einschließlich Scherung offen. 0 Pa nur Kontrollannahme. Lastorte, Stützung und globale Restfehler offen |

Die 9–27 kg/m³ aus LPF-04 gelten für das dortige Schichtmodell. Weder dessen Dicke noch der Dichtekontrast sind für den tiefen Fortsatz in Seed 64 belegt. Für dessen Gewicht folgt daraus keine endliche Schranke.

## Zwei Freischnitte und die Gegenkraft

Eigene quasistatische Probe nach TECH-04. Für die Unterplatte ohne tiefen Körper gilt `P − T + Bᵤ + Rᵤ = 0` als Vektorgleichung. Rᵤ fasst die übrigen äußeren Kräfte einschließlich der Schnittreaktionen zusammen. Biegemomente separat bilanzieren. Ohne Bᵤ und Rᵤ bestimmt selbst bekanntes P den Kontakt nicht.

Für das randseitige Stück der Oberplatte gilt axial `Tₙ + Bₙ + Sₙ + R_vor + Cₙ = 0`. R_vor enthält weitere Kräfte bis zum Schnitt. Auf dem Rest gilt `−Cₙ + R_hinter = 0`, wobei R_hinter alle dortigen äußeren Beiträge umfasst. Alle Einträge in N. Ohne weitere Lasten im geraden Streifen und mit F > 0 ergeben sich exakt folgende Vorzeichen.

| Tₙ | Reaktion vor dem Schnitt | Cₙ | Reaktion dahinter | Mittelspannung |
|---:|---:|---:|---:|---:|
| −F | 0 | +F | +F | +F/A Zug |
| +F | 0 | −F | −F | −F/A Druck |
| −F | +F | 0 | 0 | 0 |
| +F | −F | 0 | 0 | 0 |

Jede Zeile schließt beide Teilbilanzen. Gleicher Randzug in Zeilen 1 und 3, unterschiedliches Ergebnis. Mittelwert null lässt Biegung und gegenläufige lokale Spannungen zu. Bei kollinearen Kräften verschwindet auch das Moment. Verschiebt man eine Gegenkraft quer um d Meter, bleibt trotz Kraftsumme null ein Kräftepaar vom Betrag F d in N m.

Für das Gesamtsystem alle inneren Paare einschließlich T und C streichen. Für jeden ausgeschlossenen Körper dessen Wirkung an der Grenze behalten. Prüfe `Σ F_ext = 0` und `Σ (x × F_ext) + Σ M_ext = 0` mit Ortsvektor x vom Zentrum in m und separat angreifenden Momenten. Verteilte Lasten mit ihren Ortsvektoren integrieren. Eine Linienersatzlast muss auch das Moment erhalten, gegebenenfalls durch ein zusätzliches Moment. T/L zusätzlich zu t oder der tiefe Zug nochmals auf der Oberseite verletzt die Zählung. Andere Fronten, Rücken, Fernrand, beide Flanken, Basis und radiale Stützung sind ungeklärt. Keine der vier ebenen Zeilen schließt deshalb die Weltbilanz.

## Gleiche Kontrollen für beide Lastmodelle

Wie in TECH-04 dieselben Kerne, Marken, Ufer, Spitzen, W, Boden und ausgeglichene Referenz mit angenommener Anfangsspannung null. Keine aufgeprägte Bewegung, zusätzliche Last oder Rückkopplung des Reliefs. H wirkt ausschließlich auf Widerstand. Aus bedeutet verschwindende Anomalie. Die rechte Spalte verändert jeweils nur die Verbindung zum tiefen Teil von Slab 0 am selben Prüftermin.

| Zweig | Verbunden | Verbindung getrennt |
|---|---|---|
| 0 · beide aus | P deaktiviert, keine Dehnung, Stauchung, Scherung oder Rissbildung | P bleibt deaktiviert, gleiche Ruhe |
| A · nur Subduktion | P zulässig, T und C offen | direkter Anteil P exakt 0, T und C neu prüfen |
| B · nur H | P deaktiviert, Widerstand kann variieren, gleiche Ruhe wie 0 | P bleibt deaktiviert, gleiche Ruhe |
| C · beide | bei gleicher Kopplung Lastansatz wie A, H wie B, Antwort offen | direkter Anteil P exakt 0, H bleibt, Rest wie bei getrennter A neu bilanzieren |

Dies ist ein gedachter Eingriff nach LPF-03. Tiefes Inventar, möglicher Stumpf, übrige Fronten, H und W des jeweiligen Zweigs sowie gespeicherte Spannung bleiben zunächst erhalten. Ein vorher bekannter direkter Zug verschwindet genau auf diesem Weg. Strömung und Normaldruck brauchen eigene Nachweise. Bei vorheriger Spannung bleibt Entlastung möglich. Blockierung, fehlender Nachschub oder erfolglose Abfrage beweisen keinen Abriss.

[E-013](../../../DECISIONS.md#e-013) gestattet die beobachtete Lageunsicherheit nur am Start. Der [spätere statische K-Nachweis](../../../validation/BUG-02.md) korrigiert den älteren Fehlerstand von TECH-04. Hier nicht erneut ausgeführt. Vor Bewegung bei geänderter Geometrie Identität, Ufer, Spitzen, Normalen und Verbindung auch bei zyklischer Umordnung, Umkehr und nach Laden prüfen. Links und rechts dürfen tauschen, physische Seiten nicht. Die K-Vergleichsgrenze von 2 × 10⁻¹² rad für Spitzen und Normalen ersetzt keine fehlende Inzidenz. Bei Ausfall bleibt der Pfad ungeklärt.

**Kinematische Gegenprobe für beide Modelle.** Im gleichen geraden Rahmen in mm/Jahr entlang +n ergeben Unterplatte 40, Graben 10 und Randmarke 10 stets 40 − 10 = 30 Einlauf. Innere Marke 10, 15 oder 5 ergibt gegenüber der Randmarke 0, +5 oder −5 mm/Jahr. Ein gemeinsamer Geschwindigkeitszuschlag fällt aus beiden Differenzen. Bei viermal 40 verschwinden beide. Dies sind vorgegebene Geschwindigkeiten aus Antrieb, keine Kräfte oder berechneten Antworten.

## Was die Alternativen trennt

Eigener Vorschlag für denselben Streifen, gleiche Reaktionen außerhalb der Prüfzone und dieselbe vorzeichenbehaftete Gesamtkraft Q in N. Beide Varianten erfordern Gegenkräfte am Partner und eine eigene Momentenprüfung. Beide müssen alle obigen Vorzeichen, Abschaltungen und Einlaufproben zulassen.

| Bedingte Schließung | Schnitt 1 direkt hinter dem Rand, Schnitt 2 hinter der Kontaktzone, jeweils vor der Fernreaktion | Zusätzlicher Nachweis |
|---|---|---|
| Konzentrierte Randübertragung, übrige Basis im Test unbelastet | C₁ = −Q, C₂ = −Q | Kontaktresultierende und Wirkungslinie, Ausschluss ergänzender Basislast |
| Verteilte Übertragung ausschließlich zwischen den Schnitten, gleicher Gesamtbetrag und gleiche Richtung | C₁ = 0, C₂ = −Q | Fläche, lokale Traktionen und deren erstes Moment, Ausschluss zusätzlicher Randlast |

Bei kollinearer Wirkung und sonst unbelastetem Zwischenstück gilt C₂ − C₁ = −Bₙ. Für bekanntes Q ≠ 0 genügt eine aufgelöste Messung von C₁. Ohne Q braucht man beide Schnitte und eine Schranke für alle weiteren Beiträge dazwischen. Ein verschwindender Unterschied schließt gegenläufige Basallasten nicht aus. Eine Gegenkraft vor Schnitt 2 ist in beiden Modellen gesondert einzusetzen. Im abgetrennten Zweig darf Q nur aus erneut belegten Beiträgen stammen. Keine Variante gewinnt durch den gemeinsamen Einlauf oder den letzten Schnitt allein.

**Unsicherheit.** Für die Summe aller äußeren axialen Terme vor dem Schnitt mit Grenzen [aᵢ,bᵢ] in N liegt Cₙ konservativ in [−Σbᵢ, −Σaᵢ]. Bei Randkraft −F und unbekannter Zusatzsumme in [−U,+U] folgt [F−U,F+U]. Nur U < F sichert Zug, U = F lässt null zu, U > F auch Druck. Bei umgekehrtem Randzeichen gilt [−F−U,−F+U]. Für zwei Messungen mit absoluten Fehlergrenzen e₁ und e₂ muss der Betrag der Differenz die Summe beider Fehler und der Schranke sonstiger Zwischenlasten übersteigen, um einen zusätzlichen Nettoanteil nachzuweisen. Das identifiziert noch keine Ursache.

**Stopp für IMP-11.** Schon T, B und die Gegenkräfte besitzen hier keine endlichen Fehlergrenzen. Auch Kraft- und Momentenrest samt Unsicherheit sind unbestimmt. Für TECH-06 D fehlen begründete Mindestkontraste, Grenzen in N und N m und Fehler aus Eingaben, Modell, Geometrie, Zeit, Übertragung und Rechnung. Keine Übernahme der Genauigkeit synthetischer Beispiele. Nach jeder Änderung von Kontakt oder Zustand neu bewerten, zeitliche Gültigkeit über Jahr 0 hinaus unbelegt.

Die kleinste Modellentscheidung wäre, ob im ersten kontrollierten Vergleich ein ausschließlich am Rand angreifender Ersatz mit erhaltener Kraft und erhaltenem Moment zulässig ist oder die räumliche Basallast aufgelöst werden muss. Für einen Schnitt innerhalb der Zone empfehle ich die räumliche Prüfung. Auch eine Zustimmung liefert keine Kalibrierung. Bis Kontakt, tragender Weg, äußere Reaktionen, Anfangszustand und beide Gesamtbilanzen mit Grenzen belegt sind, bleibt die Welt bei Revision 0. Keine Lastvorgabe an RES-04.
