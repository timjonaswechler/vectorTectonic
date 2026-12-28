# Modellfelder und Grenzen der automatisierten Auswertung

[Originale und Vorbefunde](Quellen.md). In diesen beiden Artikeln werden zusätzlich Quelltexte als externe Einbettung geladen. Diese elf Originale sind über ihre im Artikel enthaltenen Adressen separat im Lesemodus geprüft, ohne Ausführung. S zählt die Skripte je Artikel in DOM-Reihenfolge. Verweise unten verwenden die Zeilen der eingebetteten Fassung. A bezeichnet Entscheidungen des Autors, P eigene Prüfung.

S | Ort | Zeilen am Original
---|---|---
Q16-S01 | H006 | [1–5](https://gist.github.com/hersfeldtn/847c411fdb25509df0ce3c09411ff7c1)
Q16-S02 | H008 | [1–27](https://gist.github.com/hersfeldtn/aa969dab9c9d227c6e5c982c2385b8d3)
Q16-S03 | H032 | [1–28](https://gist.github.com/hersfeldtn/b30e941d99516543909e5a8b636d0c89)
Q16-S04 | H032 | [1–74](https://gist.github.com/hersfeldtn/f235fb3f5dc2dc7f6c156c2eaad4f188)
Q16-S05 | H032 | [1–95](https://gist.github.com/hersfeldtn/fafcd7b83b98716968645dfe759effd5)
Q19-S01 | H000 | [1–74](https://gist.github.com/hersfeldtn/ef995c2012b00124e0064680f69e3896)
Q19-S02 | H000 | [1–202](https://gist.github.com/hersfeldtn/d2865e0e9ce464f23359d4229e89a0fc)
Q19-S03 | H000 | [1–53](https://gist.github.com/hersfeldtn/b5c282fcc4e63702a42584833226c03f)
Q19-S04 | H000 | [1–88](https://gist.github.com/hersfeldtn/d29fa0568d9300cde8ac721c18613c91)
Q19-S05 | H000 | [1–35](https://gist.github.com/hersfeldtn/5c847ea35f345fd0100a73699e93f319)
Q19-S06 | H000 | [1–59](https://gist.github.com/hersfeldtn/3cc25c6f2befc3375081656ab96e2fe0)

## TU-1601 · Q16 H000–H001

ExoPlaSim als räumliches Zwischenmodell, primär erdähnliche Atmosphären. Eine Oberfläche je Zelle, 50 m gemischte Wasserschicht, keine Tiefenströmung. Eis akkumuliert ohne lateralen Gletscherfluss. Eine Lichtquelle, bei Bindung keine korrekte exzentrische Libration. Vereinfachte spektrale Behandlung unterschätzt laut A CO₂-Erwärmung über etwa 0,1 bar. Weitere Treibhausbeiträge Wasser als Folge und optional erdtypisches Ozon. Kontrolle bei 300 ppm und 16,5 °C gegen reale Karte in gleicher Auflösung. Zu kühles Nordeuropa, geringe Eisflächen in Grönland/Antarktis, schwacher asiatischer Monsun, feuchteres Ostafrika, zu viele sommertrockene Klassen, zu trockene Inseln. Mehrjahresmittel mildern einen Teil. P – Kleine Inseln, Gletscherzungen und Leegrenzen brauchen getrennte Herkunftsangaben. Feine Vektoren belegen noch keine entsprechend feine Klimarechnung.

## TU-1602 · Q16 H002–H007

H002 Betriebssystemauswahl, H003 Bootmedium und Partition, H004 Virtualisierung, H005 Überschrift, H006 trotz leerer Überschrift Abhängigkeiten, Fehlersuche und Probelauf, H007 Ubuntu-Variante. Für die geografische Erzeugung sind Menüwege, Systemeingriffe und Paketbefehle irrelevant. S01 Z. 2–5 prüft nur einen zehnjährigen T21-Lauf mit fünf Schichten, einfacher Genauigkeit und vier Kernen. H007 berichtet mögliche Abbrüche mit fünf und Nutzung von zehn Schichten. Testende zeigt keine Klimastabilität.

## TU-1603 · Q16 H008–H009

T21/42/63/85/106/127/170 haben 32/64/96/128/160/192/256 Breitenzeilen und doppelt so viele Spalten. A vor allem T21 und T42, T63 nur begrenzt belegt. Kerne müssen Zeilenzahl teilen, 4 bzw. 8 Byte beeinflussen Stabilität. Rücksprung um zehn Jahre bei Fehlern kann endlos kreisen. Schnappschuss ist Momentaufnahme, NSTPW ein Mittelungsblock, runsteps die Länge der Ausgabedatei. Standard 45 min, bei Bindung eher 30, Filter insbesondere bei steilen Hängen. Restart behält Klima, Auflösung, Schichten und Genauigkeit sollen gleich bleiben. P – Bei vermeintlicher neuer Welt einen übernommenen Restart ausschließen. Nach Abbruch letzte physische Zeit, unveränderte Eingaben und tatsächlichen Wiederanlauf prüfen. Ein Zeitlimit ist kein physisches Abbruchkriterium.

## TU-1604 · Q16 H010–H015

S02 Z. 7–18. Fluss 0,74 × 1367 W/m², Stern 4500 K, Bahn 136 Erdtage, e = 0,1, 34 h Rotation, 30° Neigung, Periapsiswinkel 80°. Spektrum setzt Fluss und Jahr nicht selbst. Winkel ab Nordherbst, 90° Nordwinter und 270° Nordsommer. H012 spricht zuerst von fixierter Breite, Parameterbeschreibung und S04 Z. 26–29 fixieren Länge. Bei importierter Karte kann 180° Modelllänge Kartenmitte 0° sein. Drift in Grad/min ist keine vollständige Libration. Anfangskontrast ist eine Startbedingung. Bei anderer Schwerkraft Geopotenzial und Gelände zusammen prüfen. Vollwasser, Vollland und abgeflachte Kontinente sind verschiedene Kontrollen.

Partialdrücke in bar oder Gesamtdruck und effektive Gaskonstante. Im Beispiel 1,8 + 0,2 + 0,0155 bar. H₂/He mit Wasserdampf, Druck unter 0,1 oder über 10 bar problematisch. Eingabe von Wasserdampfpartialdruck beeinflusst hier Druck und Gaskonstante, keine direkte Wasserversorgung. Feuchter Boden dunkler, alternativ konstante Albedo. Vegetation aus, fest oder gekoppelt, Anfangsbedeckung 0,5 im Beispiel. Ab 2 m Schnee Gletscher möglich, Startwert −1 ohne verteiltes Eis. Balance über Drift der Strahlungsbilanz, zusätzlich Mindest-, Höchst- und Laufzeitgrenzen. Konfiguration sichert nicht alle Modellmerkmale. Jahresfelder, Restart und gespeicherter Modellzustand haben unterschiedliche Abhängigkeiten. P – Drucksumme, Vegetationsstart, Eis und Bilanzhistorie müssen zum selben Zeitpunkt gehören.

## TU-1605 · Q16 H016

A will ganze Schritte je Tag, Mittelungsblöcke etwa 4–6 Erdtage, ganze Blöcke und möglichst ganze lokale Sonnentage je Ausgabemonat, zwölf oder Vielfaches von sechs Monate. Siderische und solare Dauer sind nicht identisch. 93 lokale Tage auf 96 gerundet ergeben bei 34 h genau 3264 h oder 136 Erdtage. Je Monat 272 h. P – S02 Z. 7–8 und 18 verwendet 4896 Schritte zu 40 min und NSTPW 272. Das ergibt 18 Blöcke im Jahr, 1,5 pro Monat und 181⅓ h je Block. H016 nennt für 40 min dagegen 204 Schritte, also 136 h und zwei je Monat. Interpolation kann natürliche Unterschiede zwischen Monaten vortäuschen. A hält unter 24 Erdtagen ein saisonales Köppen mit seinen Blöcken kaum für möglich, schon unter etwa 60 Tagen biologisch fraglich. Mehrere volle Umläufe je Ausgabedatei für saisonlosen Fall. P – Die Belastungsdauer in tatsächlichen Stunden und die normierte Jahresphase getrennt prüfen.

## TU-1606 · Q16 H017–H018

Lineares Graubild 2:1, ganzzahliges Vielfaches der Zielgröße, Helligkeit des Meers 0–255, Höhe relativ zum Minimum vor Verkleinerung einschließlich einzelner Gipfel. Flache Meeresfläche ohne Bathymetrie. 0129 enthält Höhe mal Schwerebeschleunigung, dimensionsmäßig m²/s², 0172 Landanteil. A beobachtet intern unter 0,5 Meer, sonst Land. P – Schmale Landzunge, Meerenge, abflusslose Senke unter Meereshöhe, gleich helle Küstenebene und 50-%-Zelle getrennt vergleichen. Durch Mehrheitsentscheid können sich Verkehrs- und Wasserwege umkehren. Die Ursprungsgeometrie bleibt der einzige Beleg für ihre Verbindung.

Ausgabe tas Luft 2 m, ts Oberfläche, ta Schichten, min/max eigene Felder, grnz Geopotenzial, ps Bodendruck, pr Niederschlag und prsn Schnee, glac/sic/sit/snd Gletscher, Meereisanteil, Eisdicke, Schnee. cl je Schicht gegen clt gesamt, vegf Wald gegen vegnpp gebundener Kohlenstoff nach Eigenverbrauch. ua ost-, va nordwärts, Betrag ohne Richtung unzureichend. Größte Schichtnummer bodennah. Zeitstempel im Monatsfeld keine Einzelmessung. A verschiebt Novemberbeginn um zwei Monate und setzt bisherigen 180°-Meridian als Null. H018 nennt diesen Längentausch irrtümlich Breitenrotation. P – Markiertes Kap samt Windpfeil und Saisonmaximum gemeinsam prüfen. Zeitversatz und Nahtwechsel sind unabhängig.

## TU-1607 · Q16 H019, I023–055

A mittelt dieselben Monate mehrerer Endjahre auf identischem Raster vor der Einteilung. Wahl 31 Klassen, Aw/As zusammen, 14 grobe, neun saisonlose oder fünf Gruppen, getrennte Meereseinteilung. Holdridge nur Regen und auf 0–30 °C begrenzte Biotemperatur, dadurch Parallelogramme statt Sechsecke. Zusammengefasste Nachbarmonate verschieben Extrema. Klassenfarben, irdische Satellitenmittel und benutzerdefinierte Farben sind getrennte Darstellungen.

Räumlich zuerst Temperatur, Regen und Eis auf Kugel interpoliert, dann klassifiziert. Küstenlücken entstehen, wenn Meereis an Land als null eingeht. A ergänzt landseitig Hilfseis bei benachbartem eisführendem Meer. Land und Meer separat darstellbar, Schnitt an feinerer Maske. Monatliche Temperaturgradienten aus acht Nachbarn, an den Polen fünf, nur bei ausreichendem Höhenkontrast von etwa 100 m mit Schwerekorrektur. Lokale Mittel, bei fehlenden Paaren globaler Ersatz, dann Glättung ohne Einfluss ersetzter Werte auf echte Nachbarn. Interpolierte Modellhöhe gegen feine Höhe, Korrektur der Temperatur und Rückrechnung der See auf einen Pegel. Tibet ergibt unplausibles Mosaik, Berge teils zu warm. P – Hilfseis ist keine Eismasse. Getrennte Hochseen nicht auf denselben Ozeanpegel zurücksetzen. Eine temperaturkorrigierte Schlucht ändert weder groben Niederschlag noch Wind.

## TU-1608 · Q16 H019, I056–060

Monatsmittel statt absoluter Extreme. In der dortigen Kurzfassung A bei Minimum über 18 °C, Af beim trockensten Monat über 60 mm, Am dazwischen und über 100 minus Jahresregen/25, darunter Aw/As nach regenreicherer Jahreshälfte. B unter 20 mal Jahresmittel in °C plus 280/140/0 mm bei Sommeranteil über 70 %, 30–70 % oder darunter. BW unter Hälfte, BS darüber, h/k dort über Monatsminimum 0 °C getrennt. C/D bei wärmstem Monat über 10 °C nach kältestem über/unter 0 °C. w bei Sommermaximum über zehnfachem Winterminimum. s erfordert trockensten Sommermonat unter 30 mm, unter Winterminimum und unter Drittel des Wintermaximums. Sonst f. Bei mindestens vier Monaten über 10 °C trennt 22 °C a/b, sonst c oder bei D unter −38 °C d. E unter 10 °C Maximum, 0 °C trennt ET/EF. Strikte Relationszeichen lassen Grenzfälle im Text offen. A wählt lokales wärmstes Halbjahr, alternativ Sonnenstand. s zusätzlich mit mehr Winter- als Sommerregen und Vorrang bei Doppeltreffer. P – Gleichstände, zwei Feuchtespitzen und veränderte Monatsdauer gesondert vergleichen. Diese Variante ist nicht mit jeder Köppen-Tabelle identisch.

## TU-1609 · Q16 H020–H026

247 K Start ohne Schnee kann rasch erwärmen. Kalter und warmer Pfad erreichen unterschiedliche Zwischenzustände. A wechselt CO₂ oder startet aus Vorzustand, da Bilanzsuche ältere Jahre mitwerten kann. Teacup von 25°/30°/16 °C auf 30°/80°/20 °C geändert, weil kurze Jahre schwächere Saisons ergeben. Für 16 °C berichtet A 0,825 bar CO₂ bei T21 und 0,011 bei T42, Faktor 75. Erster Wert bereits außerhalb des zuvor genannten zuverlässigen Bereichs. P – Das ist ein Empfindlichkeitsbefund, keine übertragbare Kalibrierung.

Zonalmittel und besondere Zeitpunkte etwa um Periapsis sind keine äquidistanten Monate. Sigma mal örtlichem Druck ergibt Schichtdruck, nicht Höhe. A erwägt hypsometrische Schichtdicken mit virtueller Temperatur. Verwitterung nach Klimaausgleich mit angenommener Entgasung über Jahrtausende fortschreiben ist ein Vorschlag. Sturmindex beschreibt Potenzial, keine Ereignisbahn, auf grobem Gitter zweifelhaft. Detailliertes Sternspektrum vom Autor nicht ausprobiert.

## TU-1610 · Q16 H027–H032

A ordnet VPlanet als Breitenprofil mit Bahn-/Atmosphärenentwicklung, ROCKE-3D als aufwendiger mit tiefem Ozean und langen Einschwingzeiten, Isca als mittlere Komplexität und Oasis als damalige GPU-Entwicklung ein. Keine Vergleichsläufe hier. S03 Z. 6–17 und S04 Z. 13–51 sind auszufüllende Vorlagen, mit leeren Werten und Schreibabweichung beim Restart. S05 Z. 20–95 regelt auf 288,15 K anhand ts mit Halbierung der Toleranz von 8 bis 0,5 und Untergrenze 10⁻⁵ bar. In Z. 89 fehlt die Trennung zweier Argumente. P – Vorlagen belegen die Absicht, keinen direkt nachgewiesenen erfolgreichen Lauf. Gegen Q19 insbesondere ts und tas unterscheiden.

## TU-1901 · Q19 H000, S01–S03

S01 Z. 5–57 übernimmt für 45° Neigung einen Vorzustand der 30°-Reihe. 360 Tage, e null, T42, zehn Schichten. Nach Fehler sucht A einen Zustand zehn Jahre vor erster fehlender Datei, sonst Vorlauf. Fehlender Restart kann still einen Neustart erzeugen. Über 10⁻⁵ bleibt Fluss 1367 W/m² und der Stellwert ist CO₂-Partialdruck in bar. Darunter bleibt CO₂ gleich und der Fluss wird 1357 plus eine Million mal Stellwert. Das Berichtsfeld co2 speichert trotzdem den Stellwert. Beispiel bei null daher 1357 W/m² mit weiter vorhandenem CO₂. Ein ppm je W/m² ist hier gewählter Übergang, keine Strahlungsäquivalenz.

S02 Z. 5–100 speichert Lauf, Stellgröße, Schritt, drei Temperaturen und Toleranz. Wiederanlauf kann auch den Vorgänger des misslungenen Vorlaufs verwenden. Z. 102–184 prüfen bei frischem Start bereits nach zwei Jahren die Nähe zu 288,15 K und überspringen dann eventuell die Regelung. Sonst Temperaturtrend gegen Viertel der Toleranz. Schritt beim Überschwingen halbiert, bei fortgesetzter Bewegung in falsche Richtung verdoppelt, bei passender Annäherung unverändert abwarten. Toleranz 4, 2, 1 K. Fünf Jahre zwischen Anpassungen, zehn nach erster Stabilität, dann Bilanzlauf mit 20 Jahren Basis bis 3000 Jahren. S03 Z. 5–48 übernimmt Endzustand und sichert zehn Jahre zur Kartierung. P – Geteilte Zustandsdatei macht die Reihenfolge wirksam. Vorläufer und tatsächliche Flüsse mitführen. Ein kurzer Zieltreffer ist kein Gleichgewicht.

## TU-1902 · Q19 H000, Absatz zum Ziel −20 °C und S04

A berichtet unzugängliches Ziel zwischen etwa −60 °C gefroren und −18 °C auf wärmerem Ast. Er bricht die Endlossuche ab und wählt knapp oberhalb der Schwelle. Bei 90° Neigung verschwindet das Äquatoreis nahe 0 °C, danach über 30 °C und Absturz. A senkt in einem Sonderfall beim Überschreiten von 5 °C sofort auf 300 ppm. P – Dieser Eingriff verändert die Geschichte. Die Stabilität eines erreichten Zustands und die autonome Erreichbarkeit aus einem anderen sind getrennte Fragen.

S04 Z. 6–51 versucht alte Jahresdateien wiederherzustellen und nimmt einen vorhandenen Ausgabeordner als Erfolg. Kopierfehler können unbemerkt bleiben. Die Schwellen >5, >10, >15, >20 werden nach dem Versuch und vor dem Hochzählen ab null abgefragt. Bei dauerhaft fehlender Ausgabe und vorhandenem Skript resultieren rechnerisch 22 Aufrufe, nicht die beschriebenen 20. Z. 70–88 lässt bei wait das Fertigkennzeichen wahr, sodass nach Bestätigung die äußere Schleife endet. Bereits versucht zählt auch bei Fehlschlag. P – Alte Ausgabe, fehlendes Jahresfeld und wiederholter Absturz sind drei unterschiedliche Gegenfälle.

## TU-1903 · Q19 H000, S05–S06

S05 Z. 7–27 verwendet für die feinere Karte Faktor acht, Hilfseis und Erdrelief 0–6300 m mit 9,81 m/s². Grobe Karte nur per nächstem Nachbarn auf 1024×512, mit Legende 1024×740. Alle vorgefundenen Jahresdateien werden berücksichtigt, einschließlich möglicher Einschwingjahre. Zusätzlich Jahresmittel, Längendrehung und monatliche Regeneinheit. S06 Z. 9–50 liest den Bericht und wählt bei Erfolg die grobe Karte. Z. 52–59 sind reiner Nachrichtenversand ohne Modellwirkung. Keine Ausführung. P – Vor einer Flächenmessung die Legende ausschließen und die tatsächliche Jahresauswahl prüfen.
