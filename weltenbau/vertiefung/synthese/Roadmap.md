# Roadmap für eine Welt aus einem Seed

[Kurzfassung](README.md) · [Katalog](Katalog.md) · [Was sich ändert](Aenderungen.md) · [Nachweisgrenzen](Nachweis.md)

**Eigenständig prüfbares Zwischenziel** · Aus demselben Seed entsteht derselbe [Ausgangskontinent auf einer gemeinsamen Platte](Grundlagen.md#ausgangswelt). Eine [Ortsabfrage](Welt.md#w3b) benennt Material, Platte und Nachbarn. Die Antwort muss ohne geöffnete Karte und vor der Ausarbeitung eines Nachbargebiets dieselbe sein.

**[Erstes durchgängiges Ergebnis](../../../DECISIONS.md#e-003)** · Der Spieler gibt nur den Seed ein. Für einen Ort zwischen zwei stabilen Krustenkernen erklärt das Spiel, warum sich das Material verformt oder stabil bleibt. Mindestens ein Beispiel muss eine eigenständige Verformung zeigen. Eine starre Bewegung der gesamten Platte reicht dafür nicht aus. Ein kontinentaler Aufbruch ist ein späteres Ziel.

**[Relief im Zeitverlauf](../../../DECISIONS.md#e-004)** · Das Relief entwickelt sich während der Simulation mit. Für eine Ortsabfrage gehören die Geländeform und die geologische Geschichte zum selben Zeitpunkt. Eine Änderung des Wasserstands allein verändert die Höhe des festen Untergrunds nicht.

**Gegenprobe zum Relief** · Zwei Orte liegen am Ende gleich hoch. Einer hat sich zwischenzeitlich gehoben und wieder gesenkt, der andere blieb auf gleicher Höhe. Eine Abfrage zur Zeit der Hebung muss den Unterschied zeigen. Bei [gleicher Hebung](Antrieb.md#waerme) kann sich das Material unterschiedlich stark dehnen. Die Höhenänderung allein belegt daher keine Dehnung.

<a id="abnahme-verformung"></a>
## Prüfmaßstab für die erste Verformung

[E-007](../../../DECISIONS.md#e-007) legt die fachlichen Kriterien fest. Der Nachweis am Generator steht aus.

1. **Eigenständige Veränderung** · Mindestens ein Seed erzeugt ohne vorgegebene Bewegung oder Bruchlinie eine messbare Verformung zwischen zwei stabilen Krustenkernen. Ein ruhiger Verlauf ist zulässig, wenn er sich erklären lässt. Eine fehlende Regel lässt die Frage offen.
2. **Ortsabfrage** · Dieselben Materialstücke [quer zur Zone und entlang ihres Verlaufs](#verteilung) vergleichen. Die Abfrage erklärt Ort, Stärke, Ausdehnung und Ursache der Verformung und zeigt die zugehörige Geländehöhe zu denselben Zeitpunkten. Auch eine unveränderte Höhe kann begründet sein.
3. **Wiederholung** · Bei gleichem Seed und gleichen Modellregeln müssen Ereignisse, Herkunft, Nachbarn und Ortsantworten übereinstimmen. Das gilt auch bei geänderter Besuchsfolge, zusätzlicher Zwischenabfrage und Fortsetzung aus demselben Anfangszustand ohne erneuten Zugriff auf den Seed.
4. **Ruheprobe** · Ohne Belastung und gespeicherte Spannung darf eine markierte Schwäche allein weder Dehnung noch Bruch auslösen. Die [Vergleichsläufe](Antrieb.md#kombination) trennen die Beiträge von Subduktion und Erwärmung.

<a id="verteilung"></a>
## Wo verformt sich das Material?

[E-006](../../../DECISIONS.md#e-006) verlangt bereits beim ersten durchgängigen Ergebnis eine räumliche Erklärung. Dazu verfolgen wir dieselben Materialstücke quer zur betroffenen Zone und entlang ihres Verlaufs. Wo ist die Verformung am stärksten? Wie weit reicht sie? Wo bewegen sich Stücke mit, behalten aber ihre Form? Die Ortsabfrage soll Unterschiede mit der örtlichen Belastung, dem Widerstand und der Vorgeschichte des Materials erklären.

**Gegenprobe zur Verteilung** · Eine gerade Strecke besteht aus drei Abschnitten von 40, 20 und 40 km. In zwei konstruierten Fällen wächst sie von 100 auf 105 km. Bei gleichmäßiger Dehnung messen die Abschnitte danach 42, 21 und 42 km. Bei einer auf die Mitte begrenzten Dehnung messen sie 40, 25 und 40 km. Die Abfrage im mittleren Abschnitt muss 5 % von 25 % Dehnung unterscheiden. In den äußeren Abschnitten stehen 5 % jeweils 0 % gegenüber. Die Zahlen dienen nur zur Kontrolle der Abfrage. Im autonomen Lauf muss die Verteilung aus dem Weltzustand entstehen.

**Regionale Vektordetails** · Den Vergleich an mehreren Stellen entlang der Zone wiederholen. Sie kann sich verbreitern, verlagern oder auslaufen. An einer Ausschnittgrenze müssen beide Seiten dieselbe Materialgeschichte liefern. [Vergrößern](Welt.md#w3a) darf eine schmale Zone genauer zeigen, aber keine neue Verformung auslösen.

<a id="untersuchungsfolge"></a>
## Reihenfolge der Untersuchungen

[E-005](../../../DECISIONS.md#e-005) legt fest, welche Fähigkeiten wir gemeinsam untersuchen. Welche Ereignisse in einer Welt eintreten und wann sie eintreten, ergibt sich aus ihrem Zustand. Die aktiven Subduktionszonen des Außenozeans gehören bereits zur Ausgangswelt.

| Schritt | Geologischer Vorgang | Gemeinsam untersuchtes Relief |
|---|---|---|
| 1 | [Ausgangswelt](Grundlagen.md#ausgangswelt) | Ausgangshöhen und Meeresboden |
| 2 | [Erste eigenständige Verformung](Grundlagen.md#material) | Örtliche Hebung, Senkung oder unveränderte Höhe |
| 3 | [Kontinentaler Aufbruch](Tektonik.md#t2b) | Riftgräben und entstehende Becken |
| 4 | [Ozeanbildung](Tektonik.md#t2c) und [Subduktion](Tektonik.md#t3b) | Ozeanische Rücken, Tiefseegräben und Vulkanbögen |
| 5 | [Anlagerung und Kollision](Tektonik.md#t4), einschließlich [Teilkontakt](Szenarien.md#s3a) | Gebirge, Vorlandbecken und die [Höhenentwicklung auf beiden Seiten](Landschaft.md#l5a) |
| 6 | [Erosion und Sedimenttransport](Landschaft.md#l3c), Flusssysteme und Wechselwirkungen mit dem Klima | Veränderung des Geländes und [regionale Land- und Wasserwege](Szenarien.md#s2) |

Für den ersten Verformungsfall vergleichen wir dasselbe Material und die Geländehöhe zu denselben Zeitpunkten. Vollständige Gebirgsprofile, Erosion und Abfluss sind dafür keine Voraussetzung. Wie sich Reliefänderungen auf die weitere Verformung auswirken, bleibt offen.

## Welche Befunde bestimmen die Reihenfolge?

1. [TV-Q-01](Folgen.md#tv-q-01) und [TV-Q-02](Folgen.md#tv-q-02) zeigen nachträgliche Auswahl und einen zirkulären Antrieb. Die erste fachliche Prüfung gilt deshalb dem Übergang vom Zustand zur Entscheidung. Eine fertige Küste scheidet als Eingabe für ihre eigene Entstehung aus.
2. [TL-28](Pruefung.md#tl-28), [TL-29](Pruefung.md#tl-29) und [TL-30](Pruefung.md#tl-30) hängen zusammen. Die neue Bewegung braucht den noch wirksamen Zug, dessen Fortbestand vom Kontakt abhängt. Die Zuordnung des getroffenen Materials entscheidet mit, wo der nächste Widerstand liegt. Keiner dieser Schritte kann auf die finale Reliefzeichnung verschoben werden.
3. [TS-099](Literatur.md#ts-099) und [TS-102](Literatur.md#ts-102) lassen eine konzentrierte Öffnung neben verteilter Verkürzung zu. Eine geometrisch exakt geschlossene Kugel bleibt ein Prüfziel. Eine gleich lange Gegenfront ist keine Bedingung.
4. [TR-P02](Relief.md#tr-p02) und [TU-9001](Umweltbefunde.md#tu-9001) zeigen, warum erst die regionale Geschichte und dann die Frage nach Hang, Sattel und Weg folgt. Eine Senke kann in einer gehobenen Region liegen und unter Meeresniveau trocken bleiben.

## Fachliche Entscheidungen vor der Methodenwahl

**Festgelegt** sind eine zusammenhängende Landmasse mit gemeinsamer Plattenbewegung und ein [Außenozean mit vereinfachter Vorgeschichte](Grundlagen.md#aussenozean). Ab dem Start verfolgen wir Neubildung und Verbrauch des Ozeanbodens. Der [Seed](Welt.md#w1a) erzeugt im ersten Versuch ausschließlich die Ausgangswelt. Ein ruhiger Verlauf ist zulässig.

**Zielmodell C** · Aktive Subduktionszonen im Außenozean und regionale Wärmeanomalien gehören zum Ausgangszustand. Der [Beginn neuer Subduktionszonen](Tektonik.md#t3a) im späteren Verlauf bleibt eine eigene Frage.

**Reihenfolge der Untersuchung** · Zuerst [Subduktion allein](Antrieb.md#subduktion) und [Erwärmung allein](Antrieb.md#waerme) prüfen. Vor der [Kombination](Antrieb.md#kombination) klären, wie die Unterplatte Kräfte auf die Oberplatte überträgt und welche thermischen Wirkungen wir berücksichtigen. Im alten Außenozean werden nur örtlich bekannte Kontakte festgelegt. Die verbleibende Aufteilung bleibt zu Beginn ausdrücklich ungeklärt.

- **Anfang** · [W1a](Welt.md#w1a), [W2a](Welt.md#w2a), [U1d](Umwelt.md#u1d). Aus dem Seed müssen ein zulässiger Anfangsbestand, seine räumliche Verteilung und die als bekannt gesetzte Vorgeschichte hervorgehen. Bisher fehlen begründete Verteilungen für Kerne, Schwächezonen, tiefe Verbindungen und Wärme. Eine Anfangsnaht kann Eingang einer Hypothese sein. Dann darf ihr späteres Wiederaufreißen diese Hypothese nicht unabhängig bestätigen.
- **Anlass** · [T5a](Tektonik.md#t5a), [T2a](Tektonik.md#t2a), [T3a](Tektonik.md#t3a). Für jeden Kandidaten den wirksamen Zusammenhang, die möglichen Alternativen einschließlich Ausbleiben, die Ausschlüsse und die verbleibende Unsicherheit angeben. Eine spätere Zufallsauswahl zwischen gleichwertigen Möglichkeiten kommt erst bei einem konkreten, fachlich begründeten Fall zur Diskussion.
- **Übergang** · [W2d](Welt.md#w2d), [W4c](Welt.md#w4c), [T5b](Tektonik.md#t5b), [T5c](Tektonik.md#t5c). Gemeinsam betroffene Teilstücke, Nachbarn und tiefe Verbindungen vor und nach dem Kontakt vergleichen. Ein Konflikt um denselben Anteil erfordert eine gemeinsame Entscheidung. Fehlt diese, den letzten begründeten Zustand mit offenem Übergang ausweisen. Keine zweite Zuteilung, kein Neuwürfeln. Ein solcher Abbruch ist ein Forschungsbefund und besteht die Spielabnahme nicht.
- **Auswirkung** · [L5a](Landschaft.md#l5a), [L5b](Landschaft.md#l5b), [L5c](Landschaft.md#l5c). Breite und Richtung der Verformung, zeitliche Lastreaktion, Sedimentnachschub und Wasservorrat brauchen eigene Annahmen. Die Quellen geben weder für die Reichweite noch für den Pegel eine durchgehende autonome Auswahl.

## Daraus abgeleitete technische Arbeit

Die Prüfungen A bis E bündeln Anforderungen aus mehreren Untersuchungsschritten. Wahl von Rechenverfahren, räumlicher Auflösung, Zeitschritt und Speicherung bleibt frei. Alle Abnahmen stehen aus.

### A · Ausgangswelt erzeugen und auf der Kugel abfragen

**Startprüfung** · Aus demselben Seed zweimal dieselbe zusammenhängende Landfläche und dieselbe Plattenzugehörigkeit erzeugen. Krustenkerne als Bestandteile der Hülle zählen. Jeder Ort im Ozean muss Material haben. An einer aktiven Strecke beide Seiten prüfen. Im fernen alten Ozean muss die Plattenzugehörigkeit auch nach erneutem Laden ungeklärt bleiben. Die künftige Teilung darf in keiner Ebene vorgezeichnet sein.

**Braucht** den begrenzten Anfangsrahmen. Vektorflächen mit eindeutigem Innenraum, gemeinsam gerichteten Teilkanten, Knoten und Zeitbezug vorsehen. Nachbarn benutzen dieselbe Kante in entgegengesetztem Umlauf. Material, Bewegungsbereich, Deckschicht, aktive Zone und Spur bleiben gesondert abfragbar. Ein Bereich kann innere Bewegung und starre Einschlüsse enthalten.

**Abnahme** · [W2b](Welt.md#w2b), [W3b](Welt.md#w3b), [W4a](Welt.md#w4a). Innenpunkt, Rand und Knoten müssen dieselben Nachbarn melden, auch nach Polüberquerung oder neuer Kartenmitte. Der [alte Basalttest](../../synthese/Roadmap.md#der-kürzeste-durchgängige-fall) bleibt ausschließlich eine Kontrolle für Lage, Deckschicht und Ursprung. Die dort festgelegte Vierteldrehung und Förderung gehören in keine erzeugte Geschichte.

### B · Bewegungs- und Herkunftsprüfung

**Braucht A.** Eine Grenze entlang ihres Verlaufs nach Öffnung, Annäherung und Scherung unterscheiden. Einlauf gegen eine wandernde Front eigens bestimmen. Bei Teilung Vorgänger und Nachfolger je Anteil abfragbar machen. Die betroffenen Konturen am gleichen Zeitpunkt vergleichen. Vor und nach einem Wechsel muss die Zugehörigkeit lückenlos nachvollziehbar sein.

**Abnahme** · [T1b](Tektonik.md#t1b), [T3b](Tektonik.md#t3b), [W4b](Welt.md#w4b). Bei gleicher Normalbewegung von Front und Unterplatte ist der relative Einlauf null. Am ruhenden Drehpol entsteht kein Streifen. Bei bloßem Wechsel des Trägers springt keine Marke. Ein verschwundener Ozean bleibt im damaligen Bestand. Schließt die Flächensumme trotz einer Lücke und einer gleich großen Überdeckung, scheitert die Prüfung.

### C · Vom Einzelvorgang zum Teilkontakt

**Vorgeschlagene Vorprüfung** · Zuerst [Materialreaktion](Grundlagen.md#material) und [örtliche Verfeinerung](Grundlagen.md#vektoren) getrennt prüfen. Danach den ersten autonomen Übergang aus dem Ausgangszustand untersuchen. Lässt sich die Belastung selbst erklären? Bleibt die Schwäche ruhig, dehnt sie sich oder entsteht eine Trennung? Die folgenden Kontaktfälle setzen keine bestimmte Antwort voraus.

**Braucht A und B sowie ausdrückliche Annahmen zu Antrieb und Materialverbleib.** [S3a](Szenarien.md#s3a) und [S3b](Szenarien.md#s3b) prüfen den Teilkontakt und seine Fortsetzung mit dem zugehörigen Relief. Als kleinsten Fehlerfall immer die beiden Zustände unmittelbar vor und nach der ersten abweichenden Entscheidung sichern. Für jede betroffene Marke müssen Zeitpunkt, Vorgänger, Bewegungsbindung, frühere Nachbarschaft und Verbleib lesbar sein.

| Nur diese Bedingung ändern | Beobachtbarer Unterschied | Ausschluss |
|---|---|---|
| Nur die Nordspitze stößt an | Freier Bogen und südlicher Einlauf bleiben gesondert beurteilbar | Sofortiges Verschweißen der ganzen Front |
| Alter Riss liegt weiter im Hinterland | Die Kandidaten für Ausweichen oder Dehnung ändern sich | Halbierung jeder Überdeckung ohne Herkunft |
| Tiefer Fortsatz reißt ab | Die direkte Zugverbindung endet, Nachbarbeiträge bleiben prüfbar | Fortsetzung allein aufgrund der alten Drehung |
| Innerer Rücken endet bei verschiedener äußerer Versorgung | Andere noch erreichbare Quellen und Senken | Gleicher erzwungener Endkontinent |
| Ein gezeichneter Spalt wird durch einen echten Öffnungsvorgang ersetzt | Nur für die reale Öffnung ist Herkunft des neuen Bodens zu klären | Materialerzeugung aus einer defekten Kante |

**Abnahme** · Die Versuchsanordnungen dürfen den Eingangszustand isolieren. Danach müssen Zeitpunkt, Bewegung, Seitenwahl, Verteilung und Fortsetzung begründet aus dem Zustand folgen. Für jede Hypothese den Gegenfall nennen, an dem sie ausscheidet. Eine unterbestimmte Tiefe erlaubt höchstens eine Aussage zur Oberfläche.

### D · Autonomie vom Anfang bis zur Ortsabfrage

**Braucht C und eine begrenzte, deklarierte Auswahlregel für jede benötigte offene Entscheidung.** Den gesamten Verlauf allein aus dem Seed erzeugen. Die Fälle aus C dürfen als Beobachtungen wiedergefunden werden. Weder Eintritt noch Reihenfolge dieser Fälle dürfen vorgeschrieben sein. Das Spiel verlangt keine Wahl eines Pols, Zeitpunkts, Bruchs oder Empfängers.

**Abnahme** · Bei gleichem Seed und gleichem Modellrahmen müssen Ereignisreihenfolge, Herkunft, Nachbarn und Ortsantworten bei anderer Besuchsfolge, zusätzlicher Zwischenabfrage und Wiederaufnahme übereinstimmen. Andere Seeds bis zur ersten abweichenden zulässigen Wahl zurückverfolgen. Verschiedene Seeds dürfen zum gleichen Ergebnis führen. Aus einem ruhigen Lauf entsteht kein Anspruch auf eine Kollision. Ein einziger fehlender Auslöser, der mit dem gewünschten Endbild erklärt wird, lässt die Autonomieprüfung scheitern.

### E · Regionale Wege und Rückwirkungen

**Braucht B für isolierte Abfragen, D für ihre Entstehung.** Zuerst datierte Kämme, Senken und Durchlässe über Ausschnittgrenzen prüfen. Erst mit begründetem Vorrat und Abfluss die Küste bestimmen. Geänderte Sedimentlager und Eislasten wirken auf spätere Höhen und Verbindungen zurück. Der Zeitpunkt der Rückwirkung und das Kriterium für eine abgeschlossene Neubewertung sind offen.

**Abnahme** · [S2a](Szenarien.md#s2a) bis [S2d](Szenarien.md#s2d) und der [Weg zum Meer aus S3c](Szenarien.md#s3c). Aus beiden Nachbargebieten dieselbe Quelle, denselben Sattel und denselben Empfänger finden. Nach Anzapfung alten Bestand und neuen Nachschub unterscheiden. Einen fehlgeschlagenen Klimaversuch als fehlend behandeln. Bei rein geänderter Projektion bleibt der Seeweg gleich.

## Wann Verfahren vergleichen?

Erst mit diesen fachlichen Unterscheidungen lassen sich Alternativen an denselben Fällen vergleichen. Identitäten, Vorgänger, Reihenfolge und Nachbarn müssen exakt stimmen. Für Lage und Flächen sind Fehlerschranken vor dem Vergleich aus dem Darstellungsfehler und dem engsten zu erhaltenden Durchlass abzuleiten. Bei Überlappung der Unsicherheitsbereiche bleibt der Kontakt ungeklärt. Zusätzlich Aufwand für eine ganze Geschichte und eine einzelne spätere Region getrennt erfassen.

Andere Planetentypen, Klimaklassen, Wetter, Rohstoffe und gesellschaftliche Folgen bleiben eigene Prüfgebiete. Eine vollständige GPlates-Übernahme ist keine Voraussetzung. Die [Datenprüfungen](Belege.md) schützen vor falschen Rückschlüssen aus Klassennamen und Karten.
