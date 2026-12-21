# vectorTectonic · Projektziel, Fragen und Erkenntnisse

[Projektziel](#projektziel) · [Erfolgskriterien](#woran-wir-den-generator-messen) · [Features und Abhängigkeiten](#abhängigkeiten-der-38-features) · [Versuche und offene Regeln](#mindestumfang-und-offene-regeln) · [Quellen und lokale Kopien](README.md#quellen)

## Projektziel

**vectorTectonic soll glaubwürdige, unterschiedliche Spielwelten erzeugen, deren Geografie sich aus ihrer tektonischen Geschichte erklären lässt.** Als Ausgangspunkt soll ein Seed oder eine selbst entworfene Welt dienen. Am Ende soll ein Spiel die entstandenen Vektorflächen, Grenzen und regionalen Merkmale für einen gewählten Zeitpunkt übernehmen können. Auf einer drehbaren 3D-Kugel wollen wir nachvollziehen, wie sie entstanden sind.

### Warum wir das bauen

Bei rauschbasierten Weltgeneratoren stören uns wiederkehrende Muster und die viele Handarbeit, bis eine Welt glaubwürdig wirkt. Auch ein gleichmäßig dichtes Netz auf der Kugel stellt uns vor eine Wahl. Ein grobes Netz verschluckt regionale Besonderheiten. Speichern wir ein feines Netz vollständig, belegen selbst große, gleichförmige Gebiete viele Datenpunkte.

Der Anstoß war ein Video, in dem ein Worldbuilder die Geschichte seiner Welt mit GPlates entwarf, die tektonischen Veränderungen anhand von Worldbuilding Pasta von Hand durchspielte und die Vektorkarte in Illustrator verfeinerte. Wir wollen die Entscheidungen hinter diesen Arbeitsschritten in überprüfbare Regeln übersetzen.

### Wie die Welt an Detail gewinnt

- **Die Karte** beschreibt [Platten und Krustenarten](#b1) als getrennte Ebenen von Vektorflächen. Wir wollen große, ruhige Bereiche grob beschreiben. Wo sich ein Rand stark krümmt oder benachbarte Materialstücke zunehmend unterschiedlich verformen, soll die Rechnung örtlich feiner werden. Das kann auch im Hinterland geschehen.
- **Die Regeln** entwickeln wir aus einzelnen Szenarien von Worldbuilding Pasta. Für jedes Szenario halten wir fest, was der Autor von Hand entscheidet, welche Größen wir messen, welche mathematische Regel wir vorschlagen und welche Gegenprobe sie widerlegen könnte. GPlates liefert Begriffe und geometrische Verfahren. Fachquellen helfen uns, die geologische Plausibilität zu prüfen. Beim [Kombinieren der Regeln](#wie-prüfen-wir-zusammengesetzte-vorgänge) bleiben die Einzelprüfungen gültig.
- **Die Geschichte** entsteht über viele Schritte. Der Seed bestimmt die Ausgangsbedingungen. Wo sich später ein Becken öffnet, ein Gebirge wächst oder eine vulkanische Region entsteht, soll von Bewegung, Material und bisherigen Ereignissen abhängen. Für jedes neue Merkmal wollen wir den Auslöser bis zu den betroffenen Krustenstücken zurückverfolgen.

**Erste Prüfung des regionalen Detailgrads** · In [E2.2](docs/konzept/kraftuebertragung.md) teilen wir Dreiecke dort, wo sich die berechnete Dehnung zwischen Nachbarn deutlich ändert. Eine gleichmäßig gestauchte Fläche bleibt grob. In [E2.7](docs/konzept/dreiecksnetz.md) erzeugen wir das Netz aus der Vektorkontur und örtlichen Zielabständen neu. Im [Kugelprüfstand](docs/konzept/kugelkollision.md) kann dieses Netz die Materialzellen kreuzen. Über die Schnittflächen bleibt die Stauchung jeder Zelle auch beim Netzwechsel erhalten.

**Datenlayer** · Im [Kontaktversuch](docs/konzept/datenlayer.md) haben Materialpunkte, Randdruck und Krustendicke eigene Geometrien. Eine feinere Auswertung des Drucks entlang der Fuge lässt die Materialflächen unverändert. Wir speichern die Ausgangsprobe unabhängig vom Rechennetz. Welche bleibenden Veränderungen wir nach einem Zeitschritt auf der Kugel festhalten müssen, ist noch offen.

**Beispiel für eine Entscheidung im Hinterland** · Neben einem bestehenden Ozean dehnt sich ein Plateau an zwei Stellen. Welche Zone bleibt aktiv? Bleibt es bei einem gedehnten Becken oder entsteht ein zweiter Ozean? Wir prüfen an beiden Stellen dieselben [Regeln für Dehnung, Aufbruch und neue Kruste](#wo-ein-kontinent-aufbricht). Die Zahl der Ozeane ist ein Ergebnis. Zusätzliche Stützpunkte allein erzeugen noch keinen Ozean.

### Woran wir den Generator messen

**Erster vorgeschlagener Nachweis für eine Spielwelt** · Wir lassen zwei vorab gewählte Seeds je zweimal bis zum selben Modellalter laufen, ohne die Karte von Hand nachzuzeichnen. Ein Spiel kann beide Welten laden. Jeder Seed wiederholt seine eigene Geschichte. Zwischen den Welten unterscheidet sich mindestens eine großräumige Verbindung, etwa die Trennung zweier Landmassen durch ein neues Meeresbecken. Für eine solche Veränderung können wir die auslösenden Ereignisse zeigen. Für Aussagen über Vielfalt und Realismus brauchen wir anschließend eine größere Stichprobe.

| Ziel | Wie wir es prüfen wollen |
|---|---|
| Wiederholbare Welt | Gleicher Seed, gleiche Modellversion, Parameter und Eingriffe ergeben dieselben Materialstücke und dieselbe Ereignisfolge. Für Orte, Zeiten und Flächen gelten vorab festgelegte Toleranzen. Auch [Speichern und Fortsetzen](#g5) muss das Ergebnis erhalten. |
| Unterschiedliche Welten | Für eine feste Reihe von Seeds vergleichen wir die Verbindungen zwischen Landmassen, die Verteilung der Beckengrößen und die Abfolge von Aufbrüchen und Kollisionen. Eine bloß gedrehte oder umbenannte Welt zählt als dieselbe. |
| Glaubwürdige Geografie | Für ausgewählte Regionen prüfen wir Ursache und Verlauf anhand der Einzelszenarien und unabhängiger geologischer Beispiele. Wir halten fest, welche Regionen von Hand korrigiert werden müssten und warum. |
| Im Spiel nutzbare Daten | Ein Testprogramm kann für einen gewählten Zeitpunkt die Vektorflächen laden, ihre Nachbarn bestimmen und für eine Position Krustenart und Herkunft abfragen. Wir prüfen auch den Pol und den 180. Längengrad. |

Wir prüfen einzelne Vorgänge an einfachen Formen und kombinieren sie schrittweise. Den Planetenkern und Strömungen im Planeteninneren lassen wir außen vor. Welche Kräfte wir zusammenfassen und welche Prozesse wir abbilden, ist offen. Für die Auswahl fragen wir bei jedem Vorschlag, was auf der Karte oder im weiteren Verlauf fehlen würde, wenn wir ihn weglassen.

**[Mindestumfang und offene Regeln](#mindestumfang-und-offene-regeln)** · Welche Grundmechanismen brauchen wir, damit sich die Welt aus ihrer Geschichte entwickelt?

## Abhängigkeiten der 38 Features

**Zum Einstieg** · Mit [A2](#a2) drehen wir eine markierte Fläche auf der Kugel. Mit [B1](#b1) unterscheiden wir die Ränder von Platten und Krustenarten. Zusammen reichen beide für [A3](#a3). Dort prüfen wir, ob sich entlang derselben Grenze gleichzeitig Abschnitte öffnen, schließen und seitlich verschieben können.

**So liest sich die Übersicht** · Die Kürzel führen zu den Fragen. Dort nennt **Braucht direkt** die unmittelbaren Voraussetzungen. Ein Strich in dieser Spalte bedeutet, dass wir unabhängig anfangen können. Diese Versuche bilden Stufe 1. Jeder weitere Versuch liegt eine Stufe über seiner höchsten Voraussetzung. Wir können also einem einzelnen Zweig folgen, ohne die ganze Stufe abzuarbeiten.

| Stufe | Tektonik | Beobachten und prüfen | Mögliche Erweiterungen |
|---|---|---|---|
| 1 | [A1](#a1) Antrieb · [A2](#a2) Drehung · [B1](#b1) Platte und Kruste | — | [H4](#h4) Datenbedarf |
| 2 | [A3](#a3) Randbewegung · [B2](#b2) Festigkeit · [B5](#b5) Materialbilanz | [G3](#g3) Ereignisse · [G4](#g4) Vektorflächen | [H2](#h2) Hotspots |
| 3 | [B3](#b3) Kraftübertragung · [B4](#b4) Elastizität und Bruch · [C3](#c3) Wandernder Rücken · [E1](#e1) Erstkontakt | [G1](#g1) Bewegung anzeigen · [G5](#g5) Verläufe vergleichen | [H3](#h3) Relief und Küste |
| 4 | [C1](#c1) Riftbeginn · [C4](#c4) Seitlicher Versatz · [C5](#c5) Bodenalter · [D1](#d1) Subduktionsbeginn · [E2](#e2) Beide Ränder · [F5](#f5) Mikroplatten | [G2](#g2) Anhalten und entlasten | — |
| 5 | [A4](#a4) Rückwirkung · [C2](#c2) Aufbruch · [D2](#d2) Teilkontakt · [D3](#d3) Grabenwanderung · [D4](#d4) Rücken am Graben · [D5](#d5) Verlagerung und Umkehr · [E3](#e3) Schräger Kontakt · [E4](#e4) Gebirgswachstum · [F3](#f3) Tripelpunkt | — | [H1](#h1) Vulkanbögen |
| 6 | [E5](#e5) Gebirgsspur · [F1](#f1) Kontinentalfragmente · [F4](#f4) Ozeanzyklen | — | — |
| 7 | [F2](#f2) Nähte | — | — |

Die Reihenfolge gilt für unsere Versuche. Ein bestehender Ozeanrücken kann zum Beispiel als Ausgangslage für [C3](#c3) dienen. Soll er aus dem Aufbruch eines Kontinents hervorgehen, kommt [C2](#c2) dazu. Bei [A4](#a4) vergleichen wir zwei Fälle. Im ersten geben wir die Bewegung vor. Im zweiten kann der Widerstand am Kontakt die Drehung der Platte ändern.

**Themen** · [A Bewegung](#a-plattenbewegung) · [B Kruste](#b-kruste-und-verformung) · [C Rift](#c-rift-und-ozeanboden) · [D Subduktion](#d-subduktion) · [E Kollision](#e-kollision-und-gebirge) · [F Plattenwechsel](#f-plattenwechsel-und-geschichte) · [G Karte](#g-karte-und-bedienung) · [H Erweiterungen](#h-weitere-kandidaten) · [GPlates-Register](#gplates-register)

## Wie prüfen wir zusammengesetzte Vorgänge?

**Für jede Kombination gelten die Prüfungen aller Voraussetzungen weiter.** Wir prüfen zuerst die einzelnen Vorgänge. Dann kombinieren wir sie und nehmen einen Einfluss nach dem anderen wieder heraus.

Ob sich zwei Ränder berühren, beantwortet [E1](#e1). Für die Verformung beider Seiten in [E2](#e2) brauchen wir zusätzlich die Kraftübertragung [B3](#b3) und die Reaktion des Materials [B4](#b4). Damit gelten auch die Prüfungen für Festigkeit [B2](#b2) und Materialbilanz [B5](#b5). Wenn neben der Kollision noch Ozeanboden abtaucht, prüfen wir beides gemeinsam im [Teilkontakt](#teilkontakt-am-graben).

| Gemeinsame Prüfung | Was weiterhin gelten muss |
|---|---|
| Einfacheren Fall wiederherstellen | Ohne den neuen Einfluss stimmen Bewegung, Ereignisse und Materialbilanz bei sonst gleichen Bedingungen mit dem Einzelversuch überein. |
| Anordnung auf der Kugel drehen | Bei gemeinsamer starrer Drehung bleiben Abstände, Flächen und die Anteile der Relativbewegung quer und längs zur Grenze erhalten. |
| Bezeichnung wechseln | Ändern wir allein den Namen oder die Kennung eines Körpers, bleiben Bewegung, Kontakt und Materialbilanz gleich. |
| Material verfolgen | Jedes Stück Kruste zählt genau einmal. Wir erfassen auch Material in der Tiefe sowie Zu- und Abflüsse. Ein Plattenwechsel allein lässt Menge und Herkunft unverändert. |
| Nachbarpunkte vergleichen | In zusammenhängendem Material muss der Unterschied in der Verschiebung gegen null gehen, wenn wir die Anfangspunkte immer enger setzen. Ein bleibender Sprung braucht eine Erklärung, etwa einen Bruch mit Versatz. |
| Rechnung und Darstellung getrennt prüfen | Wir verfeinern Netz und Zeitschritt einzeln. Ort und Zeitpunkt des Kontakts müssen sich stabilisieren. Zeichnen wir dieselben Daten feiner, muss das Ergebnis der Kontaktprüfung gleich bleiben. |

**Wenn sich eine Grundregel ändert**, wiederholen wir auch die Versuche, die direkt oder indirekt davon abhängen. Ändern wir das Bruchverhalten in [B4](#b4), betrifft das zum Beispiel die Subduktion [D1](#d1), die Verformung beider Ränder [E2](#e2) und damit auch den Teilkontakt [D2](#d2).

**Was halten wir fest?** Vor dem Versuch legen wir Ausgangslage, veränderte Eingabe, Erwartung und zulässige Abweichung fest. Danach dokumentieren wir Beobachtung und offene Fragen. Bei einem Ereignis halten wir Ort, Zeitpunkt, Auslöser und beteiligte Materialpunkte fest. Eine eingehaltene Materialbilanz, ein reproduzierter Einzelfall und eine Übereinstimmung mit geologischen Messungen sind drei getrennte Befunde. Die Regeln gelten schon bei der ersten Rechnung. Die Funktionen unter [G](#g-karte-und-bedienung) machen sie später sichtbar.

**[Quellen und lokale Kopien](README.md#quellen)** · Die Fachquellen stehen direkt bei den jeweiligen Fragen. Wir unterscheiden Messungen, Laborexperimente und numerische Modelle. Die Abhängigkeiten und Versuchsideen sind unsere Vorschläge.

## Mindestumfang und offene Regeln

**Vorgeschlagene Grundprüfungen** · Aus der Geometrie können wir für einfache Formen die Bewegung und den ersten Kontakt vorhersagen. Mit zwei elastischen Proben wollen wir anschließend prüfen, wie sich Druck überträgt und wie das Material zurückfedert. Was bei einer Kollision dauerhaft zurückbleibt, ist offen.

| Was wir zeigen wollen | Was hinzukommt | Wann der Versuch bestanden ist |
|---|---|---|
| 1. [Bewegung an einem gekrümmten Rand](#kann-sich-dieselbe-grenze-gleichzeitig-öffnen-und-schließen) | [A2](#a2), [B1](#b1), [A3](#a3) | Bei einer einzigen Drehung sehen wir an verschiedenen Stellen Öffnung, Annäherung und Gleiten. |
| 2. [Erste Berührung](#wann-könnte-die-rechnung-eine-kollision-übersehen) | [E1](#e1) | Die Rechnung findet Ort und Zeit des ersten Kontakts, selbst wenn die Stücke an beiden Enden eines Rechenschritts getrennt sind. |
| 3. [Örtliche Verformung beider Seiten](#wie-viel-gibt-jede-seite-nach) | [B2](#b2), [B5](#b5), [B3](#b3), [B4](#b4), [E2](#e2) | Ein Vorsprung belastet den anderen Rand. Wir können an beiden Seiten nachweisen, wo sich das Material verformt und was nach der Entlastung zurückfedert. |

Bis zur ersten **elastischen Kollision** nutzen wir damit Teile von neun tektonischen Features. Wir geben die Bewegung fern vom Kontakt vor. Wie stark der Kontakt die ganze Platte bremst, wo sie bricht und wo dauerhaft Berge wachsen, gehört zu den [offenen Regeln](#welche-regeln-fehlen-für-den-weiteren-verlauf).

**Auf der Kugel** · Wir wählen einen Grenzpunkt und sehen die Geschwindigkeiten beider Platten und der Grenze sowie die Bewegung quer und längs zum Rand ([G1](#g1)). Wir verfolgen eine Marke und können den ersten Kontakt aufrufen ([G3](#g3)). Vorgaben, berechnete Werte und unabhängige Prüfwerte bleiben unterscheidbar ([H4](#h4)). Wir wiederholen die Proben am Pol und am 180. Längengrad ([G4](#g4)). Der volle Funktionsumfang von G und H kann warten.

### Kann sich dieselbe Grenze gleichzeitig öffnen und schließen?

Die [Bewegungsregeln](docs/konzept/bewegungsregeln.md) leiten die Werte für den gesamten Rand her. In der [lokalen Rechenprobe](docs/konzept/randbewegung.html) lassen sich Messort, Drehung und Wanderung der Grenzlinie getrennt verändern.

**Beispiel für die Randbewegung** · Auf einer Kugel mit 6 371 km Radius markieren wir Platte A als kreisförmige Kappe. Ihr Mittelpunkt liegt auf dem Äquator bei 0° Länge, ihr Winkelradius beträgt 60°. Platte B bedeckt den Rest der Kugel. Ein Kontinentalrand liegt ganz innerhalb von A. Beide Seiten dieses inneren Randes bewegen sich gemeinsam.

Im ersten Augenblick halten wir A und die Grenzlinie fest. Wir drehen B um die Nord-Süd-Achse nach Osten, am Äquator mit 20 mm/Jahr. Wir messen **B gegenüber A**. Quer zur Grenze zählen wir von A nach B positiv. Bei uns bedeutet ein positiver Wert Öffnung. Zum Vergleich mit der Annäherung in [pyGPlates](https://gplates.github.io/GPlates/pygplates/stable/generated/pygplates.PlateBoundaryStatistic.html#pygplates.PlateBoundaryStatistic.convergence_velocity_orthogonal) kehren wir das Vorzeichen um.

- **Ostrand** · Bei 60° Ost bewegt sich B mit 20 mm/Jahr von A weg.
- **Westrand** · Bei 60° West bewegt sich B mit 20 mm/Jahr auf A zu.
- **Nord- und Südrand** · Bei 60° Nord und Süd gleitet B mit 10 mm/Jahr nach Osten. Das Tempo halbiert sich wegen des kleineren Breitenkreises. Quer zum Rand beträgt es null.
- **Zwischen Ost und Nord** · Auf halbem Weg entlang des Kreisbogens öffnet sich die Grenze mit rund 14,14 mm/Jahr. Gleichzeitig gleiten die Seiten mit rund 7,07 mm/Jahr aneinander vorbei.

Drehen wir B andersherum, tauschen Ost und West ihre Rollen. Kehren wir nur die Reihenfolge der Randpunkte um, muss die Aussage an jedem Ort gleich bleiben. Ob dabei Kruste entsteht oder abtaucht, bleibt offen.

**Warum die Flächensumme täuschen kann** · Lassen wir A stehen und drehen den Umriss von B eine Million Jahre starr weiter, klafft am Äquator im Osten eine Lücke von 20 km. Im Westen überdecken sich die Flächen um 20 km. Die Summe beider Flächen ist trotzdem genau die Kugelfläche.

Wir prüfen daher wie im [GPlates-Beispiel zu Lücken und Überdeckungen](https://gplates.github.io/GPlates/pygplates/stable/sample-code/pygplates_detect_topology_gaps_and_overlaps.html) die beiden Nachbarn jedes gemeinsamen Randstücks. Auf einer geschlossenen Plattenkarte muss jeder Ort abseits der Grenzen genau einem Oberflächengebiet zugeordnet sein. Untergeschobene Kruste darf im Schnitt darunterliegen. Ihre Masse bleibt in der Bilanz. Fehlt die Regel für den Übergang, markieren wir den betroffenen Abschnitt als ungeklärt. Automatisches Auffüllen oder Abschneiden würde den Fehler verdecken.

### Wann könnte die Rechnung eine Kollision übersehen?

Die [erste Umsetzung von E1](docs/konzept/erstkontakt.md) prüft den gesamten Zeitschritt. In der [Offline-Ansicht](README.md#e1-erste-berührung-ausprobieren) lässt sich die Suche bei unterschiedlichem Tempo und mit verschieden fein unterteilten Rändern vergleichen.

**Beispiel für den Erstkontakt** · Für diese Geometrieprobe betrachten wir zwei kreisförmige Krustenstücke mit je 5 km Radius am Äquator. Ihre Mittelpunkte liegen 20 km auseinander. Beide bewegen sich mit je 20 mm/Jahr aufeinander zu. Die Lücke von 10 km schließt sich bei 40 km pro Million Jahre nach **250 000 Jahren**.

Dürften die Stücke starr durcheinanderlaufen, hätten sie nach einer Million Jahren wieder 10 km Abstand. Eine Prüfung nur am Anfang und Ende dieses Schritts würde den Kontakt übersehen. Die Rechnung muss nach einem Viertel des Schritts die Berührung auf halber Strecke zwischen den Startpunkten melden. Dort endet diese Probe.

**Gegenproben** · Bei halbem Tempo beider Stücke erwarten wir die Berührung nach 500 000 Jahren. Streifen sich die Ränder nur und entfernen sich danach wieder, muss die Berührung erkennbar sein, ohne dass Stauchung entsteht. Bei zwei gleichzeitigen Kontakten müssen wir beide finden, egal in welcher Reihenfolge wir die Stücke einlesen.

**Genauigkeit der ersten beiden Proben** · Für die frei gewählten Beispiele schlagen wir als zulässige Abweichungen 0,01 mm/Jahr je Geschwindigkeitsanteil, 1 000 Jahre beim Erstkontakt und 50 m bei seinem Ort vor. Bei 40 mm/Jahr entspricht die Zeitabweichung 40 m Annäherung. Diese Grenzen dienen der Rechenprüfung.

### Wie viel gibt jede Seite nach?

**Beispiel für die Verformung** · Jetzt belasten wir einen Vorsprung wie in [E2](#e2) mit einem kleinen Vorschub. Ab der ersten Berührung berechnen wir den Rest des Schritts mit einer Kontaktregel. Wir wählen elastisches Material und einen reibungsfreien Kontakt ohne Haftung.

Getrennte Ränder üben keine Kontaktkraft aufeinander aus. Bei Kontakt können sie Druck übertragen und seitlich gleiten. Beim Trennen dürfen sie einander nicht mitziehen. Ein Durchdringen der Ränder wäre ein Fehler. Die Kontaktkräfte sind gleich groß und entgegengesetzt ([Yastrebov, Gleichung 4.38](https://cmet.yastrebov.fr/Lectures/Yastrebov_NMCM_Wiley_ISTE.pdf#page=143) und [S. 137](https://cmet.yastrebov.fr/Lectures/Yastrebov_NMCM_Wiley_ISTE.pdf#page=151)).

**Einfache Kontrolle** · Zwei elastische Proben liegen hintereinander. B ist in Druckrichtung doppelt so steif wie A. Verkürzen wir die Anordnung um insgesamt 3 m, entfallen bei linearer Federwirkung **2 m auf A und 1 m auf B**. Denn bei gleicher Kraft gibt die weichere Probe doppelt so weit nach. Vertauschen wir die Steifigkeiten, vertauschen sich die Werte. Nach vollständiger Entlastung bleibt keine Verkürzung.

**Stand E2.1** · Die [ebene Materialprobe](docs/konzept/elastizitaet.md) bestätigt diese Aufteilung bei drei Netzauflösungen. Die ersten 100 Jahre nach dem Treffer aus E1 liefern die 3 m Vorschub. Die gesamte gerade Kante der Probe steht unter Druck. [In der Ansicht](README.md#e21-elastische-proben-ausprobieren) lassen sich Halten, Entlasten und Öffnen unterscheiden.

**Stand E2.2** · Eine [Last auf 2 km eines 8 km langen Rands](docs/konzept/kraftuebertragung.md) führt zu unterschiedlich starker Verkürzung an der Laststelle, den Flanken und im Hinterland. An der fernen Flanke hängt bei versetzter Last sogar das Vorzeichen einer kleinen Änderung von der Auflösung ab. Der Druck ist in dieser Probe vorgegeben.

**Stand E2.3** · Beim [beidseitigen Kontakt am Vorsprung](docs/konzept/vorsprung.md) geben wir den Weg der Außenränder vor. Bei gerader Fuge kann die Verschiebung von Punkt zu Punkt variieren, obwohl die Druckspannung überall gleich ist. Am mittigen Vorsprung liegt die Druckspannung nahe der Fuge höher als im Hinterland. Die geschätzte Breite der tragenden Zone hängt noch von der Netzauflösung ab.

**Stand E2.4** · Die [Materialbilanz](docs/konzept/materialbilanz.md) erhält die Herkunft, das Volumen und die Lage der Marken beim Wechsel zwischen vier ebenen Netzen. Wir trennen die Abtastung der Parabel von der echten Flächenänderung. Bei 3 m Vorschub ergeben sich unter der Annahme konstanten Volumens im Mittel 4,056 m zusätzliche Dicke auf A und 2,028 m auf B. Beim Entlasten verschwinden beide Änderungen. Die Dicke wirkt noch nicht auf die Kontaktrechnung zurück.

**Stand E2.5** · Das [vereinfachte Netz](docs/konzept/netzwechsel.md) lässt sich ohne das ursprüngliche Verschiebungsfeld laden. Bei 3 m Vorschub und den gewählten Testgrenzen bleiben auf A 316 und auf B 174 von je 818 Dreiecken. Beide Außenränder und die Materialmarken bleiben erhalten. Die Wege im Inneren und die Dicke einzelner Zellen sind Näherungen.

**Stand E2.6** · Die [Kugelbilanz](docs/konzept/netzwechsel.md) bestätigt am Stück K die Anteile aus der [Materialgeschichte](docs/konzept/materialgeschichte.md). Dieselbe Marke bleibt beim Netzwechsel auch auf einer gemeinsamen Kante eindeutig. Für A und B übertragen wir die ebene Lösung auf die Kugel. Die Kontaktkräfte direkt auf der gekrümmten Fläche und das Verhalten zwischen den Kontaktpunkten sind noch offen.

**Stand E2.7** · Das [abgestufte Dreiecksnetz](docs/konzept/dreiecksnetz.md) erhält bei drei freien Vektorflächen alle ursprünglichen Ecken und gemeinsamen Kanten als durchgehende Ketten. Beim mittigen Vorsprung erreichen wir mit 256 statt 818 Dreiecken je Seite dieselbe geschätzte Kontaktbreite. Die Kräfte unterscheiden sich um 0,57 %. Zwischen den Kontaktknoten ergibt sich bei 250 m Abstand in beiden Verfahren eine rechnerische Überlappung von bis zu 3,906 mm. Eine feinere Abtastung verringert diesen Fehler. Die Kontaktregel muss ihn noch berücksichtigen.

**Stand E2.8** · Die [automatische Nachverfeinerung](docs/konzept/nachverfeinerung.md) prüft jeden Abschnitt der Fuge anhand der berechneten Verschiebungen. Wo sich die Profile zu weit überlappen, setzen wir weitere Punkte und lösen beide Seiten bei gleichem Vorschub erneut. Bei 3 m Vorschub und 500 m Startabstand sinkt die größte Überlappung nach zwei Runden von 15,625 auf 0,977 mm. Die Toleranz gilt für die Profilgeometrie der ebenen Probe. Wie genau die Kraft und die tragende Breite damit bestimmt sind, bleibt eine eigene Frage.

**Stand E2.9** · Der [Vergleich von drei Netzen](docs/konzept/kontaktgenauigkeit.md) trennt die Genauigkeit des Profils von der Stabilität der Kraft und der Kontaktbreite. Bei 3 m Vorschub und 0,244 mm größter Überlappung unterscheiden sich die geschätzten Breiten um 187,5 m. Bei 1,5 m Vorschub liegt die Breite innerhalb der gewählten Vergleichsgrenze, die Kraft streut jedoch um bis zu 1,49 %. Die Bewegung einzelner Randpunkte und das Netz im Inneren beeinflussen das Ergebnis. Für die spätere Simulation müssen wir beide Messgrößen getrennt prüfen.

**Stand E2.10** · Wenn wir [Lastübergänge und das Innere gemeinsam verfeinern](docs/konzept/lastuebergaenge.md), bleiben bei 3 und 1,5 m Vorschub die Unterschiede zwischen den Netzen unter 1 % Kraft und 125 m Kontaktbreite. Bei 0,1 m Vorschub streut die Kraft noch um 4,755 %. Auch bei unveränderten Randpunkten kann sich die Druckzone verschieben, wenn sich die Verformung im Inneren ändert. Wir müssen deshalb nach jeder neuen Gleichgewichtslösung das gesamte Profil prüfen.

**Stand E2.11** · Beim schwachen Kontakt mit 0,1 m Vorschub sinkt die Kraftstreuung nach [fünf Verfeinerungsrunden](docs/konzept/kontaktrunden.md) von 9,324 % auf 0,494 %. Die letzten beiden Runden erfüllen die Grenzen zwischen den Netzen und gegenüber der jeweiligen Vorrunde. Die geschätzte Kontaktbreite verändert sich zuletzt noch um bis zu 70,313 m. Bei einer rund 600 m breiten Zone müssen wir prüfen, ob eine feste Grenze von 125 m für spätere Entscheidungen genügt.

**Stand E2.12** · Wir prüfen [Breite und Lage jeder Druckzone](docs/konzept/druckzone.md) getrennt. Bei 600 m Breite erlauben wir versuchsweise 30 m Unterschied in der Breite und 15 m je Ende. Durch die zusätzliche Verfeinerung langer Nachbarkanten sinkt die größte Breitenänderung zur Vorrunde von 70,31 auf 7,81 m. Die beiden letzten Runden bestehen auch die relative Prüfung.

**Stand E2.13** · Wir messen [Druck und Materialbewegung](docs/konzept/druckwanderung.md) getrennt. Bei außermittigem Kontakt wandert der Kraftschwerpunkt in der Probe rund 444 m nach links. Die beiden Marken an der Spitze bewegen sich um 84 und 42 cm nach rechts. Bei gleicher Steifigkeit wandert der Schwerpunkt ähnlich weit, während die Marken fast gleichauf bleiben.

**Stand E2.14** · Bei seitlichem Versatz bestimmen wir die [Kontaktpartner](docs/konzept/kontaktwechsel.md) aus den verformten Rändern neu. Die Spitze kann ihr Gegenüber verlieren, während eine Flanke weiter Druck überträgt. Die Materialadressen und Volumina bleiben auf beiden Seiten erhalten. Bei −3,5 km Versatz unterscheiden sich die Kräfte der beiden Netze um 1,26 %, bei −5 km um 12,60 %.

**Visueller Prüfstand** · Die [beiden Vektorflächen](docs/konzept/pruefstand.md) lassen sich jetzt vom ersten Kontakt bis zur Entlastung verfolgen. Zwei Zeitpunkte mit gleichem Vorschub zeigen, wie seitlicher Versatz einen Kontakt löst, während andere Stellen noch Last tragen. Die Karte trennt Materialmarken, Druckspannung und Rechennetz. Die ebenen Versuche geben den Antrieb vor und berechnen die elastische Antwort.

**Stand E2.15** · Die [lokale Verfeinerung am freien Rand](docs/konzept/freier-rand.md) senkt den Unterschied der Gesamtkräfte auf 0,826 % bei −3,5 km und 0,094 % bei −5 km Versatz. In beiden Fällen erfüllen zwei Runden nacheinander auch die Grenze zur Vorrunde. Auf festen Materialzellen können wir Druckspannung und Dickenänderung unabhängig vom Rechennetz auswerten. Die lokale Spannungsspitze wächst beim Verfeinern weiter. Ihr Wert ist noch unsicher.

**Stand E2.16** · An der Ecke von B erfüllen die [festen Messflächen](docs/konzept/messflaechen.md) mit 125 und 250 m Seitenlänge bei beiden geprüften Versätzen das 1-%-Ziel für die mittlere Druckspannung. Bei 500 m und −5 km Versatz bleibt zwischen den Startnetzen ein Unterschied von 1,122 %. Die Messlänge beeinflusst den Mittelwert. Welche Länge für eine bleibende Verformung sinnvoll ist, bleibt offen.

**Stand E2.17** · In der [einachsigen Belastungsprobe](docs/konzept/entlastung.md) bleibt nach 3 m Vorschub und vollständigem Druckabbau eine Seite um 0,5 m verkürzt. Bei erneutem Vorschub auf 1 m ergibt sich dadurch 1 MPa statt 2 MPa bei frischem Material. Das folgt aus einer gewählten Regel zur Verfestigung. Jede Seite hat in diesem Versuch einen einzigen bleibenden Weg.

**Stand E2.18** · Bei der [örtlichen Stauchung](docs/konzept/stauchung.md) beeinflusst die Vorgeschichte jeder Materialzelle das nächste Kontaktgleichgewicht. Nach 3 m Vorschub und Entlasten am mittigen Vorsprung reichen 0,5 m erneuter Vorschub auf allen drei Netzen noch nicht für Kontakt. Auf den beiden feineren Netzen unterscheiden sich die Kräfte bei 1 m erneutem Vorschub um 3,49 %. Die Ausdehnung der bleibenden Spur stimmt bei fester Zellgröße in diesem Versuch überein.

**Stand E2.19** · Beim [erneuten Kontakt](docs/konzept/wiederkontakt.md) beeinflussen das Netz der ersten Belastung und das Netz der Entlastung und Wiederbelastung die Kraft. Bei 1 km großen Materialzellen senkt ein 1 km breiter, feiner gerechneter Streifen beiderseits der Fuge die Abweichung zur durchgehenden 250-m-Rechnung von 3,49 % auf 0,72 %. Nur die Fuge zu verfeinern erhöht sie auf 4,36 %. Die Größe der Materialzellen bleibt eine eigene Modellfrage.

**Stand E2.20 bis E2.23** · Der [Prüfstand auf der Kugel](docs/konzept/kugelkollision.md) verbindet Erstkontakt, Verformung, automatische örtliche Verfeinerung und Entlastung. Nach 3 m Vorschub und Rückkehr auf 0 m bleiben am mittigen Vorsprung rund 54 cm Spalt und 52 verkürzte Materialzellen. Das abgestufte Delaunay-Netz wächst von 182 auf 796 Dreiecke je Seite und hat nach der Entlastung noch 618. Beim erneuten Vorschub auf 1 m weicht die Kraft um 0,56 % von der durchgehend feinen Rechnung ab. Bei 2 km versetzter Spitze beträgt die Abweichung 0,70 %. Diese Ergebnisse betreffen zwei kleine Proben mit vorgegebenem Antrieb. Die Bewegung ganzer Platten nach einem Zusammenstoß bleibt offen.

**Staucht sich die ganze Platte?** Wir setzen den Vorsprung einmal links und einmal spiegelbildlich rechts auf einen sonst symmetrischen Rand. Der Vorschub ist so klein, dass die jeweils andere Stelle offen bleibt. Der Kontaktdruck muss die Seite wechseln. Die Abstände der Marken messen wir am Vorsprung, an beiden Flanken und im Hinterland. Eine überall identische Verkürzung würde die örtliche Belastung verfehlen. Auch abseits des Kontakts kann sich Material verformen.

**Offene Modellfrage** · Für einen kleinen Ausschnitt können wir den [ebenen Spannungszustand](https://comet-fenics.readthedocs.io/en/latest/demo/elasticity/2D_elasticity.py.html#constitutive-relation) als Näherung untersuchen. Wie weit reicht diese Näherung auf der Kugel? Wir messen die [Flächenänderung](https://gplates.github.io/GPlates/pygplates/stable/generated/pygplates.Strain.html#pygplates.Strain.get_dilatation) jedes markierten Stücks. Verkürzt es sich und weicht zugleich seitlich aus, kann seine Fläche sogar wachsen. Für die [Dickenänderung](#b5) zählt beides.

### Welche Regeln fehlen für den weiteren Verlauf?

Die 56 direkten Abhängigkeiten der 38 Features ergeben sieben Stufen ohne Zirkelschlüsse. Sie gelten für die Einzelversuche. Bei Kombinationen müssen wir zusätzlich prüfen, woher die Eingaben kommen. Ein bereits aktiver Graben genügt zum Messen des Zuflusses. Für einen Graben, der im Lauf der Simulation entsteht, brauchen wir eine Regel für seinen Beginn.

| Frage | Befund und nächste Prüfung |
|---|---|
| Wer bestimmt nach dem Kontakt das Tempo? | Bei vorgegebener Bewegung messen wir die Reaktion am Rand. Bei vorgegebenem Antrieb fehlt noch die Beziehung zwischen Drehmoment, Widerstand und Drehung ([A1](#a1), [A4](#a4)). Erst damit können wir die Wirkung von „Antrieb ausschalten“ auf das Tempo untersuchen ([G2](#g2)). Wir vergleichen beide Fälle aus demselben Zustand ([G5](#g5)). |
| Wo entsteht tatsächlich neuer Ozeanboden? | Zwischen Dehnung, Trennung und erster Krustenbildung fehlt das örtliche Kriterium ([C1](#c1), [C2](#c2)). Am vorgegebenen Rücken können wir schon Zuwachs, Versatz und Alter prüfen ([C3](#c3), [C4](#c4), [C5](#c5)). Bei zwei Becken muss jedes die Bedingung für Neubildung unabhängig erfüllen. |
| Was passiert an den Enden eines Grabens? | [D1](#d1) prüft den Zufluss, [D3](#d3) die Wanderung quer zum Graben und [D5](#d5) den Neubeginn oder Seitenwechsel. Zusätzlich verfolgen wir, ob sich ein aktives Ende längs des Randes ausbreitet oder stehen bleibt. Wir ändern dafür nur die Festigkeit des benachbarten Abschnitts. |
| Wie wird aus Berührung eine bleibende Spur? | Beim [Teilkontakt](#teilkontakt-am-graben) gelten dieselben Regeln vorn und an beiden Flanken ([D2](#d2)). Bei schrägem Kontakt unterscheiden wir zusätzlich Gleiten von innerer Scherung ([E3](#e3)). Für [E4](#e4) und [E5](#e5) fehlt noch die Regel für bleibende Verformung. Ein Kontakt allein erzeugt keinen Gebirgsgürtel. |
| Wann ändern sich die Nachbarn? | Treffen Rücken und Graben zusammen ([D4](#d4)) oder drei Rücken aufeinander ([F3](#f3)), müssen wir vor und nach dem Ereignis alle angrenzenden Stücke zuordnen. Welche Randstücke sich wann trennen und neu verbinden, ist offen. Eine Lücke im Netz begründet keine Mikroplatte ([F5](#f5)). |
| Wann ist ein Becken geschlossen? | Die Flächenbilanz aus [F4](#f4) kann stimmen, obwohl noch ein schmaler Streifen Ozeanboden übrig ist. Für die Berührung der Ränder brauchen wir zusätzlich [E1](#e1). Für das Anwachsen einzelner Schichten ([F1](#f1)) und eine bleibende Naht ([F2](#f2)) müssen wir danach prüfen, welche Stücke verbunden bleiben. |
| Was kann warten? | Vulkanisches Material ([H1](#h1)), Hotspot-Spuren ([H2](#h2)) und berechnete Küsten ([H3](#h3)) brauchen wir für die drei Versuche nicht. Für die Unterscheidung der Ränder in [B1](#b1) genügen vorgegebene Küstenlinien. |

**Abgleich mit Worldbuilding Pasta** · Die [Verlängerung eines Grabens beim Aufbruch](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#rotationandarcformation) und das [Vordringen in ein benachbartes Becken](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#subductioninvasion) machen die Frage nach den Enden besonders wichtig. In den dreidimensionalen Modellen von [Zhou et al. 2020, Abb. 5](https://pmc.ncbi.nlm.nih.gov/articles/PMC7056308/#F5) breitet sich die Subduktion je nach Ausgangslage seitlich aus, die abtauchende Platte reißt am Rand ein oder der Vorgang bricht ab. Wir lassen daher auch den Fall zu, dass der Nachbarabschnitt inaktiv bleibt.

Die [großräumige Scherung eines Kontinents](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#continentalmegashear), [Ozeane vom Tethys-Typ](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#tethystypeoceans) und [komplexe Kollisionen](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#complexcollisions) behandeln wir als spätere Kombinationen. Für jeden einzelnen Übergang müssen dieselben Regeln und Gegenproben gelten wie im kleinen Versuch.

## A Plattenbewegung

| Feature | Braucht direkt | Offene Frage | Wie prüfen wir das? |
|---|---|---|---|
| **A1** Antrieb<a id="a1" name="a1"></a> | — | Welche Einflüsse von außen könnten eine Platte antreiben, wenn wir die Strömungen im Inneren ausklammern? | Für verschiedene Erklärungen derselben Bewegung festhalten, welche Kräfte, Angriffspunkte und Richtungen wir kennen müssten. |
| **A2** Bewegung auf der Kugel<a id="a2" name="a2"></a> | — | Wie verändern sich Richtung und Tempo an verschiedenen Orten derselben Platte? | Ein markiertes Dreieck um einen vorgegebenen Pol drehen. Seine Seitenlängen und seine Fläche auf der Kugel müssen erhalten bleiben. |
| **A3** Gekrümmte Grenze<a id="a3" name="a3"></a> | [A2](#a2), [B1](#b1) | Wo öffnet sich eine Grenze, wo schließen sich die Ränder und wo gleiten sie aneinander vorbei? | An mehreren Stellen die Geschwindigkeiten beider Platten quer und längs zur Grenze vergleichen. Die Grenze selbst getrennt verfolgen. |
| **A4** Rückwirkung<a id="a4" name="a4"></a> | [A1](#a1), [E2](#e2) | Verändert örtlicher Widerstand Tempo oder Drehrichtung der ganzen Platte? | Bei gleichem Antrieb die Drehung ohne Kontakt sowie mit schmalem und breitem Kontakt vergleichen. Ein fest vorgegebenes Tempo dient als Gegenprobe. |

### Was die Bewegung verrät

**A2 · Bewegung auf der Kugel.** Bei starrer Drehung um einen festen Pol folgt jeder Punkt einem Kreis um die Drehachse. An den Drehpolen ist das Tempo null. Am schnellsten bewegt sich das Material 90° vom Pol entfernt. Die Pfeile an verschiedenen Orten können also unterschiedlich lang sein und in verschiedene Richtungen zeigen, obwohl die Platte ihre Form behält. [pyGPlates beschreibt die Umrechnung von Drehungen in lokale Geschwindigkeiten.](https://gplates.github.io/GPlates/pygplates/stable/generated/pygplates.calculate_velocities.html)

**A3 · Die Bucht.** Entscheidend ist zuerst, welche Linie wir betrachten. Ein Kontinentalrand kann mitten auf einer Platte liegen. Im [GPlates-Beispiel von Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#addingsubductionzonesandislandarcs) zeichnet der Autor den Graben teilweise quer über eine Bucht. Für unsere Karte müssen wir deshalb Kontinentalrand und aktive Plattengrenze getrennt verfolgen.

An der Plattengrenze brauchen wir drei Geschwindigkeiten am selben Ort. Wie bewegen sich die beiden Platten A und B, und wie wandert die Grenze selbst? Aus der Differenz **B minus A** lesen wir quer zum Rand Öffnung oder Annäherung und entlang des Randes den seitlichen Versatz ab. Um herauszufinden, wie schnell ein Stück Kruste den Graben erreicht, vergleichen wir seine Bewegung mit der des Grabens. Diese Größen trennt auch [pyGPlates, PlateBoundaryStatistic](https://gplates.github.io/GPlates/pygplates/stable/generated/pygplates.PlateBoundaryStatistic.html).

**Gegenprobe für A3** · Wir ändern nur den Verlauf der Grenze. Die Relativbewegung am selben Ort bleibt gleich, ihre Anteile quer und längs zum Rand können sich ändern. Drehen wir dagegen beide Platten und die Grenze gemeinsam, muss das Ergebnis im mitbewegten Bezugssystem erhalten bleiben. Ob eine Öffnung die Kruste dehnt oder Ozeanboden bildet, untersuchen wir unter [C1](#c1) und [C2](#c2).

**A1 · Woher kommt die Bewegung?** [Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#otherconsiderations) gewichtet den Zug einer absinkenden Platte besonders stark. [Copley, Avouac und Royer 2010, Abschnitte 3–4 und 6.5 (PDF)](https://web.gps.caltech.edu/~avouac/publications/Copley_JGR_2010.pdf#page=5) untersuchen für Indien zusätzlich die Wirkung erhöhter Ozeanrücken, den Widerstand durch Gebirgsaufbau und Kräfte an der Plattenunterseite. In ihrem Modell tragen Rücken und Subduktionszonen pro Kilometer Rand ähnlich stark bei. Für die Drehwirkung zählt auch, wo die Kräfte angreifen und in welche Richtung sie wirken.

**A4 · Was bremst die Platte?** Copley und Kollegen erklären einen großen Teil der Verlangsamung Indiens mit der Krustenverdickung in Tibet. In den [Laborexperimenten von Xue, Strak und Schellart 2025](https://doi.org/10.1029/2025JB031427) begann die Verlangsamung je nach Versuchsaufbau beim Abtauchen kontinentaler Lithosphäre oder als die Spitze der absinkenden Platte eine tiefere Schichtgrenze erreichte. Die Ergebnisse begründen keinen festen Bremspunkt für jede Kollision.

**Vorschlag für A4** · Wir fassen den Antrieb als äußeres Drehmoment zusammen und prüfen zunächst einen Lauf ohne Kontakt. Dann ändern wir nur die Breite des Kontakts. Die Abstände benachbarter Punkte zeigen lokale Verformung. Aus mehreren weit entfernten Punkten je Platte bestimmen wir, ob sich auch die gemeinsame Drehung ändert. Folgen diese Punkte keiner gemeinsamen Drehung mehr, müssen wir die Annahme eines starren Platteninneren prüfen.

## B Kruste und Verformung

| Feature | Braucht direkt | Offene Frage | Wie prüfen wir das? |
|---|---|---|---|
| **B1** Platte und Kruste<a id="b1" name="b1"></a> | — | Wie unterscheiden wir Plattengrenze, Kontinentalrand und Küste? Was passiert, wenn eine Platte beide Krustenarten trägt? | An einem passiven Rand die drei Linien getrennt markieren. Nur den Meeresspiegel ändern und prüfen, welche Linie sich verschiebt. |
| **B2** Festigkeit<a id="b2" name="b2"></a> | [B1](#b1) | Wie beeinflussen Krustendicke, Steifigkeit und vorhandene Schwächezonen das Nachgeben? | Gleich geformte Proben gleich belasten. Jeweils nur eine Materialeigenschaft ändern und die Verformung vergleichen. |
| **B3** Kraftübertragung<a id="b3" name="b3"></a> | [B2](#b2), [B5](#b5) | Wie weit reicht ein örtlicher Widerstand ins Hinterland und seitlich über den Kontakt hinaus? | Bei gleicher örtlicher Last die Abstände zwischen markierten Punkten entlang des Randes und im Hinterland messen. Auch die Dicke der betroffenen Stücke verfolgen. |
| **B4** Elastizität und Bruch<a id="b4" name="b4"></a> | [B2](#b2), [B5](#b5) | Was federt zurück, was verformt sich dauerhaft und wann konzentriert sich der Versatz an einer Störung? | Eine markierte Probe belasten, entlasten und erneut belasten. Rückfederung, bleibende Formänderung und Versatz getrennt messen. Die Materialmenge prüfen. |
| **B5** Materialbilanz<a id="b5" name="b5"></a> | [B1](#b1) | Wo bleibt die Kruste, wenn ihre sichtbare Fläche kleiner wird? | Ein abgegrenztes Stück mit bekannter Dicke verfolgen. Bei konstanter Dichte müssen Volumenänderung und Materialfluss über seine Grenzen zusammenpassen. |

### Wie weit sich die Kruste verformt

**B1 · Welche Grenze betrachten wir?** Eine [Platte kann kontinentale und ozeanische Kruste tragen](https://pubs.usgs.gov/gip/dynamic/tectonic.html). Die Plattengrenze trennt Bewegungsgebiete. Der [Kontinentalrand](https://www.gplates.org/docs/gpgim/#gpml:PassiveContinentalBoundary) markiert den teils breiten Übergang zur ozeanischen Kruste. Die [Küste](https://www.gplates.org/docs/gpgim/#gpml:Coastline) liegt am Meeresspiegel. Die Umrisse im [Schlussbild von Worldbuilding Pasta, Teil Va](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html) zeigen Krustenränder. **Gegenprobe** · Bei starrer Drehung bewegt sich ein passiver Rand mit dem angrenzenden Ozeanboden. Ändern wir allein den Meeresspiegel, darf sich nur die Küste verschieben.

**B2 · Wo gibt das Material nach?** In den [Modellen von Sun et al. 2023, Abb. 4](https://www.frontiersin.org/journals/earth-science/articles/10.3389/feart.2023.1153744/full#F4) kann sich die Verformung in einem schwachen Gürtel jenseits eines festen Kontinentkerns konzentrieren. Bei [Erdős et al. 2025, Abschnitt 6](https://doi.org/10.1029/2024JB029509) erleichtert eine schwache Schicht unter einem Mikrokontinent dessen Ablösung von der abtauchenden Platte. Die Festigkeit der Lithosphäre hängt neben der Krustendicke von [Temperatur und Zusammensetzung](https://doi.org/10.1016/j.tecto.2004.08.006) ab. Wir sollten Dicke, elastische Steifigkeit und die Schwelle für bleibende Verformung einzeln variieren.

**B3 · Wohin reicht die Belastung?** [Zheng et al. 2017, Abschnitt 3.2 (PDF)](https://eprints.whiterose.ac.uk/id/eprint/121821/9/Zheng_et_al-2017-Journal_of_Geophysical_Research__Solid_Earth.pdf#page=12) finden mit GPS in der Kollisionszone Indien–Eurasien fast unverformte Gebiete, schmale Zonen an Störungen und breit verteilte Verformung. Aus den Geschwindigkeiten allein lassen sich weder eine allgemeine Reichweite noch die bleibende Verkürzung ablesen.

**Versuchsidee** · Wir markieren kleine Dreiecke beiderseits eines Kontakts. Entlang der Grenze verfolgen wir, ob die Nachbarabschnitte mitgebremst werden. Quer dazu messen wir, wie sich die Abstände bis ins Hinterland ändern. Die Probe zunächst gleichförmig aufbauen, danach einen festen Kern und schließlich eine Schwächezone hinter dem Kern hinzufügen. In jedem Lauf untersuchen wir dieselben Materialpunkte.

**B4 · Was bleibt nach der Entlastung?** Halten wir die Ränder in Position, kann weiterhin Druck anliegen. Erst beim Entlasten zeigt sich, welcher Anteil [zurückfedert und welcher bleibt](https://www.files.ethz.ch/structuralgeology/jpb/files/English/2proflitho.pdf#page=20). Auch eine bleibende Biegung kann ohne Bruch entstehen. Für eine [Störung](https://www.gplates.org/docs/gpgim/#gpml:Fault) suchen wir einen Versatz zusammengehöriger Markierungen beiderseits einer Bruchfläche. Eine mögliche Regel für Scherbrüche ist das [Coulomb-Kriterium (PDF)](https://www.files.ethz.ch/structuralgeology/jpb/files/English/2proflitho.pdf#page=22). Dabei muss die Schubspannung auf der Fläche den Widerstand aus Zusammenhalt und Reibung überwinden.

**B5 · Wird aus Verkürzung immer dickere Kruste?** Für ein abgeschlossenes Stück dünner Kruste zählt die [Änderung seiner Fläche](https://gplates.github.io/GPlates/pygplates/stable/generated/pygplates.Strain.html#pygplates.Strain.get_dilatation). Verkürzt es sich in einer Richtung und weicht seitlich aus, kann seine Fläche gleich bleiben. Nimmt die Fläche bei gleichbleibender Masse und Dichte ab, muss die mittlere Dicke zunehmen.

Für diese Näherung gilt **Volumen ≈ Kugelfläche des Stücks × mittlere Dicke**. In einem festen Kartenausschnitt zählen wir Zu- und Abflüsse mit. Untergeschobene Kruste zählt einmal in der Tiefe. [Zhu et al. 2024, Abb. 3](https://doi.org/10.1016/j.epsl.2024.119070) berücksichtigen auch Abtrag und mögliche Verluste in den Mantel. Die Gipfelhöhe bleibt eine [eigene Frage](#h3).

## C Rift und Ozeanboden

**Wo kann ein zweiter Ozean entstehen?** Wo sich die Kruste über eine längere Zone dehnt, kann ein Rift entstehen. Mehrere Riftzonen können gleichzeitig aktiv sein. Ob eine davon den Kontinent durchtrennt und wo danach Ozeanboden entsteht, prüfen wir für jeden Abschnitt einzeln.

| Feature | Braucht direkt | Offene Frage | Wie prüfen wir das? |
|---|---|---|---|
| **C1** Beginn eines Rifts<a id="c1" name="c1"></a> | [A2](#a2), [B3](#b3) | Wo konzentriert sich die Dehnung? Kann sich abseits des ersten Rifts ein zweites Becken entwickeln? | In einer zusammenhängenden Krustenfläche zwei Schwächezonen anlegen. Nur die Zugrichtung ändern und an beiden Stellen die Verformung messen. |
| **C2** Verzweigung und Aufbruch<a id="c2" name="c2"></a> | [B4](#b4), [C1](#c1) | Wann verbinden sich Riftarme, wann kommt einer zum Stillstand? Wann entsteht ozeanische Kruste? | Dieselbe Probe einmal früh entlasten und einmal weiter dehnen. Bleibende Dehnung, Trennung und Neubildung von Kruste getrennt erfassen. |
| **C3** Wandernder Rücken<a id="c3" name="c3"></a> | [A3](#a3), [B5](#b5) | Wie hängen die Wanderung der Rückenachse und die Breiten der neuen Bodenstreifen zusammen? | An einem bestehenden Rücken die Bewegung beider Platten und der Achse getrennt vorgeben. Breiten und Flächen auf der Kugel nachrechnen. |
| **C4** Seitlicher Versatz<a id="c4" name="c4"></a> | [C3](#c3) | Welcher Teil zwischen versetzten Rücken ist als Transformgrenze aktiv? Welche Spur wandert als Bruchzone mit der Kruste weiter? | Zwischen zwei Rückenspitzen und auf beiden Fortsetzungen je ein Punktpaar beiderseits der Linie verfolgen. |
| **C5** Alter des Meeresbodens<a id="c5" name="c5"></a> | [C3](#c3) | Was verrät das Alter des Bodens, wenn die Spreizung langsamer wird, stoppt oder neu beginnt? | Die Spreizung unterbrechen und mit anderem Tempo fortsetzen. Die Altersfolge mit den Entstehungszeiten der markierten Punkte vergleichen. |

### Wo ein Kontinent aufbricht

**C1 · Zwei mögliche Becken.** Worldbuilding Pasta beschreibt, wie sich [einzelne Riftarme verbinden](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#extroversion). Im [GPlates-Beispiel](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#makingarift) zeichnet der Autor den Hauptriss und die stecken gebliebenen Arme von Hand. [Heine und Brune 2014, Abb. 2 (PDF)](https://earthbyte.org/Resources/Pdf/Heine_Brune_2014_Oblique_rifting_Atlantic.pdf#page=3) modellieren die Öffnung des äquatorialen Atlantiks und eine konkurrierende Riftzone in Westafrika. Zunächst dehnen sich beide Zonen. Später konzentriert sich die Dehnung in ihrem Modell auf die Zone des künftigen Atlantiks. Dort weicht die Zugrichtung stärker von der Senkrechten zur Riftzone ab.

**Was auf der Karte sichtbar bleiben soll** · In [Worldbuilding Pasta, Teil VIIa · Continental Rift](https://worldbuildingpasta.blogspot.com/2021/07/an-apple-pie-from-scratch-part-viia.html#continentalrift) besteht eine Riftzone aus mehreren Störungen mit abgesunkenen und höher liegenden Bereichen. Mehrere Täler können parallel verlaufen. Eines kann zur Plattengrenze werden, während die anderen inaktiv werden.

**Unsere Gegenprobe** · Wir markieren kleine Dreiecke in beiden Zonen. Bei starrer Drehung bleiben ihre Seitenlängen gleich. Dann ziehen wir die Ränder auseinander und messen Seitenlängen, Fläche und Krustendicke. Lässt die Dehnung in einer Zone nach, verfolgen wir dort die bereits entstandenen Strukturen weiter. Ob in der anderen Zone Ozeanboden entsteht, prüfen wir separat in [C2](#c2). Ein überflutetes Becken kann weiterhin aus Kontinentalkruste bestehen ([B1](#b1)).

**C2 · Welcher Arm bleibt aktiv?** In den [Laborversuchen und Modellen von Schmid et al. 2023, Abb. 9 und Abschnitt 5](https://se.copernicus.org/articles/14/389/2023/#section5) können zwei Riftspitzen voneinander abbiegen. Wächst ihnen ein dritter Abschnitt entgegen, kann sich die Verformung auf einen Arm konzentrieren. Ein Beispiel aus Ostafrika liefern [Corti et al. 2019](https://doi.org/10.1038/s41467-019-09335-2). Sie erklären das Ende des Ririba-Rifts damit, dass sich die Riftzonen Äthiopiens und Kenias an anderer Stelle verbanden.

**Gegenprobe** · Im zweiten Durchgang verändern wir nur die Ausgangslage des dritten Arms. Für jeden Arm messen wir die zusätzliche Dehnung pro Zeitschritt und die bleibende Verformung nach Entlastung. Ein ruhender Arm kann seine Spur behalten. Als verbunden werten wir die Arme erst, wenn wir auch zwischen ihren Spitzen eine durchgehende Zone bleibender Dehnung nachweisen können.

**Ab wann entsteht ozeanische Kruste?** An einem [aktiven Ozeanrücken](https://www.whoi.edu/ocean-learning-hub/ocean-topics/how-the-ocean-works/seafloor-below/mid-ocean-ridges/) bildet aufsteigendes Magma beim Erstarren neue Kruste. Wann dieser Prozess beim Aufbruch eines Kontinents einsetzt, ist schwer zu erkennen. [Causer et al. 2020, Abschnitt 6](https://se.copernicus.org/articles/11/397/2020/#section6) zeigen an seismischen Profilen vor Neufundland, dass sich bestimmte magnetische Anomalien dort auch durch stark gedehnte Kontinentalkruste und freigelegtes Mantelgestein erklären lassen. GPlates unterscheidet die [Riftzone](https://www.gplates.org/docs/gpgim/#gpml:ContinentalRift) von der [gedehnten Kontinentalkruste](https://www.gplates.org/docs/gpgim/#gpml:ExtendedContinentalCrust).

**Vorschlag für den Übergang von C2 zu C3** · Wir verfolgen, wo die Kontinentalkruste noch zusammenhängt, wo die Verbindung abreißt und wo erstmals neue ozeanische Kruste hinzukommt. Die Ereignisse können entlang des Rifts zu verschiedenen Zeiten eintreten. Wo die Zuordnung unklar ist, markieren wir eine Übergangszone und erfassen ihre Fläche in der Bilanz. Welche lokale Bedingung die Neubildung auslöst, bleibt offen.

### Was am Ozeanrücken entsteht

**C3 · Bedeutet eine wandernde Achse ungleiches Wachstum?** Auch an einem wandernden Rücken können auf beiden Seiten gleich breite Streifen entstehen. [Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#makingflowlines) verfolgt die Rückenachse mit Fließlinien und zeichnet die [neuen Krustenflächen](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#addingoceancrust) auf beiden Platten ein. GPlates erlaubt am [Rücken](https://www.gplates.org/docs/gpgim/#gpml:MidOceanRidge) auch [asymmetrische Spreizung](https://www.gplates.org/docs/gpgim/#gpml:spreadingAsymmetry). [Seton et al. 2020, Abschnitt 3.3 (PDF)](https://openresearch-repository.anu.edu.au/server/api/core/bitstreams/b04df9e3-d758-4cff-97a8-4159471607ba/content#page=10) unterscheiden die gesamte Öffnungsrate und die Rate jeder Seite relativ zur Achse.

**Rechenprobe** · Ein bestehender Rücken verläuft entlang eines Meridians. Beide Platten und die Achse drehen sich um dieselbe Polachse. Wir messen am Äquator quer zum Rücken, positiv nach Osten. Wir geben die Geschwindigkeiten in mm/Jahr vor. Nach einer Million Jahren entspricht 1 mm/Jahr genau 1 km Weg.

| Fall | Westplatte | Achse | Ostplatte | Neuer Boden nach 1 Mio. Jahren, West / Ost |
|---|---:|---:|---:|---|
| Wandernde Achse | −10 | +10 | +30 | 20 km / 20 km |
| Gleiche Platten, ortsfeste Achse | −10 | 0 | +30 | 10 km / 30 km |
| Erster Fall aus Sicht der Westplatte | 0 | +20 | +40 | 20 km / 20 km |
| Gemeinsame Drehung | +10 | +10 | +10 | 0 km / 0 km |

Für die Breite im Westen zählt die Differenz **Achse minus Westplatte**, im Osten **Ostplatte minus Achse**. Im ersten Fall sind das 10 − (−10) und 30 − 10, also jeweils 20 mm/Jahr. Diese Rechnung setzt voraus, dass sich jede Seite von der Achse entfernt oder relativ zu ihr ruht. Die Plattenbewegung allein legt nur die Summe fest. Welche Aufteilung wir ohne Vorgabe für die Achse wählen, ist offen.

**Auf der Kugel** · Bei 60° Breite sind die Wege entlang des Breitenkreises halb so lang wie am Äquator. Im ersten Fall entstehen dort also 10 km pro Seite. Zwischen 30° Süd und 30° Nord müssen beide Streifen zusammen bei einem Kugelradius von 6 371 km genau 254 840 km² bedecken. Für diesen Kugelausschnitt rechnen wir mit 40 km × 6 371 km × (sin 30° − sin(−30°)). Beim Verschieben über den 180. Längengrad müssen die Streifen gleich groß bleiben und lückenlos anschließen.

**C4 · Wo gleiten die Platten aneinander vorbei?** Zwischen zwei versetzten Rückenachsen liegt im [einfachen Modell der USGS, S. 13 (PDF)](https://pubs.usgs.gov/cp/41/report.pdf#page=13) der aktive Abschnitt. Hier gehören die beiden Seiten zu verschiedenen Platten. Auf jeder Fortsetzung bewegen sich die beiden Seiten mit derselben Platte. GPlates führt dafür [Transformgrenze](https://www.gplates.org/docs/gpgim/#gpml:Transform) und [Bruchzone](https://www.gplates.org/docs/gpgim/#gpml:FractureZone).

**Gegenprobe** · Bei reinem Gleiten messen wir nur zwischen den Rückenspitzen einen wachsenden seitlichen Versatz. Auf beiden Fortsetzungen bleiben die Abstände der Punktpaare konstant. Quer zur Verbindung entsteht kein Bodenstreifen. Liegen die beiden Rückenachsen in einer Linie, entfällt die aktive Verbindung. Die Spur im mitbewegten Boden bleibt erhalten. An den Übergängen zum Rücken hat dieses einfache Modell Grenzen. [Grevemeyer et al. 2021](https://doi.org/10.1038/s41586-021-03278-9) beschreiben dort Unterschiede im Relief und modellieren auch lokale Dehnung.

**C5 · Was passiert während einer Unterbrechung?** Eine [Isochrone](https://www.gplates.org/docs/gpgim/#gpml:Isochron) verbindet gleich alten Ozeanboden. [Seton et al. 2020, Abschnitte 2.4–2.6 (PDF)](https://openresearch-repository.anu.edu.au/server/api/core/bitstreams/b04df9e3-d758-4cff-97a8-4159471607ba/content#page=5) rekonstruieren das Alter zwischen solchen Linien und bewerten die Unsicherheit. Wir schlagen vor, den Bildungszeitpunkt mit dem Material mitzuführen. Das Alter ergibt sich aus der seitdem verstrichenen Zeit. Bei unbekannter Entstehungszeit bleibt auch das Alter offen.

**Gegenprobe** · Am Äquator wächst jeder Streifen eine Million Jahre lang um 20 mm pro Jahr. Dann ruht die Spreizung eine Million Jahre und setzt am selben Ort für eine weitere Million Jahre mit 10 mm/Jahr je Seite wieder ein. Pro Seite liegen am Ende innen 10 km mit einem Alter von 0 bis 1 Mio. Jahren und außen 20 km mit einem Alter von 2 bis 3 Mio. Jahren. Die Streifen schließen direkt aneinander an, obwohl Boden mit einem Alter zwischen 1 und 2 Mio. Jahren fehlt. Wenn wir die [Zeit anhalten](#g2), ruht auch die Alterung.

**Wie prüfen wir das zweite Becken?** Wir kombinieren [C1](#c1) und [C2](#c2) mit dem einzeln geprüften Rücken [C3](#c3). In einer Zone beginnt die Spreizung, die andere dehnt sich noch. Nur die erste darf jetzt ozeanische Kruste erhalten. Wirkt die Dehnung später stärker auf die zweite Zone, gelten dort dieselben Bedingungen. Vertauschen wir die Bezeichnungen der Becken, muss das Ergebnis am selben Ort bleiben.

**Was zählt in der [Materialbilanz](#b5)?** Die Bewegung liefert uns die neue Fläche. Für das Volumen der zugeführten Kruste brauchen wir zusätzlich ihre mittlere Dicke, für die Masse auch ihre Dichte. Wo sich vorhandene Kruste nur dehnt und dünner wird, zählt ihre größere Fläche weiterhin zum selben Material.

## D Subduktion

Bei der [Subduktion](https://pubs.usgs.gov/gip/dynamic/understanding.html) biegt eine Platte am Tiefseegraben nach unten ab und taucht unter die andere, die **Oberplatte**.

**Unser Plan** · Wir starten an einem bereits aktiven Graben. Ein markierter Streifen Ozeanboden wandert darauf zu. Auf der Kugel wird der sichtbare Streifen kürzer. Im Querschnitt soll man denselben Streifen unter der Oberplatte weiterverfolgen können.

- **Wir geben vor**, wo ein Graben aktiv ist, welche Seite abtaucht und wie sich die beiden Platten und der Graben bewegen.
- **Wir berechnen** für jeden Abschnitt, wann das markierte Material den Graben erreicht und wie viel davon die Oberfläche verlässt. Herkunft und Bildungszeitpunkt bleiben dem Stück zugeordnet. Ein unbekannter Zeitpunkt bleibt offen.
- **Offen bleibt**, wann ein neuer Graben entsteht, welche Seite dabei abtaucht und wie der Widerstand die Plattenbewegung ändert. Der erste Schnitt zeigt schematisch, was oben und was unten liegt. Tiefe und Neigungswinkel berechnen wir dabei noch nicht.

### Reihenfolge der Versuche

Nach dem Grundversuch [D1](#d1) hat der [Teilkontakt D2](#d2) Vorrang. Dafür müssen wir auch die Verformung beider Ränder in [E2](#e2) verstehen. [D3](#d3) und [D4](#d4) können wir unabhängig von D2 untersuchen. [D5](#d5) kommt zuletzt, weil wir dafür den Beginn einer neuen Subduktion erklären müssen.

| Feature | Braucht direkt | Was wir untersuchen | Woran wir es prüfen |
|---|---|---|---|
| **D1** Beginn und Richtung<a id="d1" name="d1"></a> | [A3](#a3), [B4](#b4) | Zuerst verfolgen wir den Boden an einem aktiven Graben. Danach bringen wir zwei Ränder ohne Graben zusammen. Wann gibt eine Seite nach und taucht ab? | Bewegen sich Boden und Graben quer zur Grenze mit derselben Geschwindigkeit, kommt kein neuer Boden an. Im zweiten Versuch muss auch reine Stauchung möglich sein. |
| **D2** Teilkontakt<a id="d2" name="d2"></a> | [D1](#d1), [E2](#e2) | In der Mitte trifft ein Kontinentalfragment ein. Was passiert davor, an beiden Flanken und dahinter? | Wir messen in der Mitte und an beiden Flanken, wie viel Kruste abtaucht und wie sich beide Ränder verformen. Mit durchgehendem Ozeanboden muss das Ergebnis aus D1 wiederkehren. |
| **D3** Wandernder Graben<a id="d3" name="d3"></a> | [C1](#c1), [D1](#d1) | Der Graben wandert seewärts. Bewegt sich die Oberplatte mit oder dehnt sie sich hinter dem Inselbogen? | Bei gemeinsamer starrer Drehung bleiben die Abstände in der Oberplatte gleich. Dann darf dort kein Dehnungsbecken entstehen. |
| **D4** Rücken trifft Graben<a id="d4" name="d4"></a> | [C5](#c5), [D1](#d1) | Ein Ozeanrücken trifft schräg auf den Graben. Wo entsteht weiterhin neuer Boden? | Wir verfolgen die jüngsten Streifen auf beiden Seiten. Ein noch freier Abschnitt muss bei unveränderter Spreizung weiter Boden bilden. |
| **D5** Verlagerung und Umkehr<a id="d5" name="d5"></a> | [B3](#b3), [D1](#d1) | Erlischt die Subduktion, beginnt sie anderswo oder wechselt die abtauchende Seite? | Wir unterbrechen den Zufluss kurz. Das allein darf weder einen neuen Graben erzeugen noch die Seiten vertauschen. |

### Was wir bei D1 sehen wollen

**Rechenprobe mit frei gewählten Werten** · Ein Graben verläuft von Süden nach Norden. Auf einem Streifen Ozeanboden am Äquator setzen wir zwei Marken, 15 km und 25 km westlich des Grabens. Der Boden bewegt sich mit 30 mm/Jahr nach Osten, Graben und Oberplatte mit 10 mm/Jahr. In dieser Probe taucht der gesamte ankommende Boden ab.

Nach einer Million Jahren hat sich der Boden um 30 km bewegt und der Graben um 10 km. **Nur 20 km des Streifens haben den Graben passiert.** Die erste Marke hat den Graben nach 750 000 Jahren erreicht und muss nun im Schnitt unter der Oberplatte zu sehen sein. Die zweite liegt auf der Kugel noch 5 km vor dem Graben. Eine zusätzliche Bewegung parallel zum Graben darf bei gleichem Vorschub quer dazu den örtlichen Zufluss nicht erhöhen.

**Warum zählt die Bewegung des Grabens?** [Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#subductingoceancrust) verfolgt, wann ein Krustenstück den Graben vollständig passiert hat. Wir ziehen wie bei [pyGPlates](https://gplates.github.io/GPlates/pygplates/stable/generated/pygplates.PlateBoundaryStatistic.html) die Bewegung des Grabens von der des Bodens ab. Für den Zufluss zählt nur der Anteil quer zum Graben. Im [Teilkontakt](#teilkontakt-am-graben) kann ein Teil der ankommenden Kruste an der Oberplatte haften bleiben. In der [Materialbilanz](#b5) zählen wir jedes Stück genau einmal.

### Was die Quellen klären und was offen bleibt

**D1 · Wie beginnt das Abtauchen?** Bei [Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#addingsubductionzonesandislandarcs) legt der Autor den Graben von Hand an. Wir variieren Alter, Festigkeit und vorhandene Schwächezonen einzeln. Im Einzelversuch geben wir das Alter vor. Für Boden, der im Lauf der Simulation entsteht, liefert es [C5](#c5). In den [Modellen von Zhang et al. 2021](https://www.lacan.upc.edu/abstract/?id=970) kann an einer zusammengedrückten Störung auch die jüngere Platte unter die ältere geraten. Deshalb reicht das Alter als Auswahlregel nicht aus. Wir müssen noch klären, wie sich ein erstes Unterschieben von anhaltender Subduktion unterscheiden lässt.

**D2 · Wie weit reicht der Widerstand?** In der Mitte kann Kruste gestaucht werden, während an den Flanken noch Ozeanboden abtaucht. Anhand von GPS-Daten aus Ostindonesien zeigen [Koulali et al. 2016 (PDF)](https://openresearch-repository.anu.edu.au/server/api/core/bitstreams/88a25e71-60cc-4f25-b374-cc79c59436b1/content#page=1), wie sich die Annäherung auf mehrere Störungen und die Drehung eines Krustenblocks verteilt. Wir verfolgen deshalb auch Punkte im Hinterland. Verändern sich ihre Abstände, verformt sich die Kruste. Ob der Kontakt auch die Drehung der ganzen Platte ändert, prüfen wir mit weit entfernten Punkten in [A4](#a4).

**D3 · Öffnet sich hinter dem Inselbogen ein Becken?** [Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#slabrollback) zeigt, wie ein Inselbogen mit dem Graben seewärts wandert. Wir markieren den Bogen und das Hinterland getrennt. [Lallemand et al. 2008](https://agupubs.onlinelibrary.wiley.com/doi/full/10.1029/2007TC002212) unterscheiden die Wanderung des Grabens von der Verformung der Oberplatte. Im nördlichen Lau-Becken rekonstruieren [Jegen et al. 2023](https://agupubs.onlinelibrary.wiley.com/doi/10.1029/2022GC010550) mehrere, teils kurzlebige Zonen der Dehnung und Ozeanbodenbildung. Wir prüfen zuerst die Dehnung mit [C1](#c1). Für einen Aufbruch und neue ozeanische Kruste gelten zusätzlich [C2](#c2) und [C3](#c3). Ob und wie schnell der Graben selbst wandert, geben wir anfangs vor.

**D4 · Welche Platten grenzen jetzt aneinander?** Vor Südchile trifft ein aktiver Rücken auf einen Graben. [Bohrungen am chilenischen Tripelpunkt](https://www.usgs.gov/publications/tectonics-and-geology-spreading-ridge-subduction-chile-triple-junction-a-synthesis) belegen Verformung über der abgetauchten Rückenachse. [Azúa et al. 2025, Abschnitt 2](https://agupubs.onlinelibrary.wiley.com/doi/full/10.1029/2025GL115019) beschreiben, wie nacheinander einzelne Rückenabschnitte unter Südamerika geraten. Wir verfolgen auf der Kugel, wie der Treffpunkt am Graben entlangwandert. Auf beiden Seiten prüfen wir, zu welcher Platte der ankommende Boden gehört und wann er entstanden ist. Was tiefer unter der Oberplatte mit dem Rücken geschieht, lassen wir vorerst offen.

**D5 · Was ist wirklich gewechselt?** Wandert ein Graben, bleibt dieselbe Grenze aktiv. Für einen [Grabensprung](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#subductionjumping) müssen wir an einer anderen Stelle einen neuen Beginn nach den Kriterien von D1 nachweisen. Für eine [Umkehr](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#polarityreversal) muss Material von der zuvor oberen Seite abtauchen. Beides kann zusammen auftreten. Wie lange der Zufluss ausbleiben muss und welche weiteren Anzeichen das Ende einer Zone belegen, ist offen.

- Mit [B3](#b3) prüfen wir, wie weit der Druck nach einer Kollision reicht. In den [Modellen von Zhong et al. 2020, Abschnitt 5](https://agupubs.onlinelibrary.wiley.com/doi/full/10.1029/2019JB019288) begünstigen fortgesetzter Druck und eine Schwächezone den Beginn einer neuen Subduktion am benachbarten Rand. [Almeida et al. 2022 (PDF)](https://research.vu.nl/ws/files/216014241/Polarity_reversal_subduction_zone_initiation_triggered_by_buoyant_plateau_obstruction.pdf#page=6) finden nach der Ankunft eines ozeanischen Plateaus nur in einem Teil ihrer Versuche eine Umkehr. Wir prüfen deshalb auch den Fall, dass kein neuer Graben entsteht.
- **Gegenprobe auf der Karte** · [GPlates](https://www.gplates.org/docs/gpgim/#gpml:SubductionPolarityEnumeration) bezeichnet die Seite der Oberplatte als links oder rechts in Zeichenrichtung der Linie. Kehren wir nur die Punktreihenfolge um, wechselt die Seitenangabe. Dieselbe Platte muss oben bleiben.

## E Kollision und Gebirge

**Unser Plan** · Zwei Kontinentalränder bewegen sich auf der Kugel aufeinander zu. Ein Vorsprung berührt die Gegenseite zuerst. Wir verfolgen, wo sich die Kruste auf beiden Seiten verformt und was nach der Entlastung davon bleibt. Ein erster Berührungspunkt allein erzeugt noch keinen Gebirgsgürtel.

- **Wir geben vor**, wie die Ränder geformt sind, wie dick und fest die Kruste anfangs ist und wie sich die Platten fern vom Kontakt bewegen.
- **Wir messen** an beiden Rändern, wo sich die Kruste verkürzt, seitlich ausweicht oder unter den anderen Rand schiebt. Wie sich die Verkürzung verteilt und wie weit sie ins Hinterland reicht, soll sich aus der Belastung und den Materialeigenschaften ergeben.
- **Offen bleibt**, unter welchen Bedingungen die Kruste bricht oder sich unterschiebt und ab wann mehrere verformte Bereiche als ein Gebirgsgürtel gelten. Wir untersuchen zuerst die Krustendicke. Gipfelhöhe und Abtrag gehören zu [H3](#h3).

### Reihenfolge der Kollisionsversuche

[E1](#e1) liefert Ort und Zeitpunkt der ersten Berührung. Mit diesem Zustand beginnt [E2](#e2). Wenn beide Versuche funktionieren, kombinieren wir sie mit dem aktiven Graben aus [D1](#d1) zum [Teilkontakt D2](#teilkontakt-am-graben). [Schräger Kontakt](#e3) und [Gebirgswachstum](#e4) lassen sich ab E2 unabhängig voneinander untersuchen. Für die [Gebirgsspur](#e5) verfolgen wir die Stücke aus E4 weiter.

| Feature | Braucht direkt | Was wir untersuchen | Woran wir es prüfen |
|---|---|---|---|
| **E1** Erste Berührung<a id="e1" name="e1"></a> | [A3](#a3) | Wann und wo treffen sich die Kontinentalränder zuerst? | Der Vorsprung berührt die Gegenseite, während die Nachbarabschnitte noch Abstand haben. Zeitschritt und Abstand der Randpunkte einzeln verkleinern. Ort und Zeitpunkt der Berührung müssen sich stabilisieren. |
| **E2** Beide Kontinentalränder<a id="e2" name="e2"></a> | [B3](#b3), [B4](#b4), [E1](#e1) | Welche Teile beider Seiten geben nach und wohin gelangt die Kruste? | An beiden Rändern und im Hinterland dieselben Materialpunkte verfolgen. Spiegeln wir Geometrie, Material und Antrieb gemeinsam, muss sich auch die Verformung spiegeln. |
| **E3** Schräger Kontakt<a id="e3" name="e3"></a> | [E2](#e2) | Wie unterscheiden wir Gleiten am Rand von seitlichem Ausweichen im Inneren? | Bei gleichem Vorschub quer zum Rand eine Bewegung entlang des Randes hinzufügen. Den Versatz am Kontakt und die Formänderung innerhalb beider Seiten getrennt messen. |
| **E4** Gebirgswachstum<a id="e4" name="e4"></a> | [E2](#e2) | Wo und wann wird die Kruste dauerhaft dicker? | Gleich weit vorschieben, einmal durchgehend und einmal mit Entlastung dazwischen. In beiden Fällen die betroffene Fläche und die verbliebene Verdickung nach Entlastung messen. |
| **E5** Bleibende Gebirgsspur<a id="e5" name="e5"></a> | [E4](#e4) | Was passiert, wenn sich der Kontakt verlagert oder endet? | Die entlasteten Stücke starr weiterdrehen. Ihre Spur muss mitwandern, ohne dass dadurch weitere Stauchung entsteht. |

### Was wir bei der ersten Kollision sehen wollen

**E1 · Erstkontakt auf der Kugel.** Wir prüfen den Abstand der [Krustenränder](#b1). Wo die Küste verläuft, hängt auch vom Meeresspiegel ab. [Wu et al. 2007, Abschnitt 5.2](https://agupubs.onlinelibrary.wiley.com/doi/10.1029/2006TC002051) unterscheiden für Indien und Eurasien den ersten Kontakt der kontinentalen Krustenblöcke vom späteren Verschwinden des Meerwassers zwischen ihnen.

**Rechenprobe mit frei gewählten Werten** · Zwei kreisförmige Flächen haben auf der Kugel je 100 km Radius, entlang der Oberfläche gemessen. Ihre Mittelpunkte liegen am Äquator 275 km auseinander. Die westliche Fläche bewegt sich dort mit 20 mm/Jahr nach Osten, die östliche mit 10 mm/Jahr nach Westen. Für diese Geometrieprobe endet die Bewegung bei Berührung.

Die Lücke ist 75 km breit und schließt sich um 30 km pro Million Jahre. **Nach 2,5 Mio. Jahren berühren sich die Ränder in genau einem Punkt.** Er liegt 150 km östlich der Startposition des westlichen Mittelpunkts.

Bei Schritten von einer Million Jahren liegt die Berührung mitten im dritten Schritt. Ließen wir beide Flächen bis zum Schrittende starr weiterlaufen, würden sich ihre Ränder am Äquator bereits um 15 km überlappen. Im kombinierten Versuch berechnen wir deshalb die zweite Hälfte dieses Schritts schon mit der Verformung aus [E2](#e2).

**Gegenprobe** · Wir drehen die Anordnung samt Bewegungsachse an den 180. Längengrad und an den Nordpol. Der Kontakt muss zur selben Zeit am entsprechend gedrehten Ort eintreten. Bei einem Vorsprung variieren wir zusätzlich die Abstände der Stützpunkte und prüfen, ob der Kontaktort stabil bleibt.

**E2 · Was beim weiteren Vorschub passiert.** Wir markieren auf beiden Seiten kleine Dreiecke an der Kontaktstelle, an den Flanken und im Hinterland. Auf der Kugel verfolgen wir ihre Form und Fläche. Im Querschnitt verfolgen wir dieselben Stücke, auch wenn eines unter das andere gerät. [Seismische Profile aus dem Himalaya und Tibet, Dey et al. 2024, Abb. 8 und 9](https://agupubs.onlinelibrary.wiley.com/doi/10.1029/2023JB028292) zeigen, wie indische Kruste unter tibetische reicht. Die [GPS-Auswertung von Wang und Shen 2020, Abb. 4b](https://agupubs.onlinelibrary.wiley.com/doi/full/10.1029/2019JB018774) zeigt für den Messzeitraum deutliche Flächenabnahme am Himalaya und geringe Flächenänderung in weiten Teilen Zentraltibets.

Wir ändern nur die elastische Steifigkeit einer Seite und vergleichen die Abstände der Marken vom Kontakt bis ins Hinterland. Bewegen sich weit entfernte Marken gemeinsam, ohne ihre Abstände zu ändern, zeigt das dort keine Stauchung. Ob die ganze Platte langsamer wird, prüfen wir in [A4](#a4).

[Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#collidingcontinents) zeichnet die betroffenen Ränder von Hand um. Für unseren Versuch muss sich jede Änderung am Rand anhand der Marken erklären lassen. Verschwindet eine Marke von der Oberfläche, suchen wir sie im Querschnitt. Jedes Stück zählt [genau einmal](#b5).

### Seitliche Bewegung, Gebirgswachstum und bleibende Spuren

**E3 · Was bewegt sich seitwärts?** [Lamb und Smith 2013, Abschnitt 7.1](https://agupubs.onlinelibrary.wiley.com/doi/10.1002/jgrb.50221) beschreiben für die Südinsel Neuseelands sowohl seitlichen Versatz an der Alpine Fault als auch Verkürzung quer dazu. Die [Bewegung längs der Grenze](https://gplates.github.io/GPlates/pygplates/stable/generated/pygplates.PlateBoundaryStatistic.html#pygplates.PlateBoundaryStatistic.convergence_velocity_parallel) allein verrät noch nicht, wo der Versatz aufgenommen wird.

Für die Gegenprobe legen wir die Grenze auf den Äquator. Beide Seiten gleiten dort reibungsfrei in entgegengesetzte Richtungen, ohne sich anzunähern. Gegenüberliegende Marken versetzen sich. Innerhalb jeder Seite bleiben Form, Fläche und Dicke der markierten Stücke gleich.

Dann vergleichen wir bei gleichem Vorschub quer zum Rand einen frontalen und einen schrägen Zusammenstoß. Gleiten an einer Störung erkennen wir am Sprung zwischen benachbarten Marken. Bei verteilter Scherung ändern sich die Winkel der Dreiecke, selbst wenn ihre Fläche gleich bleibt. Weicht ein ganzer Block aus, können seine inneren Abstände gleich bleiben. Deshalb verfolgen wir auch seinen Weg relativ zum Hinterland.

**E4 · Wann wächst ein Gebirge?** [Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#addingorogenies) zeichnet nach der Kollision einen Gürtel über die verformten Gebiete. Wir wollen seine Ausdehnung Schritt für Schritt aus dem Material ableiten. [Long et al. 2012](https://agupubs.onlinelibrary.wiley.com/doi/full/10.1029/2012TC003155) rekonstruieren für Bhutan Phasen unterschiedlich schneller Verkürzung. [Ding et al. 2022, S. 29 (PDF)](https://par.nsf.gov/servlets/purl/10411889#page=29) zeigen in ihrer Übersicht, dass sich Teile Tibets zu unterschiedlichen Zeiten hoben.

Wir halten für jedes Stück fest, wie sich seine [Fläche](https://gplates.github.io/GPlates/pygplates/stable/generated/pygplates.Strain.html#pygplates.Strain.get_dilatation) und Dicke ändern. Wie viel davon bleibt, prüfen wir nach dem Abbau der Last. Auch bei festgehaltenen Rändern kann weiterhin Druck anliegen ([B4](#b4)). In der rein elastischen Gegenprobe muss das Stück nach vollständiger Entlastung wieder seine ursprüngliche Dicke erreichen. Im Schnitt unterscheiden wir ein dicker gewordenes Stück von mehreren übereinanderliegenden Stücken.

**Rechenprobe · Auf der Karte bleiben 800 km² sichtbar.** Ein abgeschlossenes Stück mit 1 000 km² Fläche und 32 km mittlerer Dicke hat in der Näherung aus [B5](#b5) ein Volumen von 32 000 km³. Wir halten Masse und Dichte konstant.

- **Gestaucht** · Verkleinert sich die gesamte Fläche des Stücks auf 800 km², steigt seine mittlere Dicke auf **40 km**.
- **Teilweise verdeckt** · Gleiten 200 km² unverformt unter den Nachbarn, hat das Stück insgesamt weiter 1 000 km² und bleibt **32 km** dick. Im Querschnitt liegen dort zwei Stücke übereinander.

Auch seitliches Ausweichen kann eine Verkürzung ausgleichen. Bleibt dabei die Fläche gleich, bleibt auch die mittlere Dicke gleich. Welche Höhe sich an der Oberfläche ergibt, untersuchen wir getrennt in [H3](#h3).

**E5 · Was bleibt, wenn der Kontakt wandert?** [Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#extroversion) beschreibt Gebirgsreste fern von aktiven Plattengrenzen. Unter den Blue Ridge Mountains in den südlichen Appalachen fanden [Hopper et al. 2016](https://agupubs.onlinelibrary.wiley.com/doi/full/10.1002/2016GL071005) eine für die heutige Höhe auffallend mächtige Krustenwurzel. Wir unterscheiden deshalb drei Fragen.

- **Wo findet gerade Stauchung statt?** Wir messen die Verkürzung im aktuellen Zeitschritt.
- **Wo liegt heute dickere Kruste?** Wir verfolgen die Dicke der einzelnen Stücke und ihre Überlagerung im Schnitt.
- **Wo wurde die Kruste früher verformt?** Die Zeiträume bleibender Verformung bleiben den beteiligten Stücken zugeordnet, auch wenn sie weiterwandern.

Verlagert sich die Stauchung, muss die bisherige Spur bei den schon verformten Stücken bleiben. Eine neue Spur kommt dort hinzu, wo sich weiteres Material dauerhaft verformt.

**Von der Geschichte zum Gelände** · In [Worldbuilding Pasta, Teil VIIc · Schritt 2](https://worldbuildingpasta.blogspot.com/2023/03/an-apple-pie-from-scratch-part-viic.html#step2interpretingthetectonichistory) verfolgt der Autor Krustenstücke durch verschiedene Zeitabschnitte. Er zeichnet für Stauchung, Dehnung und seitliche Verschiebung eigene Einflussgebiete ein und schätzt deren Ausdehnung teilweise von Hand. Daraus entwirft er in der [ersten Geländeskizze](https://worldbuildingpasta.blogspot.com/2023/03/an-apple-pie-from-scratch-part-viic.html#firstsketch) unter anderem verzweigte Gebirgskämme.

**Unsere Gegenprobe** · Zwei Regionen liegen heute gleich weit von einer ruhenden Grenze entfernt. Nur eine wurde früher dauerhaft gestaucht. Können wir sie anhand der Materialgeschichte unterscheiden, auch nachdem beide Regionen mit der Platte weitergewandert sind? Wie sich diese Spur auf die heutige Höhe auswirkt, bleibt eine eigene Frage für [H3](#h3).

Die [Gebirgsgürtel in GPlates](https://www.gplates.org/docs/gpgim/#gpml:OrogenicBelt) geben uns einen Begriff für die Kartendarstellung. Für den ersten Versuch zeigen wir die Verformung und die Dicke als kontinuierliche Werte. Welche Schwelle einen Gürtel auf der Karte abgrenzt, bleibt offen. Eine Änderung der Darstellung darf die Bewegung und die Materialbilanz nicht beeinflussen.

### Teilkontakt am Graben

**Zusammenspiel von [D1](#d1) und [E2](#e2)** · Bei [Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#complexcollisions) stoßen zwei Abschnitte bereits zusammen, während daneben noch ein Meeresbecken offen bleibt. In unserem Versuch sitzt ein Kontinentalfragment auf einer Platte, die auch Ozeanboden trägt. Was geschieht, wenn seine Spitze den gegenüberliegenden Kontinentalrand erreicht und an den Flanken noch Ozeanboden abtaucht?

- **Vorn** können beide Seiten kürzer und dicker werden. Ein Teil der Kruste kann unter den anderen Rand gleiten. In den [Modellen von Erdős et al. 2025, Abb. 9](https://agupubs.onlinelibrary.wiley.com/doi/full/10.1029/2024JB029509) tauchen Fragmente ab oder verbinden sich teilweise bis weitgehend mit der Oberplatte. Dabei kann sich obere Kruste von ihrer Unterlage lösen.
- **An den Flanken** kann noch Ozeanboden abtauchen, während vorn schon Kontinente zusammenstoßen. In [Laborversuchen von Boutelier et al. 2012 (Konferenzbeitrag, PDF)](https://meetingorganizer.copernicus.org/EGU2012/EGU2012-6539.pdf) verformten sich benachbarte Abschnitte einer Bogen-Kontinent-Kollision gemeinsam. Selbst bei einer rechtwinkligen Ecke entstand dort keine durchgehende seitliche Störung. [GPS-Messungen in Ostindonesien](https://openresearch-repository.anu.edu.au/server/api/core/bitstreams/88a25e71-60cc-4f25-b374-cc79c59436b1/content#page=1) zeigen, wie dort Überschiebungen, Blockdrehung und seitlicher Versatz zusammenwirken.
- **Hinter dem Fragment** folgt zunächst der Ozeanboden derselben Platte. Wird das Fragment aufgehalten, kann die Platte langsamer werden oder sich verformen. Ob an der Rückseite eine neue Subduktion beginnt, hängt in den [Modellen von Zhong et al. 2020, Abschnitt 5](https://agupubs.onlinelibrary.wiley.com/doi/full/10.1029/2019JB019288) unter anderem von anhaltendem Antrieb und Schwächezonen ab. [Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#subductionjumping) zeigt diesen möglichen Grabensprung.

**Woran erkennen wir eine Störung an der Flanke?** Die Form der Grenzlinie allein reicht dafür nicht aus. Wir vergleichen die Wege benachbarter Materialpunkte auf beiden Seiten. Verteilt sich die Verformung über eine Zone, prüfen wir deren Breite. Bei einem bleibenden Sprung suchen wir den Bruch und messen den Versatz. Bleibt der Sprung ohne Erklärung, ist die gemeinsame Prüfung gescheitert.

**Gegenprobe für [D2](#d2)** · Wir beginnen mit einem vorgegebenen Fragment. Die gleiche Kontaktregel gilt vor seiner Spitze und an beiden Flanken. Wie sich das Fragment löst und später anwächst, untersuchen wir in [F1](#f1). Ob es eine eigene Platte bildet, prüfen wir mit [F5](#f5).

| Frage | Kombination | Gegenprobe |
|---|---|---|
| Wo beginnt der Kontakt und wie reagieren die Flanken? | [E1](#e1) → [E2](#e2), bei schrägem Kontakt zusätzlich [E3](#e3) | Ohne seitlichen Vorschub prüfen, ob sich das Material trotzdem seitlich verlagert. Gleiten an einer Grenze und Bewegung im Inneren getrennt messen. |
| Wo taucht weiterhin Ozeanboden ab? | [D1](#d1) und [E2](#e2) → [D2](#d2) | Im Vergleichsfall trägt die Platte von Anfang an durchgehend Ozeanboden. Der Zufluss am Graben muss dann dem Einzelversuch zur Subduktion entsprechen. |
| Ändert sich die Bewegung der ganzen Platte? | [A1](#a1) und [E2](#e2) → [A4](#a4) | Bei gleichem Kontakt einen Lauf mit festem Tempo und einen mit vorgegebenem Antrieb vergleichen. |
| Wächst das Fragment ganz oder teilweise an? | [F1](#f1), danach [F2](#f2) | Die Bindung zur Unterlage ändern. Auch bei gleichem Kartenumriss prüfen, welche Kruste mit welcher Platte mitwandert. |
| Entsteht auf der Rückseite ein neuer Graben? | [D2](#d2) mit [D5](#d5) | Nach dem Anwachsen dieselben Bodenstücke verfolgen. Ohne Relativbewegung quer zum Graben darf dort kein neuer Ozeanboden die Grenze überqueren. |

Eine Umschließung im Kartenbild wirft zwei getrennte Fragen auf. Wo blieb der Ozeanboden zwischen den Flanken? Bewegt sich das Fragment inzwischen mit der aufnehmenden Platte oder bildet es eine [eigene Platte](#wann-ist-ein-block-eine-mikroplatte)? Ein Plattenwechsel, eine bleibende Naht und eine neue Subduktionszone brauchen jeweils einen eigenen Nachweis.

## F Plattenwechsel und Geschichte

Der [Modellvorschlag zur Materialgeschichte](docs/konzept/materialgeschichte.md) verfolgt dieselbe Marke durch Randverfeinerung, Netzwechsel und einen vorgegebenen Plattenwechsel. Bei einer Teilung prüfen wir auch die Masse des Stücks, auf dem keine Marke liegt.

**Unser Plan** · Wir markieren ein Stück Kruste und verfolgen es vom Aufbruch bis zur Kollision. Es kann sich von einem Kontinent lösen, mit einer größeren Platte weiterwandern und später teilweise an eine andere anwachsen. Ob es zwischendurch eine eigene Platte bildet, prüfen wir unabhängig davon.

- **Wir geben vor**, welche Stücke zu Beginn zusammenhängen und wie wir sie im Einzelversuch bewegen oder belasten.
- **Wir halten getrennt fest**, woher jedes Stück stammt, mit welcher Platte es sich gerade bewegt und welche Grenzen früher dort verliefen. Bei einem Wechsel bleiben Herkunft und Bildungszeit erhalten. Wir ergänzen, wann sich die Zuordnung für welchen Teil geändert hat und woran wir das erkennen.
- **Offen bleibt**, wie lange eine eigene Bewegung anhalten muss und wie viel Verformung im Inneren noch zu einer gemeinsamen Plattendrehung passt. Bis wir das beurteilen können, kennzeichnen wir die Zuordnung als unsicher.

### Reihenfolge der Versuche in F

**Wir beginnen mit [F5](#f5).** Ein markierter Kreis im Ozeanboden genügt als erste Probe. Am [Tripelpunkt](#f3) brauchen wir dieselbe Prüfung. Davon unabhängig folgen wir in [F1](#f1) einem Kontinentalfragment und belasten in [F2](#f2) die Naht einer früheren Kollision. Für die [Ozeanzyklen](#f4) kombinieren wir Aufbruch, Neubildung und Abtauchen von Ozeanboden.

| Feature | Braucht direkt | Was wir untersuchen | Woran wir es prüfen |
|---|---|---|---|
| **F1** Kontinentalfragmente<a id="f1" name="f1"></a> | [C2](#c2), [E2](#e2) | Wann trennt sich das Stück vom Kontinent? Was wächst später am anderen Rand an? | Marken an der Oberfläche und in der Tiefe verfolgen. Die Bindung zur Unterlage ändern und für jeden Teil prüfen, womit er weiterwandert. |
| **F2** Alte Nähte<a id="f2" name="f2"></a> | [F1](#f1) | Reißt der Kontinent erneut an der Naht auf? | Die Naht zuerst nur markieren, dann dort die Festigkeit verringern. Vergleichen, wo die Dehnung beginnt und wo die Verbindung schließlich abreißt. |
| **F3** Platten am Tripelpunkt<a id="f3" name="f3"></a> | [C3](#c3), [F5](#f5) | Verschiebt sich der Treffpunkt dreier Grenzen oder entsteht eine weitere Platte? | Für jeden neuen Streifen Boden die Nachbarn und die Bewegung bestimmen. Lücken und doppelt zugeordnete Flächen auf der Kugel suchen. |
| **F4** Ozeanzyklen<a id="f4" name="f4"></a> | [C2](#c2), [C5](#c5), [D1](#d1) | Welches Becken schließt sich, wenn mehrere gleichzeitig Boden bilden und verlieren? | Für jedes Becken die neu gebildete und die abgetauchte Fläche messen. An den Rändern prüfen, welche Abschnitte sich schon berühren und wo noch Ozeanboden liegt. |
| **F5** Mikroplatten<a id="f5" name="f5"></a> | [A3](#a3), [B3](#b3), [B4](#b4) | Wann bewegt sich ein Block eigenständig? Wann gehört er wieder zum Nachbarn? | Bei gleichem Umriss die Wege der Marken im Inneren und entlang des gesamten Randes vergleichen. |

### Wann ist ein Block eine Mikroplatte?

**F5 · Drei Bewegungen mit demselben Umriss.** Auf einer Kugel mit 6 371 km Radius markieren wir einen kreisförmigen Bereich mit 150 km Radius. Wir betrachten ihn von der umgebenden Platte aus. Der Mittelpunkt und der Kreis bleiben in allen drei Proben am selben Ort. Zwei Marken liegen anfangs in derselben Richtung, 50 und 100 km vom Mittelpunkt entfernt.

1. **Der Bereich wandert mit der Umgebung.** Auch die Marken bleiben relativ zur Umgebung stehen. Eine eingezeichnete Kreislinie allein begründet keine neue Platte.
2. **Der Bereich dreht sich als Ganzes.** Wir drehen ihn in einer Million Jahren um 6°. Die Drehachse geht durch den Mittelpunkt der Kugel und die Mitte der markierten Fläche. Die Marken legen auf ihren Kreisbahnen rund **5,2 und 10,5 km** zurück. Ihr Abstand bleibt 50 km. Am Rand gleitet der Block an der Umgebung entlang.
3. **Der Bereich verformt sich.** Bis 100 km Entfernung von der Mitte nimmt der Drehwinkel gleichmäßig von 0° auf 6° zu. Von dort bis zum Rand beträgt er 6°. Der Rand bewegt sich genau wie in der zweiten Probe. Die innere Marke dreht sich aber nur um 3°, die äußere um 6°. Ihr Abstand wächst um rund **137 m**.

Die Zahlen sind frei gewählt. An diesen bekannten Bewegungen prüfen wir zuerst, ob wir die drei Fälle erkennen. Danach wenden wir dieselbe Prüfung auf die berechneten Bewegungen aus [B3](#b3) und [B4](#b4) an. Ist der Messfehler so groß wie die Abstandsänderung, reicht dieses Markenpaar allein für die Unterscheidung kaum aus.

Wir bestimmen die Drehung aus mehreren verteilten Marken und prüfen sie an weiteren, die wir dafür zurückgehalten haben. Erklärt eine eigene Drehung deren Wege über längere Zeit besser als die der Nachbarn? Bleiben die inneren Abstände weitgehend erhalten? Umschließen aktive Grenzen das Gebiet? Wenn alle drei Befunde zusammenpassen, behandeln wir den Block im Versuch als eigenständige kleine Platte. Dieselbe Prüfung gilt für kontinentale und ozeanische Kruste.

**Gegenprobe** · Wir unterbrechen die relative Drehung der zweiten Probe kurz und setzen sie dann fort. Die kurze Ruhephase darf keine Vereinigung auslösen. In einem zweiten Lauf bewegt sich der Block dauerhaft mit der Umgebung und die Grenze erlischt. Dann endet seine eigenständige Bewegung. Seine bisherige Geschichte bleibt erhalten.

[Worldbuilding Pasta, Kommentar vom 20. Dezember 2022](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html?showComment=1671540377608#c4090984967373935875) beschreibt den fließenden Übergang zu Blöcken in einer breiten Verformungszone. [Naar und Hey 1991, S. 7961 (PDF)](https://geodynamicsprogram.whoi.edu/wp-content/uploads/sites/14/2018/10/Naar_and_Hey_1991_250044.pdf#page=1) rekonstruieren für die ozeanische Oster-Mikroplatte Phasen mit innerer Verformung und weitgehend starrer Drehung. [Saria et al. 2014, Abschnitt 5.2](https://agupubs.onlinelibrary.wiley.com/doi/10.1002/2013JB010901) prüfen für Ostafrika, wie gut sich die Messdaten mit unterschiedlich vielen eigenständig bewegten Platten erklären lassen.

In GPlates passen dazu die [geschlossene Plattengrenze mit Platten-ID](https://www.gplates.org/docs/gpgim/#gpml:TopologicalClosedPlateBoundary) und das [verformbare Netz](https://www.gplates.org/docs/gpgim/#gpml:TopologicalNetwork). Einen eigenen Typ `Microplate` führt das Register nicht.

### Welche Kruste wächst am anderen Kontinent an?

**F1 · Die Geschichte des Materials.** Ein [Kontinentalfragment](https://www.gplates.org/docs/gpgim/#gpml:ContinentalFragment) ist ein abgetrenntes Stück kontinentaler Kruste. Beim Mikrokontinent Jan Mayen rekonstruieren [Peron-Pinvidic et al. 2012](https://academic.oup.com/gji/article/191/2/413/640493) zwei zeitlich versetzte Aufbrüche an seinen Flanken. In [C2](#c2) verfolgen wir, wo die letzte Verbindung zum Ausgangskontinent abreißt. Solange noch eine Brücke aus kontinentaler Kruste besteht, ist die Trennung unvollständig. Eine Überflutung allein ändert daran nichts.

Bei der [Anlagerung eines Inselbogens](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#islandarcaccretion) vergibt Worldbuilding Pasta in der [GPlates-Anleitung](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#collidingcontinents) die Platten-ID des aufnehmenden Kontinents. Beim [Kontinentalfragment](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#subductionjumping) prüfen wir zuerst, welche Teile nach dem Kontakt mit welchem Rand weiterwandern. In den [Modellen von Erdős et al. 2025, Abb. 9](https://agupubs.onlinelibrary.wiley.com/doi/full/10.1029/2024JB029509) begünstigt eine schwache Schicht unter dem Fragment die Ablösung von der Unterlage. Auch mit dieser Schwäche kann das Fragment abtauchen.

**Gegenprobe für den [Teilkontakt](#teilkontakt-am-graben)** · Eine Marke nahe der Oberfläche und eine tiefer darunter erreichen gemeinsam den Rand. Wandert die obere dauerhaft mit der aufnehmenden Platte, während die untere weiter mit der ursprünglichen Platte abtaucht, darf nur der obere Teil die Zuordnung wechseln. Dafür müssen wir die Trennfläche zwischen beiden nachweisen und die übrige Kruste [genau einmal](#b5) erfassen. Bei bloßer Überdeckung bleibt die Zuordnung beider Marken erhalten. Ob der Kontakt an der Rückseite einen [neuen Graben](#d5) auslöst, bleibt eine eigene Frage.

**F2 · Wo reißt die Kruste später auf?** Eine [Naht](https://www.gplates.org/docs/gpgim/#gpml:Suture) hält fest, wo Krustenblöcke verschiedener Platten bei einer Kollision zusammengewachsen sind. Wir verfolgen die Naht mit den beteiligten Stücken weiter. Trennen sich die Ränder gleich nach dem [ersten Kontakt](#e1) wieder, darf dort keine Naht zurückbleiben. [Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#introversion) beschreibt auch Aufbrüche nahe einer früheren Naht. In den [Modellen von Erdős, Buiter und Tetreault 2025, Abb. 7](https://se.copernicus.org/articles/16/841/2025/#section4) konzentriert sich die Dehnung bei kleinen, kühlen Gebirgen häufig an den Nähten. In großen, warmen Gebirgen entstehen auch abseits davon neue Scherzonen.

Wir ziehen die vereinigten Blöcke wieder auseinander. Bleibt die [Festigkeit](#b2) überall gleich, muss der Versuch mit und ohne eingezeichnete Naht gleich verlaufen. Erst danach schwächen wir das Material entlang der Naht. Kommt es zum Bruch, messen wir seinen Abstand zur Naht. Bei einem versetzten Bruch prüfen wir, mit welcher Seite die Kruste zwischen den beiden Linien weiterwandert.

### Was passiert am Treffpunkt dreier Rücken?

**F3 · Wann kommt eine vierte Platte dazu?** Im Grundversuch treffen drei Ozeanrücken unter Winkeln von je 120° aufeinander. Alle drei spreizen sich gleich schnell und symmetrisch. An jedem Rücken wächst nach [C3](#c3) Boden auf den beiden benachbarten Platten. Wir prüfen, ob der Treffpunkt so wandern kann, dass er auf allen drei Achsen zugleich bleibt ([Fouch, S. 7, PDF](https://earthweb.ess.washington.edu/brown/downloads/ESS403/Triple_Junctions.pdf#page=7)). Wie in [pyGPlates](https://gplates.github.io/GPlates/pygplates/stable/generated/pygplates.ResolvedTopologicalSection.html#pygplates.ResolvedTopologicalSection.get_shared_sub_segments) betrachten wir die gemeinsam genutzten Grenzabschnitte. Im symmetrischen Fall muss jeder neue Streifen zu genau einer der drei Platten gehören. Am Treffpunkt darf keine Fläche fehlen oder doppelt zählen.

Am Rodrigues-Tripelpunkt im Indischen Ozean deuten [Jegen et al. 2026](https://agupubs.onlinelibrary.wiley.com/doi/10.1029/2025GL120251) die Verteilung der Erdbeben als Hinweis auf eine schrittweise Verlagerung der Rückenachse. Wir versetzen im Versuch eine Achse und verfolgen, welche Abschnitte danach noch zusammentreffen. Ein wandernder Treffpunkt allein belegt keine vierte Platte.

**Erweiterung** · [Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#triplejunctionoceanplateformation) beschreibt die Entstehung einer neuen Ozeanplatte. Die dort zitierte [Rekonstruktion von Boschman und van Hinsbergen 2016, Abb. 3, PDF](https://www.geologist.nl/wp-content/uploads/2016/11/2016_Boschman_SciAdv.pdf#page=4) enthält einen wichtigen Zwischenschritt. Ein Grabenabschnitt wird immer kürzer. Kurzzeitig treffen drei Transformstörungen aufeinander. Dann entstehen neue Rücken um die junge Pazifische Platte.

Für diese Erweiterung brauchen wir zusätzlich [Transformgrenzen](#c4) und [Subduktion](#d1). Bleibt zwischen den Flächen ein Dreieck frei, verfeinern wir zuerst Netz und Zeitschritt getrennt. Schrumpft die Lücke bei gleicher Ausgangslage und gleichem Beobachtungszeitpunkt gegen null, spricht das für einen Rechenfehler. Für eine neue Ozeanplatte in diesem Szenario müssen wir die Bildung von Boden, eine eigene Bewegung und aktive Grenzen nach [F5](#f5) belegen.

### Welcher Ozean schließt sich?

**F4 · Zwei Becken gleichzeitig verfolgen.** Wir markieren vor dem Aufbruch den Boden im äußeren Ozean. Zwischen den auseinanderdriftenden Kontinenten öffnet sich ein innerer Ozean. Beide können neuen Boden bilden. Wir verfolgen für jeden Streifen sein Ursprungsbecken, seinen [Bildungszeitpunkt](#c5) und seine heutige Lage. Auch im äußeren Ozean kann junger Boden entstehen.

Bei der [Introversion](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#introversion) schließt sich der innere Ozean, bei der [Extroversion](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#extroversion) der äußere. Die [Modellrechnungen von Yoshida und Santosh 2014](https://ccj.pku.edu.cn/article/info?aid=332304649) zeigen auch Kombinationen. Wir erfassen an jedem Rücken die Neubildung und an jedem [Graben](#d1) den abtauchenden Boden. Wechselt ein Streifen zwischen zwei Becken, verbuchen wir den Abgang in einem und den Zugang im anderen. Die Herkunft bleibt erhalten.

**Gegenprobe** · In einem einfachen Modellbecken liegen anfangs 1 000 km² Ozeanboden. Der gesamte markierte Boden taucht im Lauf des Versuchs ab. Gleichzeitig entstehen dort 1 000 km² neuer Boden. Ohne weitere Zu- und Abflüsse oder Flächenänderungen bleiben 1 000 km² übrig. Wir prüfen die Schließung Abschnitt für Abschnitt entlang der Kontinentalränder. Wo noch Ozeanboden dazwischenliegt, bleibt ein Restbecken bestehen.

## G Karte und Bedienung

**Unser Plan** · Im [Grabenversuch](#d1) liegen zu Beginn zwei Marken auf dem Ozeanboden. Nach einer Million Jahren ist an der Oberfläche nur noch eine zu sehen. Wir wollen die andere im Schnitt auswählen, zum Zeitpunkt ihres Abtauchens springen und prüfen, was bei langsamerer Bewegung passiert wäre.

- **Wir verknüpfen Kugel, Querschnitt und Zeitleiste.** Eine Auswahl gilt in allen drei Ansichten. Die Zeit zählt ab Versuchsbeginn. Wege messen wir in Kilometern, Geschwindigkeiten in Millimetern pro Jahr.
- **Wir trennen Ansicht und Eingriff.** Kamera und Abspieltempo haben keinen Einfluss auf die Rechnung. Eine geänderte Vorgabe gilt ab dem gewählten Zeitpunkt in einem eigenen Vergleichslauf. Der ursprüngliche Verlauf bleibt erhalten.
- **Offen bleibt**, in welchen Abständen wir vollständige Zustände speichern müssen. Wir prüfen, wie genau wir einen Kontakt wiederfinden und wie lange der Sprung zu einem früheren Zeitpunkt dauert.

### Reihenfolge der Versuche in G

Zuerst müssen wir ein Stück Kruste zuverlässig wiederfinden ([G3](#g3)) und seine Vektorfläche auf der Kugel prüfen ([G4](#g4)). Dann zeigen wir die Bewegung an der Grenze ([G1](#g1)) und vergleichen zwei Verläufe ([G5](#g5)). Für die Eingriffe in [G2](#g2) brauchen wir zusätzlich eine Probe, die sich belasten und entlasten lässt.

| Feature | Braucht direkt | Was wir untersuchen | Woran wir es prüfen |
|---|---|---|---|
| **G1** Bewegung sichtbar machen<a id="g1" name="g1"></a> | [A3](#a3) | Wie schnell nähern sich die Platten an und wie schnell gleiten sie aneinander vorbei? | Die Wege zweier Marken verfolgen und die Bezugsplatte wechseln. Die Beträge der relativen Geschwindigkeit quer und längs zur Grenze müssen gleich bleiben. |
| **G2** Pause und Eingriffe<a id="g2" name="g2"></a> | [A1](#a1), [B4](#b4) | Was halten wir an und was wirkt weiter? | Von derselben belasteten Probe ausgehen. Zeit, Randbewegung, Druck und bleibende Verformung getrennt prüfen. |
| **G3** Ereignisse nachvollziehen<a id="g3" name="g3"></a> | [B1](#b1) | Welche Bedingung wurde an dieser Stelle erfüllt? Was fehlt am Nachbarpunkt? | Von der Marke zum Ereignis und zurückspringen. Die Werte vor und nach dem Übergang mit der geltenden Regel vergleichen. |
| **G4** Vektorflächen prüfen<a id="g4" name="g4"></a> | [A2](#a2), [B1](#b1) | Entsteht eine Kante im Material, in der Rechnung oder beim Zeichnen? | Darstellung, Rechennetz und Zeitschritt einzeln verfeinern. Dieselbe Fläche über den 180. Längengrad und über einen Pol drehen. |
| **G5** Zeitreise und Vergleich<a id="g5" name="g5"></a> | [G3](#g3) | Was ändert sich, wenn wir ab einem gewählten Zeitpunkt eine Eingabe ändern? | Erst unverändert wiederholen, dann nur ein Tempo ändern. Die Wege derselben Marken und die Zeitpunkte ihrer Ankunft vergleichen. |

### Warum fehlt eine Marke an der Oberfläche?

**G3 · Ein Stück oder einen Ort wählen.** Wie bei der [Auswahl in GPlates](https://www.gplates.org/docs/user-manual/Interacting_Features/#21-clicked-geometry-table) lassen sich übereinanderliegende Flächen einzeln auswählen. Mit **Stück verfolgen** bleibt die Marke an derselben Kruste. Mit **Ort festhalten** bleiben die Kugelkoordinaten im gewählten Bezugssystem fest. Wir sehen, welche Stücke die Messstelle passieren. In der ersten Probe aus [B1](#b1) heben wir nur den Meeresspiegel. Eine Marke kann unter Wasser geraten, ohne die Platte zu wechseln oder abzutauchen.

**Was zeigt der Eintrag?** Ein Ereignis nennt Zeitpunkt und Ort, beteiligte Stücke und Platten, die geprüfte Bedingung und die zugehörigen Messwerte. Von dort können wir den Zustand unmittelbar davor und danach aufrufen. Zu jeder betroffenen Marke können wir ihre Herkunft, die aktuelle Plattenzuordnung und den [Materialzustand](#b4) nachlesen. Ein Eingriff trägt den alten und den neuen Eingabewert. Tritt etwas nicht ein, zeigen wir die noch fehlende Bedingung. Wurde die Regel gar nicht ausgewertet, lautet der Hinweis **nicht geprüft**. Das folgt dem Grundgedanken von [W3C PROV](https://www.w3.org/TR/prov-dm/#concept-derivation), Ergebnisse auf die verwendeten Ausgangsdaten und den Vorgang zurückzuführen.

**Anwendung auf [D1](#d1)** · Der Ozeanboden bewegt sich mit 30 mm/Jahr nach Osten, der Graben mit 10 mm/Jahr in dieselbe Richtung. In dieser Probe taucht jede Marke beim Erreichen des Grabens ab. Die Marken kommen ihm um 20 km pro Million Jahre näher.

- **Erste Marke** · Anfangs 15 km vor dem Graben. Sie erreicht ihn nach **750 000 Jahren**. Ein Sprung zum Ereignis zeigt die Berührung. Danach finden wir die Marke unter der Oberplatte wieder.
- **Zweite Marke** · Anfangs 25 km vor dem Graben. Nach einer Million Jahren fehlen noch **5 km**. Die Anzeige nennt den Restabstand als Grund, warum die Marke noch an der Oberfläche liegt.

[Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#subductingoceancrust) beendet die Darstellung eines vollständig abgetauchten Abschnitts. Wir behalten seine Geschichte und kennzeichnen den Schnitt als schematisch, solange [D1](#d1) keine Tiefe berechnet. Selbst wenn die Wiedergabe nur Anfang und Ende der ersten Million Jahre zeigt, muss das Ereignis bei 750 000 Jahren anwählbar bleiben.

### Wie erkennt man die seitliche Bewegung?

**G1 · Pfeile für die Geschwindigkeit, Spuren für den Weg.** Wir setzen auf jeder Seite der Grenze eine Marke. Ihre Spuren verbinden frühere Positionen mit Zeitangaben. Zwischen den Marken lesen wir den Abstand auf der Kugel ab. Am ausgewählten Grenzpunkt zeigen drei beschriftete Pfeile, wie sich die beiden Platten und die Grenze selbst bewegen. Wir kennzeichnen, welche Werte vorgegeben und welche berechnet sind.

Die Ansicht nennt die Bezugsplatte wie bei den [Bewegungsbahnen in GPlates](https://www.gplates.org/docs/user-manual/MotionPaths/). [Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#checkingandfinalizingplatemotion) prüft das Tempo über einen Zeitraum. Wir zeigen die [örtliche Geschwindigkeit](#a2) und zerlegen die [Relativbewegung](https://gplates.github.io/GPlates/pygplates/stable/generated/pygplates.PlateBoundaryStatistic.html#pygplates.PlateBoundaryStatistic.convergence_velocity) wie in [A3](#a3).

**Rechenprobe mit frei gewählten Werten** · Die Grenze verläuft von Süden nach Norden. Westlich liegt Platte A, östlich Platte B. Am gewählten Ort bewegt sich B gegenüber A mit 20 mm/Jahr nach Westen und 15 mm/Jahr nach Süden. Das ergibt **25 mm/Jahr insgesamt**, davon **20 mm/Jahr Annäherung** und **15 mm/Jahr seitliche Bewegung**.

Der Schnitt quer zur Grenze zeigt die Annäherung. Gleichzeitig sehen wir auf der Kugel, wie B an A nach Süden vorbeigleitet. Verankern wir die Ansicht an B, gleitet A relativ zu B nach Norden. Die beiden Geschwindigkeitsbeträge bleiben gleich. Verlässt eine Marke die Schnittebene, zeigen wir auf der Kugel ihren Abstand zum Schnitt. Bei reinem Gleiten ändert sich der seitliche Versatz weiter, während die Annäherung null ist. Ob sich das Material dabei verformt, prüfen wir in [E3](#e3).

### Was bedeutet Stopp?

**G2 · Jede Schaltfläche nennt ihre Wirkung.** Wir verwenden keinen allgemeinen Schalter „Stopp“. Die Zeitsteuerung steht bei der Zeitleiste. Eingriffe in die Bewegung stehen bei der gewählten Platte oder Probe. Wir zeigen nur Eingriffe, die zur jeweiligen Vorgabe passen.

| Bedienung | Was geschieht mit der Zeit? | Was ändert sich an der Probe? |
|---|---|---|
| **Pause** | Die Modellzeit steht. | Der Zustand bleibt erhalten. Wir können die Kugel drehen und Marken auswählen. Beim Fortsetzen gelten dieselben Eingaben. |
| **Rand festhalten** | Die Zeit läuft weiter. | Bei vorgegebener Bewegung halten wir den Rand an seiner aktuellen Position im Bezugssystem des Versuchs. Es kann weiterhin Druck anliegen. |
| **Antrieb ausschalten** | Die Zeit läuft weiter. | Wir setzen das gewählte [äußere Drehmoment](#a1) auf null. Die übrigen Kräfte und Bindungen können die Platte weiter bewegen. |
| **Probe entlasten** | Die Zeit läuft weiter. | Wir bauen die äußere Drucklast ab und lassen den Rand zurückweichen. Wir messen, was zurückfedert und welche Verformung bleibt. |

Die Zeitsteuerung orientiert sich an [GPlates](https://www.gplates.org/docs/user-manual/Reconstructions/#slider). Für unsere Eingriffe ist der Unterschied zwischen [vorgegebener Verschiebung und aufgebrachter Last, Mercer, S. 8 (PDF)](https://courses.physics.illinois.edu/phys524/fa2023/phys524_units/6/6a.pdf#page=8) entscheidend. In der [Belastungsprobe aus B4](#b4) erwarten wir nach vollständiger Entlastung bei rein elastischem Material die ursprünglichen Abstände. Hat sich das Material auch plastisch verformt, [federt nur der elastische Anteil zurück (ETH Zürich, PDF, S. 20)](https://www.files.ethz.ch/structuralgeology/jpb/files/English/2proflitho.pdf#page=20).

**Gegenprobe** · Wir ändern nur die Wiedergabegeschwindigkeit. Zum selben Modellzeitpunkt müssen die Marken, die Krustendicke und die [Gebirgsspur](#e5) dieselben sein. Ob ein Gebirge weiterwächst, hängt von der [örtlichen Verformung](#e4) ab. Die Bedienung gibt das Ergebnis nicht vor.

### Woher kommt eine scharfe Kante?

Der [Vorschlag für gemeinsame Plattengrenzen](docs/konzept/gemeinsame-plattengrenzen.md) zeigt an einem Kugeldreieck, wie wir eine Kante teilen und wieder zusammenführen wollen. Getrennte Prüfungen sollen fehlerhafte Verknüpfungen, verschobene Bögen und verlorene Materialmarken erkennen.

**G4 · Dieselbe Vektorfläche in drei Prüfungen.** [Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#addingmidoceanridgesandplatetopologies) zeigt beim Zusammenfügen einer Plattengrenze, wie eine falsche Reihenfolge der Abschnitte quer durch die Platte führen kann. Wir wollen eine auffällige Kante anklicken und ihre Endpunkte, die angrenzenden Flächen und die Wege der Materialpunkte sehen.

1. **Darstellung** · Wir halten die Rechnung fest und ändern nur Kamera, Zoom und die Anzahl der Dreiecke zum Zeichnen. Fehlt die Kante in der berechneten Vektorfläche, suchen wir den Fehler beim Zeichnen.
2. **Rechnung** · Wir prüfen, wie die Randstücke verbunden sind. Dann verfeinern wir das Rechennetz und den Zeitschritt getrennt. Wandert die Kante dabei immer weiter oder verschwindet sie, ist ihr Verlauf noch nicht verlässlich.
3. **Material** · Wir wiederholen die Messung mit Marken, die vor der Verformung immer dichter beieinanderlagen. Bleibt ein Sprung in ihrer Verschiebung, suchen wir nach einem Bruch mit Versatz aus [B4](#b4). Bei einer Überdeckung verfolgen wir das verdeckte Stück im [Schnitt](#e2). Eine gerade Linie allein belegt keinen Bruch.

**Rechenprobe auf der Kugel** · Der Nordpol und zwei Punkte auf dem Äquator im Abstand von 90° bilden entlang der kürzeren Großkreisbögen ein [Achtel der Kugeloberfläche (PDF, S. 24)](https://www.math.cmu.edu/~lohp/h/21228-Better-Notes.pdf#page=24). Wir drehen das Dreieck zuerst über den 180. Längengrad und dann so, dass der Nordpol im Inneren liegt. Seine [Kugelfläche](https://gplates.github.io/GPlates/pygplates/stable/generated/pygplates.PolygonOnSphere.html#pygplates.PolygonOnSphere.get_area) und die Zuordnung einer Marke im Inneren müssen gleich bleiben. Eine flache Karte darf die Fläche an der [Datumsgrenze](https://gplates.github.io/GPlates/pygplates/stable/generated/pygplates.DateLineWrapper.html) aufteilen. Auf der Kugel bleibt es ein zusammenhängendes Stück.

### Was wäre bei einem anderen Tempo passiert?

**G5 · Einen zweiten Verlauf anlegen.** Auf der Zeitleiste können wir jederzeit frühere Zustände ansehen. Erst mit **Ab hier vergleichen** legen wir eine Variante an. Sie beginnt mit demselben Material, derselben Belastung und allen bis dahin eingetretenen Ereignissen. Die ursprünglichen Vorgaben gelten weiter, bis wir eine davon ändern. Beide Läufe zeigen dieselbe Auswahl zur selben Modellzeit.

**Gegenprobe mit der ersten Marke aus [D1](#d1)** · Wir gehen auf **500 000 Jahre nach Beginn** zurück. Die Marke ist zu diesem Zeitpunkt noch 5 km vom Graben entfernt.

- **Unverändert fortsetzen** · Bei 20 mm/Jahr Annäherung erreicht sie den Graben wie zuvor nach insgesamt **750 000 Jahren**. Auch wenn wir genau am Ereignis anhalten und fortsetzen, darf es nur einmal erscheinen.
- **Nur den Ozeanboden verlangsamen** · Ab jetzt bewegt er sich mit 15 statt 30 mm/Jahr nach Osten. Der Graben bleibt bei 10 mm/Jahr. Bei 5 mm/Jahr Annäherung braucht die Marke für die letzten 5 km eine weitere Million Jahre. Die Marke erreicht den Graben nach insgesamt **1,5 Mio. Jahren**.

Nach einer Million Jahren liegt die Marke im ersten Lauf unter der Oberplatte und im zweiten noch **2,5 km vor dem Graben**. Die Ansicht zeigt die geänderte Vorgabe und den Unterschied am selben Stück. Das Ereignis bei 750 000 Jahren gehört allein zum ersten Lauf. Wechseln wir zum ersten Lauf zurück, müssen wir die ursprünglichen Werte wiederfinden.

**Wie kommen wir zurück?** Wie bei [ASPECT](https://aspect-documentation.readthedocs.io/en/stable/user/run-aspect/checkpoint-restart.html) wollen wir von einem gespeicherten Zustand aus weiterrechnen. Liegt er vor dem gewählten Zeitpunkt, wiederholen wir die Zwischenschritte mit den bisherigen Eingaben. Wir speichern die Ausgangslage, Modellversion, Parameter, Eingriffe mit ihren Zeitpunkten und gegebenenfalls den Zustand des Zufallsgenerators. Bei unveränderter Wiederholung müssen dieselben Stücke und Ereignisse in derselben Reihenfolge erscheinen. Für Zeitpunkt, Ort und Materialbilanz gelten die [vorher festgelegten Toleranzen](#wie-prüfen-wir-zusammengesetzte-vorgänge). [Sandve et al. 2013, Regeln 1, 3 und 6](https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1003285) erläutern, welche Angaben eine Rechnung nachvollziehbar machen.

## H Weitere Kandidaten

**Unser Vorschlag für den Umfang** · Für die ersten Plattenversuche zeigen wir auf der Kugel, wo die Plattengrenzen und die Ränder der Krustenarten liegen. Für eine Küste brauchen wir zusätzlich Höhen, einen Meeresspiegel und die Verbindung zum Meer.

- **Von Anfang an** halten wir mit [H4](#h4) fest, welche Werte wir vorgeben, welche wir berechnen und womit wir das Ergebnis unabhängig prüfen können. So können wir schon bei der ersten Drehung erkennen, ob eine Platte in die falsche Richtung läuft.
- **Als erste Erweiterung der Karte** schlagen wir die Küstenprobe aus [H3](#h3) vor. Wir geben das Gelände vor und untersuchen, wann aus einer Landbrücke eine Meerenge wird.
- **Bei Bedarf** verwenden wir [H2](#h2) als Zusatzprobe für die Drehung einer Platte und [H1](#h1) für das Wachstum von Kruste an einem Vulkanbogen. Den Weg des Hotspots und die Materialzufuhr am Bogen geben wir für diese Versuche vor. Die Strömungen im Planeteninneren bleiben außen vor.

### Wann lohnt sich eine Erweiterung?

Wir beginnen mit dem einfachsten Versuch und ergänzen jeweils nur einen Einfluss. Eine reine Kartenanzeige muss sich ohne Folgen für Bewegung und Materialbilanz ausblenden lassen. Sobald die Kruste Material aufnimmt oder verliert, prüfen wir nach [B5](#b5), woher es kommt und wohin es gelangt.

| Feature | Braucht direkt | Was zuerst genügt | Wann wir weitergehen |
|---|---|---|---|
| **H1** [Vulkanbogen und Magmatismus](#wann-braucht-ein-vulkanbogen-eigene-kruste)<a id="h1" name="h1"></a> | [D1](#d1) | Auf der Oberplatte aktive und erloschene Abschnitte markieren. | Wenn wir wissen wollen, wie viel Kruste an einem Bogen entsteht und was davon später am Kontinent anwächst. |
| **H2** [Hotspots](#was-verrät-eine-hotspot-spur)<a id="h2" name="h2"></a> | [A2](#a2) | Eine vorgegebene Quelle hinterlässt datierte Marken auf der vorbeiziehenden Platte. | Wenn wir aus der Spur eine frühere Plattenbewegung erschließen wollen. Dafür müssen wir die Bewegung der Quelle eingrenzen. |
| **H3** [Höhe, Abtrag und Küste](#wann-wird-aus-einer-landbrücke-eine-meerenge)<a id="h3" name="h3"></a> | [B5](#b5) | Für die Gebirgsbildung messen wir zunächst Verdickung und Verformung. Für die Küstenprobe geben wir Höhen und Meeresspiegel vor. | Wenn die Karte zeigen soll, wie sich Landflächen, Meereszugänge oder Ablagerungen mit der tektonischen Geschichte verändern. |
| **H4** [Zusätzliche Daten](#welche-daten-helfen-uns-wirklich)<a id="h4" name="h4"></a> | — | Für jede Probe die Frage, die Herkunft der Werte, ihre Genauigkeit und einen unabhängigen Vergleich festhalten. | Wenn eine Messung zwei mögliche Erklärungen unterscheiden kann oder wir Daten mit einem anderen Programm austauschen wollen. |

### Wann wird aus einer Landbrücke eine Meerenge?

**H3 · Dicke, Höhe und Küste.** Im [Schlussbild von Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#theobsessivelydetailedapproach) markieren die Umrisse den Übergang zwischen kontinentaler und ozeanischer Kruste. Ein Teil der Kontinentalkruste liegt unter Wasser. Auch GPlates unterscheidet [Geländehöhe](https://www.gplates.org/docs/gpgim/#gpml:Topography), [Meerestiefe](https://www.gplates.org/docs/gpgim/#gpml:Bathymetry) und [Küstenlinie](https://www.gplates.org/docs/gpgim/#gpml:Coastline).

Bei der Stauchung in [E4](#e4) nimmt die mittlere Krustendicke einer Probe von 32 auf 40 km zu. Um wie viel sich die Oberfläche dabei hebt, bleibt offen. [Forte und Rowley 2022, Abb. 3](https://agupubs.onlinelibrary.wiley.com/doi/full/10.1029/2021GC009740) berücksichtigen für den Höhenausgleich sowohl die Dicke als auch die Dichte der Kruste. Für unseren ersten Versuch geben wir die Geländeform deshalb unabhängig von der Dicke vor.

**Küstenprobe mit frei gewählten Werten** · Alle Höhen beziehen sich auf den anfänglichen Meeresspiegel. Wir verändern nur den Wasserstand. Wie beim [Verfahren der NOAA, S. 1 und 4 (PDF)](https://coast.noaa.gov/data/digitalcoast/pdf/slr-inundation-methods.pdf#page=1) prüfen wir, welche tief gelegenen Flächen mit dem Meer verbunden sind.

- Ein Ufer steigt landeinwärts gleichmäßig um 1 m je Kilometer an. Steigt das Meer um 5 m, wandert die Küste dort **5 km landeinwärts**.
- Zwischen zwei Buchten liegt der niedrigste Übergang 8 m über dem anfänglichen Meeresspiegel. Bei 5 m Anstieg bleibt die Landbrücke bestehen. Bei 9 m Anstieg verbindet eine Meerenge beide Buchten.
- Der Boden einer benachbarten Senke liegt 2 m unter dem anfänglichen Meeresspiegel. Der niedrigste Punkt ihres Randes liegt 12 m über dem anfänglichen Meeresspiegel. Die Senke bleibt in beiden Fällen vom Meer getrennt. Ob dort ein See liegt, ist eine andere Frage.

Die [Krustenränder](#b1) bleiben in allen drei Fällen an derselben Stelle. Auch unter der neuen Meerenge bleibt die Kruste kontinental. Für einen [Aufbruch](#c2) müssten wir eine Trennung im Material nachweisen.

**Was kann die Vektordarstellung leisten?** [Perche et al. 2025, *Vector-based Terrain Modelling*](https://perso.liris.cnrs.fr/apeytavi/website/publication/hal-05104719/) überführen ein vorhandenes Höhenmodell in eine bearbeitbare Vektordarstellung. Für uns ist das ein Ansatz, später Gelände in unterschiedlicher Auflösung zu zeigen. Mit [G4](#g4) legen wir die Landbrücke über den 180. Längengrad und drehen sie über einen Pol. Die Küste muss an den Flächengrenzen zusammenpassen. Die Meerenge muss sich bei demselben Wasserstand öffnen.

**Abtrag und Ablagerung** · Wenn wir später den Abtrag am Gebirge untersuchen, verfolgen wir die Masse vom Hang bis ins Becken. Zum Messzeitpunkt ist das abgetragene Material entweder abgelagert, noch unterwegs oder aus dem Gebiet abtransportiert. Für die [Dicke einer Sedimentschicht](https://www.gplates.org/docs/gpgim/#gpml:SedimentThickness) brauchen wir zusätzlich die Ablagerungsfläche, die Dichte der Körner und den Porenanteil ([Turowski 2020](https://esurf.copernicus.org/articles/8/103/2020/)). Klima und Flussnetze lassen wir für die Küstenprobe weg.

### Was verrät eine Hotspot-Spur?

**H2 · Quelle und Spur getrennt verfolgen.** [Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#addinghotspots) setzt im Beispiel einen ortsfesten Hotspot und lässt die darüberliegende Platte weiterziehen. Auch GPlates unterscheidet [Quelle](https://www.gplates.org/docs/gpgim/#gpml:HotSpot) und [Spur](https://www.gplates.org/docs/gpgim/#gpml:HotSpotTrail). Wir setzen in gleichen Zeitabständen Marken an der jeweiligen Position der Quelle. Jede Marke bewegt sich anschließend mit der Platte. Ihr Alter beschreibt die seit der Markierung vergangene Zeit. Der [Ozeanboden darunter](#c5) kann erheblich älter sein.

**Rechenprobe für [A2](#a2)** · Die Bewegungen verlaufen auf dem Äquator nach Osten. Wir wählen die Geschwindigkeiten frei und vergleichen eine zwei Millionen Jahre alte Marke mit dem heutigen Ort der Quelle.

- Bei **50 mm/Jahr** Plattenbewegung und ruhender Quelle liegt die Marke **100 km** östlich der Quelle.
- Bei **60 mm/Jahr** Plattenbewegung und **10 mm/Jahr** Bewegung der Quelle entsteht derselbe Abstand.
- Bewegen sich beide gleich schnell in dieselbe Richtung, fallen die Marken an einer Stelle zusammen.

**Wenn die Quelle erlischt**, kommen keine neuen Marken hinzu. Die vorhandenen wandern mit der Platte weiter. Das lässt sich ohne einzelne Vulkane und ohne zusätzliche Krustenbildung prüfen.

Die Spur allein lässt in dieser Probe nur die relative Bewegung erkennen. Für den Pazifik kommen Studien zu unterschiedlichen Einschätzungen. [Konrad et al. 2018](https://www.nature.com/articles/s41467-018-03277-x) finden Hinweise darauf, dass sich der Hawaii-Hotspot vor 60 bis 50 Mio. Jahren gegenüber zwei anderen Hotspots rasch nach Süden bewegte. [Gaastra et al. 2022](https://agupubs.onlinelibrary.wiley.com/doi/10.1029/2021TC006772) können für die von ihnen untersuchten Ketten keine signifikante Relativbewegung der Quellen nachweisen. Wir prüfen deshalb beide Annahmen. Um die Plattenbewegung zu zeigen, reicht zunächst eine [mitwandernde Marke](#g1).

### Wann braucht ein Vulkanbogen eigene Kruste?

**H1 · Vom Kartenzeichen zum Material.** In der [GPlates-Anleitung von Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#addingsubductionzonesandislandarcs) erscheint ein Inselbogen als Faustregel einen Zeitschritt nach Beginn der Subduktion, dort 50 Mio. Jahre. Der Autor beschreibt den tatsächlichen Aufbau als allmählich. Wir übernehmen die Unterscheidung zwischen Graben und Bogen. Der Zeitschritt darf weder den Beginn der Aktivität noch die Größe der Inseln bestimmen.

**Kann an einem aktiven Graben der Vulkanbogen fehlen?** [Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#flatslabsubduction) beschreibt, dass sich bei flacher Subduktion die vulkanische Aktivität landeinwärts verlagern oder aussetzen kann. [Phillips et al. 2012](https://agupubs.onlinelibrary.wiley.com/doi/full/10.1029/2012JB009540) zeigen eine solche Lücke in Peru. [Syracuse und Abers 2006](https://agupubs.onlinelibrary.wiley.com/doi/full/10.1029/2005GC001045) ermitteln weltweit unterschiedliche Tiefen der abtauchenden Platte unter Vulkanen. Am aktiven Graben in [D1](#d1) kennen wir die abtauchende Seite und den Zufluss. Die Tiefe der Platte unter einem bestimmten Ort und die Bedingungen für die Bildung von Schmelze bleiben offen.

**Gegenprobe** · Bei gleichem Zufluss am Graben vergleichen wir drei Fälle.

1. **Ohne Vulkanismus** · Der Ozeanboden taucht weiterhin ab. Es entsteht kein Bogen.
2. **Mit Markierungen** · Wir geben Ort und Dauer der Aktivität auf einem Abschnitt der Oberplatte vor. Frühere Marken wandern mit der Oberplatte weiter, auch wenn der [Graben wandert](#d3). Bewegung und Krustenmenge müssen mit dem ersten Fall übereinstimmen.
3. **Mit Materialzufuhr** · Wir geben zusätzlich an, wie viel Material von außen in die Kruste gelangt. Umgelagertes Krustenmaterial behält seine Herkunft. Wir erfassen Zuwachs und Verluste getrennt, wie [Scholl und von Huene 2009](https://www.usgs.gov/publications/implications-estimated-magmatic-additions-and-recycling-losses-subduction-zones). Erst jetzt können wir fragen, welcher Anteil bei einer [späteren Kollision](#f1) anwächst.

**Bilanzprobe für den dritten Fall** · Wir wählen für alle Anteile dieselbe Dichte. In einem Abschnitt der Oberplatte kommen 10 km³ von außen hinzu, 4 km³ werden innerhalb des Abschnitts umgelagert und 3 km³ verlassen ihn. Der Bestand wächst um **7 km³**. Halbieren wir den Rechenschritt bei denselben Zuflussraten und derselben Dauer, müssen der Zuwachs und seine Verteilung erhalten bleiben.

GPlates unterscheidet den [Inselbogen](https://www.gplates.org/docs/gpgim/#gpml:IslandArc) vom einzelnen [Vulkan](https://www.gplates.org/docs/gpgim/#gpml:Volcano). Für die Materialbilanz genügt uns zunächst die räumliche Verteilung des Zuwachses. Einzelne Schlote, in der Tiefe erstarrte Magmakörper und die bei [Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#addinglips) gesondert behandelten magmatischen Großprovinzen stellen wir zurück.

### Welche Daten helfen uns wirklich?

**H4 · Für jede Messung eine Frage.** Wir notieren für jeden Vergleich die Herkunft der Werte, den Ort, die Zeit, den Bezugsrahmen, die Einheit, die räumliche und zeitliche Auflösung sowie bekannte Unsicherheiten. Dazu kommt die Rolle des Werts im Versuch. Ist er vorgegeben, berechnet oder für eine unabhängige Prüfung zurückgehalten? Unbekannte Werte bleiben offen.

**Erste Prüfung mit [A2](#a2)** · Ein Eckpunkt des Dreiecks liegt am Äquator bei 175° Ost. Wir drehen die Platte um die Polachse der Kugel 10° nach Osten. Der Eckpunkt muss bei **175° West** ankommen. Bei einer Drehung in die falsche Richtung läge er bei 165° Ost. Die Seitenlängen und die Fläche des Dreiecks blieben in beiden Fällen gleich. Erst die Zielposition deckt den Fehler auf.

**Beispiel für [C5](#c5)** · GPlates unterscheidet die [auf einer Messfahrt bestimmte Position einer Magnetanomalie](https://www.gplates.org/docs/gpgim/#gpml:MagneticAnomalyIdentification) vom [Alter des Ozeanbodens](https://www.gplates.org/docs/gpgim/#gpml:OceanicAge). [Seton et al. 2020, Abschnitte 2.4 bis 2.6 (PDF)](https://openresearch-repository.anu.edu.au/server/api/core/bitstreams/b04df9e3-d758-4cff-97a8-4159471607ba/content#page=5) rekonstruieren eine Alterskarte und prüfen deren Übereinstimmung mit den verwendeten Daten. Sie beschreiben auch, welche Unsicherheiten dieser Vergleich offenlässt.

Für einen Test an der Erde halten wir eine Messlinie vor der Berechnung zurück. Wir vergleichen die vorhergesagte Lage eines Magnetstreifens mit der gemessenen Position auf dieser Linie. Ist die Messlinie schon in eine verwendete Alterskarte oder ein verwendetes Bewegungsmodell eingeflossen, prüft sie nur die innere Übereinstimmung. Für eine erfundene Welt kennen wir im Versuch den Bildungszeitpunkt jedes neu entstandenen Streifens. Wir prüfen die Altersangaben aus der Karte gegen die verstrichene Zeit seit der Bildung.

**Beispiel für [H2](#h2)** · [Heaton und Koppers 2019](https://agupubs.onlinelibrary.wiley.com/doi/full/10.1029/2018GC007759) untersuchen die Altersverteilung von Gesteinsproben an den Louisville-Unterseebergen. Eine Lavaprobe gibt einen Anhaltspunkt für das Alter eines Ausbruchs. Wann der ganze Vulkan zu wachsen begann, ist eine eigene Frage. Liegen die Vorhersagen zweier Modelle näher beieinander, als die Datierung auflösen kann, bleibt die Entscheidung offen.

**Welche Daten können warten?** Das [GPlates-Informationsmodell](https://www.gplates.org/docs/gpgim/) und unser [Register](#gplates-register) helfen, Datenarten auseinanderzuhalten. Wärmefluss, Schwerefeld und Gesteinschemie nehmen wir auf, sobald sie eine konkrete Modellfrage prüfen. Politische Grenzen und historische Dateikürzel steuern die Tektonik nicht.

Wenn wir erstmals Daten mit GPlates austauschen wollen, prüfen wir [GPML](https://www.gplates.org/gpml/) an einer markierten Fläche. Nach Export und erneutem Einlesen vergleichen wir Kugelfläche, Lage, Plattenkennung und Gültigkeitszeitraum. Die Herkunft und die Geschichte des Materials müssen wir weiterhin den richtigen Stücken zuordnen können. Welche Angaben dazu separat gespeichert werden müssen, bleibt offen.

## GPlates-Register

<details>
<summary>52 Begriffe mit Bezug zu den Fragen und allen 56 Kürzeln aus der OGR-Tabelle anzeigen</summary>

Die [Kürzeltabelle von GPlates 2.5](https://github.com/GPlates/GPlates/blob/GPlates-2.5/src/file-io/OgrUtils.cc#L114-L188) liefert 41 Grundtypen. Dazu kommen elf Begriffe aus dem [Informationsmodell](https://www.gplates.org/docs/gpgim/). Ein Typ kann für mehrere Fragen nützlich sein. Hier steht jeweils ein erster Bezug.

| Fragen | Thema | GPlates-Typ und zugehörige Kürzel |
|---|---|---|
| [A2](#a2), [F3](#f3), [F5](#f5) | Umriss und gemeinsame Grenzstücke | `ClosedPlateBoundary` · `TopologicalClosedPlateBoundary` |
| [B1](#b1) | Krustenarten und passiver Rand | `ContinentalCrust` · `OceanicCrust` · `PassiveContinentalBoundary` (CB, CM, CO) · `TransitionalCrust` (TC) |
| [B2](#b2), [B4](#b4) | Festigkeit und Störungen | `Craton` (CR) · `Fault` (FT, NF, RF, SS, TH) |
| [B3](#b3), [B5](#b5), [F5](#f5) | Verformung und Dicke | `TopologicalNetwork` · `StrainMarker` · `CrustalThickness` |
| [C1](#c1), [C2](#c2) | Rift, gedehnte Kruste und Becken | `ContinentalRift` · `ExtendedContinentalCrust` (EC) · `Basin` (BS) |
| [C3](#c3), [C4](#c4) | Spreizung, Versatz und Spuren | `MidOceanRidge` (RI, XR) · `Transform` (TF) · `FractureZone` (FZ) |
| [C5](#c5) | Alter und Wege ab dem Rücken | `OceanicAge` · `Isochron` (IC, IM, IS) · `Flowline` |
| [D1](#d1), [D5](#d5) | Abtauchende Platte | `SubductionZone` (TR, XT) |
| [E4](#e4), [E5](#e5) | Gebirgsgürtel | `OrogenicBelt` (OB, OR) |
| [F1](#f1), [F2](#f2) | Fragmente und alte Grenzen | `ContinentalFragment` (CF) · `TerraneBoundary` (TB) · `Suture` (SU) · `InferredPaleoBoundary` (PB) |
| [G1](#g1) | Bahn eines Punktes | `MotionPath` |
| [H1](#h1) | Bögen, Vulkane und magmatische Gebiete | `IslandArc` (IA, IR, RA) · `Volcano` (VO) · `LargeIgneousProvince` (VP) · `Pluton` (PL) |
| [H1](#h1), [H2](#h2) | Hotspots, Spuren und Meeresbodenformen | `HotSpot` (HS) · `HotSpotTrail` (HT) · `Seamount` (SM) · `AseismicRidge` (AR) |
| [H3](#h3) | Küste, Relief und Ablagerung | `Coastline` (CS) · `Topography` (TO) · `Bathymetry` (BA) · `SedimentThickness` (IP) |
| [H4](#h4) | Geophysik | `HeatFlow` (HF) · `Gravimetry` (GV) · `Magnetics` (MA) · `MagneticAnomalyIdentification` (PA, PC, PM) |
| [H4](#h4) | Gesteinsdaten | `BasicRockUnit` (OP) · `GeologicalLineation` (LI) · `NavdatSampleMafic` (N1) · `NavdatSampleIntermediate` (N2) · `NavdatSampleFelsicLow` (N3) · `NavdatSampleFelsicHigh` (N4) |
| [H4](#h4) | Karten und Datenaustausch | `PoliticalBoundary` (PO) · `OldPlatesGridMark` (GR) · `UnclassifiedFeature` (UN) |

Für CM und NF verwenden wir die bereinigten Typnamen `PassiveContinentalBoundary` und `Fault`. Die Varianten stehen in der [ursprünglichen Tabelle](https://raw.githubusercontent.com/GPlates/GPlates/GPlates-2.5/src/file-io/OgrUtils.cc). GPlates behandelt [UN als Sonderfall](https://github.com/GPlates/GPlates/blob/GPlates-2.5/src/qt-resources/gpgim/gpgim.xml#L242-L244). Hinter demselben Typnamen können unterschiedliche Zustände stehen, etwa [aktive und erloschene Rücken](https://github.com/GPlates/GPlates/blob/GPlates-2.5/src/file-io/PlatesLineFormatReader.cc#L1207-L1223).

</details>
