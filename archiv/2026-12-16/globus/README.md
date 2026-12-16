# vectorTectonic · Ein Ozean entsteht

[Projektüberblick](../README.md) · [Offene Ungenauigkeiten](../README.md#offene-ungenauigkeiten) · [Weiterer Plan](../README.md#weiterer-plan)

Ein interaktiver JavaScript-Prototyp mit Three.js. Auf einer Kugel entwickeln sich ein Ozeanbecken und die Gebirge an den Außenrändern. Über **Simulation** veränderst du die Bewegung der Platten während des Laufs. Die [Ausarbeitung zu den fünf Modellfragen](../docs/erster-aufbruch.md) erklärt die Quellen, die Gleichungen und die Grenzen des Versuchs.

## Globus öffnen

Öffne **vectorTectonic.html** aus diesem Ordner in einem aktuellen Browser. Die gebaute Datei funktioniert direkt per Doppelklick, auch offline. Nur die externen Links im Quellenfenster brauchen eine Internetverbindung.

## Eine Kollision auslösen

1. Öffne **Kollision**. Der Mikrokontinent M1 liegt auf der Außenplatte vor Noria. Wähle **Block am Graben**. Die Spitze trifft den Graben nach 30,3 Mio. Jahren, während hier noch 647 km älterer Meeresboden bis zu Norias Kontinentalrand verbleiben.
2. Springe zu **Erste Kollision**. Nach 78,9 Mio. Jahren berühren sich die Kontinentalränder weiter nördlich. Schiebe die Zeit auf **90 Mio. Jahre**. Der rote Kontakt und das neue Gebirge wachsen. Die gelben Abschnitte halten den Graben auf, an den blauen Zacken taucht weiter alter Boden ab. [Ansicht als SVG](Kollision.svg)
3. Wähle mit dem farbigen Balken oder per Klick auf die Karte einen anderen Querschnitt. Wechsle zwischen **Mit Block** und **Ohne Block**. Zeitpunkt und Antriebsänderungen bleiben erhalten. Bei **818 km Startabstand** kommt es mit dem üblichen Antrieb bis zum Ende dieses Laufs zu keiner Kontinentkollision.
4. Über **Simulation** lässt sich Noria jederzeit anhalten. Nach vollständigem Kontakt begrenzt das Modell das wirksame Tempo auf ein Viertel des eingestellten Antriebs. Die [Ausarbeitung zur Kollision](../docs/kollision.md) erklärt diese Annahme, die Flächenbilanz und die Quellen.

## M1 an Noria anwachsen lassen

1. Öffne **Akkretion** und wähle **Beispiel**. Der Startabstand beträgt 223 km. Die Materialregler zeigen den erreichten und den erforderlichen Weg. Im Verlauf führt dich **Vollkontakt** zum Zeitpunkt, an dem sich der letzte offene Abschnitt schließt.
2. Springe zu **Akkretion** im Verlauf. M1 ist nun Teil von Noria. Die violette Sutur markiert die frühere Kollision. Der neue Außenrand ruht. Klicke auf eine Linie oder in die Fläche von M1, um sie über den Plattenwechsel hinweg zu verfolgen.
3. Wähle **Grabensprung**. Hinter M1 beginnt die Subduktion. Erst beim Weiterspielen verschwindet dort Ozeanboden und ein neuer Gebirgsgürtel entsteht. Der bisherige Gürtel schrumpft. [Vektoransicht nach 100 Mio. Jahren](Akkretion.svg)
4. Wähle **WR-01 verfolgen** und spule zurück. Der Streifen bleibt bis zum Grabensprung vollständig an der Oberfläche. Seine Alterslinien bleiben auch nach der Teilung erhalten.
5. Kehre zur **Akkretion** zurück und schiebe **Graben aktivieren** ganz nach rechts. M1 wächst weiterhin an, aber bis zum Ende entsteht kein neuer Graben. Erhöhe zusätzlich **Basis lösen** auf den Höchstwert. Jetzt bleibt M1 auf der Außenplatte. Die [Ausarbeitung mit Quellen und Rechenweg](../docs/akkretion.md) erklärt alle drei Verläufe.

Startabstand und Material gelten ab Beginn des Laufs. Über **Simulation** veränderst du den Antrieb ab dem gewählten Zeitpunkt. Beim Wechsel zwischen **Kollision** und **Akkretion** bleiben deine Einstellungen erhalten. Beim ersten Öffnen der Akkretion setzt der Globus die beiden Materialschwellen des Beispiels ein. Ein Punkt am Reiter zeigt in den anderen Ansichten, dass M1 aktiv ist. Über **Kollision → Ohne Block** kehrst du zum ursprünglichen Versuch für die folgenden Beispiele zurück.

## Einen Streifen abtauchen lassen

1. Öffne **Subduktion**. Wähle **Noria · Nord** und **W3-01**. Die Ansicht zeigt die ganze Ausgangsfläche des Streifens. Klicke auf **Erster Kontakt** und dann auf **Erste Teilung**.
2. Schiebe den Zeitregler ohne Eingriffe auf 50 Mio. Jahre. Zwei türkise Reste liegen noch an der Oberfläche. Die Schraffur zeigt den bereits abgetauchten Teil an seinem früheren Ort. Mit dem Auge neben **Abgetaucht** lässt sie sich ausblenden. [Diese Ansicht als SVG](Subduktion.svg)
3. Spule auf 20 Mio. Jahre zurück. Stoppe Noria unter **Simulation** und wechsle über das Kreuz wieder zum Streifen. Bei stillstehendem Graben bleibt die Restfläche konstant. Starte Noria bei 30 Mio. Jahren wieder. Die erste Teilung verschiebt sich von 44,1 auf 54,1 Mio. Jahre.
4. Klicke auf ein Stück im Meer, um eine einzelne Probe zu verfolgen. Ihr Abtauchen kann der letzten Restfläche um viele Millionen Jahre vorausgehen. Im Modus **Kruste** erreichst du dieselbe Ansicht über **Streifen verfolgen**.

Die [Modellbeschreibung zur Subduktion](../docs/subduktion.md) erklärt, wie der Graben die Polygone schneidet, wie die Fragmente ihre Herkunft behalten und was die Zahlen im Export bedeuten.

## Gebirgsbildung und Plattenbewegung

1. Starte bei 0 Mio. Jahren mit dem geschlossenen Kontinent. Es gibt noch keine Gebirgsgürtel. Mit **Abspielen** oder dem Zeitregler lässt sich der Lauf verfolgen. Bei 1× vergehen vier Mio. Modelljahre pro Sekunde.
2. Öffne **Simulation**. Springe zu 50 Mio. Jahren und drücke bei Noria auf **Stopp**. Gehe weiter auf 80. Talas wandert weiter, während vor Noria die Subduktion ruht. Die Gebirgsfläche auf Noria nimmt ab.
3. Drücke bei Noria **Start** und beobachte den erneuten Aufbau. Die Regler verändern die Geschwindigkeit am Äquator der Drehachse. Das Wiedergabetempo unten rechts lässt die Modellrechnung unverändert.
4. Klicke auf eine farbige Markierung über der Zeitachse oder auf ein Ereignis im Protokoll, um zum genauen Zeitpunkt zu springen. Der Zeitregler arbeitet in Schritten von 0,1 Mio. Jahren und kann bei [gleicher Anzeige](../README.md#offene-ungenauigkeiten) knapp vor oder nach dem Ereignis liegen. Auch nach dem Zurückspulen bleiben spätere Eingaben erhalten. **Rückgängig** widerruft den letzten Eingriff. **Zurücksetzen** entfernt alle Eingriffe, **Zum Anfang** setzt nur die Uhr auf null.
5. Mit **Lauf** speicherst du eine eigene HTML-Datei. Sie enthält das Modell, die aktuelle Zeit und alle Eingriffe einschließlich späterer Änderungen. Öffne sie offline und probiere einen anderen Verlauf. Die Lage und die Materialwerte von M1 bleiben erhalten, ebenso der gewählte Querschnitt oder der beobachtete Krustenstreifen samt Schraffur. Die Kamera, die einzelne Probe und die Liste der rückgängig zu machenden Änderungen werden zurückgesetzt.

## Die Karte erkunden

1. Klicke im Protokoll auf **Gebirgsbildung beginnt**. Die Kamera folgt der ersten betroffenen Stelle und zeigt die lokale Breite. Ziehe am Globus, um die Verfolgung zu lösen. Für eine andere Stelle wähle eine ockerfarbene Gebirgsfläche. **Zum ersten Aufbau hier** springt zu dem Zeitpunkt, an dem der Gürtel diese Stelle erstmals erfasst hat. Spule zurück, um den vorherigen Kontinentalrand zu sehen.
2. Drehe die Kugel durch Ziehen. Zoome mit Mausrad, zwei Fingern oder **+** und **−**. Das Fadenkreuz zentriert das Becken.
3. Klicke in den farbigen Ozeanboden zwischen heller Kontinentkante und rot markiertem Rücken. **Zur Entstehung** bringt die ausgewählte Probe zum damaligen Rücken. Vor diesem Zeitpunkt ist sie ausgeblendet. Die feine Markierung über der Zeitleiste zeigt ihre Geburt.
4. Wechsle zwischen **Kruste** und **Platten**. Die Auswahl bleibt erhalten. Wähle eine rote Achse, einen gelben Versatz und eine gestrichelte Spur, um die unterschiedliche Bedeutung zu sehen. Bei enger Ansicht hilft Zoomen. Blende die Plattengrenzen aus, um Kruste direkt unter einem Symbol auszuwählen.
5. Wähle **Nordbucht**. Die beiden Beschriftungen führen zur Spreizung am Nordkap und zum Graben vor der Bucht. Blende **Ausgangslage** ein und ziehe am Zeitregler. Die gestrichelten Umrisse zeigen die früheren Positionen. Bei einer Probe auf der roten Linie zeigt **Weg seit Start** ihre Wanderung.
6. Wähle am Anfang einen Punkt im dunklen Meer dicht vor einem blauen Graben. **Zum Abtauchen** springt zum letzten sichtbaren Zeitpunkt, sofern der Graben die Probe im Szenario erreicht. Der hellere alte Boden zwischen Graben und Kontinent bewegt sich mit der oberen Platte.
7. Die Augensymbole schalten die Kartenebenen. Auf kleinen Bildschirmen öffnet das Stapelsymbol die Liste. Das Buch öffnet Erläuterungen und Quellen.
8. **SVG** speichert die aktuelle Ansicht einschließlich der eingeblendeten Ebenen. Die Plattengruppen enthalten editierbare Vektorpfade. Der Export zeigt den sichtbaren Ausschnitt. Die Kugel selbst bleibt im HTML drehbar.

Zwei Beispielansichten ohne Eingriffe nach 70 Mio. Jahren liegen als [Globus.svg](Globus.svg) und [Nordbucht.svg](Nordbucht.svg) bei. In der Nordbucht markiert der rote Punkt die Achse bei 66° Eulerbreite. Seit dem Aufbruch hat sie dort rund 190 km zurückgelegt.

Die Farben der jungen Streifen zeigen das mittlere Alter seit der Bildung. Auf der Außenplatte stehen die nummerierten blauen Streifen für eine angenommene frühere Spreizung. Die Bereiche A und B sowie der alte Boden auf den Kontinentalplatten haben kein bekanntes Alter. Die Außenplatte dient als ruhender Bezug. Rift, Kratone, Gräben und gemeinsame Drehachse sind Anfangsbedingungen. Die [Gebirgsgürtel](../docs/erster-aufbruch.md#wie-entstehen-gebirge-ohne-vorgezeichnete-flächen) folgen aus der örtlichen Annäherung am Graben, dem Abstand zum Kontinent und dem bisherigen Verlauf. Die Brauntöne markieren stärker verformte Teile. Die Modellregeln sind illustrativ. Höhen, Küsten, das teilweise Abtauchen von M1 und die Geometrie in der Tiefe bleiben offen.

**Tastatur.** Mit Tab den Globus fokussieren. Die Pfeiltasten drehen, + und − zoomen, Pos1 zentriert und Eingabe wählt die Mitte. Leertaste startet oder pausiert auf dem Globus. Esc schließt Auswahlen oder Dialoge.

## Aus dem Quellcode bauen

Die Einzeldatei ist ein lokales Build-Ergebnis. Falls sie fehlt, führe im Ordner `globus` mit einer aktuellen Node.js-Version und npm Folgendes aus.

```sh
npm ci
npm test
npm run build
open vectorTectonic.html
```

Der letzte Befehl öffnet unter macOS den Standardbrowser. [build.mjs](build.mjs) bündelt JavaScript, Three.js mit Lizenz und CSS in einer Datei. Die [HTML-Vorlage](src/index.html) enthält Platzhalter und wird erst beim Bauen ausführbar.

## Prüfen und ändern

- [Szenario](src/scenario.js) enthält Bruchabschnitte, Außenränder und Kratone. [Simulation](src/simulation.js) verarbeitet Antriebsänderungen und den bisherigen Zustand. [Subduktion](src/subduction.js) schneidet die Außenplatte und ordnet jedem Rest seine Entstehung und seinen Vorgänger zu. [Kollision](src/collision.js) bestimmt aus den Umrissen die Kontaktstellen und verformt den Rand von Noria. [Akkretion](src/accretion.js) berechnet die Schwellen für den Plattenwechsel und die Aktivierung des neuen Grabens. [Gebirgsbildung](src/orogeny.js) berechnet den Aufbau und die Abtragung in den lokalen Querschnitten. [Geometrie](src/geometry.js) und [Modell](src/model.js) liefern Rotationen, Materialbahnen, Flächen und Proben.
- [Projektion](src/projection.js) bildet die Kugel mit Three.js ab und behandelt den Horizont. [Oberfläche](src/surface.js) und [Beschriftung](src/illustration.js) zeichnen die Flächen und Symbole als SVG. [Globussteuerung](src/globe.js), [Eingriffe und Diagramm](src/controls.js), [Streifenverfolgung](src/tracker.js), [Kollisionsansicht](src/contact-panel.js), [Export](src/download.js) und [Bedienung](src/app.js) verknüpfen die Benutzeraktionen mit dem Modell.
- `npm test` prüft die [Ereignisgeschichte](test/simulation.test.js), das [Becken](test/model.test.js), die [Außenränder](test/margins.test.js), den [Verbrauch der Krustenpolygone](test/subduction.test.js), [Kollision und Verkürzung](test/collision.test.js), [Akkretion und Grabensprung](test/accretion.test.js) und die [Projektion](test/projection.test.js) ohne Browser. `npm run test:ui` baut neu und prüft die [Bedienung in Chromium](test/globus.browser.js) einschließlich [Streifenverfolgung](test/subduction.browser.js), [Kollision](test/collision.browser.js) und [Akkretion mit Eingriffen und Export](test/accretion.browser.js). Falls Chromium für Playwright fehlt, installiere den passenden Browser einmal mit `npx playwright install chromium --only-shell`. Der Test nutzt die lokale HTML-Datei ohne Webserver. Mit installiertem Playwright-WebKit prüft `BROWSER=webkit npm run test:ui` dieselben Abläufe in WebKit.
