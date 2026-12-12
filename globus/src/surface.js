import { bandRing } from './model.js'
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

function terrain(view,frame,plate,layers) {
  const {fragment:f,turn,side,bands} = plate
  const owner = side<0 ? '#57bdb8' : '#d99469'
  const floor = layers.plates ? owner : '#30576c'
  const land = layers.plates ? owner : '#dfd4aa'
  const core = layers.plates ? (side<0 ? '#388f8b' : '#b67550') : '#799571'
  const ring = data => view.path(data,turn,true)
  let svg = '<g id="'+f.name+'" data-plate="'+f.name+'">'
  svg += '<path data-kind="inherited" fill="'+floor+'" d="'+ring(f.inherited)+'"/>'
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
  const continent = ring(f.ring)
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
        '" data-state="'+(plate.speed?'growth':'erosion')+'" fill="'+colour+'" d="'+d+'"/>'
    }
  }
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
      '<defs>'+lighting+'<clipPath id="sichtbar">'+circle+'/></clipPath></defs>'+
      '<g clip-path="url(#sichtbar)" fill="none" stroke-linecap="round" stroke-linejoin="round">'+
      circle+' data-kind="exterior" fill="'+outer+'"/>'+
      frame.plates.map(p => terrain(view,frame,p,layers)).join('')+
      (layers.grid ? grid : '') + circle+' fill="url(#sonne)"/>'+circle+' fill="url(#rand)"/>'+
      annotate(view,frame,layers,probe)+'</g>'
  }
}
