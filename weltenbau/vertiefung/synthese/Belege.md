# Datenwege und Grenzen der Auswertung

[Kurzfassung](README.md) · [Katalog](Katalog.md) · [Prüfpfad](Register.md) · [Roadmap](Roadmap.md)

Ein Datenfeld zeigt, welche Aussage darstellbar ist. Für das tatsächliche Verhalten eines Lesers zählen Pfad und Eingabe. Für die Entstehung der Landschaft braucht es gesonderte Belege.

<a id="d1"></a>
## D1 · Datentyp und Aussage

<a id="d1a"></a>
### D1a · Lesepfad und Typ

**Prüfstoff** · [Erstkatalog D1a](../../synthese/Belege.md#d1a) · Bestätigt · Einstieg

**Daten und Nachweis** · [TL-11](Pruefung.md#tl-11) · Der Abgleich der 56 Schlüssel bleibt gültig. Für Verformung zusätzlich die Modellstellen außerhalb der Importkürzel lesen. Es gab keinen Laufzeittest.

**Konflikt** · CM verweist bei OGR auf PassiveConinentalBoundary, NF auf gpmlFault. Beide Modellnamen fehlen. Überspringen ist statisch zu erwarten. PLATES erzeugt dagegen den passiven Rand bzw. Fault. UN ist eine programmierte Sonderklasse. Ein unbekanntes Kürzel nach einem gültigen bleibt im OGR-Verhalten ungeprüft.

1. Für einen Datensatz Format und Typfeld bestimmen.
2. Beim OGR-Kürzel den exakten Zieltext nachschlagen, beim vollständigen Namen direkt die Klasse prüfen.
3. Beim PLATES-Kopf den eigenen Erzeuger feststellen.
4. Rohwert, ermittelte Klasse und Warnung getrennt führen.

**Gegenprobe** · Dieselbe Linie mit CB, CM und gültigem Vollnamen vergleichen. Nur CM im OGR-Kürzelpfad sollte hier am Klassennamen scheitern. Keine neue Randart erfinden.

<details>
<summary>Zugeordnete Befunde und Prüfpfade (6)</summary>

[TP-12-000](Platten.md#tp-12-000) · [TP-12-001](Platten.md#tp-12-001) · [TP-12-005](Platten.md#tp-12-005)

[TV-10-05](Folgen.md#tv-10-05) · [TV-10-10](Folgen.md#tv-10-10)

[TL-11](Pruefung.md#tl-11)

</details>

<a id="d1b"></a>
### D1b · Geometrie und Aktivität

**Prüfstoff** · [Erstkatalog D1b](../../synthese/Belege.md#d1b) · Ergänzung · Braucht [D1a](Belege.md#d1a)

**Daten und Nachweis** · [TL-11](Pruefung.md#tl-11) · DeformingRegionEdge kann im Inneren einer Platte liegen. TopologicalNetwork kann innere Bewegungsvorgaben und ausgesparte starre Blöcke besitzen. Eine Erweiterung der Zone vergrößert daher nicht automatisch die Kontaktlänge.

**Daten** · EC erhält eine nicht deklarierte Mittellinie, HT keine erforderlichen Marken. Mehrere Einzelpunkte bei HS werfen eine Typfrage auf. PLATES setzt IA, RI und TR aktiv, IR, RA, XR und XT inaktiv. OGR-Typnamen trennen diese Rollen nicht. Zähne brauchen im geprüften Zeichenpfad eine bekannte Seite.

1. Zulässige Geometrierolle und tatsächlich gelesene Form feststellen.
2. Bei Kurven Innenraum und Orientierung gesondert prüfen.
3. Pflichtmarken mit Ort und Zeit auf Vollständigkeit prüfen.
4. Aktivitätsangabe, Polarität und Gültigkeit unabhängig auslesen.
5. Erst dann die Darstellung beurteilen.

**Gegenprobe** · Ein geschlossener Linienzug bleibt im geprüften PLATES-Pfad eine Kurve. Ohne Polarität kann die aktive Zone ohne Zähne erscheinen. Ein gleichfarbiger alter Rücken darf keine Spreizung auslösen.

<details>
<summary>Zugeordnete Befunde und Prüfpfade (4)</summary>

[TV-20-02](Folgen.md#tv-20-02) · [TV-20-23](Folgen.md#tv-20-23)

[TL-08](Pruefung.md#tl-08) · [TL-11](Pruefung.md#tl-11)

</details>

<a id="d1c"></a>
### D1c · Widersprüche beim Rückweg

**Prüfstoff** · [Erstkatalog D1c](../../synthese/Belege.md#d1c) · Bestätigt · Braucht [D1a](Belege.md#d1a)

**Daten und Nachweis** · [TL-11](Pruefung.md#tl-11) · Die erneute Schlüsselkontrolle ändert den Widerspruch bei den Störungssinnen nicht. Eine Übereinstimmung der Namen prüft den zurückgeschriebenen Wert nicht.

**Konflikt** · IS ergibt heute im untersuchten Pfad eine Isochrone mit Warnung im Zeilenleser. Der ältere Shapefile-Standard nennt noch die unklassifizierte Klasse. NF setzt im PLATES-Leser Compression, RF und TH Extension, entgegen der Modellbedeutung. SS lässt die Richtung unbekannt. Rückschreiben kann diesen Widerspruch verdecken.

1. Für das Kürzel den historischen Formatkontext feststellen.
2. Eine explizite Bewegungsangabe mit der Dokumentation vergleichen.
3. Erhaltenen Originalkopf und neu gebildeten Kopf unterscheiden.
4. Bei Widerspruch die fachliche Deutung sperren, bis unabhängige Hinweise vorliegen.

**Gegenprobe** · Eine ausdrücklich als Extension geführte Störung ohne alten Kopf ergibt nach Codelektüre RF, laut fachlicher Dokumentation wäre NF zu erwarten. Ein identisches Kürzel nach Rundlauf prüft das nicht.

<details>
<summary>Zugeordnete Befunde und Prüfpfade (1)</summary>

[TL-11](Pruefung.md#tl-11)

</details>

<a id="d2"></a>
## D2 · Beobachtung und Deutung

<a id="d2a"></a>
### D2a · Feld und Kontur

**Prüfstoff** · [Erstkatalog D2a](../../synthese/Belege.md#d2a) · Korrektur · Braucht [W3c](Welt.md#w3c)

**Daten und Nachweis** · [TR-22-023](Relief.md#tr-22-023) · Vor Linearisierung steht 36720 im Rezept. Proportionale Abbildung beider Endpunkte gibt für 144 den Wert 37008. Nach Linearisierung der dort genannten Höhenspanne liegt Meereshöhe bei rund 40923. Die tatsächlich benutzte Konvention bleibt offen.

**Daten** · Meerestiefe, Höhe, Sedimentmächtigkeit, Schwere, Wärmestrom und Magnetik sind verschiedene Abfragen. Der geprüfte Leser erzeugt aus den Umrissen keine belegten Wertefelder. Eine Anomalie ist noch kein Entstehungsnachweis.

1. Zum Feld die Größe, Einheit und Referenz abfragen.
2. Vorhandene Stützwerte von einem bloßen Raumumriss unterscheiden.
3. Nur bei passender Datengrundlage Orte gleichen Werts verbinden.
4. Fehlende Werte kenntlich machen.

**Gegenprobe** · Nur einen Beckenumriss liefern. Tiefe, Mächtigkeit und Wärmestrom müssen unbekannt bleiben, auch wenn die Fläche lückenlos dargestellt wird.

<details>
<summary>Zugeordnete Befunde und Prüfpfade (15)</summary>

[TP-12-016](Platten.md#tp-12-016)

[TR-22-009](Relief.md#tr-22-009) · [TR-22-010](Relief.md#tr-22-010) · [TR-22-011](Relief.md#tr-22-011) · [TR-22-012](Relief.md#tr-22-012) · [TR-22-013](Relief.md#tr-22-013) · [TR-22-023](Relief.md#tr-22-023)

[TU-1606](Umweltbefunde.md#tu-1606) · [TU-1690](Umweltbefunde.md#tu-1690) · [TU-1903](Umweltbefunde.md#tu-1903) · [TU-4511](Umweltbefunde.md#tu-4511)

[TV-12-07](Folgen.md#tv-12-07) · [TV-24-07](Folgen.md#tv-24-07) · [TV-26-07](Folgen.md#tv-26-07) · [TV-36-06](Folgen.md#tv-36-06)

</details>

<a id="d2b"></a>
### D2b · Probe, Messfahrt und Interpretation

**Zurückgestellt** · [Erstkatalog D2b](../../synthese/Belege.md#d2b) · Ergänzung · Braucht [D2a](Belege.md#d2a)

**Literaturbefund** · [TS-044](Literatur.md#ts-044) · Der Muschelsaum lokalisiert die beobachtete Grenzschicht am Solebecken. Daraus allein folgen weder die Salzmechanik noch die Verbreitung solcher Becken.

**Daten** · NAVDAT unterscheidet mafisch, intermediär und zwei felsische Stufen. Klassengrenzen fehlen. PA, PC und PM sind keine drei belegten Epochen. Ein Magnetfeldpunkt liefert keine durchgehende Isochrone.

1. Beobachtungsort und möglichen Entstehungsort trennen.
2. Für eine Probe die überlieferte Klasse und ihr Alter erfassen.
3. Bei einer Messfahrt das Profil vom gewählten Anomaliepunkt unterscheiden.
4. Erst bei gesicherter Korrelation zeitliche Zuordnung prüfen.
5. Erschlossene frühere Geometrien mit Unsicherheit ausweisen.

**Gegenprobe** · Eine Probe allein darf keine ganze Region klassifizieren. Bei einem isolierten Anomaliepunkt bleiben der Verlauf zur nächsten Fahrt und die Gegenflanke offen.

<details>
<summary>Zugeordnete Befunde und Prüfpfade (3)</summary>

[TS-044](Literatur.md#ts-044) · [TS-064](Literatur.md#ts-064) · [TS-095](Literatur.md#ts-095)

</details>

<a id="d3"></a>
## D3 · Kontext ohne Generatorregel

<a id="d3a"></a>
### D3a · Quellenauswahl und Fremdthemen

**Kontext** · [Erstkatalog D3a](../../synthese/Belege.md#d3a) · Ergänzung · Einstieg

**Daten und Nachweis** · [TL-22](Pruefung.md#tl-22) · Auch eine Bildunterschrift kann auf eine fachlich relevante Modellannahme führen. Navigation, Förderhinweise, Fehlzugriffe und echte Gegenbelege mit ihrer unterschiedlichen Prüftiefe erhalten.

**Abgrenzung** · Reiseschleifen betreffen Reisezeit. Auch die ergänzenden Vorschauen zu Q40 belegen keine historischen Erdringe. Index, Änderungslog, Programmlisten, Paläokunst und Erzählabsichten helfen bei der Einordnung. Sie liefern keine weiteren Geländeübergänge.

1. Bei einem Hinweis Originalbeitrag und Stand feststellen.
2. Ankündigung, Werkzeugliste und ausgewerteten Inhalt auseinanderhalten.
3. Die Reichweite einer Aussage auf das tatsächlich geprüfte Material begrenzen.

**Gegenprobe** · Einen Link oder ein angekündigtes Thema entfernen. Keine belegte Zustandsänderung der Kugel darf davon abhängen.

<details>
<summary>Zugeordnete Befunde und Prüfpfade (148)</summary>

[TP-08-004](Platten.md#tp-08-004) · [TP-08-018](Platten.md#tp-08-018) · [TP-08-041](Platten.md#tp-08-041) · [TP-08-042](Platten.md#tp-08-042) · [TP-08-043](Platten.md#tp-08-043) · [TP-09-023](Platten.md#tp-09-023) · [TP-09-024](Platten.md#tp-09-024) · [TP-09-025](Platten.md#tp-09-025) · [TP-12-002](Platten.md#tp-12-002) · [TP-12-030](Platten.md#tp-12-030)

[TR-15-043](Relief.md#tr-15-043) · [TR-15-044](Relief.md#tr-15-044) · [TR-15-045](Relief.md#tr-15-045) · [TR-15-046](Relief.md#tr-15-046) · [TR-17-053](Relief.md#tr-17-053) · [TR-17-054](Relief.md#tr-17-054) · [TR-17-055](Relief.md#tr-17-055) · [TR-17-056](Relief.md#tr-17-056) · [TR-17-057](Relief.md#tr-17-057) · [TR-22-020](Relief.md#tr-22-020)

[TR-22-021](Relief.md#tr-22-021) · [TR-22-022](Relief.md#tr-22-022) · [TR-22-027](Relief.md#tr-22-027) · [TR-22-028](Relief.md#tr-22-028)

[TU-0101](Umweltbefunde.md#tu-0101) · [TU-1602](Umweltbefunde.md#tu-1602) · [TU-2301](Umweltbefunde.md#tu-2301) · [TU-2390](Umweltbefunde.md#tu-2390) · [TU-4001](Umweltbefunde.md#tu-4001) · [TU-4090](Umweltbefunde.md#tu-4090) · [TU-4512](Umweltbefunde.md#tu-4512) · [TU-4901](Umweltbefunde.md#tu-4901) · [TU-5101](Umweltbefunde.md#tu-5101) · [TU-5102](Umweltbefunde.md#tu-5102)

[TU-5103](Umweltbefunde.md#tu-5103) · [TU-5201](Umweltbefunde.md#tu-5201) · [TU-5301](Umweltbefunde.md#tu-5301)

[TV-00-01](Folgen.md#tv-00-01) · [TV-00-02](Folgen.md#tv-00-02) · [TV-00-03](Folgen.md#tv-00-03) · [TV-00-04](Folgen.md#tv-00-04) · [TV-01-01](Folgen.md#tv-01-01) · [TV-01-09](Folgen.md#tv-01-09) · [TV-01-10](Folgen.md#tv-01-10) · [TV-02-01](Folgen.md#tv-02-01) · [TV-02-09](Folgen.md#tv-02-09) · [TV-03-01](Folgen.md#tv-03-01)

[TV-03-02](Folgen.md#tv-03-02) · [TV-03-04](Folgen.md#tv-03-04) · [TV-03-10](Folgen.md#tv-03-10) · [TV-04-01](Folgen.md#tv-04-01) · [TV-04-06](Folgen.md#tv-04-06) · [TV-05-01](Folgen.md#tv-05-01) · [TV-05-04](Folgen.md#tv-05-04) · [TV-05-20](Folgen.md#tv-05-20) · [TV-06-01](Folgen.md#tv-06-01) · [TV-06-11](Folgen.md#tv-06-11)

[TV-07-01](Folgen.md#tv-07-01) · [TV-07-03](Folgen.md#tv-07-03) · [TV-07-06](Folgen.md#tv-07-06) · [TV-08-01](Folgen.md#tv-08-01) · [TV-08-05](Folgen.md#tv-08-05) · [TV-08-13](Folgen.md#tv-08-13) · [TV-09-01](Folgen.md#tv-09-01) · [TV-09-02](Folgen.md#tv-09-02) · [TV-09-13](Folgen.md#tv-09-13) · [TV-10-01](Folgen.md#tv-10-01)

[TV-10-04](Folgen.md#tv-10-04) · [TV-10-14](Folgen.md#tv-10-14) · [TV-11-08](Folgen.md#tv-11-08) · [TV-12-01](Folgen.md#tv-12-01) · [TV-12-11](Folgen.md#tv-12-11) · [TV-13-13](Folgen.md#tv-13-13) · [TV-14-19](Folgen.md#tv-14-19) · [TV-15-01](Folgen.md#tv-15-01) · [TV-16-01](Folgen.md#tv-16-01) · [TV-16-05](Folgen.md#tv-16-05)

[TV-16-12](Folgen.md#tv-16-12) · [TV-18-01](Folgen.md#tv-18-01) · [TV-18-07](Folgen.md#tv-18-07) · [TV-19-01](Folgen.md#tv-19-01) · [TV-19-05](Folgen.md#tv-19-05) · [TV-19-06](Folgen.md#tv-19-06) · [TV-21-38](Folgen.md#tv-21-38) · [TV-21-39](Folgen.md#tv-21-39) · [TV-22-01](Folgen.md#tv-22-01) · [TV-22-02](Folgen.md#tv-22-02)

[TV-22-07](Folgen.md#tv-22-07) · [TV-23-01](Folgen.md#tv-23-01) · [TV-23-09](Folgen.md#tv-23-09) · [TV-24-01](Folgen.md#tv-24-01) · [TV-24-02](Folgen.md#tv-24-02) · [TV-24-21](Folgen.md#tv-24-21) · [TV-25-12](Folgen.md#tv-25-12) · [TV-25-13](Folgen.md#tv-25-13) · [TV-26-01](Folgen.md#tv-26-01) · [TV-26-02](Folgen.md#tv-26-02)

[TV-26-12](Folgen.md#tv-26-12) · [TV-27-01](Folgen.md#tv-27-01) · [TV-27-09](Folgen.md#tv-27-09) · [TV-28-12](Folgen.md#tv-28-12) · [TV-29-19](Folgen.md#tv-29-19) · [TV-30-01](Folgen.md#tv-30-01) · [TV-30-12](Folgen.md#tv-30-12) · [TV-31-01](Folgen.md#tv-31-01) · [TV-31-11](Folgen.md#tv-31-11) · [TV-32-02](Folgen.md#tv-32-02)

[TV-32-09](Folgen.md#tv-32-09) · [TV-33-01](Folgen.md#tv-33-01) · [TV-33-11](Folgen.md#tv-33-11) · [TV-34-02](Folgen.md#tv-34-02) · [TV-34-03](Folgen.md#tv-34-03) · [TV-34-17](Folgen.md#tv-34-17) · [TV-35-16](Folgen.md#tv-35-16) · [TV-36-01](Folgen.md#tv-36-01) · [TV-36-08](Folgen.md#tv-36-08) · [TV-37-01](Folgen.md#tv-37-01)

[TV-38-01](Folgen.md#tv-38-01) · [TV-38-07](Folgen.md#tv-38-07) · [TV-39-01](Folgen.md#tv-39-01) · [TV-39-16](Folgen.md#tv-39-16) · [TV-40-01](Folgen.md#tv-40-01) · [TV-40-16](Folgen.md#tv-40-16) · [TV-41-01](Folgen.md#tv-41-01) · [TV-41-08](Folgen.md#tv-41-08) · [TV-42-06](Folgen.md#tv-42-06) · [TV-43-01](Folgen.md#tv-43-01)

[TV-43-02](Folgen.md#tv-43-02) · [TV-43-03](Folgen.md#tv-43-03) · [TV-43-06](Folgen.md#tv-43-06) · [TV-43-08](Folgen.md#tv-43-08) · [TV-44-08](Folgen.md#tv-44-08) · [TV-46-01](Folgen.md#tv-46-01) · [TV-46-14](Folgen.md#tv-46-14) · [TV-47-01](Folgen.md#tv-47-01) · [TV-47-11](Folgen.md#tv-47-11) · [TV-48-01](Folgen.md#tv-48-01)

[TV-49-01](Folgen.md#tv-49-01) · [TV-49-10](Folgen.md#tv-49-10) · [TV-50-04](Folgen.md#tv-50-04)

[TS-006](Literatur.md#ts-006)

[TL-16](Pruefung.md#tl-16) · [TL-20](Pruefung.md#tl-20) · [TL-22](Pruefung.md#tl-22) · [TL-26](Pruefung.md#tl-26) · [TL-27](Pruefung.md#tl-27) · [TL-32](Pruefung.md#tl-32) · [TL-33](Pruefung.md#tl-33)

</details>
