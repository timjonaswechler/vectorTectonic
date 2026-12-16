import { Quaternion, Vector3 } from 'three'
import { CENTER_LAT, DEG, END, chart } from './scenario.js'
import { basis, point } from './model.js'
import { cut } from './geometry.js'
import { createSurface } from './surface.js'
import { projection } from './projection.js'
import { download } from './download.js'

export function createGlobe(stage, onInspect, invalidate) {
  const globe = stage.querySelector('#globe')
  const paint = createSurface(globe)
  const x = new Vector3(1,0,0), y = new Vector3(0,1,0), z = new Vector3(0,0,1)
  const turn = (axis, degrees) => new Quaternion().setFromAxisAngle(axis, degrees*DEG)
  const facing = (lon,lat,roll) => turn(z,roll).multiply(turn(x,lat)).multiply(turn(y,-lon))
    .multiply(basis.clone().invert())
  const home = facing(4,CENTER_LAT,14)
  const orientation = home.clone()
  let zoom = 1, view, north = false, focusSide = 0, focusTurn, collisionFit
  let followBlock=false, focusBlock
  const maxZoom = 12
  const minZoom = .65

  function resize(redraw=true) {
    const {width,height}=stage.getBoundingClientRect()
    if (!width || !height) return
    if (collisionFit) zoom=Math.min(followBlock?maxZoom:10.5,collisionFit*width/Math.min(width,height))
    const radius=zoom * Math.min(width,height)*.469
    view = projection({orientation,width,height,radius,cx:width/2,cy:height/2})
    view.north = north
    stage.classList.toggle('magnified',zoom>1.05)
    stage.style.setProperty('--diameter', (radius * 2) + 'px')
    document.querySelector('#in').disabled = zoom === maxZoom
    document.querySelector('#out').disabled = zoom === minZoom
    if (redraw) invalidate()
  }
  function setZoom(value,anchor,focus=false) {
    collisionFit=null
    followBlock=false
    north=focus
    const before = !focusSide && anchor && view.spherePoint(anchor.x,anchor.y)
    zoom = Math.min(maxZoom,Math.max(minZoom,value))
    resize()
    if (!before) return
    const after = view.spherePoint(anchor.x,anchor.y)
    if (!after) return
    // Keep the material under the pointer fixed when zooming into a bay.
    orientation.multiply(new Quaternion().setFromUnitVectors(before,after)).normalize()
    resize()
  }
  function homeView() {
    focusSide=0
    orientation.copy(home)
    setZoom(1)
  }
  function northView() {
    focusSide=0
    orientation.copy(facing(-29,58,-16))
    setZoom(2.15,null,true)
  }
  // Keep the entire original footprint in frame, even once none of its
  // material remains. Camera placement depends only on the chosen geometry.
  function locateStrip(source) {
    focusSide=0
    const lat=(Math.asin(source.south)+Math.asin(source.north))/2
    const u=Math.sin(lat)
    const lon=(cut(source.near,u).lon+cut(source.far,u).lon)/2
    const center=point([lon,u])
    const dot=Math.max(0,Math.min(...source.original.ring.map(v=>center.dot(point(v)))))
    orientation.copy(facing(lon/DEG,lat/DEG,0))
    setZoom(Math.min(source.rear?9:3,.8/Math.sqrt(1-dot*dot)))
  }
  // Use one view throughout the experiment. Fit both the initial rim and
  // the outside segments of the trench at their furthest displacement.
  function showCollision(block,run,accretion) {
    focusSide=0
    north=false
    followBlock=accretion
    if (followBlock) {
      focusBlock=null
      return invalidate()
    }
    const shift=run.turn(-1,END)
    const left=Math.min(...block.rows.map(q=>Math.min(q.F,q.T+shift)))
    const right=Math.max(...block.rows.map(q=>q.C))
    const mid=(Math.asin(block.north)+Math.asin(block.south))/2
    orientation.copy(facing((left+right)/(2*DEG),mid/DEG,0))
    collisionFit=.88/(.469*Math.cos(mid)*(right-left))
    resize()
  }
  // Frame the approaching continent, then hold the camera still so that
  // post-transfer motion is visible. Follow only long excursions of M1.
  function frameBlock(m) {
    if (focusBlock?.block===m.block && focusBlock.shift===m.shift &&
        focusBlock.rows[0].coast===m.rows[0].coast) return
    focusBlock=m
    const {block}=m
    const left=Math.min(...block.far.map(p=>p[0]))
    const right=Math.max(...block.near.map(p=>p[0]))+.6*DEG
    const edge=Math.max(right,...m.rows.map(r=>r.coast))
    const center=(left+edge)/2-Math.max(0,m.shift-2.5*DEG)
    const mid=(Math.asin(block.north)+Math.asin(block.south))/2
    orientation.copy(facing(center/DEG,mid/DEG,0))
    collisionFit=.79/(.469*Math.cos(mid)*(edge-left))
    resize(false)
  }
  function showUplift(side) {
    focusSide=side
    focusTurn=undefined
    setZoom(2.35)
  }
  function rotate(dx,dy) {
    followBlock=false
    collisionFit=null
    focusSide=0
    north=false
    orientation.premultiply(turn(y, dx)).premultiply(turn(x, dy)).normalize()
    resize()
  }
  function draw(frame,layers,probe) {
    if (!view) return
    if (followBlock && layers.collision?.accretion && frame.impact) frameBlock(frame.impact)
    // Centre on the material point that actually triggered the event.
    // Rewinding before its onset or dragging the globe releases the camera.
    if (probe || !layers.belts) focusSide=0
    const event=focusSide && frame.events.find(e=>e.type==='uplift' && e.side===focusSide)
    if (!event) focusSide=0
    else {
      const shift=frame.run.turn(focusSide,frame.t)
      if (shift!==focusTurn) {
        focusTurn=shift
        orientation.copy(facing((event.local+shift)/DEG,Math.asin(event.u)/DEG,0))
        resize(false)
      }
    }
    paint(view,frame,layers,event ? {...event,kind:'uplift'} : probe)
    const center=view.location(chart(0,CENTER_LAT),frame.center)
    stage.querySelector('#bay').hidden = north
    stage.querySelector('#return').hidden = !north && !focusSide && center.z > .1 && center.x > 0 &&
      center.x < view.width && center.y > 0 && center.y < view.height
  }
  function save() {
    const svg = globe.cloneNode(true)
    for (const attr of ['id','class','tabindex','role','aria-label']) svg.removeAttribute(attr)
    const source = new XMLSerializer().serializeToString(svg)
    download(source,'image/svg+xml','vectorTectonic-'+Number(svg.dataset.time).toFixed(1)+'-Mio-Jahre.svg')
  }

  const pointers = new Map()
  let dragging = false, start, label
  const distance = () => {
    const [a,b] = [...pointers.values()]
    return Math.hypot(a.x-b.x,a.y-b.y)
  }
  const position = e => {
    // Account for fractional layout offsets and any SVG viewport scaling.
    return new DOMPoint(e.clientX,e.clientY).matrixTransform(globe.getScreenCTM().inverse())
  }
  globe.addEventListener('pointerdown', e => {
    if (e.button !== 0 || pointers.size >= 2) return
    label = e.target.closest('[data-focus]')?.dataset.focus
    globe.setPointerCapture(e.pointerId)
    const p = position(e)
    pointers.set(e.pointerId,p)
    start = p
    dragging = pointers.size > 1
  })
  globe.addEventListener('pointermove', e => {
    const prev = pointers.get(e.pointerId)
    if (!prev) return
    const p = position(e)
    const old = pointers.size === 2 ? distance() : null
    if (Math.hypot(p.x-start.x,p.y-start.y) > 4) dragging = true
    if (!dragging) return
    globe.classList.add('dragging')
    pointers.set(e.pointerId,p)
    if (old !== null) {
      if (old > 1) {
        const [a,b]=[...pointers.values()]
        setZoom(zoom * distance()/old,{x:(a.x+b.x)/2,y:(a.y+b.y)/2})
      }
    } else {
      const rate = 60/view.radius
      rotate((p.x-prev.x)*rate,(p.y-prev.y)*rate)
    }
  })
  function release(e) {
    if (!pointers.has(e.pointerId)) return
    pointers.delete(e.pointerId)
    if (!pointers.size) globe.classList.remove('dragging')
    if (e.type !== 'pointerup' || dragging) return
    const marker = label && globe.querySelector('[data-focus="'+label+'"] circle')
    const { x, y } = marker ? {x:marker.cx.baseVal.value, y:marker.cy.baseVal.value} : position(e)
    onInspect(view.spherePoint(x,y), (e.pointerType === 'touch' ? 6 : 3.2)/view.radius)
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) globe.addEventListener(type, release)
  globe.addEventListener('wheel', e => {
    e.preventDefault()
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : 1)
    setZoom(zoom * Math.exp(-Math.max(-100, Math.min(delta,100)) * .0025),position(e))
  }, { passive: false })

  globe.addEventListener('keydown', e => {
    const keys = {
      ArrowLeft: () => rotate(-5,0), ArrowRight: () => rotate(5,0),
      ArrowUp: () => rotate(0,-5), ArrowDown: () => rotate(0,5),
      '+': () => setZoom(zoom*1.25), '-': () => setZoom(zoom/1.25),
      Home: homeView, Enter: () => onInspect(view.spherePoint(view.cx,view.cy), 3.2/view.radius)
    }
    if (Object.hasOwn(keys,e.key)) {
      e.preventDefault()
      keys[e.key]()
    }
  })
  new ResizeObserver(resize).observe(stage)
  resize()
  return { draw, save, homeView, northView, locateStrip, showCollision, showUplift, get north() { return north }, zoomBy: factor => setZoom(zoom*factor) }
}
