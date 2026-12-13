# Wie ein Graben einen Krustenstreifen verbraucht

Auf dem [Globus](../globus/README.md) lässt sich unter **Subduktion** ein Stück Ozeanboden verfolgen. Es kann sich teilen, seine Reste können zu unterschiedlichen Zeiten abtauchen. Entscheidend sind der Umriss des Streifens und die Bewegung des Grabens relativ zum Material.

## Ein Versuch vor Noria

Die Werte in diesem Beispiel gelten für den Grundversuch ohne Mikrokontinent. Wähle **Noria · Nord** und **W3-01**. Ohne Eingriffe berührt der Graben den Streifen nach etwa 13,76 Mio. Jahren zum ersten Mal. Nach 44,06 Mio. Jahren erreicht er an einer Stelle die gegenüberliegende Kante. Nördlich und südlich davon liegt noch Kruste an der Oberfläche. Die beiden Reste sind jetzt getrennt.

Die [Vektoransicht nach 50 Mio. Jahren](../globus/Subduktion.svg) zeigt die verbleibende Fläche in Türkis. Der südliche Rest misst rund 501.086 km², der nördliche 523.353 km². Zusammen sind das 50,1 % der ursprünglichen 2.045.152 km². Die orange Schraffur zeigt die früheren Orte der abgetauchten Anteile. Auf der heutigen Oberfläche liegt dort die obere Platte. Der letzte Rest verschwindet nach 84,85 Mio. Jahren.

Stoppe Noria bei 20 Mio. Jahren und starte sie bei 30 wieder mit demselben Antrieb. Der erste Kontakt hat bereits stattgefunden. Die erste Teilung verschiebt sich auf 54,06 Mio. Jahre. Bei 60 Mio. Jahren hat der Streifen die gleiche Form wie vorher bei 50, seine Kruste ist aber zehn Mio. Jahre älter. Bleibt Noria stehen, findet die Teilung in diesem Lauf gar nicht statt.

## Was die Quellen vorgeben

In [Worldbuilding Pasta, Part Va](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html) bleiben in der Rekonstruktion bei 400 Mio. Jahren vor der Gegenwart noch Teile des ursprünglichen Ozeanbodens übrig. Im [GPlates-Zusatz](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html) wird der Ozean „i“ vollständig verbraucht. Der Autor legt in der Rekonstruktion das Ende der betroffenen Objekte fest.

