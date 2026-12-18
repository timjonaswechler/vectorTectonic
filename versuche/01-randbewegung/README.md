# Versuch 01 · Bewegung am Plattenrand

Öffne `Randbewegung.html` in diesem Ordner per Doppelklick. Die Datei enthält Three.js, Schrift und Bedienelemente und läuft offline in einem Browser mit WebGL 2.

## Was du ausprobieren kannst

1. **Lass die Vorgabe bei 20 mm/Jahr nach Osten.** Platte A und die Grenzlinie ruhen. Klicke den farbigen Rand an. B bewegt sich im Osten von A weg, im Westen auf A zu. Im Norden und Süden gleitet B am Rand entlang. Am Startpunkt Nordost kommen beide Bewegungen zusammen.
2. **Kehre die Richtung um.** Öffnung und Annäherung tauschen die Seiten. Mit der Drehachse **Durch A** gleitet B am gesamten Rand entlang. Der Regler gibt das Tempo im Winkelabstand von 90° zur gewählten Drehachse vor.
3. **Wähle den Kontinent.** Hebe den Meeresspiegel an. Die vorgegebene Küste verschiebt sich. Der gestrichelte Kontinentalrand und die Plattengrenze bleiben stehen. Beide Krustenarten im Inneren bewegen sich mit A.
4. **Setze den Versuch zurück und öffne die Flächenprobe.** Spiele eine Million Jahre ab. Der Umriss von B folgt jetzt seiner Platte. Am Äquator entstehen im Osten 20 km Lücke und im Westen 20 km Überdeckung. Die Dreiecksmarke gehört zu B. Schalte die 60-fache Vergrößerung aus, um die tatsächlichen Größenverhältnisse auf der Kugel zu sehen. Die beiden Streifen zeigen jeweils 100 km von West nach Ost.
5. **Vergleiche die Prüfwerte.** Das Fenster zeigt zur aktuellen Vorgabe die analytischen Sollwerte und die aus den Vektoren berechneten Werte. Die Gegenproben drehen die ganze Anordnung an den 180. Längengrad und zum Nordpol.

Ziehe die Kugel zum Drehen. Zoome mit Mausrad oder zwei Fingern. Bei Tastaturfokus auf der Kugel verschieben die Pfeiltasten den Messpunkt um jeweils 1°. Die Tasten neben dem Messpunkt springen in 45°-Schritten. Ein Doppelklick auf die Kugel setzt die Ansicht zurück.

## Was die Rechnung belegt

Die weißen Pfeile auf der Kugel zeigen die projizierte Relativbewegung. Die Detailzeichnung richtet den örtlichen Rand senkrecht aus. Türkis steht für Öffnung, Koralle für Annäherung und Gelb für seitliches Gleiten. Der weiße Pfeil in der Zeichnung fasst die beiden Anteile zusammen. Bei einer reinen Bewegung genügt ein einzelner farbiger Pfeil.

Die Kugel hat 6 371 km Radius. Platte A ist eine Kappe mit 60° Winkelradius. B belegt die Außenseite derselben Kreislinie. Die Bewegung folgt für jeden Ort aus der Drehachse und dem Tempo. Das Zeichennetz dient nur der Darstellung. Im [Versuchsplan](../../vectorTectonic-Start.md#kann-sich-dieselbe-grenze-gleichzeitig-öffnen-und-schließen) stehen die Ausgangslage und die erwarteten Ergebnisse.

Die Flächenprobe ist ein absichtlich unvollständiges Modell. Obwohl die Summe der beiden Flächen 100 % bleibt, kann eine Stelle unbesetzt oder doppelt belegt sein. Daraus lässt sich weder Ozeanbildung noch Subduktion ableiten. Die Wahl der Geschwindigkeit gilt jeweils für den gesamten gezeigten Zeitraum.

Die beiden Streifen zeigen die Breite am Äquator. Die Rechenprobe prüft zusätzlich an 360 Stellen pro Umriss je einen Meter innen und außen, wie viele Platten den Ort belegen. Sie vergleicht den Anfang und den Zustand nach einer Million Jahren mit den Sollwerten aus dem sphärischen Kosinussatz. Das sind Stichproben an den beiden Kreisen. Eine lückenlose Prüfung beliebiger Plattenformen bleibt offen.

## HTML-Datei erzeugen und prüfen

Git ignoriert die lokal erzeugte HTML-Datei. Nach einem frischen Checkout kannst du sie mit Node.js und npm erstellen. Starte im Projektstamm.

```sh
cd versuche/01-randbewegung
npm ci
npm test
npm run build
open Randbewegung.html
```

Der optionale Bedienungstest lädt die gebaute Datei in Chromium ohne Netzwerkzugriff. Falls Chromium für Playwright noch fehlt, ist einmalig `npx playwright install chromium` nötig. Mit `npm run test:ui` wird die Datei neu gebaut und geprüft.

Die [Bewegungsrechnung](src/motion.js), die [Sollwerte](src/checks.js) und die [Three.js-Flächen](src/surface.js) sind getrennt. Die [Rechentests](test/motion.test.js) laufen ohne Browser.
