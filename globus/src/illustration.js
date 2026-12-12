import { atRidge, atTrench, bandRing, coordinates, scars, track } from './model.js'
import { axes, DEG, initialBoundary, RADIUS, rift } from './scenario.js'
import { round } from './projection.js'
import { mountainAt } from './orogeny.js'

const xy = (x,y) => round(x)+' '+round(y)
const stroke = (d,colour,width,extra='') => !d ? '' :
  '<path d="'+d+'" stroke="'+colour+'" stroke-width="'+round(width)+'" '+extra+'/>'
const dark = '#0a2335'

// The line runs from south to north. Teeth are on the overriding side,
// pointing east for Noria and west for Talas. Space them in screen units.
function teeth(view,plate,unit) {
  const samples = view.polyline(plate.trench)
  let d='', gap = 9*unit
  for (let i=1; i<samples.length; i++) {
    const a = samples[i-1], b = samples[i]
    if (a.z<=0 || b.z<=0) continue
    const length = Math.hypot(b.x-a.x,b.y-a.y)
    if (!length) continue
    const dx = (b.x-a.x)/length, dy = (b.y-a.y)/length
    while (gap<=length) {
      const x = a.x+gap*dx, y = a.y+gap*dy
      const w = 4*unit, h = 6.5*unit*plate.side
      d+='M'+xy(x-w*dx,y-w*dy)+' '+xy(x+dy*h,y-dx*h)+' '+xy(x+w*dx,y+w*dy)+'Z'
      gap+=19*unit
    }
    gap-=length
  }
  return d
}

function boundaries(view,frame,unit) {
  let svg = '<g id="plattengrenzen">'
  const trace = (d,ink,width,kind) => stroke(d,dark,(width+1.9)*unit,'opacity=".68"')+
    stroke(d,ink,width*unit,'data-kind="'+kind+'"')
  for (const plate of frame.plates) {
    const d = view.path(plate.trench)
    if (!plate.speed) {
      svg+=stroke(d,'#aec2cc',1.45*unit,'data-kind="quiet" stroke-dasharray="4 5"')
      continue
    }
    const triangles = teeth(view,plate,unit)
    svg+=trace(d,'#8dc6ff',1.8,'trench')
    if (triangles) svg+='<path d="'+triangles+'" fill="#8dc6ff" stroke="#122d43" stroke-width=".65"/>'
  }
  if (frame.opening>0) {
    for (const p of frame.plates) {
      const margin = view.path(p.fragment.flank,p.turn)
      svg+=trace(view.path(rift,p.turn)+margin,'#fff0c7',1.15,'margin')
    }
    for (const {traces} of scars(frame)) {
      for (const path of traces) svg+=stroke(view.path(path),dark,1.15*unit,
        'data-kind="trace" opacity=".66" stroke-dasharray="'+2.5*unit+' '+3.5*unit+'"')
    }
  }
  if (!frame.spreading) {
    svg+=stroke(view.path(initialBoundary,frame.center),'#a6b9bf',1.8*unit,'data-kind="quiet" stroke-dasharray="4 5"')
  } else if (!frame.opening) {
    svg+=trace(view.path(initialBoundary),'#ff7044',2.55,'ridge')
  } else {
    for (const path of axes) svg+=trace(view.path(path,frame.center),'#ff7044',2.55,'ridge')
    for (const {active} of scars(frame)) svg+=trace(view.path(active),'#ffda80',2.4,'transform')
  }
  return svg+'</g>'
}

function arrows(view,frame,unit,labels) {
  let apart='', toward=''
  function arrow({p,velocity},sign,length) {
    const a = view.screen(p)
    const v = view.vector(velocity.clone().normalize())
    const magnitude = Math.hypot(v.x,v.y)
    if (a.z<.16 || magnitude<view.radius*.27) return ''
    const dx=v.x*sign/magnitude, dy=v.y*sign/magnitude
    const place = (r,s) => xy(a.x+unit*(r*dx-s*dy),a.y+unit*(r*dy+s*dx))
    const tip = length>0 ? 9+length : -6, start = length>0 ? 9 : tip+length
    const x1=a.x+unit*dx*start, x2=a.x+unit*dx*tip
    const y1=a.y+unit*dy*start, y2=a.y+unit*dy*tip
    if (labels.some(l=>l.left<=Math.max(x1,x2)+6 && l.right>=Math.min(x1,x2)-6 &&
      l.y<=Math.max(y1,y2)+12 && l.y>=Math.min(y1,y2)-12)) return ''
    return 'M'+place(start,0)+' '+place(tip,0)+'M'+place(tip-5,4)+' '+place(tip,0)+' '+place(tip-5,-4)
  }
  for (const lat of [-47,-24,-6,13,28,42,57,70]) {
    const m=atRidge(Math.sin(lat*DEG),frame.t,frame.run)
    for (const side of [-1,1]) apart+=arrow(m,side,2+.44*m.velocity.length())
  }
  for (const {side} of frame.plates) {
    for (const lat of [-27,5,32,55]) {
      const m=atTrench(side,Math.sin(lat*DEG),frame.t,frame.run)
      // Incoming outer crust as seen from the moving trench.
      toward+=arrow(m,side,-(8+.48*m.velocity.length()))
    }
  }
  return '<g id="bewegung">'+stroke(apart+toward,dark,3.8*unit,'opacity=".74"')+
    stroke(apart,'#f8fffb',1.9*unit)+stroke(toward,'#c7e4ff',1.8*unit)+'</g>'
}

