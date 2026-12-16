import { bandRing } from './model.js'
import { cut } from './geometry.js'
import { axes, chart } from './scenario.js'
import { annotate } from './illustration.js'

// The same stops are used by the legend. Each fill represents the midpoint
// age of a formation interval. Picking uses the exact age in the model.
const stops = [[0,176,250,218],[20,41,199,194],[45,18,135,173],[70,41,77,145],[100,54,43,94]]
function ocean(age) {
  const i = stops.findIndex(a => age<=a[0])
  if (i===0) return '#b0fada'
  const a = stops[i-1], b = stops[i], f = (age-a[0])/(b[0]-a[0])
  return 'rgb('+a.slice(1).map((v,j) => Math.round(v+(b[j+1]-v)*f)).join(',')+')'
}

function graticule(view) {
  let d=''
  for (let x=-180; x<180; x+=15) d+=view.path([chart(x,-90),chart(x,90)],0,false,true)
  for (let y=-75; y<=75; y+=15) d+=view.path([chart(-180,y),chart(180,y)],0,false,true)
  return '<path id="gradnetz" d="'+d+'" stroke="#8abbd2" stroke-width=".8" opacity=".29"/>'
}

const lighting = `
  <radialGradient id="sonne" cx=".28" cy=".23" r=".85">
    <stop stop-color="#fff5da" stop-opacity=".085"/>
    <stop offset=".48" stop-color="#fff5da" stop-opacity="0"/>
    <stop offset="1" stop-color="#051328" stop-opacity=".28"/>
  </radialGradient>
  <radialGradient id="rand">
    <stop offset=".72" stop-color="#427d9d" stop-opacity="0"/>
    <stop offset=".94" stop-color="#427d9d" stop-opacity=".14"/>
    <stop offset=".99" stop-color="#6abae1" stop-opacity=".38"/>
    <stop offset="1" stop-color="#b3eeff" stop-opacity=".78"/>
  </radialGradient>`

function partAttributes(s,part) {
  let attributes=' data-source="'+s.id+'" data-part="'+part.id+'" data-area="'+part.area+'"'
  if (s.shielded) attributes+=' data-shielded="true"'
  if (s.older!==null) attributes+=' data-start="'+s.older+'" data-end="'+s.younger+'"'
  if (part.parent) attributes+=' data-parent="'+part.parent+'" data-separated="'+part.separatedAt+'"'
  return attributes
}

// An edge cut off by a continent is a material boundary. Draw only the
// surviving sections of the original line of equal age.
function isochron(view,source,rows) {
  const edge=rows.map(r=>[r.front+source.side*r.hi,r.u])
  if (!source.isochrons || source.shielded) return view.path(edge)
  let d='',segment=[]
  for (const [x,u] of edge) {
    if (Math.abs(x-cut(source.isochrons.far,u).lon)<1e-12) segment.push([x,u])
    else {
      if (segment.length>1) d+=view.path(segment)
      segment=[]
    }
  }
  return d+(segment.length>1 ? view.path(segment) : '')
}

// Subdued age tones distinguish inherited outer-plate strips from the
// younger inner ocean. The same current rings drive picking and the export.
function outerCrust(view,frame,layers) {
  let svg='<g id="aussenplatte" data-area="'+frame.remainingArea+'">'
  for (const plate of frame.plates) for (const item of plate.incoming) {
    const {source:s,parts}=item
    if (!parts.length) continue
    const dated=s.older!==null
    const selected=layers.watch===s.id
    const age=frame.t-(s.older+s.younger)/2
    const f=Math.max(0,Math.min(1,(age-40)/160))
    const colour='rgb('+[38-10*f,92-43*f,124-41*f].map(Math.round).join(',')+')'
    const fill=selected ? '#44d7c2' : layers.plates ? '#425c80'
      : dated && layers.age ? colour : '#1a374a'
    for (const part of parts) {
      const d=view.path(part.ring,0,true)
      if (!d) continue
      svg+='<path data-kind="outer-crust"'+partAttributes(s,part)+
        ' fill="'+fill+'" stroke="'+fill+'" stroke-width=".65" d="'+d+'"/>'
    }
  }
  if (layers.age && !layers.plates) {
    // Draw only actual isochrons, never a link across two separated pieces.
    let d=''
    for (const p of frame.plates) for (const {source,parts} of p.incoming) {
      if (source.older===null) continue
      for (const part of parts) {
        d+=isochron(view,source,part.rows)
      }
    }
    svg+='<path data-kind="old-isochron" stroke="#09263b" opacity=".48" stroke-width=".9" d="'+d+'"/>'
  }
  return svg+'</g>'
}

