# Versuch 02 · Erste Berührung

Kann die Rechnung einen Kontakt finden, wenn die Krustenstücke zu Beginn und am Ende eines Zeitschritts getrennt sind? Im [Grundversuch](../../vectorTectonic-Start.md#wann-könnte-die-rechnung-eine-kollision-übersehen) beträgt die Lücke an beiden Enden des Schritts 10 km. Dazwischen treffen sich die Ränder.

Öffne `Erstkontakt.html` in diesem Ordner per Doppelklick. Die Datei läuft offline. Für die drehbare Kugel braucht der Browser WebGL 2. Die Nahansicht, die Rechnung und das Diagramm funktionieren auch ohne WebGL.

## Die erste Berührung finden

1. **Frontal** beginnt mit zwei kreisförmigen Krustenstücken. Die Mittelpunkte liegen 20 km auseinander. Ziehe zweimal 5 km Radius ab. Die verbleibenden 10 km schließen sich mit 40 km je Million Jahre. Der erste Kontakt muss nach einem Viertel der Million Jahre genau in der Mitte liegen.
2. **Abspielen** bewegt die Ränder bis zur ersten Berührung. Die farbigen Ringe markieren die beiden Materialpunkte, die dort zusammentreffen. Unter **Materialpunkte verfolgen** stehen die Startorte und die zurückgelegten Wege. Im Grundversuch sind es 5 km je Seite.
3. **Zum Kontakt** springt direkt zum Ereignis. Ein Klick ins Diagramm oder Ziehen auf der Kurve wählt den Zeitpunkt. Mit den Pfeiltasten lässt er sich danach verändern. Die volle Linie zeigt den kleinsten Randabstand. Die gestrichelte Linie verlängert die Bewegung gedanklich bis zum Ende. Die Schraffur zeigt, wann sich die Flächen dabei überdecken würden.
4. **Halbes Tempo** verdoppelt die Zeit bis zur Berührung. Eine Sekunde Wiedergabe entspricht immer 100 000 Jahren. Ändere einen einzelnen Regler und beobachte, wie der Treffpunkt wandert. Jede Änderung der Bewegung oder der Form beginnt einen neuen Lauf.
5. **Kugel** zeigt, wo der kleine Ausschnitt liegt. Wähle **180° Länge** oder **Nordpol**. Dabei drehen sich die Anordnung und die Bewegungsachse zusammen. Die Koordinaten ändern sich, der Ablauf bleibt gleich. Ziehen dreht die Kugel oder verschiebt das Detail. Das Mausrad oder zwei Finger zoomen. Doppelklick zentriert die Ansicht.

## Was die Gegenproben zeigen

Die ersten fünf Aufbauten prüfen jeweils eine Million Jahre. **Groß** umfasst drei Millionen Jahre. Geschwindigkeiten beziehen sich auf den Äquator der gemeinsamen Drehachse. Der Abstand der Bahnen wird quer zur Bewegung gemessen.

| Fall | Eingabe | Beobachtung |
|---|---|---|
| Frontal | Je 20 mm/Jahr aufeinander zu | Kontakt nach 250 000 Jahren. Beide Stücke träfen sich zwischen den zwei getrennten Endlagen. |
| Halbes Tempo | Je 10 mm/Jahr aufeinander zu | Kontakt nach 500 000 Jahren am selben Ort. |
| Streifen | 10 km zwischen den Bahnen, gleich der Summe der Radien | Ein Berührungspunkt nach 500 000 Jahren. Quer zum Rand 0 mm/Jahr, entlang des Rands 40 mm/Jahr. |
| Vorbei | 12 km zwischen den Bahnen | **Engste Stelle** springt zu 500 000 Jahren. Die helle Messlinie zeigt die verbleibenden 2 km. Die Wiedergabe kann weiterlaufen. |
| Doppelt | B ruht zwischen A und C. Beide Lücken betragen 10 km. | A und C erreichen B nach 500 000 Jahren gleichzeitig an zwei Orten, je 5 km von der Mitte. Auch beim Umordnen der Stücke bleiben beide Kontakte erhalten. |
| Vorsprung | Unregelmäßiger Rand von A mit 192 versetzten Stützpunkten | Der erste Kontakt liegt 75 Jahre später und rund 4,5 m neben der Lösung für die glatte Kontur. |
| Groß | Radien je 100 km, Mittelpunkte 275 km auseinander, 20 und 10 mm/Jahr | Der Kontakt liegt nach 2,5 Mio. Jahren im dritten Schritt, 150 km vom linken Startzentrum entfernt. Das sind 12,5 km rechts der Mitte. |

**Prüfwerte** vergleicht den gewählten Lauf mit Zeitschritten von 1 000 000, 100 000 und 10 000 Jahren. Die Tabelle darunter prüft die festen Beispiele in drei Lagen. Die [zulässigen Abweichungen](../../vectorTectonic-Start.md#wann-könnte-die-rechnung-eine-kollision-übersehen) betragen 1 000 Jahre beim Zeitpunkt und 50 m beim Ort. Diese Grenzen dienen der Auswertung. Ein Abstand von einem Millimeter bleibt in der Kontaktrechnung eine Lücke.

### Was ein grober Rand verdecken kann

Wähle **Vorsprung** und **24** Randpunkte. Deaktiviere das Versetzen. Ein Stützpunkt sitzt jetzt genau auf der Spitze. Die Berührung stimmt mit der glatten Kontur überein. Versetze die Randpunkte wieder um einen halben Abschnitt. Die Spitze liegt nun zwischen zwei Punkten. Die Abweichung wächst auf rund 4 329 Jahre und 239 m. Bei 96 versetzten Punkten sinkt sie auf 298 Jahre und 18 m. Damit unterschreitet die Probe beide Grenzen.

Die glatte Vergleichsform hat einen einzigen östlichsten Punkt in 5 km Abstand vom Zentrum. Alle übrigen Punkte liegen näher am Zentrum. Darum kennen wir den ersten Kontakt der glatten Form aus dem frontalen Kreisversuch. Die feiner gezeichnete Ansicht allein ändert den berechneten Rand nicht.

## Wie die Rechnung arbeitet

Die [gemeinsame Kugelrechnung](../gemeinsam/sphere.mjs) dreht Materialpunkte auf einer Kugel mit 6 371 km Radius. Die [Kontaktsuche](../gemeinsam/contact.mjs) betrachtet ein Paar im mitbewegten Bezugssystem eines Stücks. Bei der gemeinsamen Drehachse läuft das andere Zentrum dann auf einem Kreis. Für zwei Kreise ist die Berührung erreicht, sobald der kürzeste Abstand der Zentren auf der Kugel der Summe der Radien entspricht. Die Rechnung löst diese Gleichung innerhalb des Zeitschritts. Sie findet auch die einzelne Berührung beim Streifen, bei der der Abstand nur kurz null wird.

Für den [Vorsprung](src/geometry.js) verbindet die Rechnung die Randpunkte durch kurze Großkreisbögen. Sie prüft sowohl die Endpunkte als auch mögliche Berührungen im Inneren jedes Bogens. Alle Paare gehen mit demselben Anfangszustand in die Rechnung ein. Zum frühesten Zeitpunkt werden die beteiligten Stücke, ihre Materialpunkte, der Ort und die Bewegung quer und längs zum Rand erfasst. Die [unabhängigen Vergleichswerte](src/checks.js) werden erst für die Prüfung verwendet.

**Grenze des Versuchs** · Die Stücke sind starre Krustenflächen mit vorgegebenen Drehgeschwindigkeiten um dieselbe Achse. Pro Paar muss wenigstens ein Rand ein Kreis sein. Die Geometrieprobe endet bei der ersten Berührung. [Versuch 03](../03-verformung/README.md) verwendet dieselbe Kontaktsuche und untersucht an zwei kleinen Proben die anschließende elastische Verformung. Die offenen Fragen stehen unter [E1 und E2](../../vectorTectonic-Start.md#e1).

## Datei bauen und prüfen

Die HTML-Datei wird lokal erzeugt und von Git ignoriert. Nach einem frischen Checkout brauchst du Node.js und npm. Starte im Projektstamm.

```sh
cd versuche/02-erstkontakt
npm ci
npm test
npm run build
open Erstkontakt.html
```

Der [Bedienungstest](test/browser.mjs) öffnet die Datei in Chromium ohne Netzwerkzugriff. Falls der Browser für Playwright fehlt, installiere ihn einmal mit `npx playwright install chromium`. Starte den Test im Versuchsordner mit `npm run test:ui`. Die [Rechentests](test/contact.test.js) laufen ohne Browser.
