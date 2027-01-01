# Ein Lastpfad, drei Antworten

**Vorschlag für eine Gegenrechnung.** Ein einzelner Zug- oder Druckpuls an einer homogenen, trockenen Schicht mit freien Seiten genügt, um Erholung, Verfestigung und Kriechen zu unterscheiden. Die folgenden Ableitungen verbinden die [Quellen](Quellen.md) mit den Rechenfällen aus [TECH-05](../../../MATERIAL_MECHANICS.md) und [TECH-06](../../../SIMULATION_LOOP.md). Sie wählen weder Materialgesetz noch Rechenverfahren, Uhr oder vertikale Stützung.

## Gemeinsame Eingaben

Gleich große entgegengesetzte Endkräfte, konstante Bezugsfläche, keine vorgeschriebene Trennung. Zug positiv. Für alle Zweige derselbe feste Bezugsmodul E in Pa. Auf der ersten Rampe steigt s = σ/E linear von 0 auf 0,002, auf der zweiten fällt s linear auf 0. Für Druck sämtliche Vorzeichen der Last umkehren. Jede Rampe dauert im Beispiel 1000 Modelljahre, allgemein τ Sekunden bei bekannter Umrechnung. Einzige räumliche Änderung im Streifen ist die homogene Verformung samt Verschiebung relativ zum linken Ende. Kleine Gesamtverzerrung, keine Rotation relativ zur mitgeführten Basis, keine Volumenänderung erster Ordnung.

Null ist eine Annahme für die anfängliche zusätzliche Spannung im ausgeglichenen Referenzzustand. Sie setzt weder den Einschlussdruck in der Tiefe noch die geologische Vorgeschichte auf null. Vorbelastung erfordert einen verträglichen Spannungstensor in Pa, Reaktionen, Anfangsform und gespeicherte innere Variablen je Schicht. Unbekannte Restspannung lässt den Fließbeginn offen. Auch bei entlasteten Rändern können sich lokale Spannungen aufheben.

## Material und Zeit

1. **Elastische Referenz.** Axiale Dehnung e = s, vollständige Erholung, keine innere Uhr. Zulässig als Vergleich unterhalb einer belegten Fließgrenze und bei vernachlässigbarem Kriechen. Oberhalb davon bleibt sie ein rechnerischer Gegenfall.
2. **Verfestigung nach TECH-05** (MAW-04). In diesem einachsigen Versuch ist die Vergleichsspannung |σ|. Mit y = Y₀/E > 0 und K/E = 0,5 gilt auf der Hinrampe a = max(0, (|s| − y)/0,5). Beim Rückweg bis null bleibt a am Höchstwert. e = s + a im Zugversuch, e = s − a im Druckversuch. a zählt seit Beginn, der Vorzustand steckt in Y₀. K und Y₀ in Pa. Keine Druck- oder Ratenabhängigkeit, keine Heilung. Bei wechselnder Fließrichtung reicht dieser Kurzweg nicht. Reibung, gerichtete Schwächen und sprödes Versagen sind ausgeschlossen.
3. **Stationäres Kriechen** (MAW-05). Zum Vergleich nur den viskosen Anteil ohne plastische Begrenzung betrachten. Mit der dortigen Invariante u = √(dev σ : dev σ / 2) und u = 2η r folgt für die entsprechende Dehnrateninvariante
   `r = A d^(−m) u^n exp[−(Q + PV)/(RT)]`.
   Dabei sind η in Pa s, r in s⁻¹, Korndurchmesser d in m, A in Pa⁻ⁿ mᵐ s⁻¹, Q in J/mol, P in Pa (Druck positiv), V in m³/mol, R in J/(mol K), T in K. Diffusion hat n = 1 und m ≠ 0, Versetzung n > 1 und m = 0. Der thermodynamische Druck braucht ein Tiefenmodell. Porendruck und effektive Normalspannung einer Reibungsgrenze wären zusätzlich zu bestimmen. Die freie Streifenlast ist nur eine Spannungsänderung gegenüber dem Hintergrund.

Für einachsige Zusatzspannung ist u = |σ|/√3. Bei inkompressiblem isotropem Fluss mit Querraten von je minus der halben Axialrate ist deren axialer Betrag 2r/√3. Nenne diesen Betrag am Lastmaximum b in s⁻¹. Halte T, P, Zusammensetzung und Korn während des Pulses fest. Dann ist die axiale Kriechrate im Zugversuch b mal die n-te Potenz des relativen Lastbetrags. Das Integral über eine Rampe ist B = bτ/(n+1). Es beschreibt Kriechdehnung allein. Eine elastische Serienkomponente würde zu jedem Datum s addieren und am Ende wieder verschwinden.

