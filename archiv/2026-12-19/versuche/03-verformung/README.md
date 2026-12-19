# Versuch 03 · Örtliche Verformung beider Seiten

Wie weit reicht die Stauchung, wenn zunächst nur ein Vorsprung auf die andere Seite trifft? In diesem [Machbarkeitstest](../../vectorTectonic-Start.md#wie-viel-gibt-jede-seite-nach) tragen beide Proben Druck. Die Rechnung bestimmt, welche Randstellen sich berühren und wo das Material nachgibt. Nach vollständiger Entlastung federt alles zurück.

Öffne `Verformung.html` in diesem Ordner per Doppelklick. Die Datei läuft offline. Falls sie nach einem frischen Checkout fehlt, [baue sie einmal lokal](#datei-bauen-und-prüfen). Für die drehbare Ansicht brauchst du WebGL 2. Die Karte, der Schnitt und alle Messungen funktionieren auch ohne WebGL.

## Ein Rundgang

1. **Links** startet mit 3 m Gesamtvorschub. Unten liegt A, oben B. Der weiße Abschnitt am Rand zeigt, wo Druck übertragen wird. Schalte **Umriss bei Berührung** ein. Die gestrichelte Linie zeigt beide Proben im Moment des ersten Kontakts. Die Pfeile an den hinteren Rändern zeigen die Belastungsrichtung. Beim Entlasten drehen sie sich um.
2. **1 · Spitze** und **2 · Flanke links** wählen dieselben Materialmarken auf Karte, in 3D und im Schnitt. Klicke die Nummer oder die Zeile in der Liste an. Die Strecke reicht von einem Punkt zum nächsten. Das kleine weiße Dreieck am Anfang liefert die Flächen- und Dickenänderung.
3. **Rechts** spiegelt den Vorsprung. Die stärkste Stauchung wandert mit, die Flanken tauschen ihre Werte. Wechsle zwischen **Stauchung** in mm pro Meter und **Dickenänderung** in mm. Bei negativer Stauchung rücken die Marken auseinander.
4. **Entlasten** nimmt den Vorschub bis zur druckfreien Berührung zurück. **Trennen** öffnet einen Spalt von 3 m. **Belasten** bewegt die hinteren Ränder erneut aufeinander zu. Mit **Halten** bleiben sie an ihrer aktuellen Position. Bei positivem Vorschub bleibt dabei Druck bestehen. Der Regler und die Beschriftungen **0 · Berührung** und **3 m** erlauben direkte Sprünge.
5. **Gerade**, **B doppelt**, **Einheitlich** und **3 m** prüfen die Aufteilung. Über die vollen 3 km gibt A um 2 m nach und B um 1 m. Auf jeder 500-m-Strecke sind es 333,3 und 166,7 mm. Wähle **A doppelt**, um die Werte zu vertauschen.
6. **Zurücksetzen** oben rechts führt zur Ausgangsprobe. Wähle als Aufbau von A **Kern + weiche Zone**. Die Ansicht **Steifigkeit** zeigt, wo beide liegen. Schalte auf **Schnitt**. Jetzt kannst du verfolgen, wie sich die Dicke hinter dem Kern ändert.

**Maßstab** · Auf 8 km Breite wäre ein Spalt von wenigen Metern kaum erkennbar. **Profil & Vorschub ×60** vergrößert die Abweichung vom geraden Ausgangsrand in Vorschubrichtung. Schalte die Option für die maßstäbliche Ansicht aus. Alle Messwerte stammen aus der unvergrößerten Geometrie. In **3D** drehen Ziehen oder die Pfeiltasten den Ausschnitt. Die Dicke reicht von der Kugeloberfläche nach innen.

## Was die Marken zeigen

Die Ausgangsprobe hat 64 Abschnitte je Rand und einheitliches Material. Die Spitze von A liegt 1,5 km links der Mitte. Durch 3 m Vorschub entsteht eine Kontaktkraft von rund 85,27 GN. Der örtliche Randdruck an der Spitze beträgt etwa 1,11 MPa.

| Messstrecke | Verkürzung A | Verkürzung B | Beobachtung |
|---|---:|---:|---|
| 1 · Spitze | 433,2 mm | 433,4 mm | Beide Seiten stauchen sich direkt am Druckkontakt. |
| 2 · Flanke links | 3,5 mm | 3,6 mm | Die Ränder liegen frei. Das erste Dreieck auf A wird rund 1,65 mm dünner. |
| 3 · Flanke rechts | 11,4 mm | 11,6 mm | Auch hier beträgt der direkte Randdruck null. |
| 4 · Hinterland | 163,6 mm | 163,6 mm | Die Strecke beginnt 2 km hinter der Spitze. |
| 5 · Ferner Rand | 4,3 mm | 4,3 mm | Die Marken liegen 4 km seitlich der Spitze. |

Die Strecke auf einer Flanke beginnt am zurückliegenden Rand und ist deshalb etwas kürzer als 500 m. Eine positive Verkürzung sagt allein wenig über die Dicke aus. Am ersten Dreieck der linken Flanke von A verkürzt sich die Längskante um 1,64 mm, während die Querkante um 3,71 mm wächst. Die Fläche nimmt um 0,0016 % zu. Die Längskante ist das erste Teilstück der Messstrecke. Beide Kantenwerte zeigen die Änderung ihrer Länge, ein Plus bedeutet also eine längere Kante.

**Schnitt** · Die Kurven zeigen die Änderung gegenüber 100 m Ausgangsdicke. Von der Mitte aus liest du nach links in A und nach rechts in B. Der Abstand zum jeweiligen Rand bezieht sich auf das Ausgangsnetz. Beide Kurven folgen den Dreiecken an derselben Reihe von Materialmarken. Das helle Band zeigt die gewählte Messstrecke und der weiße Punkt das erste Dreieck. Die Stufen entsprechen den Netzzellen.

**Prüfwerte** trennt die aktuelle Rechnung von drei festen Kontrollen.

- **Gerade Ränder** prüfen die analytische Aufteilung des Vorschubs bei gleicher und ungleicher Steifigkeit.
- **Netzvergleich** wiederholt die Ausgangsprobe mit 32, 64 und 96 Abschnitten. A verkürzt sich an der Spitze um 441,0, 433,2 und 433,7 mm. An der linken Flanke sind es 1,9, 3,5 und 3,8 mm. Kleine Werte hängen deutlich von der Auflösung ab. Beide Proben zusammen haben dabei 1 536, 6 144 und 13 824 Rechendreiecke. Bisher wird überall verfeinert.
- **Gleiche Kräfte** überträgt die Randkräfte der Ausgangsprobe unverändert auf drei getrennte Proben von A. Der Abschnitt 1 bis 1,5 km hinter der Spitze verkürzt sich mit steifem Kern um 59 mm gegenüber 234 mm bei einheitlichem Material. Mit einer zusätzlichen weichen Zone verkürzt sich der folgende Abschnitt von 1,5 bis 2 km um 544 mm. In der interaktiven Ansicht geben wir den Weg vor. Die Kräfte können sich dort ändern.

## Wie die Probe funktioniert

**Erste Berührung** · Die [Kontaktsuche aus Versuch 02](../gemeinsam/contact.mjs) findet Ort und Zeit auf der Kugel. A hat einen polygonalen Rand mit einem bis zu 9 m hohen Vorsprung, B einen geraden Großkreisrand. Die Anordnung dreht sich mit je 20 mm/Jahr am Euleräquator aufeinander zu. Der anfängliche Abstand von 10 km schließt sich nach 250 000 Jahren. Bei einem Schrittende nach 250 075 Jahren bleiben 75 Jahre für insgesamt 3 m Vorschub. Der Regler zeigt nur die letzten Meter um die Berührung. Die Wiedergabe durchläuft Gleichgewichtszustände mit 2 m Vorschubänderung pro Sekunde.

**Material** · Zwei Streifen von je 8 × 3 km bilden die Umgebung des Kontakts. Die hinteren Ränder bewegen sich je um den halben Vorschub. Quer dazu kann das Material ausweichen. Je ein mittlerer Punkt am hinteren Rand verhindert ein freies seitliches Abdriften. Die [Dreiecksrechnung](src/membrane.js) verwendet kleine Dehnungen und den [ebenen Spannungszustand](https://comet-fenics.readthedocs.io/en/latest/demo/elasticity/2D_elasticity.py.html#constitutive-relation). Wir wählen den inkompressiblen Grenzwert der Querkontraktionszahl von 0,5 in der reduzierten zweidimensionalen Gleichung. Der Elastizitätsmodul von 1 GPa und die Dicke von 100 m sind frei gewählte Vergleichswerte. Ein steifer Kern in A hat den fünffachen Modul, die weiche Zone dahinter ein Fünftel. Das variiert die elastische Steifigkeit aus [B2 und B3](../../vectorTectonic-Start.md#b2). Die räumliche Verteilung der Verkürzung folgt aus dem Kräftegleichgewicht.

**Kontakt** · Der [Kontaktlöser](src/interface.js) folgt der [reibungsfreien Kontaktbedingung nach Yastrebov, Gl. 4.38](https://cmet.yastrebov.fr/Lectures/Yastrebov_NMCM_Wiley_ISTE.pdf#page=143). Belastete Stellen müssen geschlossen sein. Offene Stellen übertragen keine Kräfte. Die Normalrichtung bleibt bei kleinen Verschiebungen die des geraden Randes von B. Die Ränder dürfen seitlich gleiten. Die Rechnung aktualisiert die Zuordnung der verschobenen Randpunkte zu den gegenüberliegenden Segmenten. Zwischen zwei aufeinanderfolgenden Stützstellen ist der Spalt linear. Daher prüfen wir die Stützstellen beider Umrisse. Der angezeigte Randdruck ist die Knotenkraft geteilt durch den zugehörigen Anteil der Ausgangsfläche am Rand.

**Volumen** · Die [Messung](src/experiment.js) folgt den Materialpunkten auf der Kugel mit 6 371 km Radius. Maßgeblich ist die [relative Flächenänderung](https://gplates.github.io/GPlates/pygplates/stable/generated/pygplates.Strain.html#pygplates.Strain.get_dilatation). Wir erhalten das Volumen jedes Dreiecks bei konstanter Dichte mit `Dicke = Anfangsdicke × Anfangsfläche / aktuelle Fläche`. Diese Bilanz ist eine Modellvorgabe. Die Farben interpolieren Mittelwerte an den Knoten, die Tabelle verwendet das einzelne markierte Dreieck.

**Prüfgrenzen** · Für die Geometrie erlauben wir 0,1 µm numerische Überdeckung oder Restspalt unter Druck. Für die freien Knoten und die Differenz der Gegenkräfte gilt jeweils eine Grenze von 10 N, für den relativen Volumenfehler je Seite 10⁻¹⁰. Die [Kontrolle](src/checks.js) berechnet die inneren Kräfte aus den Dehnungen erneut. Sie prüft auch den kleinsten Spalt der verschobenen Linienzüge. Diese Toleranzen prüfen die Rechnung. Die geologische Aussagekraft bleibt offen.

**Geltungsbereich** · Die Kräfte stammen aus einem lokal ebenen Modell. Am Nordpol und am 180. Längengrad drehen sich Probe und Achse gemeinsam. Die gemessenen Abstände und Flächen müssen gleich bleiben. Eine gekrümmte elastische Schale, die Rückwirkung auf die Plattenbewegung, bleibende Verformung, Unterschiebung und Gebirgshöhen sind [weitere Fragen](../../vectorTectonic-Start.md#welche-regeln-fehlen-für-den-weiteren-verlauf).

## Datei bauen und prüfen

Die HTML-Datei wird lokal erzeugt und von Git ignoriert. Mit Node.js und npm im Projektstamm starten.

```sh
cd versuche/03-verformung
npm ci
npm test
npm run build
open Verformung.html
```

Der [Bedienungstest](test/browser.mjs) läuft mit `npm run test:ui` in Chromium ohne Netzwerkzugriff. Falls der Browser für Playwright fehlt, installiere ihn einmal mit `npx playwright install chromium`.

Der längere [Rechentest](test/matrix.mjs) läuft mit `npm run test:matrix`. Er prüft am Äquator 13 068 Kombinationen aus vier Randformen, drei Materialaufbauten, drei Steifigkeitsverhältnissen, drei Netzauflösungen und 121 Vorschubwerten zwischen 0 und 6 m.

Die [Einzeltests](test/elastic.test.js) prüfen auch Öffnung, Entlastung, seitliches Gleiten und andere Lagen. Eine zusätzliche Probe mit zwei Vorsprüngen muss zwei belastete Bereiche und eine offene Mitte ergeben. Ein absichtlich verschobener Punkt prüft, ob die Kontrolle eine unzulässige Lücke oder Überdeckung erkennt.
