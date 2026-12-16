# 3.3 · M1 wächst an Noria an

Im [Globus](../globus/README.md) lässt sich die Frage getrennt untersuchen, **wann ein Block die Platte wechselt** und **wann wieder Ozeanboden abtaucht**. Dazwischen kann der neue Außenrand ruhen. In der [Vektoransicht nach 100 Mio. Jahren](../globus/Akkretion.svg) markiert die violette Naht die frühere Kollision. Die blauen Zacken liegen jetzt am anderen Rand von M1.

## Drei Verläufe aus derselben Ausgangslage

Öffne **Akkretion → Beispiel**. Der Startabstand von 223 km gilt für die zuerst getroffene Stelle. Die beiden Regler darunter zeigen den erreichten und den nötigen Weg in Kilometern. Ein höherer Wert am Regler macht die jeweilige Änderung schwieriger. Die Zeiten im Verlauf führen direkt zum Ereignis. Ein Strich bedeutet, dass es im berechneten Zeitraum ausbleibt.

Die folgenden Läufe verwenden denselben Umriss und denselben Antrieb ohne Eingriffe. Ändere jeweils nur den angegebenen Regler.

| Versuch | Basis lösen | Graben aktivieren | Ergebnis nach 100 Mio. Jahren |
| --- | ---: | ---: | --- |
| Erste Schwelle ganz nach rechts | 516 km | 32 km | Die kontinentale Verkürzung erreicht rund 201 km. M1 bleibt auf der Außenplatte. |
| Beispiel, dann zweite Schwelle ganz nach rechts | 168 km | 258 km | M1 gehört zu Noria. Am Außenrand reichen 134 km aufgestauter Antriebsweg noch nicht für einen neuen Graben. |
| Beispiel | 168 km | 32 km | M1 bewegt sich mit Noria. Hinter dem Block sind 56.763 km² Ozeanboden abgetaucht. |

Der **Startabstand** und beide Materialwerte gelten ab Beginn des Laufs. **Beispiel** stellt diese drei Werte wieder her. Bereits gesetzte Antriebsänderungen bleiben erhalten. Für einen Lauf ohne Eingriffe gibt es **Simulation → Zurücksetzen**. Wer aus **Kollision** zur Akkretion wechselt, behält den gewählten Abstand. Bei 372 km kommt der Vollkontakt im Standardlauf so spät, dass die Schwelle von 168 km bis zum Ende unerreicht bleibt.

## Was die Quellen erklären

