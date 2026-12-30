# Was setzt den Ausgangskontinent in Bewegung?

[Ausgangswelt](Grundlagen.md#ausgangswelt) · [Katalog](Katalog.md) · [Roadmap](Roadmap.md)

**Zielmodell C** · Der Seed erzeugt einen Superkontinent auf einer gemeinsamen Platte, einen Außenozean mit bereits aktiven Subduktionszonen und regionale thermische Anomalien. Eine Anomalie ist hier ein Bereich, der gegenüber seiner Umgebung wärmer ist. Die [örtlichen Kontakte](Grundlagen.md#aussenozean) begründen keine globale Plattenaufteilung. Benötigt eine Rechnung die Bewegung einer ungeklärten Fernseite, fehlt ihr dafür eine Eingabe. Danach entscheidet der Weltzustand zusammen mit den Modellregeln über die Entwicklung. Ort, Zeitpunkt und Erfolg eines Aufbruchs bleiben offen.

**Untersuchungsstand** · Zwei getrennte Gegenrechnungen prüfen, welche Schlüsse aus den Startbedingungen zulässig sind. Die Zahlen sind frei gewählte Rechenbeispiele. Sie liefern weder geologische Messwerte noch einen kalibrierten Antrieb. Die Buchstaben A, B und C bezeichnen hier Versuchsvarianten, unabhängig von den Etappen der Roadmap.

<a id="subduktion"></a>
## A · Was bewirkt eine aktive Subduktionszone?

Am Rand taucht eine ozeanische Platte unter die kontinenttragende Oberplatte. Der Zug des absinkenden Teils wirkt zunächst über seine Verbindung zur Unterplatte. Wie der Graben wandert und welche Belastung die Oberplatte erreicht, sind zwei weitere Fragen. [Niu 2014, Abschnitte 5.1–5.3](Literatur.md#ts-037) diskutiert auch eine Dehnung weit entfernt vom Graben. [Worldbuilding Pasta](Platten.md#tp-08-003) beschreibt äußere Gräben, die lange Ozeanboden aufnehmen, während sich das Festland wenig bewegt.

### Gleicher Einlauf, drei verschiedene Reaktionen

Wir betrachten einen kurzen, geraden Querschnitt vom Ozean ins Landesinnere. Positive Geschwindigkeit zeigt landeinwärts. Eine Marke liegt auf der Oberplatte nahe dem Graben, die zweite weiter im Landesinneren. Alle Geschwindigkeiten beziehen sich auf denselben Rahmen und sind in mm/Jahr angegeben. Eine zusätzliche Wärmeanomalie fehlt.

- [Einlauf am Graben](Tektonik.md#t3b) = Geschwindigkeit der Unterplatte minus Geschwindigkeit des Grabens.
- Änderung des Markenabstands = Geschwindigkeit der inneren Marke minus Geschwindigkeit der randnahen Marke.

| Unterplatte | Graben | Randmarke | Innere Marke | Einlauf | Markenabstand |
|---:|---:|---:|---:|---:|---|
| 40 | 10 | 10 | 10 | 30 | unverändert |
| 40 | 10 | 10 | 15 | 30 | wächst um 5 mm/Jahr |
| 40 | 10 | 10 | 5 | 30 | schrumpft um 5 mm/Jahr |
| 40 | 40 | 40 | 40 | 0 | unverändert |

Die Geschwindigkeiten sind für diese Rechnung vorgegeben. Die ersten drei Zeilen zeigen, dass der Einlauf allein das Vorzeichen der Verformung nicht bestimmt. Die letzte Zeile prüft gemeinsame Bewegung. Eine markierte Front darf dann allein aufgrund ihrer Kennung keinen Boden verbrauchen.

**Nächste mechanische Prüfung** · Bei gleichem Rand und unveränderter Temperatur den tiefen Fortsatz einmal verbunden und einmal abgerissen betrachten. Nach dem Abriss entfällt sein direkter Zug auf die Unterplatte. Andere Beiträge können bestehen bleiben ([TS-089](Literatur.md#ts-089)). Für beide Fälle müssen wir [Antrieb und Widerstand](Tektonik.md#t5a) angeben, bevor wir die Bewegung der Marken berechnen können.

<a id="waerme"></a>
## B · Was bewirkt eine regionale Erwärmung?

Für diese Probe schalten wir den Beitrag aus A aus. Wir trennen zwei Hypothesen. Erwärmung könnte den Widerstand gegen bleibende Verformung senken. Ein Aufstieg unter der Kruste könnte zusätzlich eine Aufwölbung bewirken. Der [Vergleich von Saunders et al. 2007](Literatur.md#ts-027) gibt für Hebung, Dehnung und Vulkanismus keine allgemeine Reihenfolge vor.

**Nur Schwächung** · In einer anfangs spannungsfreien Probe ändern wir ausschließlich die Festigkeitsgrenze. Ohne Last, thermische Ausdehnung oder Auftrieb bleibt die Belastung null. Eine niedrigere positive Grenze erzeugt hier keine Zugkraft. Danach lässt sich bei gleicher äußerer Prüflast vergleichen, welche von zwei verschieden festen Zonen nachgibt. Diese Last wäre im autonomen Lauf eigens zu begründen.

### Gleiche Hebung, unterschiedliche Dehnung

Als reine Geometrieprobe betrachten wir eine anfangs flache, 100 km lange Materiallinie aus zwei geraden Hälften. Die Mitte hebt sich um 1 km. Bei horizontalem Abstand d der gleich hohen Enden und Hebung h beträgt die neue Länge entlang beider Hälften `2 × √((d/2)² + h²)`.

| Randbedingung | Horizontaler Abstand | Länge entlang der Linie |
|---|---:|---:|
| Enden bleiben am Ort | 100 km | rund 100,020 km |
| Beide Hälften behalten ihre Länge | rund 99,980 km | 100 km |

Bei fester Spannweite verlängert sich die Linie um rund 20 m. Im zweiten Fall rücken die Enden um insgesamt rund 20 m zusammen. Die gleiche Hebung lässt beide Geometrien zu. Das Beispiel schreibt die Hebung vor und enthält weder ein Temperaturgesetz noch ein Bruchkriterium. Eine Kuppel allein belegt keinen [Riftbeginn](Tektonik.md#t2a).

**Nächste mechanische Prüfung** · Dieselbe Anomalie einmal zwischen nachgiebigen und einmal zwischen stärker gebundenen Bereichen untersuchen. Getrennt messen, wie sich Höhe, horizontaler Abstand und bleibende Dehnung entwickeln. Offen ist, wie stark die Wärme Festigkeit und Auftrieb verändert und wie lange sie wirkt.

<a id="kombination"></a>
## C · Erst nach den Einzelprüfungen kombinieren

Für den Vergleich denselben gespeicherten Ausgangszustand mit denselben Materialmarken verwenden. In den Kontrollläufen gezielt Beiträge ausschalten. Die übrigen Bedingungen einschließlich der Materialverteilung bleiben gleich. Die beiden Gegenrechnungen oben prüfen Begriffe und Vorzeichen. Der folgende gemeinsame Versuch steht noch aus.

| Lauf | Beitrag der Subduktion | Zusätzliche Wärmeanomalie |
|---|---|---|
| Ruheprobe | aus | aus |
| A | an | aus |
| B | aus | an |
| C | an | an |

In allen vier Läufen dieselben Größen abfragen, insbesondere den Abstand zweier Marken, bleibende Verformung und den Verbleib des Materials. In der Ruheprobe ohne weitere Last oder gespeicherte Spannung darf kein Riss entstehen. Im kombinierten Lauf prüfen wir, ob sich die Verformung durch die Wärme verlagert, verstärkt oder abschwächt. Ein intakter Kontinent ist ein möglicher Ausgang.
