# Abdeckung und offene Nachweise

Stand 26.–27. Dezember 2026. Als Bezug dient die Fassung aus [dem bisherigen Register](../../blog/Register.md). [Quellen.tsv](Quellen.tsv) übernimmt deren Stand je Q, Permalink und B-Bereiche. Auch die fünf statischen Seiten wurden gezählt. Der Abgleich betrifft diese 53 Fassungen. Die Prüfung umfasst keine gelöschten Texte und keine Kommentardiskussionen.

## Wie sich eine Stelle finden lässt

In Q09 etwa bezeichnet **TS-Q09-S011** den Abschnitt „Mobile Lid“. **TS-Q09-L132** ist der 132. Anker mit href im Beitragskörper, gezählt einschließlich der internen Ziele. Er trägt den Bezug **TS-Q09-N059** in der eigenen Liste des Beitrags. Die drei Schlüssel führen über [Abschnitte](Abschnitte.tsv), [Links](Links.tsv) und [Literatur](Literatur.tsv) zu **TS-060** in [Tektonik](Tektonik.md). Dort steht die benutzte Originalfassung mit Abbildungsnummern. Der Bloglink kann auf eine andere Fassung desselben Werks zeigen. Ein Fragment wie „page=1“ öffnet gelegentlich nur den Anfang. Maßgeblich sind die zusätzlich genannten Abschnitte, Seiten, Tabellen und Abbildungen.

- **S000** enthält den Vorspann bis zur ersten Überschrift. Danach beginnt mit jedem h1–h6 ein eigener Abschnitt bis zur nächsten Überschrift, auch bei Navigation oder leerem Titel. Titel sind auf 110 Zeichen gekürzt. In Q08 läuft Introversion nach einer leeren Überschrift in S005 weiter. Die Literaturblöcke folgen teils erst hinter der Navigation. Für sie gilt das gesonderte N-Register.
- **L** ist eine Fundstelle, keine Werknummer. Die Spalte Typ beschreibt den Suchweg. Auf eine unmittelbar folgende Zahl wurde bei den neun Listen gesondert geprüft, auch wenn der Text des Links kein Name ist. Kandidaten ohne Nummer stammen aus Publikationsadressen, DOI-Mustern und Dateiendungen. Das erfasst auch Grafiken, Buchkapitel und einzelne fremde PDFs. Der Namensanker erfasst einfache Autor-Jahr-Beschriftungen. Sonstige Nachweise bleiben zur Kontrolle erhalten. Beispielsweise fällt das Oxford-Repositorium Q09 L207 im ersten Durchgang unter „Sonstiger Nachweis“, gehört aber zu TS-005. Bei Widerspruch zählt die Spalte Tiefe.
- **G** gruppiert gleichartige technische Ziele nach dem ersten Fund. Bei DOI-Kandidaten zählt die kleingeschriebene Zeichenfolge, sonst die Adresse ohne Protokoll und Sprungmarke sowie vereinheitlichtes Elsevier-Format für „abs/pii“. Einzelne Parameter wurden aus Datenschutzgründen entfernt. Andere Parameter, Manuskriptkopien, Bild- und Artikeladressen können dasselbe Werk auf mehrere Gruppen verteilen. Verschiedene Ziele über ein gemeinsames Portal können umgekehrt zusammenfallen.
- **N** beschreibt den nummerierten Eintrag in der Schreibweise des Blogs, einschließlich möglicher Fehler. Die Spalte Thema verknüpft Q08 und Q09 mit Mechanismen oder Fragegruppen. In den übrigen Listen stehen dort die Abschnittstitel der zitierenden Stellen. Bei offenen Arbeiten bedeutet die Zuordnung nur, wofür der Blog sie anführt.
- **Direkt** benennt Befunde zu Werken, die in diesem Abschnitt verlinkt sind. Bei Mehrfachverwendung gilt die fachliche Prüfung der ausdrücklich im Befund behandelten Aussage. **Vergleich_ohne_Zitat** sind eigene Querverweise. Beispielsweise kann man die Zeichenschritte von Q12 an TS-003 prüfen, obwohl der Blog dort keine Arbeit von Nikolaeva zitiert. Die Datensätze trennen diese beiden Beziehungen.

## Maschinell nachgezählt

Die Beitragskörper wurden nach dem Aufbau der Tabellen erneut gegen die exportierten Schlüssel und Zählwerte geprüft. Prüfergebnis nach der letzten inhaltlichen Ergänzung.