Der [pyGPlates Primer 1.0, Abschnitt „Deactivating points“](https://gplates.github.io/GPlates/pygplates/1.0/pygplates_primer.html) beschreibt, wie einzelne Punkte auf subduzierter Ozeankruste bei einer Rekonstruktion vorwärts in der Zeit deaktiviert werden können. Für unseren Versuch übernehmen wir die Unterscheidung zwischen der Geschichte eines Materialpunkts und der Gültigkeit an der Oberfläche. Die folgenden Geometrien, Zahlen und Schnittregeln sind eigene Modellentscheidungen.

## Welches Material kommt an?

Die [Ausgangsgeometrie](../globus/src/scenario.js) teilt die ruhende Außenplatte auf beiden Seiten des Beckens in je drei Abschnitte. W steht für Westen vor Noria, O für Osten vor Talas. Die Nummern 1 bis 3 laufen bezogen auf die Drehachse von Süden nach Norden.

- Je sechs Streifen **01 bis 06** stehen für eine angenommene frühere Spreizung. Die Alterslinien sind jeweils 5° in Eulerlänge voneinander entfernt. Die Kruste entstand im Modell zwischen 100 und 40 Mio. Jahren vor dem Aufbruch, jeweils über zehn Mio. Jahre. Auf einer Probe wird der Entstehungszeitpunkt zwischen den beiden Kanten interpoliert. Negative Zeiten im Export liegen vor dem Start des Laufs.
- **A** reicht vom anfänglichen Graben zur ersten Alterslinie, **B** von der letzten Alterslinie bis zum Winkelsprung bei ±180°. Ihr Alter bleibt unbekannt. Auch diese Polygone können abtauchen.
- Insgesamt sind das 36 datierte und zwölf undatierte Ausgangsflächen auf **einer** Außenplatte. Der alte Boden innerhalb der [Nordbucht](erster-aufbruch.md#was-passiert-an-norias-nordbucht) gehört bereits zu Noria. Er bewegt sich mit ihr.

Der aktive Rücken bildet im Inneren des Beckens neue Streifen. Bei der vorgegebenen Bewegungsrichtung und den heutigen Plattengrenzen erreichen sie keinen der äußeren Gräben. Hierfür wäre ein Wechsel im Plattennetz nötig. Im Versuch verschwindet Material von der Oberfläche. Seine Bahn in der Tiefe und die Kräfte im Mantel bleiben offen.

### Was sich mit M1 ändert

Bei der [Kollision](kollision.md) unterteilt der Block den bisherigen Abschnitt W3. Südlich von M1 bleibt W3, nördlich folgt W4. Dazwischen bezeichnet **WK** den Boden vor M1 und **WR** den Boden hinter M1. Die Kontur des Blocks schneidet die ursprünglichen Altersstreifen. Getrennte Ausgangsstücke erhalten einen Kleinbuchstaben, etwa `WR-01a` und `WR-01b`. Die Entstehungszeit einer Probe folgt weiter aus den ursprünglichen Alterslinien. M1 hält den Graben an seiner Vorderseite fest. Boden hinter dem Block ist zunächst geschützt und im SVG mit `data-shielded="true"` markiert.

Bei der [Akkretion](akkretion.md) geht M1 an Noria über. Allein dadurch ändert sich an den WR-Streifen noch nichts. Erst ein Grabensprung hebt den Schutz auf. Jetzt zählt der zurückgelegte Weg ab der äußeren Kante von M1. Alter, Kennung und Restflächen des Streifens bleiben beim Wechsel erhalten. Mit **Akkretion → Beispiel → WR-01 verfolgen** kannst du den ersten Kontakt, die Teilung und das Abtauchen dieses Streifens beobachten.

## Wie der Schnitt funktioniert

Im [Modell](../globus/src/subduction.js) ist `λ` die Länge um den gemeinsamen Eulerpol im Bogenmaß und `u = sin φ` der Sinus der Eulerbreite. Ein Flächenelement auf der Kugel ist `R² dλ du`. Der anfängliche Graben liegt bei `λ₀(u)`. Mit `s = −1` vor Noria und `s = +1` vor Talas erhalten wir die nach außen wachsende Koordinate `x = s · (λ − λ₀(u))`. Diese Umrechnung erhält die Fläche.

1. Der [Simulator](../globus/src/simulation.js) integriert die Drehgeschwindigkeit bis zum nächsten Eingriff oder zum angefragten Zeitpunkt. In der neuen Koordinate liegt der Graben überall bei der zurückgelegten Winkelstrecke `d`.
2. Im Querschnitt reicht ein vorhandenes Stück von `a(u)` bis `b(u)`. Erhalten bleibt der Bereich von `max(a, d)` bis `b`. Ins Archiv geht der Bereich von `a` bis `min(b, d)`. Leere Intervalle tragen keine Fläche bei.
3. Zwischen zwei aufeinanderfolgenden Knicken von Graben und Streifen sind die Grenzen linear in `u`. Der Schnitt fügt die exakten Zwischenpunkte für `a = d` und `b = d` ein. So wird auch ein Streifen erfasst, den der Graben zwischen zwei Stützpunkten vollständig durchquert.
4. Wo die Restbreite auf null fällt, endet das Polygon. Positive Breite jenseits der Berührung eröffnet ein getrenntes Polygon. Die Rechnung verarbeitet auch bei großen Zeitsprüngen alle dazwischenliegenden Teilungen. Kinder erhalten beim Entstehen eigene Kennungen von Süd nach Nord. Aus `W3-01` entstehen zunächst `W3-01.1` und `W3-01.2`. Verschwindet ein Geschwisterstück, behalten die übrigen ihre Kennung.
5. Der erste Kontakt allein verbraucht noch keine Fläche. Steht der Graben genau auf einer Probe still, bleibt sie bis zur nächsten Überquerung sichtbar. Erneute Bewegung schneidet nur die verbliebenen Polygone. Beim Zurückspulen berechnet der Simulator den früheren Zustand aus den Eingriffen.

Dieses Verfahren setzt monotone Randkurven in `u` und einen gleichgerichteten Vorschub je Graben voraus. Bei Schleifen, unabhängigen Drehachsen oder einer Umkehr der Bewegung reicht der Schnitt in dieser Form nicht aus.

## Wie sich das Ergebnis prüfen lässt

Die Fläche eines Ausgangspolygons muss zu jeder Zeit der Summe seiner Reste und der archivierten Teile entsprechen. Die [Geometrietests](../globus/test/subduction.test.js) schneiden unabhängig davon die fertigen Polygone entlang von Breitenkreisen. Sie prüfen auf Lücken und Überlappungen, vergleichen die archivierte Fläche beider Gräben mit deren überstrichener Fläche und wiederholen die Rechnung mit unterschiedlichen Eingriffen. Die [Browserprüfungen](../globus/test/subduction.browser.js) verfolgen eine einzelne Probe, schalten die Schraffur um und öffnen gespeicherte Läufe erneut.

Im SVG stehen die aktiven Flächen in der Gruppe `aussenplatte`. `data-source` bezeichnet den ursprünglichen Streifen, `data-part` das konkrete Stück. `data-parent` und `data-separated` nennen gegebenenfalls den Vorgänger und die Teilungszeit. `data-start` und `data-end` beschreiben die Bildungszeit des ursprünglichen Streifens. Für undatierte Flächen fehlen sie.

Das Element `streifengeschichte` in der Gruppe `krustenbilanz` enthält die bisherigen Kontakte, Teilungen und das Abtauchen der einzelnen Reste als JSON. Die Pfade mit `data-kind="subducted"` zeigen die optional eingeblendeten historischen Flächen. `data-from` und `data-to` begrenzen den Zeitraum des jeweiligen Verlusts. `data-area` gibt die ganze Teilfläche in km² auf der Kugel an. Die gezeichneten Pfade sind auf die sichtbare Halbkugel zugeschnitten. Die Gesamtbilanz der Auswahl bleibt daher auch beim Drehen unter `data-original`, `data-remaining` und `data-consumed` verfügbar.
