# vectorTectonic · Archiv vom 16. Dezember 2026

[Zum aktuellen Projekt](../../README.md) · [Fragen und mögliche Features](../../vectorTectonic-Start.md)

Hier liegen die früheren Prototypen mit Quellcode, Tests, Abbildungen und Dokumentation. Der Stand enthält die lokalen Änderungen nach Commit `40559a5`. Der folgende Überblick und der damalige Plan dienen als Referenz.

Die lokal gebauten Dateien `globus/vectorTectonic.html` und `labor/tektonikLabor.html` lassen sich direkt im Browser öffnen. Nach einem frischen Checkout helfen die Bauanleitungen für [Globus](globus/README.md) und [Labor](labor/README.md).

Im [Tektonik-Labor](labor/README.md) untersuchen vier Versuche Drehung, lokale Relativbewegung, Verformung und Gebirgsbildung. In [04 Gebirge](labor/README.md#04-gebirge) kannst du im Querschnitt einzelne 300-km-Abschnitte anklicken. Vergleiche, wie sich die Kruste am Kontakt und weiter im Platteninneren staucht und verdickt. Der [Globus](globus/README.md#globus-öffnen) bleibt als Referenz auf Stand 3.3 erhalten.

[**Kartenobjekte und GPlates-Kürzel**](docs/features.md) · [Aufgaben zum Abhaken](docs/features.md#versuche-und-arbeitsaufgaben) · [Labor öffnen und ausprobieren](labor/README.md#labor-öffnen) · [Globus bedienen](globus/README.md#globus-öffnen) · [Offene Ungenauigkeiten](#offene-ungenauigkeiten) · [Weiterer Plan](#weiterer-plan) · [Projektidee](docs/projektentwurf.md) · [Quellen](docs/quellen.md)

## Zwei Beobachtungen an M1 nachstellen

1. **Die harte Kerbe.** Im Labor unter **03 Verformung** die Kopplung auf null setzen und wieder erhöhen. Die gestrichelte Linie zeigt den Rand unabhängiger Streifen. Die Punkte A und B zeigen, wie weit sich der Einfluss des Blocks ausbreitet. [Kontakt und Entlastung](labor/README.md#03-verformung)
2. **Der schmale Gebirgsrest.** Unter **04 Gebirge → Plattenbewegung** mit **Von vorn** starten. Der Kontakt wandert an A entlang. Ältere, helle Bereiche bleiben auf dem Material von A zurück. Unter **Rastertest** kannst du zusätzlich prüfen, ob schon das Verbinden weit auseinanderliegender Messpunkte einen falschen Keil erzeugt. [Messung und Gegenprobe](labor/README.md#rastertest)

Die Versuche isolieren mögliche Ursachen. Die [Kontaktregel von M1](docs/kollision.md) und die [Gebirgsberechnung im Globus](globus/src/orogeny.js) sind unverändert.

## Was im Globus funktioniert

Der Globus berechnet die Bewegung auf der Kugel und zeichnet die Kruste als Vektorflächen. Über 100 Mio. Jahre bewegen sich Noria und Talas relativ zu einer ruhenden Außenplatte. Sie trägt auf Wunsch den Mikrokontinent **M1**. **Der junge Ozean kann sich noch nicht wieder schließen.** Sein Boden erreicht im heutigen Plattennetz keinen Graben.

| Schritt | Wo du es siehst | Was im Lauf entsteht |
|---|---|---|
| 1 · [Aufbruch](docs/erster-aufbruch.md) | **Kruste** und **Platten** | Teilbecken verbinden sich. Neue Kruste wandert mit ihrer Platte. Proben zeigen ihre Herkunft. |
| 1 · [Nordbucht](globus/Nordbucht.svg) | **Nordbucht** und **Ausgangslage** | Am Nordkap öffnet sich ein Ozean. Vor der Bucht taucht Boden ab. In der Bucht wandert er mit Noria. |
| 1 · [Gebirge](docs/erster-aufbruch.md#wie-entstehen-gebirge-ohne-vorgezeichnete-flächen) | **Simulation → Noria → Stopp** | Die Gürtel wachsen aus lokaler Annäherung und schrumpfen bei Stillstand. Anfangs ist ihre Fläche null. |
| 2 · [Subduktion](docs/subduktion.md) | **Subduktion → Noria · Nord → W3-01** | Der Graben zerschneidet den Streifen. Im Grundlauf bleiben nach 50 Mio. Jahren [zwei Restflächen](globus/Subduktion.svg). |
| 3.1 · [Mikrokontinent](docs/kollision.md) | **Kollision → Startabstand** | M1 hält den Graben lokal auf. Neben dem Block taucht weiter Boden ab. |
| 3.2 · [Kollision](docs/kollision.md#wie-der-kontakt-entsteht) | **Mit Block / Ohne Block** | Erst später [berühren sich die Kontinentalränder](globus/Kollision.svg). Norias Rand verkürzt sich und ein neuer Gebirgsgürtel wächst. |
| 3.3 · [Akkretion](docs/akkretion.md) | **Akkretion → Beispiel** | M1 kann an Noria anwachsen. Die alte Grenze bleibt als Naht (Sutur) erhalten. Ein [neuer Graben](globus/Akkretion.svg) ist möglich. |

**Drei Ausgänge testen.** Wähle **Akkretion → Beispiel** und gehe ohne Eingriffe auf 100 Mio. Jahre. Hinter M1 ist ein Graben aktiv. Schiebe **Graben aktivieren** ganz nach rechts. M1 wächst an, der Graben bleibt aus. Schiebe auch **Basis lösen** ganz nach rechts. M1 bleibt auf der Außenplatte.

Startabstand und Material ändern den ganzen Lauf. **Simulation** verändert den Antrieb ab dem gewählten Zeitpunkt. **Lauf** speichert das Experiment als interaktive HTML-Datei, **SVG** die sichtbaren Vektorflächen.

## Offene Ungenauigkeiten

### Was beim Ablesen täuschen kann

| Beobachtung | Erklärung und Abhilfe |
|---|---|
| **88,9 Mio. Jahre, zwei Zustände** | Die [Anzeige](globus/src/contact-panel.js) rundet. Bei 88,9 liegt die Akkretion im Beispiel noch vor dir. **Klicke im Verlauf auf Akkretion**, um den genauen Zeitpunkt bei rund 88,945 Mio. Jahren zu treffen. |
| **Plötzlich mehr Gebirge auf Noria** | Beim Anwachsen zählt die [Kurve](globus/src/controls.js) im Beispiel rund 53.914 km² vorhandenes Gebirge von M1 zu Noria. Die [Gesamtfläche](docs/akkretion.md#was-sich-am-beispiel-überprüfen-lässt) bleibt gleich. Dieser Wechsel ist im Diagramm bisher nicht markiert. |
| **416 von 556 km Kontakt** | Bei 372 km Startabstand und 90 Mio. Jahren misst der [Balken](docs/kollision.md#wie-sich-die-bilanz-prüfen-lässt) die Nord-Süd-Ausdehnung der Abschnitte. Der gewundene Rand kann länger sein. |
| **Der Grabensprung fehlt** | Beim Wechsel aus **Kollision** bleibt der gewählte Startabstand erhalten. Bei den anfänglichen 372 km reicht die Zeit mit Standardantrieb nicht zur Akkretion. **Beispiel** stellt 223 km und die Materialwerte wieder her. Eingriffe bleiben erhalten. |

### Wo das Modell vereinfacht

- **Bewegung.** [Umrisse, Rift, anfängliche Gräben und Drehrichtungen](globus/src/scenario.js) sind vorgegeben. Die Platten teilen eine Drehachse. Auf beiden Seiten des Rückens entsteht gleich viel Kruste. Die Gräben können ihre Bewegung nicht umkehren.
- **Kollision.** [Vollkontakt](globus/src/simulation.js) bremst ganz Noria auf 25 % des Antriebs. Nach dem Anwachsen ruht Noria bis zum möglichen Grabensprung. Die [Schwellen](docs/akkretion.md#wann-der-neue-graben-aktiv-wird) sind frei gewählt. M1 kann nur als Ganzes anwachsen. Der neue Graben setzt dann am gesamten Außenrand von M1 gleichzeitig ein, sofern die zweite Schwelle erreicht wird.
- **Gebirge und Karte.** [Breite und Abtragung](globus/src/orogeny.js) folgen vereinfachten Regeln. Die Karte zeigt Krustenarten und Verformungsflächen. Höhen, Volumen, Meeresspiegel und [Küsten](docs/reference/landmasse-kruste-und-plattengebiet.md) fehlen.
- **Vorgeschichte.** Das Alter des [alten Bodens](docs/subduktion.md#welches-material-kommt-an) ist teils angenommen, teils unbekannt. Farben zeigen Altersintervalle, Proben das lokale Modellalter, soweit bekannt. Die Bahn unter der Oberfläche bleibt offen.

Die [Tests](globus/test) prüfen unter anderem Flächenbelegung, Materialgeschichte und Wiederholbarkeit. Wie realistisch die gewählten geologischen Schwellen sind, bleibt eine eigene Frage.

## Weiterer Plan

**Zuerst die [Einzelversuche](labor/README.md#vor-der-übernahme-in-den-globus).** In Versuch 04 reagieren beide Platten auf Kontaktdruck. Neu gestauchte Oberkruste kann sich entlang des Randes verteilen. Ein möglicher weiterer Versuch wäre der Vergleich dieser gekoppelten Reihen mit einem frei verformbaren Netz. Erst nach den Prüfungen auf der Kugel kombinieren wir die Mechanismen. Die folgenden Erweiterungen des Globus sind zurückgestellt.

Für den Referenzglobus bleibt der Vorschlag bestehen, genaue Ereigniszeiten sichtbar zu machen und den Plattenwechsel vorhandener Gebirgsfläche im Diagramm zu markieren.

**Aus Schritt 3 noch offen** sind die Entstehungsgeschichte von M1, das Abscheren einzelner Teile, die schrittweise Ausbreitung eines neuen Grabens und Kollisionen mit Inselbögen.

Die folgende Reihenfolge bündelt bisherige Vorschläge. Als erster Versuch für Schritt 4 bietet sich eine einzelne gekrümmte Grenze an.

| Schritt | Noch offen | Woran wir Fortschritt erkennen |
|---|---|---|
| **4 · Bewegliche Plattengrenzen** | Unabhängige Drehachsen, wechselnde Nachbarn und Rückwirkungen auf die Bewegung | Aus zwei Rotationen ergibt sich lokal, wo sich die Platten trennen, annähern oder seitlich gleiten. Beim Umbau der Grenze bleibt jede Fläche eindeutig zugeordnet. |
| **5 · Ozeane schließen** | Neue Subduktion auch abseits von M1 und das Ende alter Grenzen | Ein im selben Lauf gebildeter Streifen erreicht einen Graben und taucht mit nachvollziehbarer Herkunft ab. |
| **6 · Neue Rifte** | Brüche beginnen, verzweigen sich oder erlöschen. Platten können sich teilen. | Ein Riss bleibt stecken, ein anderer trennt den Kontinent und öffnet ein weiteres Becken. |
| **7 · Weltgeschichte** | Mehrere Aufbrüche und Kollisionen über längere Zeiträume | Alte Kratone, Suturen und Gebirgsspuren bleiben lesbar. Ob wieder ein Superkontinent entsteht, ergibt sich aus der Geschichte. |

**Weitere Ideen aus [Worldbuilding Pasta](docs/research/worldbuilding-pasta.md#beispiele-und-bildgruppen)** sind zurückweichende Gräben, Becken hinter Vulkanbögen und neue Platten an Tripelpunkten. Dafür gibt es noch keinen festgelegten Umsetzungsschritt.
