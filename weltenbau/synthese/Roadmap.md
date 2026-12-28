# Vorläufige Roadmap

[Einstieg](README.md) · [Katalog](Katalog.md) · [Beleggrenzen](Abdeckung.md)

**Erstes überprüfbares Ergebnis** · Ein Seed erzeugt ohne weitere Eingabe eine Kugel mit datierten Vektorflächen. Das Spiel fragt einen Ort ab und erfährt, welche Schicht dort oben liegt, was sich darunter befindet und wie sie dorthin kam. Damit lässt sich ein Verlust von Geschichte früh erkennen.

**Reichweite** · Die Reihenfolge folgt den Abhängigkeiten im Katalog. Der erste Fall ist eine bewusst konstruierte Kontrollwelt. Bewegung, Ausbruchszeit und Geometrie sind interne Testannahmen. Die autonome Auswahl geologischer Ursachen bleibt eine eigene, früh zu klärende Aufgabe. Alle Prüfungen unten sind geplant.

## Der kürzeste durchgängige Fall

Grundlage sind [W1a](Welt.md#w1a), [W1b](Welt.md#w1b), [W2a](Welt.md#w2a), [T1a](Tektonik.md#t1a), [L1c](Landschaft.md#l1c) und [W3b](Welt.md#w3b). Ein einziger starrer Träger genügt für den Test. So ist bei einer falschen Antwort klar, dass der Fehler vor der Behandlung wechselnder Plattengrenzen liegt.

1. **Seed** · Für diesen Test bestimmt die gerade oder ungerade ganze Zahl eine von zwei spiegelbildlichen Drehungen. Gerade bedeutet ostwärts, ungerade westwärts. Das ist eine absichtlich einfache Fallauswahl. Sie sagt nichts über natürliche Wahrscheinlichkeiten aus.
2. **Anfang** · Die ganze Kugel gehört zum Träger A. Auf dem Äquator bei Länge 0° liegt das Zentrum eines alten Krustenstücks K mit 20° Winkelradius. Der Rest ist anderes Material. Beide Innenräume verwenden dieselbe kreisförmige Grenze. K existiert bereits vor dem Beispiel, sein genaues Alter ist unbekannt.
3. **Ereignis** · Beim ersten Ereignis überdeckt Basalt B einen konzentrischen Teil von K mit 5° Winkelradius. Der Vorgang endet. B bleibt als oberste Schicht erhalten. Für diese Kontrollwelt gibt es kein Wasser, keinen Abtrag und keine weitere Förderung.
4. **Bewegung** · Bis zum Beobachtungsdatum dreht sich A samt K und B um 90° um die Nord-Süd-Achse gegenüber dem festen Ortsbezug. Die Vierteldrehung erlaubt exakte Sollorte und ist keine Behauptung über eine geologische Rate.
5. **Spielabfrage** · „Welches Gestein liegt am Äquator bei 90° Ost oben, und was liegt darunter?“ Zusätzlich den letzten Ursprung der Schicht und den aktuellen Träger melden. Die Karte muss dafür weder geöffnet noch gerendert sein.

**Erwartete Antworten**

- Seed 8 liefert am Ziel Basalt B über K, Träger A. Die Förderung ist beendet. B entstand bei 0° und wurde seitdem mitgeführt. Vor dem Ausbruch lag am Ursprungsort K oben.
- Seed 9 liefert bei 90° Ost das übrige Material und bei 90° West B über K. Das neue Ergebnis betrifft die Lage. Der Bildungszeitpunkt bleibt gleich.
- Bei Seed 8 liegt am Äquator bei 100° Ost K frei. Bei 95° Ost liegt die Deckengrenze. Die Abfrage meldet die beiden angrenzenden Oberflächen und darunter durchgehend K. Es gibt dort keine neue Plattengrenze.
- Derselbe Seed mit zuerst abgefragter Gegenhemisphäre ergibt die gleiche Antwort. Die Flächen von K und B bleiben bei der Drehung erhalten. Die Deckschicht zählt bei der Kugeldeckung nicht als zweite Platte.

Alle Winkel und Seeds sind frei gewählte Testdaten. Die Lösung legt keine Speicherform für Kreisbögen fest. Identitäten, Ereignisfolge und Nachbarschaft müssen exakt stimmen. Geometrische Abweichungen sind vor der Methodenwahl aus der kleinsten zu unterscheidenden Form und dem Fehler der gewählten Darstellung zu begründen. Eine unsichere Randlage darf keine willkürliche Seite liefern.

## Was zuerst geklärt werden muss

Die folgenden Fragen beginnen mit der Kontrollwelt. Sie blockieren jeweils erst den genannten Ausbau. Im aktuellen Material bleibt ihre quantitative Antwort offen.

1. **Bewegung und Bruch** · [T1a](Tektonik.md#t1a) und [T2a](Tektonik.md#t2a). Welche zulässige Bewegung ergibt sich aus dem bisherigen Zustand? Welche Schwäche wird aktiv, welche bleibt liegen? Zuerst ein Beispiel mit zwei gleich plausiblen Armen und einen Fall ohne Bruch gegenüberstellen. Die Wahl muss vor Kenntnis der Endkarte erklärbar sein.
2. **Verbrauch, Anlagerung und Bilanz** · [T3a](Tektonik.md#t3a), [T3b](Tektonik.md#t3b) und [T4b](Tektonik.md#t4b). Wodurch werden Unterplatte, Beginn, Ende und Verbleib der Anteile bestimmt? Einen Fall mit unbekannter Polarität und einen blockierten Rand als Gegenfälle sichern. Ohne Entscheidung keine automatische Fortsetzung über diesen Kontakt hinaus.
3. **Von Bewegung zu Höhe** · [T4c](Tektonik.md#t4c), [L2a](Landschaft.md#l2a) und [L2b](Landschaft.md#l2b). Welche Breite, Hebung, Senkung und spätere Abtragung folgen aus einer datierten Belastung? Zwei gleiche heutige Grenzen mit verschiedener Vorgeschichte vergleichen. Bis zur Klärung nur ausdrücklich vorgegebene Profile und Pegel prüfen.
4. **Klima, Nutzung und weitere Quellenlücken** · [U2c](Umwelt.md#u2c), [U2e](Umwelt.md#u2e) und [U3a](Umwelt.md#u3a). Vor festen Regeln die fehlenden Sprachbelege, widersprüchlichen Klassen und standortbezogenen Grenzwerte klären. Der Bloghinweis auf Erdringe und ungetestete Importsonderfälle blockieren die Ortsabfrage nicht.

Eine bewusst vereinfachte Spielregel kann später eine offene Wahl übernehmen. Sie braucht einen benannten Geltungsbereich, dokumentierte Alternativen und eine Gegenprobe. Der Seed wählt nur innerhalb dieses Bereichs. Eine bloße Wiederholung bis zur Wunschkarte erklärt keine Entscheidung.

## Reihenfolge der technischen Arbeit

### A · Weltzustand und Kontrollwelt

**Voraussetzung** · [W1a](Welt.md#w1a) bis [W2b](Welt.md#w2b) und [W3b](Welt.md#w3b). Noch keine aktive Plattengrenze.

- Weltbezug, Orientierung, Zeitsinn, gültige Intervalle und Unbekanntwerte festlegen. Bildung, letzte Veränderung und Aktivitätsende getrennt halten.
- Träger, Material, Decke und Ereignis jeweils identifizierbar machen. Ort, Rand und Vorgänger unabhängig von der gezeichneten Ansicht abfragen.
- Die beiden Seedfälle oben von Anfang bis Ende auswerten. Danach in anderer Reihenfolge und mit zusätzlicher Zwischenabfrage wiederholen.

**Weiter, wenn** alle Sollantworten ohne Bedienhandlung vorliegen. **Stopp**, sobald eine Abfrage einen Zustand erzeugt, das Ende der Förderung B löscht oder die Darstellung über Material entscheidet.

### B · Gemeinsame Grenzen und zeitliche Änderungen

**Braucht A.** [W2b](Welt.md#w2b), [W2c](Welt.md#w2c), [W2d](Welt.md#w2d), [T1b](Tektonik.md#t1b) und [T1c](Tektonik.md#t1c) schaffen die Voraussetzung für jeden neuen Rand.

- Die Kontrollkugel für einen weiteren Test in zwei Träger teilen. Nur die Bindung wechseln, die Lage am Stichtag halten. Den Schnitt durch eine ältere Decke führen.
- Gemeinsame Kante, Endpunkte, Seiten und Innenräume prüfen. Einen Dreifachpunkt sowie Fälle über dem Pol und dem Kartenrand ergänzen.
- An einem Abschnitt reine Mitbewegung, Öffnung, Annäherung und Scherung getrennt prüfen. Bei umgekehrter Kantenrichtung Seiten und Polaritätsangabe konsistent tauschen.
- Zwei gültige Endstände mit einer absichtlich fehlerhaften Zwischenlage vergleichen. Den Auslöser bis zum letzten gültigen Zustand eingrenzen.

**Weiter, wenn** die reine Teilung weder Material noch Alter verändert und die Orientierung die physische Rolle erhält. **Stopp** bei offener Kante, doppelter Belegung, unklarer Innenseite oder übersprungenem Kontakt. Keine Lücke nachträglich als neue Kruste umdeuten.

### C · Öffnung und Verbrauch zusammen testen

**Braucht B.** [T2b](Tektonik.md#t2b) bis [T2d](Tektonik.md#t2d) und [T3b](Tektonik.md#t3b). Eine isolierte Öffnung würde auf der geschlossenen Kugel die Frage nach dem Ausgleich ausklammern.

- Als analytischen Prüffall die Kugel in zwei Hemisphären entlang eines gemeinsamen Großkreises teilen. Beide Träger um dieselbe in der Trennebene liegende Achse gegensinnig und gleich weit drehen. Die beiden Achsenpunkte bleiben fest.
- An den zwei offenen Halbkreisen der ursprünglichen Grenze die Relativbewegung prüfen. Auf einer Seite öffnet sich ein Bereich, gegenüber entsteht gleich große Überdeckung. Die Rollen vor jeder Materialänderung feststellen.
- Für diesen Fall die Öffnungsachse im gemeinsamen Bezug festhalten. Beidseits neue Streifen zuordnen. Gegenüber die Polarität als Testannahme setzen und nur die einlaufenden Stücke der Unterplatte aus der aktuellen Oberfläche nehmen. Die Oberplatte bis zur neuen Front erhalten.
- Bildungsintervalle, belegte Oberfläche und beendete Stücke vergleichen. Die Endpunkte und die gemeinsam benutzte Grenze nachziehen. Dann den Versuch mit ruhenden Trägern wiederholen.

**Weiter, wenn** Öffnung und Überdeckung im symmetrischen Prüffall gleich groß sind, die Kugel anschließend genau einmal bedeckt ist und ruhende Träger keinen Zuwachs erzeugen. Das ist ein geometrischer Vergleich vor der Bereinigung. Er beweist keine Massenerhaltung. **Stopp** bei Verbrauch ohne Einlauf, künstlicher Geburt an einem ruhenden Pol oder fehlender Herkunft.

### D · Autonome Entscheidungen unter begrenzten Bedingungen

**Braucht C und eine begründete Antwort auf die ersten beiden offenen Fragen.** [T1a](Tektonik.md#t1a), [T2a](Tektonik.md#t2a), [T3a](Tektonik.md#t3a), [T3d](Tektonik.md#t3d) und [T4a](Tektonik.md#t4a) bis [T4c](Tektonik.md#t4c). Vorher sind nur isolierte Prüfungen belastbar.

- Für einen eng beschriebenen Gesteinsplaneten Eingangsgrößen, zulässige Alternativen, fehlende Werte und Ausschlussgründe je Entscheidung festlegen. Bei unvollständiger Grundlage den letzten geklärten Zustand ausgeben.
- Einen stillgelegten Riftarm gegen eine fortgesetzte Trennung prüfen. Eine blockierte Front gegen Sprung und echte Umkehr abgrenzen. Bei gleicher Eignung die reproduzierbare Auswahl aus [W1a](Welt.md#w1a) prüfen.
- Kontakt, Verformung und neue Bewegung zeitlich ordnen. Für jedes verschwundene Oberflächenstück den Verbleib angeben. Flächenänderung und unbelegte Stoffbilanz getrennt melden.
- Mit [S1a](Szenarien.md#s1a) und [S1b](Szenarien.md#s1b) prüfen, ob eine Teilkollision ein Restmeer erhält und ein erneut gelöstes Fragment seine älteren Anteile behält.

**Weiter, wenn** kein Bewegungswert, Bruchort oder Ereigniszeitpunkt vom Spieler kommen muss und jede Entscheidung aus dem bisherigen Zustand samt dokumentierter Spielannahme erklärbar ist. **Stopp** bei widersprüchlichen gleichzeitigen Kontakten, unbeschränkter Neuauswahl oder einer nur aus dem gewünschten Endbild begründeten Front.

### E · Von der Geschichte zur spielbaren Region

**Braucht B für regionale Abfragen, D und die dritte offene Frage für erzeugtes Relief.** [W3a](Welt.md#w3a), [L1a](Landschaft.md#l1a), [L2a](Landschaft.md#l2a) bis [L2c](Landschaft.md#l2c), [L3a](Landschaft.md#l3a) bis [L3c](Landschaft.md#l3c). Mit gesetztem Gelände können die Abfragen schon nach B geprüft werden.

- Eine alte, erneut belastete Naht mit Orientierung und Alter in einen Ausschnitt übertragen. Neben einem Kamm eine Senke, einen Sattel und die Verbindung zur Küste unterscheiden. Keine Höhe aus einer Kartenfarbe zurücklesen.
- Auf derselben Geometrie einen niedrigen und einen hohen Wasserstand prüfen. Die Frage „Erreicht Wasser aus dem Tal das Meer?“ über Speicher, Auslass und durchgängige Verbindung beantworten.
- Den gebietsübergreifenden Zufluss und den Sedimentweg nach [S2a](Szenarien.md#s2a) nachverfolgen. Dieselbe Region von beiden Seiten der Ausschnittgrenze auswerten. Ein Wechsel der Kartenmitte darf den Weg nicht verändern.
- Erst nach belegter Kopplung die Varianten [S2b](Szenarien.md#s2b) bis [S2d](Szenarien.md#s2d) ergänzen. Änderungen an Eis, Vegetation oder Transport dürfen nur über ausgewiesene Rückwirkungen frühere Annahmen neu bewerten.

**Weiter, wenn** eine regionale Antwort auf datierte Ursachen zurückführt und über Ausschnitte hinweg konsistent bleibt. **Stopp** bei erfundenem Auslass, doppelter Höhenkorrektur, ungeklärtem Wasserverlust oder einer Landbrücke allein durch Vergröberung.

## Was bewusst offen bleibt

Keine Entscheidung für ein numerisches Verfahren, eine feste Schrittweite, einen vollständigen GPlates-Import oder ein bestimmtes Klimamodell. Verfahren lassen sich später an denselben Kontrollfällen nach Geometriefehler, Erhalt schmaler Verbindungen, Reproduzierbarkeit und Aufwand vergleichen. Andere Planetentypen, Wetterereignisse, Lagerstätten, Arten und Gesellschaften bleiben im Katalog. Für sie gibt es hier noch keinen Einbauplan.