Prüfung | Ergebnis
---|---
Fortlaufende Q01–Q53, Titelreihenfolge und Abschnittszahl je Beitragskörper | 53 Vorspanne und 895 Überschriften, zusammen 948 S
Summe intern, Fach, Sonstige und Umfeld über alle Abschnitte gegen sämtliche Anker mit href | 5.181 Stellen, davon 2.854 intern oder eingebettete Blog-Bildziele, 2.327 externe Zeilen einschließlich einer defekten
Auflösung der L-Position am Original, URL oder bereinigter URL-Anfang, gültige S- und N-Verweise, Zahl je S | 2.326 Adressen und ein separat markierter ungültiger Verweis
Typen vor fachlicher Einordnung | 821 Nummernverweise, 430 Fachkandidaten, 292 sonstige, 463 Bildlinks, 124 Lexikon, 197 Werkzeug oder Umfeld
Ziele nach G-Schlüssel | 1.809 Gruppen, davon 135 mit Befund. Keine Gruppe mit zugleich ausgewerteten und ganz offenen L-Stellen
DOI-Zeichenfolgen in verlinkten Zielen | 430 Vorkommen, 285 verschiedene Kandidaten nach Kleinschreibung. Die Übereinstimmung der ersten Zahl mit den 430 Fachkandidaten ist zufällig
Fortlaufende N-Nummern gegen normalisierte Listenzeilen und beidseitige L-Zuordnung | 716 Zeilen, davon 715 mit mindestens einem Kandidaten, eine belegte Dublette ohne eigenen Textverweis
Überschriften TS-001 bis TS-118 gegen [Befunde.tsv](Befunde.tsv), alle L-Zuordnungen und S-Querverweise | 118 verschiedene Befunde, 190 verknüpfte L-Stellen in 55 S aus 13 Q. 106 S enthalten zusätzlich oder ausschließlich eigene Vergleichsverweise
Zugriff für die 190 L-Stellen mit Befund | 161 V, 12 A, 13 K, 2 D, 2 H. 103 der 118 Befunde haben mindestens einen V-Bezug
Übrige L-Stellen | 5 P1, 669 P2, 376 P3, 291 O, 792 U, 3 Z, 1 X
Nummerierte Einträge mit Befund | 107 von 716. Davon 91 V, 8 A, 7 K, 1 H. Separat offen 304 P2, 302 P3, 1 Z, 1 X und die Dublette

Die neun N-Reihen umfassen Q02 41, Q03 69, Q04 5, Q05 155, Q06 144, Q07 117, Q08 19, Q09 134 und Q30 32 Einträge. Von den 107 fachlich zugeordneten Nummern liegen 15 in Q08, 81 in Q09, acht in Q07 und drei in Q06. Dieselbe Publikation kann in mehreren Listen vorkommen. Eine Aussage über die Zahl unabhängiger Studien wäre aus diesen Summen unzulässig.

## Nachprüfung von Q09

Vor der Umstellung wurden die 56 P1-Schlüssel in Literatur.tsv mit den N-Angaben in [Kernfragen.md](Kernfragen.md) auf Mengengleichheit geprüft. Die neuen Überschriften laufen von TS-063 bis TS-118. TS-001 bis TS-062 bleiben unverändert. Von den 56 Prüfungen entfallen 44 auf V, fünf auf A und sieben auf K. Die 56 Nummern stehen an 67 unmittelbar nummerierten Linkstellen. Zehn zugehörige Verweise ohne Nummer kommen hinzu. Fünf der ursprünglich 82 P1-Linkstellen bleiben außerhalb dieser Menge. Keine Literaturzeile trägt noch P1. Die ursprüngliche Prüfmenge bleibt über die Datei Kernfragen.md in Befunde.tsv rekonstruierbar.

- Die zehn weiteren Verweise in Q09 sind L068 zu N019, L071 zu N020, L102 zu N042, L114 und L178 zu N079, L146 zu N037, L163 zu N078, L175 zu N082, L191 zu N093 sowie L211 zu N083. Die Zuordnung folgt dem Werk, auch bei anderer Manuskriptadresse. L071 und N020 unterscheiden sich in der Jahresangabe.
- Acht weitere Stellen aus Q06, Q07 und Q10 führen auf dieselben Werke. N050 erscheint auch als Q06 N014 und Q07 N079, N052 als Q07 N075, N101 als Q06 N113 sowie Q10 L208 und L210, N105 als Q07 N074 und N106 als Q07 N057. Die dortigen sechs zusätzlichen N-Zeilen und acht L-Stellen erben den Befund zum Werk. Dies ist keine gesonderte Prüfung weiterer Blogaussagen in diesen Beiträgen.
- Für jede neue Nummer wurden der Blogkontext und die zugängliche Originalstelle abgeglichen. Bei eingeschränktem Verlagszugang wurden auch Autorenfassungen, institutionelle Repositorien oder Originalabstracts gesucht. K und A beschreiben den belegbaren Zugriff. Bei N020 und N082 waren indexierte Originalauszüge lesbar, der direkte Seitenabruf gelang nicht. Treffer zu anderen Publikationen unterhalb einer Manuskriptseite wurden nicht zur Begründung der zu prüfenden Arbeit verwendet.
- Die Kontrollsummen schließen die Ergänzung ein. 105 frühere L-Stellen plus 67 nummerierte, zehn unnummerierte und acht weitere Fundstellen ergeben 190. 45 frühere Nummern plus 56 Prüfungen und sechs Wiederverwendungen ergeben 107. Innerhalb von Q09 sind 69 V, fünf A, sieben K, 52 P2 und ein Z unter den 134 Nummern verzeichnet.

