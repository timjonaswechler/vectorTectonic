# Tektonik-Labor

Vier unabhängige Versuche auf einer Kugel mit 6.371 km Radius. Three.js berechnet räumliche Vektoren und Drehungen. Die Karte projiziert die Flächen als SVG. Die [Weltsimulation mit Noria und M1](../globus/README.md) bleibt zum Vergleich erhalten.

## Labor öffnen

1. Öffne **tektonikLabor.html** in diesem Ordner per Doppelklick im Browser. Nach einem frischen Checkout musst du die Datei [einmal bauen](#bauen-und-testen).
2. **03 Verformung** ist der Einstieg. Ziehe die grüne Platte seitlich und den gestreiften Block nach oben oder unten. Die Regler ändern dieselben Größen.
3. Ziehe den Hintergrund zum Drehen. **Kugel** zeigt die ganze Kugel. Mit dem Fadenkreuz kommst du zur Ausgangsansicht zurück. Bei fokussierter Karte funktionieren auch die Pfeiltasten, `+`, `−` und `Pos1`.
4. Über die Reiter wechselst du zwischen Versuchen. Deine Eingaben bleiben bis zum Neuladen erhalten. **Zurücksetzen** stellt den gewählten Beispielzustand wieder her. **SVG** speichert die aktuelle Vektoransicht mit Messwerten und Eingaben in der Bildbeschreibung.

Unter **Anleitung & Quellen** findest du die Gegenprobe und die Grenzen des jeweiligen Modells. Nur die externen Links benötigen Internet.

## 01 Drehung

**Probe.** Ändere das Drehtempo, setze es auf null und kehre es um. Verschiebe den Eulerpol. Die projizierte Form darf sich ändern. Die Kugelfläche und die sechs Abstände zwischen den vier Ecken müssen gleich bleiben.

[Worldbuilding Pasta verfolgt Materialpunkte auf Platten](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#makingflowlines). Der [GPlates-Leitfaden zu Geschwindigkeiten](https://gplates.github.io/GPlates/pygplates/dev/primer/pygplates_primer_velocities.html) erklärt den Zusammenhang mit der Drehachse. Im [Versuch](src/rigid.js) wird jeder Punkt um dieselbe Achse und denselben Winkel gedreht. 1 mm/Jahr entspricht 1 km je Mio. Jahre. Das eingestellte Tempo gilt am Äquator der Drehachse.

## 02 Plattengrenze

**Probe.** Wähle nacheinander **Öffnen**, **Gleiten** und **Stauchen**. Bei **Gemischt** ziehst du den Ring von Süd nach Nord. Im Beispiel schließt sich der südliche Teil, am Äquator gleiten die Platten aneinander vorbei und im Norden öffnet sich die Grenze.

[Worldbuilding Pasta](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#patternsofplatemotion) und der [USGS](https://pubs.usgs.gov/gip/dynamic/understanding.html) unterscheiden die Bewegungstypen. Die [Rechnung](src/motion.js) legt für jede Platte eine Rotation über Richtung und Tempo bei 0° Breite und Länge fest. An jedem Ort wird die Geschwindigkeit von A von der von B abgezogen. Die Komponente von A nach B zählt positiv für Öffnung, die Komponente entlang der Grenze positiv nach Norden. Die Pfeile am Ring zeigen die Zerlegung. Diese Momentaufnahme entscheidet noch nicht über die Bildung oder den Verbrauch von Kruste.

## 03 Verformung

**Probe.** Stelle den Beispielzustand wieder her. Der Block hält A auf. B liegt 300 km nördlich der oberen Blockecke.

1. Bei 1.080 km Vorschub und 540 km Kopplungslänge misst A 23,3 % Stauchung und B 13,5 %. Setze die Kopplung auf null. A bleibt gleich, B fällt auf 0 % und die harte Kerbe erscheint.
2. Stelle wieder 540 km ein und klicke **Entlasten**. Das elastische Material kehrt in seine Ausgangsform zurück.
3. Wähle **Fließgrenze 8 %**. Derselbe Lastverlauf hinterlässt eine Verkürzung. Erhöhe den Vorschub auf 510 km. Im Beispiel berühren nur noch die beiden Enden den Block.
4. Entlaste wieder vollständig und verschiebe den Block nach Norden. Die alte Spur bleibt an ihrer Materialposition. Mit **Vorschieben** und **Entlasten** entsteht eine zweite Spur. **Neu beginnen** löscht die Lastgeschichte.

[Worldbuilding Pasta, Bilder 051 und 052](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#complexcollisions), zeigt räumlich versetzte Kollisionen. [GPlates](https://gplates.github.io/GPlates/pygplates/dev/primer/pygplates_primer_deformation.html) beschreibt verformbare Netze neben starren Blöcken. [Burg, ETH Zürich](https://www.files.ethz.ch/structuralgeology/jpb/files/English/2proflitho.pdf#page=20), unterscheidet elastische Erholung und bleibende Verformung. Die folgenden Werte und das Federmodell sind eigene Annahmen.

Der [Löser](src/contact.js) betrachtet einen 3.600 km breiten Streifen. Vorschub `D` und Verkürzung `z` sind Bogenlängen am Äquator. Die Reihen liegen im Abstand von 30 km auf einem Meridian. Der westliche Rand rückt um `D` vor, der östliche um `D − z`. Der Block begrenzt den Vorschub der betroffenen Reihen auf 240 km. Er darf drücken und sich lösen. Außerhalb des Kontakts gilt im Gleichgewicht

`z − ℓ² d²z/dy² = p`.

Die Kopplungslänge `ℓ` bestimmt die Reichweite der Nachbarschaftswirkung. Am freien Ende ist die Ableitung null. Bei `ℓ = 0` behalten die Streifen an den Blockecken getrennte Randpunkte. Die elastische Probe hat `p = 0`. Bei bleibender Verkürzung gilt je Reihe `p = max(0, z_max − 0,08 × 3.600 km) / 1,5`, mit der höchsten bisher erreichten Verkürzung `z_max` dieser Reihe.

Für jede besuchte Blocklage merkt sich der Versuch den höchsten Vorschub während dieses Aufenthalts. Beim Verschieben unter Last durchläuft der Block auch bei schnellem Ziehen alle Zwischenpositionen im 30-km-Raster. Ein Wechsel des Materials oder der Kopplung rechnet die gespeicherte Belastungsfolge unter den neuen Bedingungen erneut durch.

Alle Materialpunkte bleiben in ihrer Reihe. Deren Dicke steigt um den Faktor `1 / (1 − z / 3.600 km)`, damit bei sinkender Oberfläche das Volumen erhalten bleibt. Das Modell löst nur eine Bewegungsrichtung. Seitliches Ausweichen, Brüche, Gesteinsfluss, Schwerkraft und tatsächliche Gebirgshöhen bleiben offen.

## 04 Gebirge

**Plattenbewegung** startet bei 80 Mio. Jahren. Wähle **Schnitt Mitte → Querschnitt**. Links siehst du die grüne Platte A, rechts die blaue Platte B. Jeder Streifen zwischen den senkrechten Linien war anfangs 300 km breit. Die waagerechten Linien zeigen die Verbiegung. Orange markiert zusätzliches Krustenmaterial aus bleibender Stauchung. Die Dicke ist überhöht.

**Wo verkürzt sich die Platte?** Klicke einen Streifen an oder wähle ihn mit den Pfeilen über dem Schnitt. Bei fokussierter Grafik funktionieren auch `←` und `→`. Die Anzeige nennt die ursprüngliche Breite, die jetzige Breite und die prozentuale Änderung. Spule auf 20 Mio. Jahre zurück. Beim ersten Kontakt sind alle Streifen noch 300 km breit. Springe dann auf 80 Mio. Jahre.

- Bei **A** misst der Streifen am Kontakt rund **169 km**, bei **B** rund **182 km**. Die beiden äußersten Streifen im Hinterland messen weiterhin **300 km**. Sie haben ihre Lage geändert und ihre Breite behalten.
- Klicke auf die Zwischenräume weiter innen. Die Stauchung verändert sich über mehrere Zellen. Bei großer Belastung kann die betroffene Zone eine kleine oder weiche Platte weit durchziehen.
- Die Messung bezieht sich auf den gewählten Schnitt und dieselben Ausgangsabstände quer zum Rand. Beim seitlichen Gleiten wandert der Schnitt mit B über wechselnde Reihen von A. Die weißen Spuren auf der Karte verfolgen dagegen zwei einzelne Materialpunkte. Auch der SVG-Export enthält den markierten Abschnitt und die Messung.

Im Beispiel haben sich die Platten um 960 km angenähert. Die ersten 240 km schließen den Abstand. Der Balken unter der Ansicht verteilt die übrigen **720 km** am gewählten Schnitt. Alle Angaben sind gerundete Modellwerte.

| Gleicher Antrieb und Zeitpunkt | Stauchung A | Stauchung B | Unterschiebung |
|---|---:|---:|---:|
| A mittel, B fest | 473 km | 247 km | 0 km |
| A mittel, B starr | 720 km | 0 km | 0 km |
| A mittel, B fest, B kann unter A | 424 km | 230 km | 66 km |

**Elastisch** heißt, dass dieser Anteil unter Entlastung zurückgehen kann. **Bleibend** ist der Anteil der Stauchung, der im Material erhalten bleibt. Abtrag kann die zusätzliche Dicke verringern, auch wenn die Verkürzung bestehen bleibt. Bei **Gleitfläche** legst du fest, welche Seite unter die andere gleiten darf. Erst bei ausreichender Belastung entsteht eine Zunge unter der Nachbarplatte. Ihr Wert in Kilometern ist der dafür aufgewendete Vorschub. Die gezeichnete Zunge kann je nach Dicke länger sein.

### Auf der Karte verfolgen

Mit **Zur Karte → Von vorn** läuft die Bewegung ab dem unverformten Zustand. Die gestrichelten Umrisse markieren die Startlage. Die weißen Spuren folgen zwei Materialpunkten. Die feine Linie mit den kleinen Endpunkten markiert die Lage des Schnitts. **Schnitt Nord**, **Mitte** und **Süd** folgen B. Beim Gleiten gerät auf A immer wieder anderes Material in diesen Schnitt.

- **Gelbe Pfeile** zeigen die Annäherung. Unter Druck rücken Gitterlinien in den betroffenen Abschnitten beider Platten zusammen. Außerhalb dieser Zone kann das Gitter seine Abstände behalten.
- **Türkise Pfeile** zeigen das vorgegebene Gleiten. Bei positivem Wert wandert B relativ zu A nach Norden. **Seitlicher Transport** wirkt zusätzlich innerhalb jeder Platte. Er verteilt einen Teil der neu gestauchten Oberkruste entlang des Randes.
- **Orange** markiert verdickte Bereiche mit neuer bleibender Stauchung im letzten Schritt. **Sandfarben** sind verdickte Bereiche ohne solche Stauchung. Dunklere Töne zeigen stärkere Verdickung.

### Gegenproben

Beginne jede Probe mit **Zurücksetzen**. Ändere jeweils nur eine Einstellung.

1. **Rand und Mitte.** Im schrägen Beispiel schließen sich die 240 km bei 12 mm/Jahr nach 20 Mio. Jahren. B wird an seinen Ecken erstmals nach 50 Mio. Jahren dauerhaft kürzer, in seiner Mitte nach 65 Mio. Jahren. Die erste eingefärbte Fläche auf B erscheint nach 58 Mio. Jahren, auf A nach 69 Mio. Jahren. Der Schnitt zeigt auch Verdickungen unterhalb der Farbschwelle. Alle Zeitpunkte ergeben sich aus dem Lauf.
2. **Festigkeit.** Wechsle bei 80 Mio. Jahren für B zwischen **Fest**, **Starr** und **Weich**. Vergleiche bei gleichbleibender Annäherung die bleibenden Anteile beider Platten. Wähle anschließend **B kann unter A** und vergleiche die Mitte mit dem Nordrand.
3. **Nur gleiten.** Wähle unter **Vergleich** die Option **Ab Kontakt nur gleiten**. Die Ränder berühren sich, die Gebirgsfläche bleibt null. Stellst du im schrägen Beispiel erst nach 80 Mio. Jahren die Annäherung auf null, steckt B bereits in einer Einbuchtung. Beim Gleiten kann seine Ecke weitere Reihen stauchen.
4. **Frontal.** Bei **Frontal** bleibt der Versatz null. Im schrägen Vergleichslauf wandert der Kontakt und hinterlässt eine ältere Spur auf A.
5. **Anhalten.** Klicke bei 80 Mio. Jahren **Platten anhalten**. Beide Geschwindigkeiten fallen auf null. Lasse die Uhr bis 100 Mio. Jahre laufen. Der voreingestellte Abtrag verkleinert den Gürtel. Mit 0 % Abtrag bleibt er erhalten. Mit **Weiterbewegen** kann derselbe Bereich wieder wachsen.

**Pause** neben der Zeit friert auch den Abtrag ein. **Von vorn** spielt alle Eingriffe erneut ab. Änderungen an Material, Gleitfläche und Transport berechnen den gesamten Lauf neu und halten am gewählten Zeitpunkt. Änderungen an Geschwindigkeiten oder Abtrag gelten ab diesem Zeitpunkt und ersetzen spätere Eingriffe. **Vergleich** bewahrt einen **Eigenen Lauf** neben den drei Beispielen. Ein Eingriff in einem anderen Beispiel ersetzt den eigenen Lauf. **Zurücksetzen** verwirft ihn.

### Quellen und Modellgrenzen

[Worldbuilding Pasta über versetzte Kollisionen](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#complexcollisions) beschreibt zeitlich unterschiedliche Kontakte entlang einer Grenze. [Adding Orogenies](https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html#addingorogenies) unterscheidet aktive und ehemalige Abschnitte. Der USGS beschreibt am Himalaya die [Verformung beider Platten](https://pubs.usgs.gov/gip/dynamic/understanding.html) und die [Unterschiebung Indiens unter Eurasien](https://pubs.usgs.gov/of/2010/1083/j/).

[Zheng und Kollegen, 2017, Abschnitt 3.2](https://eprints.whiterose.ac.uk/id/eprint/121821/9/Zheng_et_al-2017-Journal_of_Geophysical_Research__Solid_Earth.pdf#page=12) zeigen anhand von 25 Jahren GPS-Daten für Indien und Eurasien fast unverformte Blöcke neben schmalen und breiten Verformungszonen. [Penn State zur Isostasie](https://courses.ems.psu.edu/geosc10/node/2032) veranschaulicht, weshalb ein großer Teil der zusätzlichen Krustendicke unter der Oberfläche liegt.

[Modelle für Tibet](https://www.frontiersin.org/journals/earth-science/articles/10.3389/feart.2023.1153744/full) untersuchen, wie unterschiedliche Festigkeiten die Verformung räumlich verteilen. [Erdős und Kollegen](https://doi.org/10.1029/2024JB029509) untersuchen die Rolle tiefer Schwächezonen bei der Akkretion von Mikrokontinenten. [Garzione und Kollegen](https://pubs.usgs.gov/publication/70198471) zeigen regional unterschiedliche Verläufe von Krustenverkürzung und Hebung in den zentralen Anden.

**Eigene Annahmen** sind die folgenden Materialwerte, die Schwellen, das Federmodell und die Form der Profile. Der Versuch liefert keine realen Gipfelhöhen. Die Richtung der Gleitfläche bleibt vorgegeben. Einzelne Überschiebungen, die Tiefenstruktur und ein frei bewegliches, zweidimensionales Krustennetz bleiben offen.

### Wie beide Seiten zusammenwirken

Die [Bewegung](src/mountain.js) ist in mm/Jahr vorgegeben. Das entspricht km je Mio. Jahre. Die Annäherung gilt am Äquator, das Gleiten entlang des Kontaktmeridians. Beide Platten werden auf der Kugel gedreht. A misst 3.600 × 6.000 km, B misst 1.800 × 1.080 km. Die Materialreihen liegen 5 km auseinander. Pro Rechenschritt verschiebt sich der Kontakt höchstens um eine Reihe.

Der [Kontaktlöser](src/collision.js) koppelt die Reihen jeder Platte an ihre Nachbarn. Wo sich die Ränder berühren, tragen beide denselben Kontaktdruck. Eine Reihe kann sich lösen, wenn für den Kontakt Zug nötig wäre. Bei geschlossenem Kontakt gilt für den Rückversatz `z` gegenüber der unverformten Bewegung `zA + zB = Annäherung − 240 km`. Jede Seite teilt ihren Anteil in elastische Stauchung `e`, bleibende Stauchung `p` und Unterschiebung `u` auf. Es gilt `z = e + p + u`.

| Material | Relativer Modul | Fließgrenze als Anteil der Breite | Verfestigung H | Kopplung bei 3.600 km Breite |
|---|---:|---:|---:|---:|
| Weich | 0,6 | 5,5 % | 0,45 | 260 km |
| Mittel | 1 | 8 % | 0,5 | 360 km |
| Fest | 1,3 | 9,5 % | 0,65 | 390 km |
| Starr, nur für B | Keine Verformung | – | – | – |

Die Federsteifigkeit ist proportional zum Modul und umgekehrt proportional zur Ausgangsbreite `W`. Die Kopplungslänge skaliert mit `W`. Aus der Fließgrenze in Kilometern `Y` ergibt sich `p = max(p_alt, (e − Y) / H)`. Nur die zugelassene untere Seite kann im Kontakt zusätzlich Material unterschieben. Dort gilt `u = max(u_alt, (e − 0,095 × W) / 0,35)`. Bereits unterschobenes Material bleibt seiner Reihe zugeordnet. Die Überlagerung wird in der Bilanz einmal gezählt.

### Wie weit die Stauchung ins Innere reicht

Der Löser bestimmt zunächst, wie viel jede Seite insgesamt aufnimmt. Die [örtliche Verteilung](src/localization.js) berechnet daraus für jede Reihe eine Reichweite. Im Versuch nimmt die übertragene Last zum Inneren hin linear ab. Für das Grundprofil ist die Verkürzung pro verbliebenem Kilometer proportional zum Quadrat dieser Last. Die Reichweite wächst mit der Belastung. Sie ist auf die verbliebene Breite der Reihe begrenzt.

- Der Längenparameter `λ` ist der relative Modul aus der Tabelle mal 1.000 km. Die Reichweite in der verkürzten Reihe beträgt `min(W − z, ∛(3 λ² z))`. Bei gleichem Rückversatz reicht der Einfluss in festerem Material weiter.
- Der elastische Anteil fällt zum Hinterland hin glatt auf null. Die Korrektur an der Naht verbindet beide Seiten und lässt die Materialmenge je Reihe unverändert. Die Unterschiebung beansprucht einen eigenen Teil des Vorschubs.
- Die Position jeder Gitterlinie folgt aus der Krustenmenge zwischen Linie und Kontakt vor Abtrag und seitlichem Transport. Die Rechnung sucht den Ort, an dem das integrierte Profil die ursprüngliche Breite ergibt. Abtrag allein verschiebt keine Gitterlinie. Alle horizontalen Kilometerangaben im Schnitt folgen wie der Vorschub dem Äquatormaßstab.

Das ist eine vereinfachte Verteilung innerhalb der gekoppelten Reihen. Das Modell löst kein lokales Kräftegleichgewicht für jede Zelle und berechnet keine einzelnen Störungen im Hinterland. Auch der als elastisch bezeichnete Anteil ist eine Modellgröße des Federversuchs.

### Vom Material zur Vektorfläche

Bei aktivem **Seitlichem Transport** werden 35 % des Zuwachses von `p` entlang derselben Platte räumlich geglättet. Die Reichweite beträgt 180 km. Was eine Reihe abgibt, nehmen andere auf. An den Enden tritt kein Material aus. Die Rechnung gewichtet die Ausgangsstreifen nach ihrer Breite auf der Kugel. Aus dem Transport ergibt sich eine kleine seitliche Verschiebung der inneren Gitterpunkte. Der Abtrag entfernt den eingestellten Anteil der zusätzlichen Kruste je Mio. Jahre, auch während des Aufbaus.

Die nach Abtrag und Transport erhaltene Zusatzkruste verteilt sich zunächst über die vorderen 30 % der verkürzten Reihe. Bei stärkerer Verdickung kann sich der Gürtel verbreitern. Er bleibt auf die betroffene Zone begrenzt. Zwei glatte Profile können den Kamm vom Kontakt ins Innere verschieben.

Im [Querschnitt](src/draw-section.js) hebt ein Siebtel der zusätzlichen Dicke die Oberfläche an. Sechs Siebtel bilden eine tiefere Krustenwurzel. Dieses einfache isostatische Verhältnis ist eine Anschauungshilfe. Die Zunge unter der Nachbarplatte zählt in der gemeinsamen Säule einmal. Eine als starr eingestellte Platte B behält ihre Form. Der Maßstab bleibt beim Abspielen im selben Fenster fest.

Die [Karte](src/draw-mountain.js) schneidet dasselbe Profil bei 10 %, 35 % und 70 % zusätzlicher Dicke aus bleibender Stauchung. Die Gebirgsfläche summiert auf beiden Platten die sphärischen Vektorflächen oberhalb von 10 %. Die Materialbilanz bezieht sich auf die Ausgangsstreifen, die Flächenanzeige auf die aktuelle Kugeloberfläche.

### Rastertest

In der zweiten Ansicht von Versuch 04 ist die **Form vorgegeben**. So lässt sich ein reiner Messfehler von einer erhaltenen Gebirgsspur unterscheiden. Das frühere „Stopp“ hieß, dass südlich einer festen Messgrenze ab dem gewählten Zeitpunkt kein weiteres Wachstum vorgegeben wird. Der vorhandene Südteil wird danach allmählich schmaler. Der Nordteil wächst weiter. Diese Regel gehört allein zum Rastertest.

**Probe.** Verschiebe das Messraster bei 115 Mio. Jahren. Die südliche Restfläche der Vorgabe bleibt bei rund 2.667 km². Das Raster überschätzt einige Stellen rot schraffiert und übersieht andere violett schraffiert. Der Nettofehler ist die zusätzlich gezeichnete Fläche abzüglich der ausgelassenen Fläche. Bei 40 Mio. Jahren Wachstumsdauer ist die südliche Spur nach 120 Mio. Jahren vollständig verschwunden. Das gemeinsame Raster kann trotzdem einen Keil melden.

Die [Vorgabe](src/belt.js) beginnt mit Breite null. Im flächentreuen Materialkoordinatensystem `x = R · Länge`, `y = R · sin(Breite)` wächst sie um `4 · (1 − (y / 800 km)²)` km je Mio. Jahre. Südlich von `y = 280 km` nimmt die Breite nach der Wachstumsphase um 2 km je Mio. Jahre bis auf null ab. Die Kamera folgt der Platte. Die Referenz setzt Trennlinie und Enden der Spur als eigene Punkte und integriert jede Teilkurve mit der Simpsonregel. Das grobe Raster verbindet benachbarte Messungen linear, auch über die Trennlinie hinweg. Der Vergleich trennt die Fehlflächen an jedem Schnittpunkt der Kurven.

## Vor der Übernahme in den Globus

- **Nächster Versuch.** Das seitliche Ausweichen beider Platten in einem frei verformbaren Netz mit dem bisherigen Transport zwischen Reihen vergleichen. Nachbarzellen dürfen sich weder überdecken noch umstülpen. Eine reine gemeinsame Rotation muss verformungsfrei bleiben.
- **Danach einzeln prüfen.** Ein stecken gebliebener Riftarm, ein Graben vor einer Bucht und ein Rücken, der den Graben erreicht. Zu jedem Beispiel gehören eine [Quellenstelle](../docs/research/worldbuilding-pasta.md#beispiele-und-bildgruppen), ein Gegenversuch und eine Bilanz betroffener Flächen.
- **Erst dann M1.** An den beiden Versätzen und der alten Gebirgsspur die [bisherige Kollision](../docs/kollision.md) mit den Einzelversuchen vergleichen. Die vereinfachten Proben erlauben noch keine Aussage über die korrekte Form des konkreten Kontinentalrands.

## Bauen und testen

Voraussetzung ist Node.js mit npm. Im Ordner `labor` ausführen.

1. `npm ci` installiert die festgelegten Abhängigkeiten.
2. `npm run build` erzeugt die eigenständige `tektonikLabor.html`. Die Datei ist wie beim Globus vom Git-Verlauf ausgenommen.
3. `npm test` prüft unter anderem die Kugelgeometrie, die analytische Vergleichslösung, die Kontaktkräfte beider Platten, die Materialbilanz einzelner 300-km-Abschnitte, den Verlauf nach Eingriffen und die Flächenbilanz im Rastertest.
4. `npx playwright install chromium` lädt bei Bedarf den Testbrowser. `npm run test:ui` baut neu und prüft die lokale Datei offline. Für WebKit zusätzlich `npx playwright install webkit` und dann `BROWSER=webkit npm run test:ui` ausführen.
