# Weltzustand und Abfragen

[Katalog](Katalog.md) · [Beleggrenzen](Abdeckung.md) · [Rückwärtsregister](Register.md)

Was muss an einem Ort noch stimmen, nachdem die Platte zerbrochen ist und eine andere Küste sichtbar wird? Die folgenden Anforderungen sind eigene Ableitungen aus den dokumentierten Fehlerfällen.

## W1 · Anfang und Zeit

<a id="w1a"></a>
### W1a · Auswahl aus dem Seed

**Entwurf** · [V-004](../video/01-rahmen.md#v-004) · [V-005](../video/01-rahmen.md#v-005) · [V-009](../video/01-rahmen.md#v-009) · [B-024](../blog/Platten.md#b-024) · [B-141](../blog/Klima.md#b-141)

1. Zu einem Seed den festen Rahmen der Welt bestimmen.
2. Einer offenen Entscheidung ihren fachlichen Anlass, Ort bzw. Beteiligte und Zeitpunkt zuordnen.
3. Nur zulässige Alternativen vergleichen.
4. Wahl samt Grund festhalten oder bei leerer Menge den fehlenden Grund melden.

**Autor** · Nachbarsterne werden neu gewürfelt, ein gewünschter Seed ausgewählt und Annahmen nachträglich geändert. Für die Spielwelt sind zulässige Optionen, Gleichstände und ein Ende der Suche eigene Festlegungen. Ein neu betrachteter Ausschnitt darf keine neue Auswahl auslösen.

**Gegenprobe** · Dieselbe Welt zuerst am Pol, dann am Äquator öffnen und in umgekehrter Reihenfolge wiederholen. Entscheidungen und Objektzugehörigkeit müssen übereinstimmen.

<a id="w1b"></a>
### W1b · Uhren und Lebenslauf

**Entwurf** · [B-026](../blog/Platten.md#b-026) · [B-034](../blog/Platten.md#b-034) · [B-176](../blog/Fallketten.md#b-176) · [V-012](../video/02-tektonik.md#v-012) · [V-018](../video/02-tektonik.md#v-018) · [V-022](../video/02-tektonik.md#v-022) · [G-ZEIT](../gplates/Pruefung.md#g-zeit)

1. Zeitangabe auf die gewählte Weltgegenwart beziehen.
2. Beim Entstehen das Bildungsdatum oder ein belegtes Zeitintervall festhalten.
3. Bei Bearbeitung das Gültigkeitsintervall der Kontur wechseln.
4. Bei Stilllegung die Aktivität beenden.
5. Zum Abfragedatum gültige Form und Alter getrennt auslesen.

**Daten** · Zeit vor heute in Ma nimmt zur Gegenwart ab. Für genau am Wechsel liegende Abfragen gilt im Entwurf der Folgezustand. Vorgeschichte kann unbekannt sein. Halteeintrag, Farbwechsel und Dateiende sind keine Ereignisse.

**Gegenprobe** · In V-022 entspricht intern 1600 bei Gegenwart 1150 genau 450 Ma. Ein neuer Schnitt heute lässt diesen Bildungszeitpunkt unverändert. Der Sprung in B-176 bleibt aus.

## W2 · Kugel und Material

<a id="w2a"></a>
### W2a · Träger, Kern und Deckschicht

**Entwurf** · [B-001](../blog/Platten.md#b-001) · [B-026](../blog/Platten.md#b-026) · [B-107](../blog/Rahmen.md#b-107) · [B-163](../blog/Fallketten.md#b-163) · [V-011](../video/02-tektonik.md#v-011) · [V-045](../video/05-ressourcen.md#v-045) · [G-CR](../gplates/Befunde.md#g-cr) · [G-CF](../gplates/Befunde.md#g-cf) · [G-TC](../gplates/Befunde.md#g-tc)

1. Eine geschlossene Kugel als Bezugsfläche setzen.
2. Jedem Flächeninneren genau einen aktuellen Bewegungsträger zuordnen.
3. Die darauf liegenden Materialstücke mit eigener Herkunft abgrenzen.
4. Für ein Stück Kern, Rand oder ungewissen Übergang vermerken.
5. Spätere Decken in zeitlicher Folge zuordnen.

**Natur und Daten** · Lithosphäre und stoffliche Kruste haben verschiedene Grenzen. Ein Träger kann mehrere Kratone und Meeresboden tragen. **Autor** · Zahl und Umriss der Kerne sind gesetzt. Die Verteilung aus einem Seed ist offen.

**Gegenprobe** · Einen Kraton überfluten und überdecken. Sein Träger und Alter bleiben erhalten. Unbekanntes Bodenalter in einem bedeckten Ozean erzeugt kein Loch.

<a id="w2b"></a>
### W2b · Gemeinsame Grenzen und Knoten

**Entwurf** · [B-005](../blog/Platten.md#b-005) · [B-036](../blog/Platten.md#b-036) · [V-014](../video/02-tektonik.md#v-014) · [V-021](../video/02-tektonik.md#v-021) · [G-ANWENDUNG](../gplates/Pruefung.md#g-anwendung) · [G-GEOMETRIE](../gplates/Pruefung.md#g-geometrie)

1. Je Abschnitt Endknoten und orientierte Nachbarseiten feststellen.
2. Bei Wechsel eines Nachbarn den Abschnitt unterteilen.
3. Die Randstücke je Träger in Umlaufrichtung verbinden.
4. Geschlossene Innenräume einschließlich möglicher Löcher prüfen.
5. Je Zwischenstand auf unbelegte und mehrfach belegte Innenräume prüfen.

**Daten** · Ein Knoten kann mehrere Grenzen tragen. Zwei Nachbarn benutzen denselben Rand mit entgegengesetztem Umlauf. Für die ganze Kugel gilt vollständige Deckung. Die Flächensumme allein kann gegenläufige Fehler verdecken. Eine in sich geschlossene Importkurve hat noch keine sichere Innenseite.

**Gegenprobe** · Ein Dreieck am Dreifachpunkt auslassen und anderswo eine gleich große Fläche doppeln. Die Summe passt, beide lokalen Fehler müssen auffallen.

<a id="w2c"></a>
### W2c · Teilen, anbinden und Herkunft bewahren

**Entwurf** · [B-027](../blog/Platten.md#b-027) · [B-031](../blog/Platten.md#b-031) · [B-033](../blog/Platten.md#b-033) · [B-034](../blog/Platten.md#b-034) · [B-087](../blog/Relief.md#b-087) · [V-014](../video/02-tektonik.md#v-014) · [V-015](../video/02-tektonik.md#v-015) · [V-016](../video/02-tektonik.md#v-016) · [V-017](../video/02-tektonik.md#v-017) · [G-CF](../gplates/Befunde.md#g-cf) · [G-SU](../gplates/Befunde.md#g-su)

1. Bei einem datierten Schnitt alle betroffenen Materialstücke, Linien, Decken und Ereignisflächen ermitteln.
2. Jede betroffene Geometrie entlang desselben Schnitts zerlegen.
3. Für jedes Teil den Vorgänger und die erhaltenen Eigenschaften benennen.
4. Die abgelösten Konturen beenden.
5. Jedes Teil seinem Folgeträger zuordnen.
6. Anschlüsse nach [W2b](Welt.md#w2b) erneut prüfen.

**Daten** · Das Gleiche gilt bei Anlagerung mit mehreren Vorgängern. Bei reinem Schnitt muss die Vereinigung der Teile das Ausgangsstück ergeben. Verformung und Verbrauch erfordern eigene Nachweise. Rückwärtsdrehen rekonstruiert keine entfernten Stücke.

**Gegenprobe** · Eine alte Gebirgskette durchschneiden, eine Hälfte fremd anbinden. Vor dem Schnitt eine Kette, danach zwei gleich alte Reste, nur einer folgt dem neuen Nachbarn.

<a id="w2d"></a>
### W2d · Ein Ereignis zwischen Beobachtungen

**Entwurf** · [B-021](../blog/Platten.md#b-021) · [B-033](../blog/Platten.md#b-033) · [B-171](../blog/Fallketten.md#b-171) · [V-017](../video/02-tektonik.md#v-017) · [V-021](../video/02-tektonik.md#v-021) · [G-PB](../gplates/Befunde.md#g-pb)

1. Bei möglicher Änderung das erste betroffene Teilstück suchen.
2. Zeitpunkt oder ungeklärtes Zeitfenster festhalten.
3. Vom letzten gültigen Zustand die betroffenen Beziehungen gemeinsam ändern.
4. Vor Weiterbewegung konkurrierende Kontakte erneut prüfen.
5. Den ersetzten Zustand für historische Abfragen erhalten.

**Offen** · Gleichzeitige, widersprüchliche Ereignisse benötigen eine gemeinsame Lösung oder einen kenntlich gemachten Abbruch. Eine erschlossene frühere Grenze trägt Unsicherheit. Ein gespeicherter älterer Zustand hat eine andere Beleglage.

**Gegenprobe** · Eine Beobachtung zwischen zwei Brüchen einfügen. Sie darf weder den früheren Kontakt überspringen noch einen zweiten Bruch verursachen.

## W3 · Region und Spiel

<a id="w3a"></a>
### W3a · Regionale Verfeinerung

**Entwurf** · [B-086](../blog/Relief.md#b-086) · [B-088](../blog/Relief.md#b-088) · [B-089](../blog/Relief.md#b-089) · [B-090](../blog/Relief.md#b-090) · [B-118](../blog/Rahmen.md#b-118) · [B-182](../blog/Fallketten.md#b-182) · [V-025](../video/03-karten.md#v-025) · [V-026](../video/03-karten.md#v-026)

1. Ausschnitt auf der Kugel mit Datum und Maßstab bestimmen.
2. Die dort wirksamen Ereignisse samt mitgedrehten Richtungen abfragen.
3. Aus dem Umfeld einmündende Kämme, Gewässer und Grenzen übernehmen.
4. Ergänzte Detailformen ihrem auslösenden Objekt zuordnen.
5. Nachbaranschlüsse und Durchlässe gegen den gemeinsamen Weltzustand prüfen.

**Autor** · Gezeichnete Höhenstufen und Pinselbreiten sind maßstabsabhängig. **Offen** · Wie weit ein Ereignis wirkt und welche Details neu aufgelöst werden, braucht fachliche Grenzen. Ferne Zuflüsse können über den Ausschnitt hinausreichen.

**Gegenprobe** · Zwei benachbarte Regionen einzeln und zusammen abfragen. Grenzpunkte, Fließrichtung und Identität stimmen überein. Vergrößern darf eine bestehende Meerenge nicht schließen.

<a id="w3b"></a>
### W3b · Ort, Rand und Verbindung

**Entwurf** · [B-023](../blog/Platten.md#b-023) · [B-030](../blog/Platten.md#b-030) · [B-134](../blog/Klima.md#b-134) · [B-172](../blog/Fallketten.md#b-172) · [V-013](../video/02-tektonik.md#v-013) · [V-023](../video/03-karten.md#v-023) · [V-024](../video/03-karten.md#v-024) · [G-CS](../gplates/Befunde.md#g-cs)

1. Ort und Datum im Kugelzustand auflösen.
2. Im Inneren das Material und seinen aktuellen Träger melden.
3. Auf der Kante alle angrenzenden Seiten melden, am Knoten alle Beteiligten.
4. Bei Bedarf Ursprung und letztes wirksames Ereignis verfolgen.
5. Für eine Wegefrage nur die zum Datum durchgängigen Abschnitte der verlangten Art verbinden.

**Spiel** · Die kleinste Abfrage lautet „Auf welchem Krustenstück stehe ich und wohin gehört es heute?“ Für Land, Schiff, Eis und biologischen Austausch gelten zusätzliche Bedingungen. Fehlen Höhe oder Wasser, bleibt die Passage unbestimmt.

**Gegenprobe** · Zwei getrennte Inseln im selben Bogen bleiben ohne belegten Landweg. Ein zeichnerischer Steg ändert weder Erreichbarkeit noch Anzahl der Materialstücke.

<a id="w3c"></a>
### W3c · Karte und Messung

**Entwurf** · [B-037](../blog/Platten.md#b-037) · [B-096](../blog/Rahmen.md#b-096) · [B-117](../blog/Rahmen.md#b-117) · [B-118](../blog/Rahmen.md#b-118) · [B-119](../blog/Rahmen.md#b-119) · [B-120](../blog/Rahmen.md#b-120) · [B-121](../blog/Rahmen.md#b-121) · [V-020](../video/02-tektonik.md#v-020) · [V-026](../video/03-karten.md#v-026) · [G-GR](../gplates/Befunde.md#g-gr)

1. Kugelfläche und Länge im Weltbezug abfragen.
2. Für die Ansicht eine Projektion wählen.
3. Geschnittene Teile mit derselben Identität darstellen.
4. Höhen in Farben, Isolinien oder Schummerung übersetzen.
5. Gitter, Zeitmarken und Sichtbarkeit nur der Ausgabe zuordnen.

**Bild** · Anzeigeauflösung, sichtbare Ebenen und Kartenmitte dürfen keine Zustandsänderung auslösen. Farbklassen sind keine Messwerte. Gleiche Winkelrechtecke haben je nach Breite verschiedene Fläche.

**Gegenprobe** · Eine Insel über den Kartenrand und eine über den Pol legen. Bei neuem Zentrum bleiben Fläche und Nachbarn gleich. Ein zusätzliches Gitterkreuz teilt keine Platte.
