import { DEG, R } from './sphere.js'
import { rigid } from './rigid.js'
import { motion } from './motion.js'
import { INTERVAL } from './localization.js'
import { contact, GAP, highestDrive, WIDTH } from './contact.js'
import { createMountainRun, examples, initialRock } from './mountain.js'
import { drawMountain } from './draw-mountain.js'
import { belt } from './belt.js'
import { drawRigid, drawMotion, mode } from './draw.js'
import { drawContact, colors } from './draw-contact.js'
import { drawBelt } from './draw-belt.js'

const formatters = [0,1,2,3].map(d=>new Intl.NumberFormat('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d}))
export function number(v, d=0) {
  return formatters[d].format(Math.abs(v)<0.5*10**(-d)?0:v).replace('-', '−')
}

const main = 'https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html'
const extra = 'https://worldbuildingpasta.blogspot.com/2020/06/an-apple-pie-from-scratch-part-v.html'
const primer = 'https://gplates.github.io/GPlates/pygplates/dev/primer/pygplates_primer_'
const source = (link,name) => `<a href="${link}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`

export const presets = {
  'Öffnen': { bearingA:180, speedA:20, bearingB:0, speedB:30, bend:0 },
  'Gleiten': { bearingA:-90, speedA:20, bearingB:90, speedB:30, bend:0 },
  'Stauchen': { bearingA:0, speedA:20, bearingB:180, speedB:30, bend:0 },
  'Gemischt': { bearingA:-90, speedA:20, bearingB:90, speedB:30, bend:14 }
}

export const studies = [
  {
    id:'drehung', tab:'Drehung', title:'Eine starre Platte',
    question:'Bleiben Fläche und Abstände gleich, wenn sich die Platte um einen schrägen Eulerpol dreht?',
    initial:{ lon:18, lat:50, speed:55, time:60 },
    frame:()=>({lon:0,lat:12*DEG,spanX:2.1,spanY:2.1,step:15}),
    solve:rigid, draw:drawRigid,
    read(s) {
      return {
        status:`Drehwinkel ${number(s.angle/DEG,1)}°`,
        metrics:[['Plattenfläche', number(s.current/1e6,3),'Mio. km²'],
          ['Größter Abstandsfehler',s.drift<0.000001?'< 1':number(s.drift*1e6),'mm'],
          ['Tempo der Probe',number(s.speedHere,1),'mm/Jahr']],
        legend:[['#55bfac','Platte'],['#ffcb77','Bahn der Probe'],['dash','Startposition']],
        note:'Die Drehachse verläuft durch den Kugelmittelpunkt. Je näher die Probe an einem der beiden Drehpole liegt, desto kürzer ist ihre Bahn.'
      }
    },
    trial:'Spiele die Bewegung ab. Kehre das Drehtempo um und verschiebe den Pol. Prüfe die Fläche und die sechs paarweisen Abstände der vier Eckpunkte. Die Kartenansicht kann die Form verzerren.',
    evidence:`${source(extra+'#makingflowlines','Worldbuilding Pasta · Making Flowlines')} verfolgt Punkte auf rotierenden Platten. ${source(primer+'velocities.html','GPlates · Velocities')} leitet das lokale Tempo aus Rotation und Position ab.`,
    limits:'Eine starre Fläche auf einer Kugel mit 6.371 km Radius. Das Drehtempo gilt am Äquator der Drehachse. Ein negatives Vorzeichen kehrt die Rotation um. Die Probe behält ihre Materialposition.'
  },
  {
    id:'grenze', tab:'Plattengrenze', title:'Zwei bewegte Ränder',
    question:'Kann sich dieselbe Grenze an einer Stelle öffnen und weiter südlich schließen?',
    initial:{ ...presets.Gemischt, probe:10 },
    frame:()=>({lon:0,lat:0,spanX:1.15,spanY:0.83,step:5}),
    solve:motion, draw:drawMotion,
    read(s) {
      const q = s.here
      const mixed = s.edge.some(p=>p.opening>1e-8)&&s.edge.some(p=>p.opening< -1e-8)
      return {
        status:mode(q)==='rest'?'Keine Relativbewegung':({open:'Öffnung', close:'Annäherung', slide:'Reines Gleiten'})[mode(q)]+' am Messpunkt',
        metrics:[['Quer zur Grenze',number(q.opening,1),'mm/Jahr'],['Entlang der Grenze',number(q.slip,1),'mm/Jahr'],['Relativtempo',number(q.relative.length(),1),'mm/Jahr']],
        legend:[['#ff8974','Öffnung'],['#79c6ff','Annäherung'],['#9ee6ad','Gleiten'],['#fff6db','Bewegung']],
        note: mixed ? 'Die rote Strecke öffnet sich, die blaue schließt sich. Verschiebe den Messpunkt über den Übergang und beobachte den Vorzeichenwechsel.' :
          'Positive Querwerte bedeuten Öffnung. Positive Längswerte zeigen nach Norden entlang der Grenze. Der Ring markiert die Bewegung von B relativ zu A.'
      }
    },
    trial:'Wähle die drei Fälle mit gerader Grenze. Stelle dann „Gemischt“ ein und schiebe den Messpunkt von Süd nach Nord. Im Beispiel ist die Bewegung am Äquator rein seitlich.',
    evidence:`${source(main+'#patternsofplatemotion','Worldbuilding Pasta · Patterns of Plate Motion')} zeigt Typen von Plattengrenzen. ${source('https://pubs.usgs.gov/gip/dynamic/understanding.html','USGS · Understanding plate motions')} ordnet sie nach der relativen Bewegung ein. Die Geschwindigkeiten folgen der ${source(primer+'velocities.html','Rotationskinematik in GPlates')}.`,
    limits:'Momentaufnahme zweier Rotationen. Die Regler bestimmen Richtung und Tempo bei 0° Breite und Länge. An jedem Messpunkt wird die Differenz B minus A quer und längs der lokalen Grenze zerlegt. Das allein erzeugt keine neue Kruste und löst keine Subduktion aus.'
  },
  {
    id:'verformung', tab:'Verformung', title:'Ein Hindernis im Weg',
    question:'Wie weit bremst ein fester Block die benachbarten Abschnitte einer Platte?',
    initial:{ drive:1080, peak:1080, coupling:540, shift:0, plastic:false, control:true, history:[] },
    frame:()=>({lon:-930/R,lat:0,spanX:0.98,spanY:0.765,step:5}),
    solve:contact, draw:drawContact,
    read(s,c) {
      const residual = s.rows.some(r=>r.p>0)
      let note = 'Der Block hält Punkt A auf. Die Kopplung bremst auch B. Setze sie auf null, um die scharfe Kerbe zum Vergleich zu sehen.'
      if (!c.coupling) note='Jeder Streifen reagiert für sich. Am Block entsteht beim Vorschieben ein abrupter Versatz. Erhöhe die Kopplung und beobachte Punkt B.'
      if (!s.touching && !residual) note=highestDrive(c)>GAP?'Die Platte federt zurück. Beim Entlasten verschwindet die Stauchung. Wechsle das Material und vergleiche denselben Lastverlauf.':'Noch kein Kontakt. Die Platte bewegt sich bis 240 km Vorschub als Ganzes.'
      if (residual) note=c.drive===0?'Verschiebe den Block. Die betroffenen Reihen behalten ihre Verkürzung. „Neu beginnen“ löscht die Vorgeschichte.':'Bei mehr als 8 % Stauchung gibt das Material dauerhaft nach. Entlaste die Platte und prüfe, was bei A und B zurückbleibt.'
      if (s.touching && !s.middle.z) note='Der Rand berührt den Block gerade. Erst weiterer Vorschub staucht die Platte.'
      if (s.partial) note='Beim Entlasten löst sich die Platte nur teilweise. Die korallenroten Markierungen zeigen die verbliebenen Kontakte.'
      return {
        status:s.partial?'Teilkontakt':s.touching?'Kontakt mit dem Block':residual?'Bleibende Verkürzung':'Freie Platte',
        metrics:[['A · Stauchung am Block',number(100*s.middle.strain,1),'%'],
          ['B · 300 km ab Blockrand',number(100*s.neighbour.strain,1),'%'],
          ['Dicke bei A',number(s.middle.thickness,2),'× Ausgangsdicke']],
        legend:[['scale','Stauchung bis 33 %',colors],['rock','Fester Block'],
          ...(c.coupling && c.control && s.rows.some(r=>r.z>0) ? [['dash','Ohne Kopplung']]:[])],
        note
      }
    },
    trial:'Ziehe die Platte nach rechts und den Block nach Norden. Setze die Kopplung auf null und wieder zurück. B liegt 300 km nördlich der oberen Blockecke. Entlaste die Platte erst elastisch, dann mit Fließgrenze. „Neu beginnen“ löscht den bisherigen Höchstwert.',
    evidence:`${source(main+'#complexcollisions','Worldbuilding Pasta · Complex Collisions')} zeigt versetzten Kontakt an unregelmäßigen Rändern. ${source(primer+'deformation.html','GPlates · Deformation')} beschreibt verformbare Netze neben starren Blöcken. ${source('https://www.files.ethz.ch/structuralgeology/jpb/files/English/2proflitho.pdf#page=20','J. P. Burg · ETH Zürich')} unterscheidet elastische Erholung und bleibende Verformung.`,
    limits:'Die Kopplung ist ein eigener Federversuch in einer Bewegungsrichtung. Alle 30 km wird das Gleichgewicht berechnet. Der Vorschub gilt am Äquator. Die senkrechten Materiallinien wandern mit. Die Dicke folgt aus konstantem Volumen. Die Fließgrenze von 8 % dient dem Vergleich. Der Block kann entlang des Rands wandern. Ein Wechsel des Materials oder der Kopplung wiederholt die Belastung unter den neuen Bedingungen.'
  },
  {
    id:'gebirgsspur', tab:'Gebirge', title:'Wie ein Gebirge entsteht',
    question:'Wo wird die Kruste gestaucht? Vergleiche im Querschnitt den Plattenrand mit dem Inneren.',
    initial:{time:80,events:examples.oblique,custom:null,trails:true,transect:0,section:false,sample:WIDTH/INTERVAL,...initialRock},
    frame:()=>({lon:-890/R,lat:0,spanX:0.97,spanY:1.10,step:5}),
    solve:createMountainRun(), draw:drawMountain,
    read(s,c) {
      const {slide,approach,erosion}=s.rates
      const stopped=!approach && !slide
      const dormant=[s.a,s.b].some(p=>p.sections.some(x=>!x.growing))
      const {a,b,km}=s.cut
      const under=a.under+b.under
      let status=s.gap>0?`${number(s.gap)} km Abstand`:s.drive===GAP?'Erster Kontakt':'Stauchung'
      let note='Die weißen Spuren folgen Materialpunkten auf A und B. Die dünne Linie zwischen den beiden kleinen Punkten markiert den gewählten Schnitt.'
      if (c.section) note='Die senkrechten Striche teilen jede Platte in anfangs 300 km breite Abschnitte. Wenn ihr Abstand gleich bleibt, bewegt sich dieser Abschnitt als Ganzes.'
      if (s.gap>0 && !approach) note='Der Abstand bleibt erhalten. Ohne Kontakt wird hier keine Kruste gestaucht.'
      if (s.contact) note='Die Platten berühren sich. Druck kann beide Ränder verformen. Die Farbe erscheint ab 10 % bleibender Verdickung.'
      if (s.drive===GAP && slide && !approach) {
        status='Gleitkontakt'
        note='Die Platten gleiten aneinander vorbei. Solange sie sich nur berühren, entsteht hier kein Gebirge.'
      }
      if (s.drive>GAP && approach) {
        status=slide?'Schräger Kontakt':'Frontaler Kontakt'
        if (under>0) note=`${a.under?'A schiebt sich unter B':'B schiebt sich unter A'}. Am gewählten Schnitt entfallen ${km.under?number(km.under):'weniger als 1'} km des Vorschubs auf die Unterschiebung. Diese Strecke zählt separat.`
        else if (s.b.rigid) note='B ist starr. A nimmt den Vorschub nach dem Kontakt auf. Wähle für B „Mittel“, um beide Seiten nachgeben zu lassen.'
        else if (a.p>0 && b.p>0) note='Beide Seiten bleiben verkürzt. Vergleiche die Mitte mit dem Nord- oder Südrand. Dort verändert die Form der Platten die Lastverteilung.'
        else if (a.p>0 || b.p>0) note=`Nur ${a.p>0?'A':'B'} ist hier schon dauerhaft verkürzt. Die andere Seite reagiert bisher elastisch.`
        else note='Im gewählten Schnitt ist die Stauchung noch elastisch. Bleibende Verkürzung setzt erst oberhalb der jeweiligen Fließgrenze ein.'
      }
      if (s.drive>GAP && slide && !approach) {
        status='Seitlicher Versatz'
        note='Die Platten sind bereits ineinandergedrückt. Beim Gleiten kann eine Ecke weitere Bereiche stauchen.'
      }
      if (stopped) {
        status='Platten ruhen'
        note=s.area && erosion ? 'Die Platten stehen. Bei laufender Uhr trägt sich die Verdickung allmählich ab. Ein neuer Vorstoß kann sie wieder verstärken.' :
          'Beide Antriebe stehen. „Weiterbewegen“ stellt die vorherigen Geschwindigkeiten wieder her.'
      }
      if (c.section && !stopped && s.area && !under && !s.b.rigid) {
        const aArea=Math.round(s.a.area), bArea=Math.round(s.area)-aArea
        note=`Auf der gesamten Karte liegen ${number(aArea)} km² Gebirgsfläche auf A und ${number(bArea)} km² auf B. Wähle einen Abschnitt zwischen zwei Strichen, um seine Verkürzung zu messen.`
      }
      const growingHere=[a,b].some(r=>r.growing && r.retained>0)
      const olderHere=[a,b].some(r=>!r.growing && r.retained>0)
      const legend=c.section?
        [['#2b8a89','A'],['#466c9b','B'],...(growingHere?[['#ea8d4a','Verdickung']]:[]),
          ...(olderHere?[['#d5b68b','Alte Spur']]:[]),...(under?[['#ffe09c','Unterschiebung']]:[])]:
        [...(approach?[['towards','Annäherung']]:[]),...(slide?[[slide>0?'along':'reverse','Gleiten']]:[]),
          ...(c.trails && (s.drive || s.shift)?[['dash','Start']]:[]),
          ...(stopped && !s.area?[['#2b8a89','Platte A'],['#466c9b','Platte B']]:[]),
          ...(s.growing?[['#eb884b','Aufbau']]:[]),...(dormant?[['#ecd9ab','Alte Spur']]:[])]
      return {
        status,
        metrics:[['Annäherung gesamt',number(s.drive),'km'],['Versatz B relativ zu A',number(Math.abs(s.shift)),s.shift?'km '+(s.shift>0?'Nord':'Süd'):'km'],
          ['Gebirgsfläche',number(s.area),'km²']],
        legend,note
      }
    },
    trial:'Starte mit „Von vorn“. Gelbe Pfeile zeigen die Annäherung, türkise das Gleiten. Die weißen Spuren folgen dem Material. „Querschnitt“ zeigt die markierte Linie auf Höhe von B. Die senkrechten Striche sind anfangs 300 km voneinander entfernt. Klicke einen Abschnitt an oder wähle ihn mit den Pfeiltasten. Die Anzeige vergleicht seine aktuelle Breite mit den ursprünglichen 300 km. Der ausgewählte Abschnitt bleibt beim Abspielen markiert. Wechsle zwischen Nord, Mitte und Süd. Der Balken teilt den Vorschub nach dem ersten Kontakt auf. Eine mögliche Unterschiebung zählt getrennt von der Stauchung. Wähle für B „Starr“ und dann „Weich“. Bei gleichem Vorschub ändern sich beide Seiten. „Seitlicher Transport“ verteilt einen Teil der neu gestauchten Oberkruste entlang des Randes.',
    evidence:`${source(main+'#complexcollisions','Worldbuilding Pasta · Complex Collisions')} zeigt versetzten Kontakt, ${source(extra+'#addingorogenies','Adding Orogenies')} aktive und ehemalige Abschnitte. Der ${source('https://pubs.usgs.gov/gip/dynamic/understanding.html','USGS')} beschreibt die Verformung beider Kontinentalränder. ${source('https://doi.org/10.1029/2024JB029509','Erdős und Kollegen')} untersuchen den Einfluss von Festigkeit und Schwächezonen in der Tiefe. ${source('https://doi.org/10.1002/2017JB014465','Zheng und Kollegen')} zeigen anhand von GPS-Daten fast starre Blöcke neben breiten und schmalen Verformungszonen. ${source('https://courses.ems.psu.edu/geosc10/node/2032','Penn State')} erklärt die Krustenwurzel.`,
    limits:'Beide Platten haben gekoppelte Materialreihen. Ihre Steifigkeit, Fließgrenze und Nachbarschaft bestimmen die Verkürzung. Die Belastung nimmt vom Kontakt ins Innere ab. Die Breite der betroffenen Zone ergibt sich aus der Verkürzung und dem Material. Ein Siebtel der zusätzlichen Dicke hebt die Oberfläche an, der Rest bildet die Krustenwurzel. Verformte Oberkruste kann sich entlang des Randes verteilen. Die Gleitfläche gibt eine mögliche Richtung vor. Druck entscheidet, ob Material daruntergleitet. Die Karte färbt ab 10 % zusätzlicher Dicke aus bleibender Stauchung ein. Der überhöhte Schnitt zeigt auch kleinere Verdickungen. Die farbige Zunge unter der Nachbarplatte veranschaulicht das unterschobene Volumen. Die Kilometerzahl benennt seinen Anteil am Vorschub. Die Werte sind Modellannahmen. Echte Höhen und einzelne Überschiebungen bleiben offen.',
    controls:'Material, Gleitfläche und seitlicher Transport gelten ab Beginn. Die Zeitpause friert auch den Abtrag ein. „Platten anhalten“ setzt beide Geschwindigkeiten auf null. Änderungen an Tempo oder Abtrag gelten ab dem gewählten Zeitpunkt und ersetzen spätere Eingriffe. Unter „Vergleich“ findest du die Beispiele und deinen letzten eigenen Lauf. „Zurücksetzen“ verwirft ihn.'
  }
]

export const rasterStudy = {
  id:'rastertest', title:'Wie entsteht ein falscher Keil?',
  question:'Dieser Zeichentest hat eine vorgegebene Form. Wie genau trifft ein grobes Messraster ihren südlichen Teil?',
  initial:{time:115, end:40, spacing:240, phase:0, control:true},
  frame:c=>({lon:c.time*8/R,lat:0,spanX:0.223,spanY:0.297,step:2}),
  solve:belt, draw:drawBelt,
  read(s,c) {
    const {extra,missed}=s.comparison
    const state=!s.inactive?'Beide Teile wachsen':s.lower.area>1e-6?'Südteil schrumpft':'Südteil verschwunden'
    const note=c.control?
      `Im Süden zeichnet das Raster ${number(extra)} km² dazu und lässt ${number(missed)} km² aus. Die Differenz beider Werte ist der Nettofehler.`:
      'Nördlich und südlich der Messgrenze wird die Fläche getrennt berechnet. Der Messabstand beeinflusst nur die Näherung.'
    return {
      status:'Rastertest · '+state,
      metrics:[['Süd · Vorgabe',number(s.lower.area),'km²'],['Süd · Raster',number(s.apparent),'km²'],
        ['Nettofehler',(s.error>=0.5?'+':'')+number(s.error),'km²']],
      legend:[['#eaa661','Wachstum'], ...(s.inactive && s.lower.area>0?[['#f6e2ae','Alte Spur']]:[]),
        ...(c.control?[['dash','Rasterrand'],['excess','Zu viel'],['missed','Fehlt']]:[])],
      note
    }
  },
  trial:'Halte die Zeit an und verschiebe nur das Messraster. Die Vorgabe bleibt gleich. Bei 40 Mio. Jahren Wachstumsdauer ist die südliche Spur nach 120 Mio. Jahren vollständig verschwunden. Das Raster kann trotzdem einen Keil melden.',
  evidence:`${source(extra+'#addingorogenies','Worldbuilding Pasta · Adding Orogenies')} trennt aktive und ehemalige Abschnitte. Der Rastertest prüft die Geometrie an einer künstlichen Trennlinie.`,
  limits:'Eine Formel gibt die Breite auf beiden Seiten vor. Nach der gewählten Wachstumsdauer nimmt die Breite im Süden bis auf null ab. Der Norden wächst weiter. Die Messpunkte werden absichtlich über die Grenze hinweg verbunden. Die Schraffur zeigt nur die Abweichungen im Süden. Der Test berechnet keine Plattenkollision.'
}