| Anteil der gesamten Dauer | 0 | ¼ | ½ | ¾ | 1 |
|---|---:|---:|---:|---:|---:|
| Elastisch | 0 | 0,001 | 0,002 | 0,001 | 0 |
| Mit Verfestigung bei y = 0,001 | 0 | 0,001 | 0,004 | 0,003 | 0,002 |
| Kriechen allgemein | 0 | B/2ⁿ⁺¹ | B | (2 − 1/2ⁿ⁺¹)B | 2B |
| Diffusion in Einheiten bτ | 0 | ⅛ | ½ | ⅞ | 1 |

Bei Druck wechseln alle Dehnungen das Vorzeichen. Beim Kriechen nimmt die Verkürzung auch während des Lastabbaus noch zu. Bei doppelt so langer Rampe verdoppelt sich die Kriechdehnung, die beiden anderen Zeilen bleiben bei gleicher Phase gleich. Das gilt nur bei unveränderten Parametern, gleichem Mechanismus und innerhalb der kleinen Gesamtverzerrung. Stationäres Kriechen muss bereits erreicht sein. Für den Übergang, Schmelze, Kornentwicklung oder wechselnde Phasen fehlt der Nachweis.

**Was datiert den Vorgang?** Eine unabhängig datierte Randlast oder eine gemessene Spannungsrate in Pa/s mit bekanntem Spannungshub bestimmt die Rampendauer. Für reines stationäres Kriechen würde bei bekanntem b > 0 und gemessenem axialem Endbetrag eᵣ die Dauer beider Rampen zusammen (n+1)eᵣ/b betragen. Ohne diese Zusatzinformation sind b und τ aus dem Rest allein untrennbar. Eine Gleichgewichtsfolge ordnet Lastwechsel und im ratenfreien Fall die zugehörigen Zustände. Für Kriechen, Heilung oder verzögerte Stützung fehlen dann selbst die Beträge. Weder die Schrittzahl noch die Anfangsrate aus MAW-01 datieren die Welt.

## Drei getrennte Eingriffe

