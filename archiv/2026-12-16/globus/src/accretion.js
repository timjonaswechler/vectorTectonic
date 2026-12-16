import { RADIUS, microcontinent as rock, speeds } from './scenario.js'

const EPS=1e-12
const mid=block=>Math.sin((Math.asin(block.north)+Math.asin(block.south))/2)

// These are dimensionless model inputs, independent of start position,
// drive history and the eventual outcome. No time can be supplied here.
export function materialProperties({basal,rear}) {
  for (const [key,x] of Object.entries({basal,rear})) {
    if (!Number.isFinite(x) || x<rock[key].min || x>rock[key].max) {
      throw new RangeError('Ungültiger Materialwert für '+key)
    }
  }
  return {basal,rear}
}

// With all sections closed the lost continental footprint is linear in
// advance: R² integral (d - land(u)) du. Solve for the first distance at
// which it reaches a multiple of M1's area. The last open tip is a second,
// independent condition. Both limits depend on the actual polygon.
export function transferLimits(block,rows,lock,material) {
  const {basal,rear}=material??{basal:rock.basal.reference,rear:rock.rear.example}
  const span=RADIUS*(Math.asin(block.north)-Math.asin(block.south))
  const width=block.original.area/span
  const kmPerRad=RADIUS**2*(block.north-block.south)/span
  let integral=0
  for (let i=1;i<rows.length;i++) {
    const a=rows[i-1],b=rows[i]
    integral+=(a.land+b.land)*(b.u-a.u)/2
  }
  const mean=integral/(block.north-block.south)
  return {width,kmPerRad,basal,rear,
    detach:Math.max(lock,mean+basal*width/kmPerRad),
    resistance:rear*width/kmPerRad}
}

export function initialContact(block) {
  return block && {block,loads:[],attachedAt:null,openedAt:null,deficit:0,rearLoad:0}
}

// Integrate only as far as the next change of boundary conditions. A stalled
// plate can still have an imposed drive. Removing it also stops loading the
// rear margin. Only actual displacement is used in the crustal budget.
export function nextTransition(state) {
  const {contact,t}=state
  const west=state.plates[0]
  if (!contact || contact.openedAt!==null || !west.factor) return Infinity
  const {block,attachedAt,deficit}=contact
  if (attachedAt!==null) return t+(block.resistance-deficit)/(speeds[0]*west.factor)
  return t+((west.jammed?block.detach:block.lock)+west.turn)/west.speed
}

export function changeBoundary(contact,d,t,events) {
  if (!contact || contact.openedAt!==null) return contact
  const {block,attachedAt,deficit}=contact
  if (attachedAt===null) {
    if (d<block.detach-EPS) return contact
    // The entire block changes owner at once. The middle of its former
    // contact is the location to focus in the event log.
    events.push({type:'accretion',t,side:-1,u:mid(block),distance:d,material:block.id})
    return {...contact,attachedAt:t}
  }
  if (deficit<block.resistance-EPS) return contact
  events.push({type:'jump',t,side:-1,u:mid(block),distance:d,material:block.id})
  return {...contact,openedAt:t,deficit:block.resistance}
}

// After docking the inner boundary is a fossil suture. Old relief erodes
// even when motion resumes. Only the outboard trench can then build relief.
export function advanceAttached(contact,dt,drive,advance) {
  const decay=Math.exp(-dt/rock.decay)
  const {block,deficit,openedAt,rearLoad,loads}=contact
  return {...contact,
    loads:loads.map(s=>({...s,weight:s.weight*decay})),
    deficit:openedAt===null?Math.min(block.resistance,deficit+drive*dt):deficit,
    rearLoad:advance>0?rearLoad+advance:rearLoad*decay}
}