function origin(view,frame,unit) {
  const outline = (d,col) => {
    const dash='stroke-dasharray="'+5*unit+' '+4*unit+'"'
    return stroke(d,dark,3*unit,dash+' opacity=".65"')+stroke(d,col,1.3*unit,dash)
  }
  let svg = '<g id="ausgangslage">'
  for (const {fragment:f} of frame.plates) {
    svg+=outline(view.path(f.coast),'#fff2c8')
    svg+=outline(view.path(f.trench),'#a6d7ff')
  }
  svg+=outline(view.path(initialBoundary),'#ffae8c')
  return svg+'</g>'
}

// In the bay view tie each explanation to its own moving boundary.
function callout(view,p,side,text,short,ink) {
  const {x,y}=view.screen(p)
  const wide=view.width>=690
  const w=wide ? 164 : 92, h=wide ? 30 : 26
  const cx=Math.max(w/2+10,Math.min(view.width-w/2-10,x+side*(wide ? 165 : 72)))
  const cy=Math.max(h/2+8,y-Math.min(view.height*.17,wide ? 100 : 65))
  const line='M'+xy(x,y)+' '+xy(cx,cy)
  return '<g fill="'+ink+'" data-focus="'+(side<0?'trench':'ridge')+'">'+stroke(line,dark,2.7)+stroke(line,ink,1.3)+
    '<circle cx="'+round(x)+'" cy="'+round(y)+'" r="4.3" stroke="'+dark+'" stroke-width="1.5"/>'+
    '<rect x="'+round(cx-w/2)+'" y="'+round(cy-h/2)+'" width="'+w+'" height="'+h+
    '" rx="6" fill="#102536" stroke="'+ink+'" stroke-opacity=".65"/>'+
    '<text x="'+round(cx)+'" y="'+round(cy)+'" dy=".35em" font-family="system-ui,sans-serif" '+
    'font-weight="600" font-size="'+(wide ? 13 : 11)+'" text-anchor="middle">'+(wide ? text : short)+'</text></g>'
}

// Each surviving piece is monotone in u. A midpoint on an interior
// cross-section stays in its own polygon, even on a deeply curved strip.
const km2=new Intl.NumberFormat('de-DE',{maximumFractionDigits:0})
function remnantLabels(view,frame,id,occupied) {
  const item=frame.plates.flatMap(p=>p.incoming).find(m=>m.source.id===id)
  if (!item || item.parts.length<2 || view.width<330) return ''
  const {side}=item.source
  const compact=view.width<580, size=compact?11:13, length=compact?22:43
  let svg=''
  for (const {id,rows,area} of item.parts) {
    if (view.radius*Math.sqrt(area)/RADIUS<5) continue
    const u=(rows[0].u+rows.at(-1).u)/2
    const i=rows.findIndex(r=>r.u>=u)
    const a=rows[i-1],b=rows[i]
    const middle=r=>r.front+side*(r.lo+r.hi)/2
    const lon=middle(a)+(middle(b)-middle(a))*(u-a.u)/(b.u-a.u)
    const {x,y,z}=view.location([lon,u])
    if (z<.25 || y<22 || y>view.height-22 || occupied.some(v=>Math.abs(v.y-y)<size+9)) continue
    const dir=view.location([lon+side*.01,u]).x>x ? 1 : -1
    const end=x+dir*length, edge=end+dir*(compact?83:99)
    if (Math.min(x,edge)<5 || Math.max(x,edge)>view.width-5 ||
        Math.hypot(edge-view.cx,y-view.cy)>view.radius-6) continue
    occupied.push({y,left:Math.min(x,edge),right:Math.max(x,edge)})
    const path='M'+xy(x,y)+' '+xy(end,y)
    svg+='<g data-kind="fragment-label" data-part="'+id+'" fill="#d3fff6">'+
      stroke(path,dark,3)+stroke(path,'#a4f5e7',1.25)+
      '<circle cx="'+round(x)+'" cy="'+round(y)+'" r="3" stroke="'+dark+'" stroke-width="1.25"/>'+
      '<text x="'+round(end+dir*6)+'" y="'+round(y)+'" dy=".35em" text-anchor="'+(dir>0?'start':'end')+
      '" font-family="system-ui,sans-serif" font-size="'+size+'" font-weight="600" '+
      'paint-order="stroke" stroke="#102c3f" stroke-width="3">'+km2.format(area)+' km²</text></g>'
  }
  return svg
}