const hatch='<pattern id="schraffur" patternUnits="userSpaceOnUse" width="8" height="8">'+
  '<rect width="8" height="8" fill="#ec8052" opacity=".21"/>'+
  '<path d="M-1 1L1 -1M0 8L8 0M7 9L9 7" stroke="#ff9a64" stroke-width="1.8"/></pattern>'

// The archive is a separate, optional map annotation. A retired ring
// never participates in surface area, plate ownership or current picking.
function highlighted(view,frame,layers,probe) {
  const id=layers.watch || (probe?.kind==='exterior' && probe.id)
  if (!id) return ''
  const item=frame.plates.flatMap(p=>p.incoming).find(m=>m.source.id===id)
  if (!item) return ''
  const path=ring=>view.path(ring,0,true)
  let svg='<g id="krustenbilanz" data-source="'+id+'" data-original="'+item.source.original.area+
    '" data-remaining="'+item.remainingArea+'" data-consumed="'+item.consumedArea+'">'+
    '<metadata id="streifengeschichte">'+JSON.stringify(item.history)+'</metadata>'
  if (layers.watch && layers.showLoss && item.retired.length) {
    for (const part of item.retired) {
      const d=path(part.ring)
      if (d) svg+='<path data-kind="subducted"'+partAttributes(item.source,part)+
        ' data-from="'+part.from+'" data-to="'+part.to+'" fill="url(#schraffur)" d="'+d+'"/>'
    }
    const outline=path(item.source.original.ring)
    if (outline) svg+='<path data-kind="former-extent" stroke="#ffaf7a" stroke-dasharray="4 4" stroke-width="1.45" d="'+outline+'"/>'
  }
  for (const part of item.parts) {
    const d=path(part.ring)
    if (!d) continue
    svg+='<path stroke="#082a38" stroke-width="3.7" d="'+d+'"/>'+
      '<path data-kind="remainder" data-part="'+part.id+'" stroke="#bdfff1" stroke-width="1.9" d="'+d+'"/>'
  }
  return svg+'</g>'
}

function terrain(view,frame,plate,layers) {
  const {fragment:f,turn,side,bands} = plate
  const owner = side<0 ? '#57bdb8' : '#d99469'
  const floor = layers.plates ? owner : '#30576c'
  const land = layers.plates ? owner : '#dfd4aa'
  const core = layers.plates ? (side<0 ? '#388f8b' : '#b67550') : '#799571'
  const ring = data => view.path(data,turn,true)
  let svg = '<g id="'+f.name+'" data-plate="'+f.name+'">'
  svg += '<path data-kind="inherited" fill="'+floor+'" d="'+ring(plate.surface.inherited)+'"/>'
  for (const b of bands) {
    const age = frame.t - (b.older.birth+b.younger.birth)/2
    const fill = layers.plates ? owner : layers.age ? ocean(age) : '#248ca1'
    let d = ''
    for (let k=0; k<axes.length; k++) d+=view.path(bandRing(b,k),0,true)
    if (!d) continue
    // A subpixel stroke of the same colour prevents light seams between
    // individually antialiased adjacent polygons.
    svg += '<path data-kind="ocean" id="'+b.id+'" data-start="'+b.older.birth+'" data-end="'+b.younger.birth+
      '" fill="'+fill+'" stroke="'+fill+'" stroke-width=".65" d="'+d+'"/>'
  }
  if (!layers.plates && layers.age && bands.length) {
    let d=''
    for (const b of bands) for (const a of axes) d+=view.path(a,b.outer)
    svg+='<path d="'+d+'" stroke="#072c47" opacity=".23" stroke-width=".72"/>'
  }
  const continent = ring(plate.surface.ring)
  if (continent) svg+='<path data-kind="continent" d="'+continent+'" fill="'+land+'" stroke="#162d36" stroke-width="1.1"/>'
  if (layers.cores) {
    const craton = ring(f.craton)
    if (craton) svg+='<path data-kind="craton" d="'+craton+'" fill="'+core+'" stroke="#435e50" stroke-width="1"/>'
  }
  if (layers.belts && continent) {
    // Closed, nested contours of the local response. Shrinking a contour
    // also shrinks its selectable extent, including during erosion.
    for (const range of plate.ranges) {
      const d=ring(range.ring)
      if (!d) continue
      const kind=range.level ? 'crest' : 'belt'
      const colour=!range.level ? '#c78e52' : range.level<.7 ? '#a95932' : '#703b2a'
      svg+='<path data-kind="'+kind+'" data-since="'+range.since+'" data-level="'+range.level+
        '" data-state="'+(plate.speed && !range.pinned?'growth':'erosion')+'" fill="'+colour+'" d="'+d+'"/>'
    }
  }
  return svg+'</g>'
}