## Korrekturen und Textspuren

- Q06 L111/N013 trägt Literaturtext an Stelle eines verwendbaren Ziels. Auch die gedruckte DOI-Zeichenfolge ist unterbrochen. Keine Ergänzung geraten. In den Listen finden sich drei weitere ausgeschriebene DOI-Spuren bei Q06 N007 [Datensatz](https://doi.org/10.5281/zenodo.4552188), N032 [Triton-Kapitel](https://doi.org/10.1016/B978-0-12-415845-0.00040-2) und Q08 N006 [Arculus et al.](https://doi.org/10.5670/oceanog.2019.140). Nur die letzte ist hier fachlich geprüft (TS-002).
- Q06 L320 ist mit der 136 verbunden. Ziel, Band 806(2), Artikel 216 und L322 gehören zu N135. N136 hat L323. Der Index führt L320 bei N135. Leere Anker etwa Q05 L168 und Q06 L332 blieben ohne künstlich ergänzte Nummer.
- Q07 N050 und N051 enthalten denselben bibliografischen Text von Dressing et al. 2010. L109 und L112 führen beide zur 51. Q09 L240 steht neben einer Ziffer im Kontext des Perm-Endes. Das ist kein Beleg für N001. In Q09 L157 steht Xiang 2024, im Listeneintrag N087 zu L183 steht 2025. Beide haben dieselbe Zieladresse.
- Anmerkungen getrennt vom Hauptgang kontrolliert. Q09 L279 wiederholt die Plateauarbeit TS-041. L281 ist Gegenstand einer polemischen Nebenbemerkung. Q15 L156 wiederholt das Kraftgleichgewicht in TS-031. Q17 L325 führt zu einem Mündungsüberblick, Q22 L156–157 zu Software. Bei Q08 S041 ist kein zusätzlicher Forschungsartikel verlinkt.
- Im Fließtext und in Überschriften wurde ergänzend nach Jahres- und Autorenspuren außerhalb der nummerierten Blöcke gesucht. Q32 S001, Q33 S001 und S003 sowie Q47 S001, S003 und S005 nennen die Arbeiten vor dem Abschnitt mit dem eigentlichen Link (TS-047, TS-049–051). Q41 L012, L017–019 und L028 verweisen wieder auf die Klimaexperimente. Das sind keine neuen Replikationen.
- Q36 S001/S002 und die Vergleiche S005, S012, S014, S016 verweisen auf Prentice et al. 1992 bzw. BIOME1. Q48 S000 nennt im BIOME4-Kontext 1993. Identität und Fassungsunterschied offen. Q48 L015 gehört zu einer späteren Arbeit. Q36 L033/L035 (Olson), L037/L039 (Haxeltine und Prentice), L040 und L041 (Bücher) sind eigene Spuren. Jahreszahlen in der NASA-Beschriftung des Gelben Flusses Q17, bei Strebe 1995 in Q45 und in den Rotationsbeispielen Q12 reichen allein nicht für eine Publikationszuordnung.

## Grenzen des Verfahrens

Die maschinelle Prüfung belegt die Abdeckung der gezählten Strukturen. Sie kann weder die semantische Richtigkeit jedes Nummernanschlusses noch das Fehlen unmarkierter Literaturhinweise beweisen. Eingebettete src-Dateien, Schrift in Bildern, Videos, Literaturketten in den Arbeiten selbst und nicht als Überschrift markierte Zwischenzeilen sind keine eigenen Prüfeinheiten. Nicht verlinkte Paraphrasen ohne Autor oder Jahr können fehlen. Bei mehrfach verlinkter Arbeit wurde die konkrete untersuchte Passage der Arbeit zugeordnet. Andere Aussagen derselben Arbeit, sämtliche Supplemente, Datenreproduktionen und eine unabhängige Bildvermessung sind dadurch nicht geprüft. Die Zählung ersetzt keine Volltextlektüre der offenen Titel.