- [Worldbuilding Pasta, Part Va, „Subduction Jumping“](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html#subductionjumping) beschreibt, wie ein Mikrokontinent an einen aktiven Rand gelangt. Auf der ozeanischen Seite des Blocks kann sich die Subduktion fortsetzen. Der Autor lässt den genauen Auslöser offen. Die [Bilder 033 und 034](research/worldbuilding-pasta.md#ein-mikrokontinent-vor-dem-graben) zeigen die beiden Kartenlagen.
- [Erdős, Buiter und Tetreault 2025, Abschnitt 5.1](https://doi.org/10.1029/2024JB029509) untersuchen den Einfluss der Festigkeit des Mikrokontinents und der Ablösung an seiner Basis. Die berechneten Verläufe reichen vom Abtauchen über das Abscheren einzelner Teile bis zur weitgehenden Akkretion. Wir untersuchen den Grenzfall, in dem die gesamte kartierte Fläche von M1 erhalten bleibt.
- [Tetreault und Buiter 2012, Abbildung 12 und Absätze 38–40](https://doi.org/10.1029/2012JB009316) zeigen einen Mechanismus für eine Verlagerung der bereits bestehenden Plattengrenze. Eine schwache untere Kruste kann zur neuen Gleitfläche werden. Obere und mittlere Kruste bleiben mit der Oberplatte verbunden. Eine [Sutur](research/tektonische-kernfeatures.md#kontinentkollision-sutur-und-orogen) kann diesen früheren Kontakt im Platteninneren dokumentieren.
- [Zhong et al. 2020, Schlussfolgerungen](https://doi.org/10.1029/2019JB019288) untersuchen die Entstehung einer **neuen** Subduktionszone am benachbarten passiven Rand. In ihren Modellen sind anhaltender äußerer Antrieb und eine Schwächezone an diesem Rand wichtig. Auch das Alter der ozeanischen Lithosphäre beeinflusst das Ergebnis.

Eine verlegte Gleitfläche und der Beginn neuer Subduktion haben unterschiedliche Ursachen. Der Globus bildet an der Oberfläche erst den Wechsel von M1 auf die Platte von Noria und dann eine mögliche Aktivierung des neuen Außenrands ab. „Grabensprung“ bezeichnet hier dieses zweite Kartenereignis. Welche Gesteinsschichten in der Tiefe abscheren, bleibt offen. Das Modell löst weder Spannungen noch den Abbruch einer abtauchenden Platte. Es verwendet das Alter der Streifen bisher nur für ihre Materialgeschichte.

## Wann M1 die Platte wechselt

Bis zum Vollkontakt gelten die Regeln der [Kollision](kollision.md). Der vorgelagerte Meeresboden kann bereits vollständig verschwunden sein, während sich der kontinentale Rand lokal noch verkürzt. Erst wenn der **gesamte** Kontinentalrand anliegt, kann M1 in diesem Versuch als zusammenhängendes Stück die Platte wechseln.

Die [Berechnung der Schwellen](../globus/src/accretion.js) verwendet die tatsächlichen Polygonflächen. Für die Blockspanne `L` von Süden nach Norden, die anfängliche Blockfläche `A` und die mittlere Breite `W` gilt

```text
u = sin φ
L = R · (φ_Nord − φ_Süd)            ≈ 556 km
A = Fläche von M1                   ≈ 71.736 km²
W = A / L                           ≈ 129 km
K = R² · (u_Nord − u_Süd) / L       ≈ 4.220 km pro Radiant
```

Der Winkelweg `d` wächst nach Westen. Für jeden Querschnitt liefert die Ausgangsgeometrie den Winkelweg `land(u)` bis zum ersten direkten Kontinentkontakt. Über alle Querschnitte ergibt sich die horizontal verlorene Fläche kontinentaler Kruste auf Noria.

```text
S(d) = R² · ∫ max(0, d − land(u)) du
Vollkontakt bei d ≥ max land(u)
Akkretion bei Vollkontakt und S(d) / L ≥ b · W
```

Die Verkürzung des vorgelagerten Meeresbodens zählt hier separat. Nach Vollkontakt ist das Integral linear in `d`. Der Solver berechnet den nötigen Restweg zwischen den Eingriffen direkt. Ein großer Sprung auf der Zeitleiste trifft dasselbe Ereignis wie die laufende Wiedergabe. Bei einer niedrigen Schwelle kann die nötige Verkürzung schon vor dem Vollkontakt erreicht sein. Dann entscheidet der letzte noch offene Abschnitt.

Bei der Akkretion bleibt jeder Punkt von M1 zunächst an seiner Stelle. Die [Geometrie](../globus/src/collision.js) verbindet die angrenzenden Plattengrenzen mit dem äußeren Rand des Blocks. Die ursprüngliche Kontaktlinie bleibt als Sutur im Inneren von Noria. Die beiden Seiten der Naht haben dieselbe Geschwindigkeit. In der Nahansicht zeigen die weißen Pfeile auf M1 und Noria die Bewegung relativ zur Außenplatte in gleicher Eulerbreite. Die spätere Rotation einer [Probe](../globus/src/model.js) auf M1 beginnt bei der Plattenstellung zum Zeitpunkt der Akkretion. Beim Zurückspulen bleibt die Probe vor diesem Ereignis wieder auf der Außenplatte.

## Wann der neue Graben aktiv wird

Nach Vollkontakt sinkt Norias Tempo auf ein Viertel des eingestellten Antriebs. Nach der Akkretion halten wir Noria im Modell vorübergehend vollständig an. Wir führen Buch über den Antriebsweg, den die ruhende Platte in dieser Zeit nicht zurücklegt. Dieser Wert ist ein vereinfachtes Maß für die Belastung des neuen Randes.

```text
D = K · ∫ ω_Antrieb(t) dt            ab der Akkretion, solange der Rand ruht
Grabensprung bei D ≥ r · W
```

Ein Stopp des Antriebs friert `D` ein. Talas kann sich unabhängig weiterbewegen. Die blockierte Bewegung erzeugt weder neue Kruste noch zusätzlichen Flächenverlust. Beim Erreichen der Schwelle übernimmt Noria wieder die eingestellte Geschwindigkeit. Ein gleichzeitiger Stopp lässt die neue Grenze ruhen. Erst weitere Bewegung schneidet die hinter M1 liegenden [Krustenpolygone](subduktion.md#was-sich-mit-m1-ändert).

Die Faktoren `b = 1,30` und `r = 0,25` im Beispiel, die Abbremsung und der zeitweise Stillstand sind [frei gewählte Versuchsparameter](../globus/src/scenario.js). Die Kilometerwerte sind über die Nord-Süd-Spanne gemittelte Wege. Sie sind weder eine gemessene Materialfestigkeit noch eine geologische Vorhersage. Vollständiges oder teilweises Abtauchen von M1, unabhängige Eulerpole und ein seitlich fortschreitender Grabensprung fehlen noch.

## Was sich am Beispiel überprüfen lässt

Die Zeiten sind gerundet. Wähle im **Verlauf** die Ereignisse **Vollkontakt**, **Akkretion** und **Grabensprung** direkt aus. Mit dem Zeitregler kannst du bei [gleicher Anzeige](../README.md#offene-ungenauigkeiten) kurz davor oder danach landen.

| Zeit seit dem Aufbruch | Beobachtung beim Ereignis oder am Ende des Laufs |
| ---: | --- |
| 86,7 Mio. Jahre | Der letzte Abschnitt schließt sich. Die kontinentale Verkürzung liegt im Mittel bei rund 161 km. |
| 88,9 Mio. Jahre | M1 wächst an. Die Verkürzung bleibt bei rund 168 km. Der alte Gebirgsgürtel beiderseits der Sutur umfasst 130.233 km². |
| 91,6 Mio. Jahre | Der neue Graben beginnt. Der Flächenverlust hinter M1 und das Gebirge an diesem Graben sind in diesem Augenblick jeweils null. |
| 100 Mio. Jahre | M1 hat sich mit Noria im Mittel um 102 km weiterbewegt. Am alten Kontakt bleiben 105.290 km² Gebirge, am neuen Graben sind 7.808 km² entstanden. |

Die alten Gürtel werden auch nach Wiederbeginn der Bewegung abgetragen. Der neue Gürtel wächst aus der tatsächlichen Bewegung seit dem Grabensprung in den verbleibenden Bereich auf M1 hinein. Bei einem Stopp wird er ebenfalls abgetragen. Das Diagramm unter **Simulation** zählt die vorhandenen Gebirge des Blocks ab der Akkretion zu Noria. Der Wechsel der Zuordnung allein erzeugt keine neue Gebirgsfläche.

Wähle **WR-01 verfolgen**. Der erste alte Streifen hinter M1 behält seine Alterslinien. Seine erste Teilung erfolgt im Beispiel bei 96,8 Mio. Jahren. Am Ende bleiben zwei getrennte Flächen von 13.189 und 3.985 km². Die Schraffur zeigt 52.446 km² des inzwischen abgetauchten Streifens. Die Anzeige unter **Akkretion** zählt zusätzlich den Verlust benachbarter Streifen am selben Rand.

Für eine Gegenprobe wähle **Akkretion** im Verlauf, öffne **Simulation** und stoppe Norias Antrieb genau dort. Der neue Graben bleibt aus. Noria trägt M1, die Sutur bleibt sichtbar und die Gebirge schrumpfen. Mit **Rückgängig** lässt sich derselbe Ausgangszustand erneut prüfen.

## Flächenbilanz und Export

Die Übertragung von M1 verringert die Fläche der Außenplatte genau um die Blockfläche und vergrößert Norias Gebiet um denselben Betrag. Die gesamte horizontale Bilanz lautet

```text
Neubildung = abgetauchter Ozeanboden + Verkürzung auf Noria
Verkürzung = verlorene Fläche vor dem Kontinentalrand + kontinentale Verkürzung
Alter Ozeanboden zu Beginn = verbleibender alter Ozeanboden + abgetauchter Ozeanboden
```

Der neue Graben beginnt seinen Weg am äußeren Umriss von M1. Die [Modelltests](../globus/test/accretion.test.js) prüfen für jeden einzelnen Streifen, dass Restfläche und entfernte Teilpolygone zusammen der Ausgangsfläche entsprechen. Die [Querschnittstests](../globus/test/collision.test.js) vergleichen den gesamten Verlust mit der vom Graben überstrichenen Fläche. Sie prüfen die Belegung auch unmittelbar neben den beiden seitlichen Versätzen und bei doppeltem Antrieb.

Im SVG trägt `kollision` die Parameter, die aktuelle Platte, die bereits eingetretenen Zeiten und die Flächen. In `kontaktgeschichte` stehen die Ereignisse. `suture`, `rear-margin`, `rear-trench` und `rear-quiet` unterscheiden die Naht, den noch inaktiven Rand sowie einen aktiven oder angehaltenen neuen Graben. Die [Browsertests](../globus/test/accretion.browser.js) prüfen die Auswahl dieser Grenzen, das Speichern von Läufen und die geschlossenen Vektorpfade.