[Wie Wärme erfasst wird](../../../INITIAL_HEAT.md) und [E-012](../../../DECISIONS.md#e-012) gelten auch hier. H und W sind dimensionslose Startablesungen. Für Seed 64, Teil 20002, Marker 0 lauten sie gerundet −0,066994 und 0,583447. Daraus folgen keine K, Pa oder Korngrößen.

**Paarversuche.** Wie in TECH-05 versuchsweise Y₀ = S(c, Struktur) g(D) f(T) mit positiven, dimensionslosen Faktoren und S in Pa. Vor Umlagerung bei identischem Lastpfad, E, K, Orientierung, Anfangsgeschichte seit Referenz, Druck und Dauer jeweils nur eine Eingabe tauschen. Die Dehnrate ist bei Spannungssteuerung ein Ergebnis. Zur Kalibrierung getrennt bei vorgegebener gleicher Rate messen.

| Eingriff | Vorhersage des Ansatzes | Gegenprüfung beim Kriechen |
|---|---|---|
| Zusammensetzung A gegen B bei gleichem D und T | Verhältnis der Anfangsgrenzen S_A/S_B. Bei Y_A < Betrag(σ) < Y_B fließt nur A plastisch. | Für jede Probe b aus ihrem Parametersatz bestimmen. Bei sonst gleichen Exponenten und Aktivierungsdaten ist das Ratenverhältnis A_A/A_B. Eine Mineralreihenfolge ist offen. |
| D = ξ entlang desselben Materials bei festem T | Differenz bei ¼ und ¾ gleich S f(T) [g(¼) − g(¾)]. Positiv nur unter der Hypothese fallenden g. Bei D = 0 überall entfällt sie. | Ohne Beziehung zwischen D und Korn keine Prognose. Separater Korntest bei halbiertem d ergibt Faktor 2ᵐ, bei Versetzung eins. MAW-02 begründet eine Prüfung von Arbeit und Heilung, keine Gleichsetzung mit D. |
| T₂ > T₁ bei unverändertem Material und D | Verhältnis f(T₂)/f(T₁). Bei fallendem f sinkt die Grenze. | b₂/b₁ = exp[(Q + PV)(1/T₁ − 1/T₂)/R], größer als eins für positive Aktivierungsenthalpie. Kornwachstum könnte den Vergleich verändern. |

Für jeden Eingriff mit festem Zustand pro Lauf ist der plastische Endbetrag 2 max(0, 0,002 − y). Beim Wechsel von y ≥ 0,002 zum Rechenwert 0,001 wächst er von 0 auf 0,002. Das gilt für alle drei Ursachen und identifiziert keine davon. Für unsichere y den oberen und unteren Rand in umgekehrter Reihenfolge einsetzen. Überlappt die Grenze die Last, bleibt der Eintritt unentschieden. Für Kriechen bei festem n und positiven Intervallen begrenzen die Produkte der unteren bzw. oberen b- und τ-Grenzen den Rest nach Multiplikation mit 2/(n+1). Bei unbekannten Exponenten oder gekoppelten Eingaben den gesamten zulässigen Parametersatz prüfen. Ohne Daten keine numerische Spanne.

**Wärmebezug.** Ort auf der Kugel, Tiefe, Datum und Bewegung des Wärmefelds unabhängig von der Materialbahn speichern. Ein ortsfestes Feld und ein mitbewegtes Feld können anfangs dieselbe Probe liefern. Nach Verschiebung über den Rand bleibt nur im mitbewegten Fall die ursprüngliche Exposition zwangsläufig erhalten, sofern das Profil unverändert bleibt. Am alten Ort auch das neue Material abfragen. Benötigt werden Referenzgeotherme, kalibrierte Anomalie, Tiefenprofil, Wärmequellen, Randbedingungen und Transport oder eine Schranke für vernachlässigbare Änderung. Bei wechselnder Exposition die Rate entlang der Bahn integrieren und die Fließbedingung neu prüfen. Eine einzige Spitzentemperatur reicht nicht.

Wärmekappe von Marker 0 zu 1 verschieben, dann separat bei festem H den TECH-05-Kontrollwert W = 0,3 an allen drei Markern einsetzen. W allein bestimmt kein neues D. Grenzen, Schollenbezüge und Lasten erhalten. Nach reinem Wechsel der Anzeigevermaschung dieselben IDs, Gradienten, beidseitigen Kontaktwerte und Unbekannten fordern. Eine starre gemeinsame Drehung um 90° um +Z lässt Längen und Dehnungen unverändert.

## Dieselbe Säule zu jedem Datum

[E-004](../../../DECISIONS.md#e-004) verlangt eine zeitgleiche Bodenabfrage. Im trockenen TECH-05-Beispiel ändern sich die Dicke h und die Höhe z über festem Datum nach Δh = −15 000 e m und Δz = (1 − ρc/ρm) Δh = −2250 e m. Die erste Beziehung folgt aus 30 000 m Anfangsdicke und der Querdehnung, die zweite aus gleichem Gewicht bis zur Ausgleichstiefe bei festem Dichteverhältnis 0,85 und sofortigem lokalem Ausgleich. Bei unbekannter Stützung folgt aus derselben Dicke keine eindeutige Höhe. Für eine verspätete oder räumlich verteilte Antwort wären Lastbreite, Nachbarschaft, Biegesteifigkeit, Untergrund und deren zeitliche Reaktion zu prüfen.

| Modelljahr | s | plastisch, Zug | Marker in km | Δh in m | z Zug in m | z Druck in m | z rein elastisch, Zug in m |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | 0 | 0 | 50 | 0 | 240 | 240 | 240 |
| 500 | 0,001 | 0 | 50,05 | −15 | 237,75 | 242,25 | 237,75 |
| 1000 | 0,002 | 0,002 | 50,20 | −60 | 231 | 249 | 235,50 |
| 1250 | 0,0015 | 0,002 | 50,175 | −52,5 | 232,125 | 247,875 | 236,625 |
| 1500 | 0,001 | 0,002 | 50,15 | −45 | 233,25 | 246,75 | 237,75 |
| 2000 | 0 | 0,002 | 50,10 | −30 | 235,50 | 244,50 | 240 |

Marker und Dicke beziehen sich auf Zug mit Verfestigung. Die Druckspalte spiegelt die Last. Bei gleicher Spannung in Jahr 500 und 1500 liegen die Böden 4,50 m auseinander. Umkehr schon bei 500 führt im verfestigenden Fall über 237,75 zurück zu 240 m bei 1000. Im reinen Kriechfall liegt der Zugboden am Maximum der Last bei 240 − 2250 B und nach Entlastung bei 240 − 4500 B Metern. Bei konstanten übrigen Größen skaliert die Absenkung mit dem oben berechneten Temperaturfaktor. Im plastischen Paarversuch senkt der Wechsel auf y = 0,001 den Endboden gegenüber dem elastischen Zwilling um 4,50 m. Das ist der Weg über den Widerstand. Thermische Ausdehnung, Dichteänderung, dynamische Stützung und magmatischer Eintrag wären eigene Beiträge (MAW-03).

Wasser bei 0 m, dann allein den Pegel um 10 m anheben. Am Zugende bleiben 235,50 m Festboden und 225,50 m Abstand zum neuen Pegel. Keine Wasserlast. Im Versuch wirkt das Relief nicht zurück. Bei Rückkopplung müssten etwa geänderte Schwerekräfte und Querschnitte in die nächste Bilanz eingehen (MAW-01).

**Kontrollen zum Nachrechnen**

- Ohne Zusatzlast, gespeicherte Zusatzspannung, aufgezwungene Bewegung oder Eigenverformung bleiben bei positivem Widerstand und endlichem Kriechvorfaktor alle Dehnungen exakt null, z = 240 m. Das gilt auch bei bloßer Erwärmung als Widerstandsänderung. Kein Bruch. Für die Fälle 0 und B gilt also B−0 = 0 beim Boden. Für A und C denselben bekannten Lastpuls ohne und mit Wärmeeinfluss einsetzen und C−A vergleichen. Diese Fallbuchstaben aus TECH-05 sind unabhängig von der Kriechgröße B. Unbekannte Übertragung in der Welt bleibt unbekannt.
- Material bei X = 50 km folgt x = (1+e)X. Am festen Ort 50 km liegt zuletzt Material von 50/1,002 km. Am Maximum den mittleren Abschnitt teilen, die Historie mit a = 0,002 erhalten, wieder zusammenführen und bei 1500 fortsetzen. Nach Lesezugriffen auf 500 und 1250 müssen beide Nachbarn, Träger und Endwert erhalten bleiben. Ohne Intervallregel ist 1250 unbekannt. Das ist eine Prüfvorgabe, kein ausgeführter Neustart.
- Unabhängige Ortsprobe mit den Ausgangsgrenzen 0, 40, 60, 100 km. Die Bilder 0, 42, 63, 105 und 0, 40, 65, 105 ergeben über die Abschnittslängen 5/5/5 % und 0/25/0 %. Beide senden die Mitte auf 52,5 km. Keine dieser Karten begründet den Lastpuls oder eine Höhenrechnung mit dem Kleindehnungsansatz.

## Was IMP-11 vor einem Weltlauf ersetzen muss

| Rechenannahme | Benötigter Nachweis und offene Entscheidung |
|---|---|
| Ausgeglichener Streifen, Nullstart | Mit RES-03 gemeinsamer Rahmen, Datum, Schnittrichtung, Lasten in Pa bzw. integrierten N/m, Anfangsspannung, Reaktionen und globale Kraft- und Momentbilanz samt Unsicherheit. Kontaktidentität unabhängig prüfen. |
| Konstantes E, y und K oder stationäres Kriechen | Material- und tiefenspezifische Versuchsreihen samt Unsicherheit für T, Druck, Rate, Korn, Fluide, Struktur und Vorgeschichte. Gültigen gemeinsamen Bereich und Fehler der kleinen Gesamtverzerrung belegen. Zwischen Erholung, Verfestigung, Kriechen und gegebenenfalls Reibung entscheiden. Entwicklung von Schaden und Heilung belegen oder ihre Vernachlässigung begrenzen. |
| Feste Exposition und Modelljahre | Wärmebezug und Transport, Lastdauer, Sekunden je Weltjahr und Gültigkeit über das ganze Intervall belegen. Langsame Last gegenüber mechanischem Ausgleich und vernachlässigbare Zustandsdrift getrennt zeigen. Andernfalls zeitabhängige Vorgänge auflösen. |
| Trockene breite Säule | Schichtdicken in m, Dichteprofile in kg/m³, Höhenbezug, Stützung, Antwortzeit und Rückwirkung einschließlich möglicher Wasserlast klären. |
| Exakte Rechenwerte | Für die Tabelle gilt TECH-06 M mit ungerundeten Werten, etwa Fehler strikt unter 0,005 m für z. Schon 30 000 m × 0,004² = 0,48 m zeigt die Größenordnung eines quadratischen Terms, keine Fehlerschranke. Für D vorab physikalische Trennabstände, Restgrenzen in N, N m und J sowie Fehler aus Daten, Modell, Raum, Zeit, Übertragung und Rechnung begründen. Schritt und Raum getrennt halbieren, Netz drehen, gemeinsam verfeinern und Ereignisreihenfolge prüfen. |

Der belegbare Bereich endet bei den künstlichen Beispielen und bedingten Verhältnissen. Für die Welt fehlen gemeinsame Messbereiche und Fehlergrenzen. Überlappende Ereignisintervalle, ungesicherte Stützung oder fehlende Dauer lassen die jeweils abhängigen Aussagen offen.
