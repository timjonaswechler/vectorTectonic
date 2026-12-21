# vectorTectonic

**Wir wollen aus einem Seed oder einer selbst entworfenen Ausgangswelt glaubwürdige Spielwelten erzeugen.** Auf einer Kugel simulieren wir die tektonische Geschichte von Vektorflächen. Wo sich die Kruste verändert, sollen nach und nach regionale Details entstehen.

[Projektziel](vectorTectonic-Start.md#projektziel) · [Erfolgskriterien](vectorTectonic-Start.md#woran-wir-den-generator-messen) · [Quellen](#quellen)

## Woran arbeiten wir gerade?

Die [Roadmap #15](https://github.com/timjonaswechler/vectorTectonic/issues/15) zeigt den Weg zur spielbaren Welt. In den [laufenden Arbeitspaketen](https://github.com/timjonaswechler/vectorTectonic/issues?q=is%3Aissue%20is%3Aopen%20label%3Ain-arbeit) stehen die aktuelle Frage, der letzte Befund und die nächste Prüfung. Über die verlinkten Commits und Tests lässt sich nachvollziehen, wie eine Regel im Code umgesetzt wurde.

## Vektorflächen ausprobieren

Für die lokale Kugelansicht brauchst du Node.js und npm. Die folgenden Befehle wurden im Projektordner mit Node.js 26.7.0 getestet.

```sh
npm ci
npm test
npm run build
```

Der Build erzeugt dreiundzwanzig eigenständige HTML-Dateien sowie zwei Materialproben und ein Kontaktmodell als JSON. Für den vollständigen Lastzyklus öffne die [Kollision auf der Kugel](#e220-bis-e223-kollision-auf-der-kugel) mit `open dist/kugelkollision.html`. Zum Einstieg in die Kontaktversuche öffne den [visuellen Prüfstand](#visueller-prüfstand) mit `open dist/pruefstand.html`. Öffne für die Kugelkarte `dist/vektorflaechen.html` direkt im Browser. Auf dem Mac geht das mit `open dist/vektorflaechen.html`.

1. Tippe in der Ausgangslage auf P. Die Ortsabfrage zeigt Kruste K mit Herkunft k1 auf A.
2. Teile XY bei M und wähle **180. Längengrad**. Beide Umläufe enthalten M in entgegengesetzter Richtung. Der angeklickte Ort liegt jetzt auf B, während P bei K auf A bleibt.
3. Wähle **P am Nordpol** und ändere die Zeichenauflösung. A behält 12,5 % der Kugelfläche und B 87,5 %. Entferne M, um den ursprünglichen Umlauf wiederherzustellen.

Die erste [Implementierung](src/surface.js) prüft kleine geschlossene Karten aus einfachen Ringen mit kurzen Großkreisbögen. Die beiden Platten drehen sich hier gemeinsam. Der [Geometriecode](src/sphere.js) berechnet die [Bewegung beider Seiten](docs/konzept/bewegungsregeln.md) an einem Ort und behandelt die 60°-Kappe separat als Kleinkreis. Die Karte unterstützt noch keine gemischten Kurventypen, Löcher, Kollisionen oder Verformung. Die Prüfung aller Kantenpaare ist für kleine Versuche ausgelegt.

Die [Tests](test/surface.test.js) prüfen auch eine Bucht, eine Karte mit vier Flächen, fehlerhafte Zuordnungen und den Unterschied zwischen Modell- und Zeichenpunkten. Three.js liefert die 3D-Vektoren und Drehungen. D3 Geo projiziert die Flächen für die SVG-Ansicht.

## E1 Erste Berührung ausprobieren

Öffne nach dem Build `dist/erstkontakt.html` im Browser. Auf dem Mac geht das mit `open dist/erstkontakt.html`. Die Ansicht vergrößert einen kleinen Ausschnitt der Kugel. Die beiden Krustenstücke drehen sich unabhängig voneinander.

1. Wähle **Kurzer Kontakt** und **Zum Kontakt**. Bei einfachem Tempo stoppt der erste Millionenschritt nach 250.000 Jahren. Für die spätere Materialreaktion bleiben 750.000 Jahre.
2. Halbiere das Tempo. Die Anfangslücke bleibt 10 km, die Berührung verschiebt sich auf 500.000 Jahre.
3. Wähle bei einfachem Tempo **Vorsprung**. Ändere erst den Zeitschritt, dann die Zahl der Teilbögen. Die Spitze trifft nach 1,5 Mio. Jahren, während die Flanken noch zurückliegen.
4. Vergleiche **Streifen** und **Vorbeiflug**. Der zweite Fall lässt einen Meter Abstand. Den Unterschied erkennt die Rechnung auch dann, wenn er auf dem Bildschirm unsichtbar ist.

Die [Kontaktsuche](src/contact.js) arbeitet direkt auf den Krustenrändern. Sie hält alle Stücke beim frühesten Treffer an. Die [Tests](test/contact.test.js) prüfen auch Kontakt am Pol, an der Datumsgrenze und an mehreren Stellen zugleich. [Verfahren und Grenzen](docs/konzept/erstkontakt.md) beschreiben die Übergabe an E2. Die Probe verformt noch keine Kruste.

## E2.1 Elastische Proben ausprobieren

Öffne nach dem Build `dist/elastizitaet.html` im Browser. Auf dem Mac geht das mit `open dist/elastizitaet.html`. Die Ansicht vergrößert alle Verschiebungen um den Faktor 1.000.

1. **100 Jahre ab E1** übernimmt den Vorschub am Vorsprung von 3 m. Bei 30 GPa für A und 60 GPa für B verkürzt sich A um 2 m und B um 1 m.
2. Wähle **Tauschen**. Jetzt gibt B stärker nach. Ändere das Netz oder aktiviere **2 m seitlich gleiten**. Der Druck bleibt bei 6 MPa.
3. Ziehe den Regler auf 1,5 m. Der Druck sinkt auf 3 MPa. **Entlasten** bringt beide Proben zur druckfreien Berührung zurück. **Öffnen** lässt einen Spalt entstehen.

Die [Dreiecksrechnung](src/elasticity.js) löst eine [ebene Materialprobe](docs/konzept/elastizitaet.md) mit durchgehendem Kontakt. Aus E1 kommt die Bewegung am Treffer. Die [Tests](test/compression.test.js) prüfen die Verformung der Proben unabhängig von der Ansicht. Die Kraftübertragung ins Hinterland untersuchen wir in E2.2.

## E2.2 Örtliche Last und regionale Details

Öffne nach dem Build `dist/kraftuebertragung.html` im Browser. Auf dem Mac geht das mit `open dist/kraftuebertragung.html`.

1. Wähle **Mitte** bei 6 MPa. Wechsle zwischen **Grob**, **Regional** und **Überall fein**. Die neun Messstrecken bleiben an denselben Materialpunkten. Vergleiche die Verkürzung am Rand und im Hinterland.
2. Wechsle zwischen **Oben** und **Unten**. Die feinen Dreiecke wandern mit der Last. Das Fragezeichen an der anderen Flanke markiert widersprüchliche Vorzeichen zwischen den Netzen.
3. Wähle **Ganzer Rand**. Alle Strecken verkürzen sich um 200 mm. Das regionale Netz bleibt bei 128 Dreiecken. Wähle anschließend im Druckmenü **Entlasten**.

Die [Versuchsbeschreibung](docs/konzept/kraftuebertragung.md) erklärt, wie die [Verfeinerung](src/refinement.js) aus Dehnungsunterschieden folgt. Die [Tests](test/localLoad.test.js) vergleichen die Netze bis zu 2.048 Dreiecken. Der Druck ist hier vorgegeben. In E2.3 ergibt er sich aus dem Kontakt.

## E2.3 Kontakt am Vorsprung

Öffne nach dem Build `dist/vorsprung.html` im Browser. Auf dem Mac geht das mit `open dist/vorsprung.html`.

1. Wähle **Gerade Kante** bei 3 m Vorschub. Vergleiche **Verschiebung**, **Verkürzung** und **Druckspannung**. Die beiden Seiten verkürzen sich unterschiedlich stark. In jeder Probe bleibt die Druckspannung von der Fuge bis ins Hinterland gleich.
2. Wähle **Vorsprung mittig**. Vergleiche die drei Messstrecken und wechsle zur oberen Messreihe. **Steifigkeiten tauschen** wechselt die stärker nachgebende Seite.
3. Vergleiche die Netzstufen. Die gelben Punkte tragen Druck. **Entlasten** führt zurück zur ersten Berührung, **Öffnen** trennt die Proben.

Die [Kontaktrechnung](src/bilateral.js) koppelt die Randpunkte nur dort, wo sie sich unter dem Vorschub berühren. [Messwerte und Grenzen](docs/konzept/vorsprung.md) erklären die geschätzte Kontaktbreite. Die [Tests](test/bilateral.test.js) prüfen auch die Kräfte beider Seiten und das Spiegeln des Vorsprungs.

## E2.4 Materialbilanz und Krustendicke

Öffne nach dem Build `dist/materialbilanz.html` im Browser. Auf dem Mac geht das mit `open dist/materialbilanz.html`.

1. Verfolge A1 bei 3 m Vorschub. Wechsle das Netz von **Regional × 2** auf **Grob**. Die Zellnummer und der Mittelwert der Zelle ändern sich. Der Weg der Marke und die Bilanz beider Krustenstücke bleiben gleich.
2. Wähle **Neue Rechnung**. Jetzt übernimmt die Ansicht die auf dem groben Netz berechnete Verformung bei gleichem Vorschub. Vergleiche den Weg von A1 und die mittlere Dickenänderung von A.
3. Wähle **Entlasten** und wechsle erneut das Netz. Beide Stücke erreichen wieder die gewählte Anfangsdicke von 32 km. Die Fläche zwischen geraden Randabschnitten und der Parabel hängt weiterhin von der Auflösung ab.

Die [Materialbilanz](docs/konzept/materialbilanz.md) erklärt die Annahme konstanter Dichte und die Grenzen der Dickenrechnung. Der [Code](src/material.js) verfolgt feste Materialadressen. Die [Tests](test/material.test.js) prüfen auch seitliches Ausweichen und die Rückkehr vom groben ins feine Netz.

## E2.5 und E2.6 Netz vereinfachen und auf der Kugel prüfen

Öffne nach dem Build `dist/netzwechsel.html` im Browser. Auf dem Mac geht das mit `open dist/netzwechsel.html`.

1. Wähle **Netz vereinfachen** und vergleiche A mit B. Bei 10 mm für den Weg und 2 m für die mittlere Dicke bleiben von je 818 Dreiecken auf A 316 und auf B 174. Stell die Grenzen auf **1 mm / 0,2 m**. Welche Details dürfen jetzt noch entfallen?
2. **JSON speichern** exportiert die gewählte Probe. Der Build legt die beiden Standardproben als `dist/kruste-A.json` und `dist/kruste-B.json` ab. Der [Ladeversuch](docs/konzept/netzwechsel.md) braucht nur die jeweilige Datei und den Auswertungscode.
3. Wähle **Kugelbilanz**. Bei **Eckstück an U** liegt P auf einer gemeinsamen Kante. Wechsle zu **Innenpunkt D** und drehe die Region zum Nordpol. Der Ort im Material und das Gesamtvolumen bleiben erhalten. Schiebe W um 20 % vor. Die mittlere Dicke wächst von 32 auf 40,760 km.

Die [Vergröberung](src/coarsen.js) schützt die Außenkontur und alle Marken. Die [Kugelrechnung](src/sphericalMaterial.js) prüft die Flächenbilanz bei vorgegebener Bewegung. Die Tests für [erneutes Laden](test/coarsen.test.js) und [Kugelflächen](test/sphericalMaterial.test.js) laufen unabhängig von der Anzeige.

## E2.7 Abgestufte Dreiecksnetze

Öffne nach dem Build `dist/dreiecksnetz.html` im Browser. Auf dem Mac geht das mit `open dist/dreiecksnetz.html`.

1. Verschiebe unter **Freie Konturen** den Regler von **Schmal** nach **Breit**. Aktiviere **Ausschnitt** und blende das Netz aus. Die Kontur der drei Flächen bleibt gleich, obwohl sich die Dreiecke zu beiden Seiten neu anordnen.
2. Wechsle zu **Kontaktvergleich**. Bei 3 m Vorschub und 250 m Randabstand schätzen beide Netze die tragende Breite auf 4.250 m. Vergleiche die Kraft und stelle den Randabstand auf 125 m. Beobachte, wie sich die Überlappung zwischen den Knoten verändert.
3. Wähle **Gerade** und dann **Entlasten**. Die Druckspannung verschwindet. Die Verfeinerung entlang der geometrischen Grenze bleibt bestehen.

[Verfahren und Messwerte](docs/konzept/dreiecksnetz.md) · [Netzerzeugung](src/gradedMesh.js) · [Gegenproben](test/gradedMesh.test.js)

## E2.8 Automatische Nachverfeinerung

Öffne nach dem Build `dist/nachverfeinerung.html` im Browser. Auf dem Mac geht das mit `open dist/nachverfeinerung.html`.

1. Wähle **Start**, **Runde 1** und **Runde 2**. Bei 3 m Vorschub sinkt die größte Überlappung von 15,625 auf 0,977 mm. Alle Runden gehören zum selben Zeitpunkt.
2. Stelle **1,5 m** Vorschub und **0,25 mm** Toleranz ein. Vergleiche Runde 2 und 3. Die größte Überlappung bleibt zunächst gleich, doch sie liegt jetzt an anderen Stellen. Erst Runde 4 erreicht die Toleranz.
3. Probiere **0,1 mm** Toleranz am belasteten Vorsprung. Der Versuch meldet die verbleibende Überlappung am kleinsten zugelassenen Abstand. Bei **Gerade** oder **Entlasten** genügt bereits das Startnetz.

[Verfahren und Grenzen](docs/konzept/nachverfeinerung.md) · [Kontaktrechnung mit Nachverfeinerung](src/adaptiveContact.js) · [Gegenproben](test/adaptiveContact.test.js)

## E2.9 Kontaktkraft und Kontaktbreite

Öffne nach dem Build `dist/kontaktgenauigkeit.html` im Browser. Auf dem Mac geht das mit `open dist/kontaktgenauigkeit.html`. Der Build berechnet die Messreihen für fünf Lastfälle und bettet sie in die Datei ein.

1. Wähle **Vorsprung · 3 m** und **62,5 m**. Der Punkt bei 2.125 m trägt in zwei Netzen Druck. Im örtlich verfeinerten Netz ist er frei. Vergleiche die gelben Markierungen und die geschätzte Breite.
2. Aktiviere **Nur die beiden Übergänge des örtlichen Netzes teilen**. Die beiden neuen Punkte verändern die Breitenschätzung um 62,5 m. Die Kraft ändert sich um rund 0,01 %.
3. Wechsle zu **Vorsprung · 1,5 m** und öffne **Alle vier Stufen vergleichen**. Die letzte Verfeinerung verändert die Kraft in jedem einzelnen Verfahren nur wenig. Zwischen den Verfahren bleibt ein größerer Unterschied. Prüfe anschließend die gerade Fuge und die Entlastung.

[Messreihe und Grenzen](docs/konzept/kontaktgenauigkeit.md) · [Berechnung](src/contactStudy.js) · [Gegenproben](test/contactStudy.test.js)

## Datenlayer am Kontakt

Öffne nach dem Build `dist/datenlayer.html`. Auf dem Mac geht das mit `open dist/datenlayer.html`. Der Abstand der beiden Materialkarten schafft Platz für das Druckdiagramm.

1. Wähle **A1** und wechsle von **128** auf **512 Dreiecke**. Die weiß umrandete Zelle wird kleiner. Ihre mittlere Dickenänderung steigt von 11,59 auf 14,00 m. Der Punkt selbst bewegt sich in beiden Auswertungen gleich weit.
2. Wechsle bei **Fuge** von 8 auf 64 Abschnitte. Der höchste mittlere Druck nimmt zu. Die Gesamtkraft bleibt gleich. Blende das **Rechennetz** ein und vergleiche es mit den farbigen Flächen.
3. Wähle unten **Ganzer Rand**. Erst jetzt erhöht sich die Nummer der Rechnung. Vergleiche die Kontaktbreite und wähle anschließend **Entlasten**.

[Welche Daten bleiben erhalten?](docs/konzept/datenlayer.md) · [Datenlayer](src/layers.js) · [Gegenproben](test/layers.test.js)

## E2.10 Lastübergänge und Verformung im Inneren

Öffne nach dem Build `dist/lastuebergaenge.html`. Auf dem Mac geht das mit `open dist/lastuebergaenge.html`. Der Build berechnet auch die zusätzlichen Gleichgewichtslagen und kann deshalb etwas länger dauern.

1. Wähle **Vorsprung · 3 m**. Vergleiche **Nur Übergänge** und **Beides**. Links siehst du die neuen Punkte im Ausgangsnetz. Rechts kannst du ablesen, bis wohin die Fuge Druck trägt.
2. Wähle **Vorsprung · 1,5 m**, **Örtlich**, **125 m** und **Nur Inneres**. Die Kontaktzone wird breiter und die Überlappung überschreitet das Profilziel von 1 mm. Wechsle auf **Beides** und prüfe die Überlappung erneut.
3. Bei **Vorsprung · 0,1 m** bleibt der Breitenunterschied mit beiden Verfeinerungen unter 125 m. Die Kraft streut weiterhin um mehr als 1 %. Vergleiche die drei Ausgangsnetze.

[Verfahren und Messwerte](docs/konzept/lastuebergaenge.md) · [Berechnung](src/contactRefinement.js) · [Gegenproben](test/contactRefinement.test.js)

## E2.11 Automatische Verfeinerung

Öffne nach dem Build `dist/kontaktrunden.html`. Auf dem Mac geht das mit `open dist/kontaktrunden.html`.

1. Wähle **Vorsprung · 0,1 m** und **Runde 1**. Die Kraftstreuung von 4,755 % entspricht der kombinierten Verfeinerung aus E2.10. Vergleiche sie mit der Änderung zur Vorrunde.
2. Wechsle zwischen **Runde 3**, **4** und **5**. In der vierten Runde liegen alle Werte innerhalb der Grenzen. Erst die fünfte bestätigt das Ergebnis. Vergleiche bei **125 m** die Kontaktbreite im Netz **Innen fein**.
3. Prüfe **Gerade · 3 m** und **Entlastet**. Beide Fälle kommen ohne zusätzliche Punkte aus.

[Entscheidungsregel und Messwerte](docs/konzept/kontaktrunden.md) · [Berechnung](src/contactRounds.js) · [Gegenproben](test/contactRounds.test.js)

## E2.12 Schmale Druckzonen

Öffne nach dem Build `dist/druckzone.html`. Auf dem Mac geht das mit `open dist/druckzone.html`.

1. Wähle **Wie E2.11**, **Runde 5** und **Innen fein · 125 m**. Die beiden Enden rücken um je 35,16 m zur Mitte. Die neue relative Prüfung erlaubt hier nur 15,43 m je Ende.
2. Wechsle auf **Mit Nachbarkanten**. Die geschätzten Enden ändern sich im selben Netz um je 1,95 m. Die Tabelle darunter prüft alle sechs Netze.
3. Vergleiche **Runde 3**, **4** und **5**. Die letzten beiden Runden bestätigen die Lage der Druckzone innerhalb der gewählten Grenzen.

[Verfahren und Messwerte](docs/konzept/druckzone.md) · [Prüfung der Enden](src/contactEnds.js) · [Gegenproben](test/contactEnds.test.js)

## E2.13 Druck und Materialbewegung

Öffne nach dem Build `dist/druckwanderung.html`. Auf dem Mac geht das mit `open dist/druckwanderung.html`.

1. Lass die Spitze 2 km rechts der Mitte. Von 0,5 auf 3 m Vorschub wächst die Druckzone links stärker als rechts. Ihr Kraftschwerpunkt wandert nach links. Beide Marken an der Spitze bewegen sich nach rechts.
2. Wähle **Beide gleich** bei der Steifigkeit. Die Marken bewegen sich jetzt fast gemeinsam. Die Druckverteilung verlagert sich weiterhin.
3. Setze die Spitze auf **Mittig**. Der Kraftschwerpunkt bleibt stehen, während sich das Material an den Flanken bewegt. Mit **2 km links** spiegelst du die erste Probe.

[Messwerte und Grenzen](docs/konzept/druckwanderung.md) · [Berechnung](src/migration.js) · [Gegenproben](test/migration.test.js)

## E2.14 Wechsel der Kontaktpartner

Öffne nach dem Build `dist/kontaktwechsel.html`. Auf dem Mac geht das mit `open dist/kontaktwechsel.html`.

1. Lass die Marke auf der Spitze bei +2 km. Bei +1.250 m Versatz liegt ihr auf B ein Punkt mit der Ausgangsadresse +751 m gegenüber. Die gelbe Raute folgt weiterhin der ursprünglichen Marke auf B.
2. Schiebe B auf −3.500 m. Die Spitze verliert ihr Gegenüber. Die hellen Striche zeigen, wo die Fuge weiter Druck überträgt.
3. Wähle **1 m Öffnung**. Die Ränder liegen abschnittsweise noch gegenüber, die Kraft fällt auf null. Unter **Kraftbilanz und Materialvolumen** kannst du beide Seiten prüfen.

[Modell und Grenzen](docs/konzept/kontaktwechsel.md) · [Berechnung](src/sliding.js) · [Gegenproben](test/sliding.test.js)

## Visueller Prüfstand

Öffne nach dem Build `dist/pruefstand.html` direkt im Browser. Auf dem Mac geht das mit `open dist/pruefstand.html`.

1. Vergleiche **40 %** und **60 %** in der Voreinstellung. Der Vorschub ist gleich. Bei 40 % berührt die Marke A1 die Gegenseite. Bei 60 % hat sich an A1 ein Spalt von rund 21 cm geöffnet. Andere Stellen tragen weiter Druck.
2. Schalte **Ohne Widerstand** ein. Die gestrichelten Konturen zeigen, wo die Ränder ohne die elastische Gegenkraft lägen. Schalte die **Fugenlupe** aus, um die beiden Flächen im gleichen Maßstab auf beiden Achsen zu sehen.
3. Setze **Max. Vorschub** auf **0 m**. Lass den Versuch von Anfang an durchlaufen. B bewegt sich weiter an A vorbei, die Druckfarben und gelben Kontaktpunkte bleiben aus.

[Versuch und Grenzen](docs/konzept/pruefstand.md) · [Berechnung](src/bench.js) · [Karte](src/benchMap.js) · [Gegenproben](test/bench.test.js)

## E2.15 Lokale Verfeinerung am freien Rand

Öffne nach dem Build `dist/freier-rand.html`. Auf dem Mac geht das mit `open dist/freier-rand.html`.

1. Vergleiche bei **−5 km** Runde 0 mit Runde 5. Die beiden Startnetze kommen bei der gesamten Kontaktkraft von 12,60 % auf 0,094 % Unterschied. Alle Runden gehören zum selben Zeitpunkt.
2. Schalte das **Materialnetz** zwischen 128 und 512 Zellen um. Die mittlere Druckspannung pro Zelle ändert sich, die berechnete Gesamtkraft bleibt gleich. Mit **Dickenänderung** siehst du, wie sich das erhaltene Materialvolumen auf die verformte Fläche verteilt.
3. Wähle **−5,5 km** als Gegenprobe. Die beiden Ränder bleiben 62,5 mm auseinander. Die Verfeinerung bleibt aus.

[Messwerte und Grenzen](docs/konzept/freier-rand.md) · [Berechnung](src/freeEdge.js) · [Gegenproben](test/freeEdge.test.js)

## E2.16 Druckspannung auf festen Messflächen

Öffne nach dem Build `dist/messflaechen.html` mit `open dist/messflaechen.html`.

1. Lass **−5 km** und **250 m** eingestellt. Wechsle von Runde 0 zu Runde 6. Der weiße Rahmen bleibt gleich groß. Die orange Kurve zeigt die Spitze im Rahmen, die türkise das Flächenmittel.
2. Wechsle zu **500 m**. Trotz kleiner Änderungen zur Vorrunde verfehlt das Mittel den Vergleich zwischen den Netzen. Bei **−3,5 km** erfüllen alle drei Messflächen das Prüfziel.
3. Bei **−5,5 km** bleibt die Fuge offen. Beide Netze liefern null Druckspannung.

[Messwerte und Grenzen](docs/konzept/messflaechen.md) · [Berechnung](src/stressWindows.js) · [Gegenproben](test/stressWindows.test.js)

## E2.17 Belasten und entlasten

Öffne nach dem Build `dist/entlastung.html` mit `open dist/entlastung.html`.

1. Beim Start sind die Außenränder zusammen um 3 m vorgerückt. **Halten** lässt den Druck von 5 MPa bestehen.
2. **Druck abbauen** lässt 2,5 m zurückfedern. A bleibt 0,5 m kürzer. **Zurück auf 0 m** öffnet die Fuge um diese 0,5 m.
3. Stelle den Vorschub auf **1 m**. Der Druck beträgt 1 MPa. Wähle **Neue Probe** und stelle denselben Vorschub ein. Jetzt sind es 2 MPa.
4. Bei **Auf 9 m** geben beide Seiten bleibend nach. Vergleiche den Versuch mit **Rein elastisch** und vertauschten Materialien.

[Handrechnung und Grenzen](docs/konzept/entlastung.md) · [Berechnung](src/loadCycle.js) · [Gegenproben](test/loadCycle.test.js)

## E2.18 Örtliche Stauchung

Öffne nach dem Build `dist/stauchung.html` mit `open dist/stauchung.html`.

1. Beim Start mit 3 m Vorschub zeigt die Karte, wo sich beide Seiten bleibend verkürzen. Klicke auf eine Randzelle und eine weiter im Inneren. **Rechennetz zeigen** blendet die Dreiecke ein.
2. Wähle **Zurück auf 0 m**, dann **Auf 0,5 m**. Der mittige Vorsprung erreicht die Gegenseite noch nicht. **Auf 1 m** zeigt, wie viel Kraft die vorbelastete Probe im Vergleich mit frischem Material trägt.
3. Schalte zwischen bleibender Stauchung und aktueller Spannung um. Die Materialgeschichte bleibt erhalten. Ein Wechsel der Ausgangsform, des Materials oder des Rechennetzes beginnt einen neuen Versuch.

[Modell und Grenzen](docs/konzept/stauchung.md) · [Berechnung](src/localCycle.js) · [Gegenproben](test/localCycle.test.js)

## E2.19 Wiederkontakt

Öffne nach dem Build `dist/wiederkontakt.html` mit `open dist/wiederkontakt.html`.

1. Vergleiche **Nur Fuge feiner** mit **1 km Streifen**. Beide Netze haben gleich viele Punkte an der Fuge. Der Streifen unterteilt zusätzlich die Dreiecke im Inneren.
2. Schalte die Seitenlänge der Materialzellen von **1 000 m** auf **500 m** um. Die Tabelle zeigt, wie das Netz während der ersten Belastung und das Netz beim erneuten Kontakt die Kraft beeinflussen.
3. Probiere in [E2.18](#e218-örtliche-stauchung) unter **Rechennetz** eigene Lastfolgen aus. Für den direkten Vergleich wähle nach den anfänglichen 3 m zuerst **Zurück auf 0 m** und dann **Auf 1 m**.

[Messwerte und Grenzen](docs/konzept/wiederkontakt.md) · [Berechnung](src/recontact.js) · [Gegenproben](test/recontact.test.js)

## E2.20 bis E2.23 Kollision auf der Kugel

Öffne nach dem Build `dist/kugelkollision.html` mit `open dist/kugelkollision.html`.

1. Wähle **Beide Netze** und **Auf 3 m belasten**. Die dunklen Dreiecke werden am belasteten Rand kleiner und können die hellen Materialgrenzen kreuzen. Klicke eine Zelle nahe der gelben Linie an.
2. Schalte auf **Bleibende Stauchung** und **Materialzellen**. Wähle **Zurück auf 0 m**. Der Kontakt öffnet sich. Die ausgewählte Zelle behält ihre Geschichte.
3. Drehe beide Flächen gemeinsam, speichere den Lauf und fahre **Auf 1 m**. Lade den gespeicherten Stand, um einen anderen Antrieb auszuprobieren.
4. Wähle unten **Rein elastisch** und **Neu starten**. Vergleiche bei derselben Lastfolge den Spalt nach der Entlastung.

Mit **Start** und **Ein Schritt** steuerst du die Bewegung selbst. Du kannst jederzeit die Richtung wechseln. Die Option **Längswege ×200** verändert nur die Darstellung.

[Modell, Messwerte und Grenzen](docs/konzept/kugelkollision.md) · [Berechnung](src/orbitCycle.js) · [Gegenproben](test/orbitCycle.test.js)

## Konzept und offene Fragen

Das [Projektdokument](vectorTectonic-Start.md) bündelt das Ziel, Erkenntnisse aus den Quellen und unsere Vorschläge für Regeln und Gegenproben. Der [Mindestumfang](vectorTectonic-Start.md#mindestumfang-und-offene-regeln) beschreibt, welche Zusammenhänge wir zuerst prüfen wollen.

- [Abhängigkeiten der 38 Features](vectorTectonic-Start.md#abhängigkeiten-der-38-features)
- [Wie zwei Platten bei lokaler Verfeinerung dieselbe Grenze behalten](docs/konzept/gemeinsame-plattengrenzen.md)
- [Wie die Kruste bei einem Plattenwechsel ihre Herkunft behält](docs/konzept/materialgeschichte.md)
- [Wo sich eine Grenze öffnet, schließt und seitlich verschiebt](docs/konzept/bewegungsregeln.md) · [Interaktive Rechenprobe zum lokalen Öffnen](docs/konzept/randbewegung.html)
- [Wie wir Grundregeln und zusammengesetzte Vorgänge prüfen](vectorTectonic-Start.md#wie-prüfen-wir-zusammengesetzte-vorgänge)
- [Wo ein Kontinent aufbricht und wie Ozeanboden entsteht](vectorTectonic-Start.md#c-rift-und-ozeanboden)
- [Was beim Abtauchen einer Platte zuerst geprüft wird und was offen bleibt](vectorTectonic-Start.md#d-subduktion)
- [Wie wir eine Kollision vom ersten Kontakt bis zur Gebirgsspur untersuchen](vectorTectonic-Start.md#e-kollision-und-gebirge)
- [Wie sich ein Teilkontakt am Graben untersuchen lässt](vectorTectonic-Start.md#teilkontakt-am-graben)
- [Wie wir einen Plattenwechsel erkennen und die Herkunft der Kruste verfolgen](vectorTectonic-Start.md#f-plattenwechsel-und-geschichte)
- [Wann ein Krustenblock als Mikroplatte gilt](vectorTectonic-Start.md#wann-ist-ein-block-eine-mikroplatte)
- [Wie wir eine Marke verfolgen, Eingriffe unterscheiden und zwei Läufe vergleichen](vectorTectonic-Start.md#g-karte-und-bedienung)
- [Welche Erweiterungen wir für die ersten Versuche brauchen und was wir zurückstellen](vectorTectonic-Start.md#h-weitere-kandidaten)
- [GPlates-Begriffe und zugehörige Fragen](vectorTectonic-Start.md#gplates-register)

## Quellen

### Worldbuilding Pasta

Aus der [Beitragsübersicht](https://worldbuildingpasta.blogspot.com/p/blog-page.html) verwenden wir vier Texte der Reihe *An Apple Pie From Scratch*.

| Beitrag | Welche Frage er uns stellt |
|---|---|
| [Va · Tectonics](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html) | Was passiert, wenn an einer Stelle schon Kontinente zusammenstoßen und daneben noch Ozeanboden abtaucht? Siehe [Teilkontakt](vectorTectonic-Start.md#teilkontakt-am-graben). |
| [Ergänzung zu V · Using GPlates](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html) | Welche Entscheidungen trifft der Autor von Hand, wenn er [Plattengrenzen zeichnet und verändert](vectorTectonic-Start.md#was-die-bewegung-verrät)? |
| [VIIa · Tectonics and Volcanism](https://worldbuildingpasta.blogspot.com/2021/07/an-apple-pie-from-scratch-part-viia.html#continentalrift) | Welche Spuren hinterlassen parallele Riftzonen, wenn nur eine weiter aufbricht? Siehe [Rift und Ozeanboden](vectorTectonic-Start.md#wo-ein-kontinent-aufbricht). |
| [VIIc · Constructing Global Terrain](https://worldbuildingpasta.blogspot.com/2023/03/an-apple-pie-from-scratch-part-viic.html#step2interpretingthetectonichistory) | Wie wird die Geschichte einer Region in ihrem Relief sichtbar? Siehe [Gebirgsspuren](vectorTectonic-Start.md#e5). |

### Weitere Quellen

- **GPlates** definiert die geologischen Objekte im [Informationsmodell](https://www.gplates.org/docs/gpgim/). Unser [GPlates-Register](vectorTectonic-Start.md#gplates-register) ordnet die Begriffe und Kürzel den Projektfragen zu.
- **Gelände als Vektoren** · [Vector-based Terrain Modelling](https://perso.liris.cnrs.fr/apeytavi/website/publication/hal-05104719/) ist bei [Relief und Küste](vectorTectonic-Start.md#h3) eingeordnet.
- **Fachstudien und Rechenverfahren** sind direkt bei den Aussagen verlinkt, die sie stützen, etwa beim [Teilkontakt am Graben](vectorTectonic-Start.md#teilkontakt-am-graben) und bei der [Verformung beider Seiten](vectorTectonic-Start.md#wie-viel-gibt-jede-seite-nach).

**Lokale Kopien** · Auf dem Mac liegen ein Auszug aus Teil Va ab „Patterns of Plate Motion“ in `sources/worldbuilding-pasta/post.md`, die Abbildungen in `sources/worldbuilding-pasta/imgs/` und die Arbeit zum Vektorgelände in `sources/Vector_based_Terrain_Modelling.pdf`. Der Ordner `sources/` ist in [.gitignore](.gitignore) ausgenommen und fehlt bei einem frischen Checkout.