export function annotate(view,frame,layers,probe) {
  const unit=Math.min(1.3,Math.max(.74,view.radius/320))
  const selected=track(probe,frame.t,frame.run)
  let svg = ''
  if (selected && probe.kind==='ocean') {
    const band=frame.plates.find(p=>p.side===probe.side).bands.find(b=>b.id===probe.id)
    if (band) {
      const ring=bandRing(band,probe.segment)
      const d=view.path([...ring,ring[0]])
      svg+=stroke(d,dark,3.4)+stroke(d,'#fffbe5',1.7)
    }
  }
  if (layers.origin && frame.t) svg+=origin(view,frame,unit)
  if (layers.edges) svg+=boundaries(view,frame,unit)
  const labels=[]
  if (layers.watch && layers.labels && !selected) svg+=remnantLabels(view,frame,layers.watch,labels)
  if (layers.motion) svg+=arrows(view,frame,unit,labels)
  if (layers.labels) {
    for (const {fragment:f,turn} of frame.plates) {
      const v=view.location(f.anchor,turn)
      if (v.z<.27 || v.y<11*unit || v.y>view.height-11*unit || v.x<36*unit || v.x>view.width-36*unit) continue
      svg+='<text x="'+round(v.x)+'" y="'+round(v.y)+'" opacity="'+Math.min(1,(v.z-.27)*5)+
        '" text-anchor="middle" dy=".35em" font-family="system-ui,sans-serif" font-weight="600" font-size="'+
        round(13*unit)+'" letter-spacing=".14em" paint-order="stroke" stroke="#102c31" stroke-opacity=".56" '+
        'stroke-width="3" fill="#fffff8">'+f.name.toUpperCase()+'</text>'
    }
  }
  if (view.north && layers.edges && layers.labels && !probe) {
    const west=frame.plates[0].speed>0
    const trench=atTrench(-1,Math.sin(60*DEG),frame.t,frame.run).p
    const ridge=atRidge(Math.sin(66*DEG),frame.t,frame.run).p
    svg+='<g id="nordbucht">'+
      callout(view,trench,-1,west?'Alter Boden taucht ab':'Der Graben ruht',west?'Subduktion':'Graben ruht','#a7d6ff')+
      callout(view,ridge,1,frame.spreading?'Neuer Boden entsteht':'Der Rücken ruht',
        frame.spreading?'Spreizung':'Achse ruht',frame.spreading?'#ffa07b':'#c6d0d6')+'</g>'
  }
  if (selected && probe.kind==='uplift') {
    // Leave the interior clear so that even a narrow growing belt is visible.
    const {x,y,z}=view.screen(selected)
    if (z<=0) return svg
    const plate=frame.plates.find(p=>p.side===probe.side)
    const belt=mountainAt(plate,probe.local,probe.u)
    const width=belt?.width ?? 0
    const amount=width<.5 ? 'unter 1' : Math.round(width)
    const status=!width ? (plate.speed ? 'Erster Aufbau' : 'Aufbau ruht')
      : (plate.speed ? 'Aufbau' : 'Abtragung')+' · '+amount+' km breit'
    return svg+'<g id="aufbau" data-width="'+width+'" data-plate-name="'+plate.fragment.name+
      '" transform="translate('+xy(x,y)+')"><title>'+plate.fragment.name+' · '+status+'</title>'+
      '<circle r="10" stroke="#1b2b35" stroke-width="4"/><circle r="10" stroke="#fff5d5" stroke-width="2"/>'+
      '<path d="M0 -10V-27" stroke="#1b2b35" stroke-width="2"/>'+
      '<rect x="-84" y="-53" width="168" height="27" rx="6" stroke="#ffd99b" fill="#152938"/>'+
      '<text y="-35" fill="#ffdfa1" font-size="12" font-family="system-ui,sans-serif" font-weight="600" '+
      'text-anchor="middle">'+status+'</text></g>'
  }
  if (selected) {
    // When comparing with the original geometry, show a material small
    // circle or the migration of the selected boundary, never a screen chord.
    if (layers.origin && frame.t && probe.kind!=='exterior' && probe.kind!=='pole') {
      const start=track(probe,probe.birth??0,frame.run)
      const from=view.screen(start)
      const d=view.path([coordinates(start),coordinates(selected)])
      svg+=stroke(d,dark,3.8,'opacity=".72"')+stroke(d,'#fff6d8',1.65)
      if (from.z>0) svg+='<circle cx="'+round(from.x)+'" cy="'+round(from.y)+
        '" r="4" fill="#172f40" stroke="#fff6d8" stroke-width="1.5"/>'
    }
    const v=view.screen(selected)
    if (v.z>0) svg+='<g id="probe" transform="translate('+xy(v.x,v.y)+')">'+
      '<circle r="7.5" fill="#10242e" stroke="#fffce9" stroke-width="1.8"/>'+
      '<circle r="3.8" fill="#ff8252"/></g>'
  }
  return svg
}