function collisionSurface(view,frame,layers) {
  const m=frame.impact
  if (!m) return ''
  const {block}=m
  const path=view.path(m.ring,0,true)
  const west=frame.plates[0]
  const transfer=frame.run.material ? ' data-plate="'+m.owner+'" data-basal="'+block.basal+
    '" data-rear="'+block.rear+'" data-rear-load="'+m.deficit*block.kmPerRad+
    '" data-rear-consumed="'+west.rearConsumedArea+'" data-rear-belt="'+m.rearArea+'"'+
    (m.attached?' data-attached-at="'+m.attachedAt+'"':'')+
    (m.opened?' data-opened-at="'+m.openedAt+'"':'') : ''
  const history=frame.events.filter(e=>e.distance!==undefined)
  let svg='<g id="kollision" data-block="'+block.id+'" data-offset="'+block.offset+
    '" data-shortening="'+m.shortenedArea+'" data-forearc="'+m.forearc+'" data-continental="'+m.continental+
    '" data-span="'+m.span+'" data-touching="'+m.touching+'" data-contact="'+m.connected+
    '" data-block-belt="'+m.blockArea+'" data-land-belt="'+m.landArea+'"'+transfer+'>'+
    '<metadata id="kontaktgeschichte">'+JSON.stringify(history)+'</metadata>'
  if (path) svg+='<path data-kind="microcontinent" data-plate="'+m.owner+'" data-material="'+block.id+
    '" data-area="'+block.original.area+'" stroke="#132e43" stroke-width="2.7" fill="'+
    (layers.plates?(m.attached?'#57bdb8':'#425c80'):'#f1bc72')+'" d="'+path+'"/>'
  if (layers.belts) for (const range of [...m.blockBelts,...m.landBelts,...m.rearBelts]) {
    const d=view.path(range.ring,0,true)
    if (!d) continue
    const rear=range.side==='rear'
    const growing=west.speed && (rear || !m.attached)
    const fill=rear ? (range.level===0?'#ffb35f':range.level<.7?'#e26f3f':'#9e4440')
      : range.level===0?'#d58142':range.level<.7?'#a34f30':'#6d3131'
    svg+='<path data-kind="'+(rear?'rear-belt':'collision-belt')+'" data-crust="'+range.side+'" data-level="'+range.level+
      '" data-area="'+range.area+'" data-state="'+(growing?'growth':'erosion')+
      '" fill="'+fill+'" stroke="'+fill+'" stroke-width=".5" d="'+d+'"/>'
  }
  if (path) svg+='<path data-kind="block-rim" d="'+path+'" stroke="#ffe0a2" stroke-width="1.25"/>'
  return svg+'</g>'
}

export function createSurface(svg) {
  let lastView, grid
  return function draw(view,frame,layers,probe) {
    const {cx,cy,radius,width,height} = view
    if (view!==lastView) {
      grid=graticule(view)
      lastView=view
      svg.setAttribute('viewBox','0 0 '+width+' '+height)
      svg.setAttribute('width',width)
      svg.setAttribute('height',height)
    }
    const circle = '<circle cx="'+cx+'" cy="'+cy+'" r="'+radius+'"'
    const outer = layers.plates ? '#425c80' : '#1a374a'
    svg.setAttribute('data-time',frame.t)
    svg.setAttribute('data-events',JSON.stringify(frame.run.changes.filter(e=>e.t<=frame.t)))
    svg.innerHTML = '<title>vectorTectonic · '+Math.round(frame.t*10)/10+' Mio. Jahre seit dem Aufbruch</title>'+
      '<defs>'+lighting+(layers.watch && layers.showLoss ? hatch : '')+'<clipPath id="sichtbar">'+circle+'/></clipPath></defs>'+
      '<g clip-path="url(#sichtbar)" fill="none" stroke-linecap="round" stroke-linejoin="round">'+
      circle+' data-kind="exterior" fill="'+outer+'"/>'+
      outerCrust(view,frame,layers)+frame.plates.map(p => terrain(view,frame,p,layers)).join('')+
      collisionSurface(view,frame,layers)+(layers.grid ? grid : '') + circle+' fill="url(#sonne)"/>'+circle+' fill="url(#rand)"/>'+
      highlighted(view,frame,layers,probe)+annotate(view,frame,layers,probe)+'</g>'
  }
}
