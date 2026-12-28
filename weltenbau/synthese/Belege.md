# Datenwege und Grenzen der Auswertung

[Katalog](Katalog.md) · [Beleggrenzen](Abdeckung.md) · [Rückwärtsregister](Register.md)

Die [56 Originalpaare](../gplates/Abgleich.md) bleiben einzeln auffindbar. Hier steht, welche Schlüsse ein Vergleich zulässt. Ein Import ist keine Voraussetzung für die Spielwelt.

## D1 · Datentyp und Aussage

<a id="d1a"></a>
### D1a · Lesepfad und Typ

**Prüfstoff** · [G-IMPORT](../gplates/Pruefung.md#g-import) · [G-CM](../gplates/Befunde.md#g-cm) · [G-CB](../gplates/Befunde.md#g-cb) · [G-CO](../gplates/Befunde.md#g-co) · [G-NF](../gplates/Befunde.md#g-nf) · [G-FT](../gplates/Befunde.md#g-ft) · [G-UN](../gplates/Befunde.md#g-un)

1. Für einen Datensatz Format und Typfeld bestimmen.
2. Beim OGR-Kürzel den exakten Zieltext nachschlagen, beim vollständigen Namen direkt die Klasse prüfen.
3. Beim PLATES-Kopf den eigenen Erzeuger feststellen.
4. Rohwert, ermittelte Klasse und Warnung getrennt führen.

**Konflikt** · CM verweist bei OGR auf PassiveConinentalBoundary, NF auf gpmlFault. Beide Modellnamen fehlen. Überspringen ist statisch zu erwarten. PLATES erzeugt dagegen den passiven Rand bzw. Fault. UN ist eine programmierte Sonderklasse. Ein unbekanntes Kürzel nach einem gültigen bleibt im OGR-Verhalten ungeprüft.

**Gegenprobe** · Dieselbe Linie mit CB, CM und gültigem Vollnamen vergleichen. Nur CM im OGR-Kürzelpfad sollte hier am Klassennamen scheitern. Keine neue Randart erfinden.

<a id="d1b"></a>
### D1b · Geometrie und Aktivität

**Prüfstoff** · [G-GEOMETRIE](../gplates/Pruefung.md#g-geometrie) · [G-ZEIT](../gplates/Pruefung.md#g-zeit) · [G-ANWENDUNG](../gplates/Pruefung.md#g-anwendung) · [G-EC](../gplates/Befunde.md#g-ec) · [G-HT](../gplates/Befunde.md#g-ht) · [G-HS](../gplates/Befunde.md#g-hs) · [G-IA](../gplates/Befunde.md#g-ia) · [G-IR](../gplates/Befunde.md#g-ir) · [G-RA](../gplates/Befunde.md#g-ra) · [G-RI](../gplates/Befunde.md#g-ri) · [G-XR](../gplates/Befunde.md#g-xr) · [G-TR](../gplates/Befunde.md#g-tr) · [G-XT](../gplates/Befunde.md#g-xt)

1. Zulässige Geometrierolle und tatsächlich gelesene Form feststellen.
2. Bei Kurven Innenraum und Orientierung gesondert prüfen.
3. Pflichtmarken mit Ort und Zeit auf Vollständigkeit prüfen.
4. Aktivitätsangabe, Polarität und Gültigkeit unabhängig auslesen.
5. Erst dann die Darstellung beurteilen.

**Daten** · EC erhält eine nicht deklarierte Mittellinie, HT keine erforderlichen Marken. Mehrere Einzelpunkte bei HS werfen eine Typfrage auf. PLATES setzt IA, RI und TR aktiv, IR, RA, XR und XT inaktiv. OGR-Typnamen trennen diese Rollen nicht. Zähne brauchen im geprüften Zeichenpfad eine bekannte Seite.

**Gegenprobe** · Ein geschlossener Linienzug bleibt im geprüften PLATES-Pfad eine Kurve. Ohne Polarität kann die aktive Zone ohne Zähne erscheinen. Ein gleichfarbiger alter Rücken darf keine Spreizung auslösen.

<a id="d1c"></a>
### D1c · Widersprüche beim Rückweg

**Prüfstoff** · [G-IS-HISTORIE](../gplates/Pruefung.md#g-is-historie) · [G-RUECKWEG](../gplates/Pruefung.md#g-rueckweg) · [G-IS](../gplates/Befunde.md#g-is) · [G-IM](../gplates/Befunde.md#g-im) · [G-IC](../gplates/Befunde.md#g-ic) · [G-NF](../gplates/Befunde.md#g-nf) · [G-RF](../gplates/Befunde.md#g-rf) · [G-TH](../gplates/Befunde.md#g-th) · [G-SS](../gplates/Befunde.md#g-ss)

1. Für das Kürzel den historischen Formatkontext feststellen.
2. Eine explizite Bewegungsangabe mit der Dokumentation vergleichen.
3. Erhaltenen Originalkopf und neu gebildeten Kopf unterscheiden.
4. Bei Widerspruch die fachliche Deutung sperren, bis unabhängige Hinweise vorliegen.

**Konflikt** · IS ergibt heute im untersuchten Pfad eine Isochrone mit Warnung im Zeilenleser. Der ältere Shapefile-Standard nennt noch die unklassifizierte Klasse. NF setzt im PLATES-Leser Compression, RF und TH Extension, entgegen der Modellbedeutung. SS lässt die Richtung unbekannt. Rückschreiben kann diesen Widerspruch verdecken.

**Gegenprobe** · Eine ausdrücklich als Extension geführte Störung ohne alten Kopf ergibt nach Codelektüre RF, laut fachlicher Dokumentation wäre NF zu erwarten. Ein identisches Kürzel nach Rundlauf prüft das nicht.

## D2 · Beobachtung und Deutung

<a id="d2a"></a>
### D2a · Feld und Kontur

**Prüfstoff** · [G-BA](../gplates/Befunde.md#g-ba) · [G-TO](../gplates/Befunde.md#g-to) · [G-IP](../gplates/Befunde.md#g-ip) · [G-GV](../gplates/Befunde.md#g-gv) · [G-HF](../gplates/Befunde.md#g-hf) · [G-MA](../gplates/Befunde.md#g-ma) · [G-GEOMETRIE](../gplates/Pruefung.md#g-geometrie)

1. Zum Feld die Größe, Einheit und Referenz abfragen.
2. Vorhandene Stützwerte von einem bloßen Raumumriss unterscheiden.
3. Nur bei passender Datengrundlage Orte gleichen Werts verbinden.
4. Fehlende Werte kenntlich machen.

**Daten** · Meerestiefe, Höhe, Sedimentmächtigkeit, Schwere, Wärmestrom und Magnetik sind verschiedene Abfragen. Der geprüfte Leser erzeugt aus den Umrissen keine belegten Wertefelder. Eine Anomalie ist noch kein Entstehungsnachweis.

**Gegenprobe** · Nur einen Beckenumriss liefern. Tiefe, Mächtigkeit und Wärmestrom müssen unbekannt bleiben, auch wenn die Fläche lückenlos dargestellt wird.

<a id="d2b"></a>
### D2b · Probe, Messfahrt und Interpretation

**Zurückgestellt** · [G-N1](../gplates/Befunde.md#g-n1) · [G-N2](../gplates/Befunde.md#g-n2) · [G-N3](../gplates/Befunde.md#g-n3) · [G-N4](../gplates/Befunde.md#g-n4) · [G-MA](../gplates/Befunde.md#g-ma) · [G-PA](../gplates/Befunde.md#g-pa) · [G-PC](../gplates/Befunde.md#g-pc) · [G-PM](../gplates/Befunde.md#g-pm) · [G-IC](../gplates/Befunde.md#g-ic) · [G-PB](../gplates/Befunde.md#g-pb)

1. Beobachtungsort und möglichen Entstehungsort trennen.
2. Für eine Probe die überlieferte Klasse und ihr Alter erfassen.
3. Bei einer Messfahrt das Profil vom gewählten Anomaliepunkt unterscheiden.
4. Erst bei gesicherter Korrelation zeitliche Zuordnung prüfen.
5. Erschlossene frühere Geometrien mit Unsicherheit ausweisen.

**Daten** · NAVDAT unterscheidet mafisch, intermediär und zwei felsische Stufen. Klassengrenzen fehlen. PA, PC und PM sind keine drei belegten Epochen. Ein Magnetfeldpunkt liefert keine durchgehende Isochrone.

**Gegenprobe** · Eine Probe allein darf keine ganze Region klassifizieren. Bei einem isolierten Anomaliepunkt bleiben der Verlauf zur nächsten Fahrt und die Gegenflanke offen.

## D3 · Kontext ohne Generatorregel

<a id="d3a"></a>
### D3a · Quellenauswahl und Fremdthemen

**Kontext** · [B-096](../blog/Rahmen.md#b-096) · [B-111](../blog/Rahmen.md#b-111) · [B-116](../blog/Rahmen.md#b-116) · [B-122](../blog/Rahmen.md#b-122) · [B-124](../blog/Rahmen.md#b-124) · [B-125](../blog/Rahmen.md#b-125) · [B-126](../blog/Rahmen.md#b-126) · [V-001](../video/01-rahmen.md#v-001)

1. Bei einem Hinweis Originalbeitrag und Stand feststellen.
2. Ankündigung, Werkzeugliste und ausgewerteten Inhalt auseinanderhalten.
3. Die Reichweite einer Aussage auf das tatsächlich geprüfte Material begrenzen.

**Abgrenzung** · Reiseschleifen betreffen Reisezeit. Ein Videohinweis belegt keine Erdringe. Index, Änderungslog, Programmlisten, Paläokunst und Erzählabsichten helfen bei der Einordnung. Sie liefern keine weiteren Geländeübergänge.

**Gegenprobe** · Einen Link oder ein angekündigtes Thema entfernen. Keine belegte Zustandsänderung der Kugel darf davon abhängen.
