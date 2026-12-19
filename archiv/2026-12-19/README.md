# vectorTectonic · Archiv vom 19. Dezember 2026

Hier liegen die drei Machbarkeitstests mit ihrem gemeinsamen Code, den Tests und dem [zugehörigen Versuchsplan](vectorTectonic-Start.md). Der Stand enthält die lokalen Änderungen nach Commit `433f4bf`.

Die folgenden Anleitungen beziehen sich auf `archiv/2026-12-19/` als Projektstamm. Auf dem Mac lassen sich die lokal erzeugten Dateien `Randbewegung.html`, `Erstkontakt.html` und `Verformung.html` in den jeweiligen Versuchsordnern direkt öffnen. Git ignoriert diese Dateien und die installierten Abhängigkeiten. Nach einem frischen Checkout helfen die Bauanleitungen in den Versuchsordnern.

**[Versuch 01 starten · Bewegung am Plattenrand](versuche/01-randbewegung/README.md)**

Auf der Kugel kannst du messen, wo sich zwei Platten voneinander entfernen, einander annähern oder seitlich aneinander vorbeigleiten. Die Flächenprobe zeigt, welche Lücken und Überdeckungen entstehen, wenn wir die Umrisse starr weiterdrehen.

**[Versuch 02 starten · Erste Berührung](versuche/02-erstkontakt/README.md)**

Zwei Krustenstücke liegen am Anfang und Ende eines Zeitschritts je 10 km auseinander. Wann berühren sie sich dazwischen? Verändere das Tempo und den Abstand der Bahnen. Vergleiche einen Streifkontakt, zwei gleichzeitige Kontakte und einen unregelmäßigen Rand.

**[Versuch 03 starten · Örtliche Verformung beider Seiten](versuche/03-verformung/README.md)**

Wie weit reicht die Stauchung hinter einem Vorsprung? Vergleiche die Messstrecken an der Spitze und an den offenen Flanken. Versetze den Vorsprung oder ändere die Steifigkeit einer Seite. Beim Entlasten federn beide Proben zurück.

**[Einstieg · Was wir zuerst prüfen und welche Regeln noch fehlen](vectorTectonic-Start.md#mindestumfang-und-offene-regeln)**

- [Abhängigkeiten der 38 Features](vectorTectonic-Start.md#abhängigkeiten-der-38-features)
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

- **Worldbuilding Pasta** liefert [tektonische Szenarien](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html) und [eine Anleitung zur Arbeit mit GPlates](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html). Unsere eigenen Regeln und Gegenproben stehen bei den einzelnen Fragen, etwa zum [Aufbruch eines Kontinents](vectorTectonic-Start.md#wo-ein-kontinent-aufbricht).
- **GPlates** definiert die geologischen Objekte im [Informationsmodell](https://www.gplates.org/docs/gpgim/). Unser [GPlates-Register](vectorTectonic-Start.md#gplates-register) ordnet die Begriffe und Kürzel den Projektfragen zu.
- **Gelände als Vektoren** · [Vector-based Terrain Modelling](https://perso.liris.cnrs.fr/apeytavi/website/publication/hal-05104719/) ist bei [Relief und Küste](vectorTectonic-Start.md#h3) eingeordnet.
- **Fachstudien und Rechenverfahren** sind direkt bei den Aussagen verlinkt, die sie stützen, etwa beim [Teilkontakt am Graben](vectorTectonic-Start.md#teilkontakt-am-graben) und in der [elastischen Rechnung von Versuch 03](versuche/03-verformung/README.md#wie-die-probe-funktioniert).
