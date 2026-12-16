import { END, INTERVAL, fragments, microcontinent, speeds, transforms } from './scenario.js'
import { advanceMargin, bareMargin, profile } from './orogeny.js'
import { initialContact, materialProperties, nextTransition, changeBoundary } from './accretion.js'
import { initialCrust, openRear, subduct } from './subduction.js'
import { advanceContact, prepareBlock, sectionAt } from './collision.js'

const sites = fragments.map(profile)
const incoming = fragments.map(f=>initialCrust(f))
const indexOf = side => side<0 ? 0 : 1

function initialState(block) {
  const plates=fragments.map((fragment,i)=>{
    const barrier=i===0 && block
    // Feed the ordinary arc until its own cross-section stops subducting.
    // A distant block must have no influence before the encounter.
    const margin=barrier ? sites[i].map(s=>{
      if (!s || s.u<block.south || s.u>block.north) return s
      return {...s,limit:s.normal*sectionAt(block,s.u).touch}
    }) : sites[i]
    return {side:fragment.side,fragment,speed:0,factor:0,turn:0,
      samples:bareMargin(margin),firstUplift:null,incoming:barrier?block.incoming:incoming[i]}
  })
  const contact=initialContact(block)
  return {t:0,plates,contact,opening:0,axisDistance:0,seams:[],connected:false,events:[]}
}

// Process a change of drive at a single instant. Simultaneous changes form
// one event so they cannot produce a spurious stop between two moving plates.
function changeDrive(state,factors) {
  const {t}=state, events=state.events.slice()
  const contact=changeBoundary(state.contact,-state.plates[0].turn,t,events)
  const plates=state.plates.map((p,i)=>{
    const west=i===0 && contact
    const jammed=!!(west && contact.attachedAt===null && -p.turn>=contact.block.lock-1e-12)
    const held=!!(west && contact.attachedAt!==null && contact.openedAt===null)
    const factor=factors[i], speed=speeds[i]*factor*(held?0:jammed?microcontinent.jammedSpeed:1)
    const incoming=west && contact.openedAt===t ? openRear(p.incoming,t,-p.turn) : p.incoming
    if (p.factor===factor && p.speed===speed && incoming===p.incoming && p.held===held && p.jammed===jammed) return p
    const type=!speed ? 'stopped' : !p.speed ? 'started' : 'speed'
    if (factor!==p.factor) events.push({t,type:held?'drive':type,side:p.side,speed,drive:speeds[i]*factor})
    // At the first contact itself the incipient range still has zero area.
    if (p.firstUplift!==null && !!p.speed!==!!speed && p.samples.some(s=>s?.load>0)) {
      events.push({t,type:speed?'rebuilding':'erosion',side:p.side})
    }
    return {...p,speed,factor,jammed,held,incoming}
  })
  return {...state,contact,plates,events}
}

// Deposit only while plates separate. An intervention closes the previous
// strip. This keeps dates on opposite sides of a pause strictly separate.
function deposit(state,to,rate) {
  if (!rate) return state.seams
  const seams=state.seams.slice()
  const edge = birth => ({birth,half:(state.opening+(birth-state.t)*rate)/2})
  let older=edge(state.t)
  while (older.birth<to) {
    const younger=edge(Math.min(to,older.birth+INTERVAL))
    seams.push({older,younger})
    older=younger
  }
  return seams
}

// Advance material from the last checkpoint. Between inputs, the velocities
// are constant, so contact events have exact crossing times, independent of
// the display frame rate. A geological event changes the corresponding
// cross-section's evolution even if an entire interval is skipped on screen.
function advance(state,t) {
  if (state.t===t) return state
  const dt=t-state.t
  const events=state.events.slice()
  const plates=state.plates.map(p=>{
    const turn=p.turn+p.side*p.speed*dt
    const samples=advanceMargin(p.samples,p.speed,state.t,t)
    let firstUplift=p.firstUplift
    if (firstUplift===null) {
      let first
      for (const s of samples) {
        if (s && s.since!==null && (!first || s.since<first.since)) first=s
      }
      if (first) {
        firstUplift=first.since
        events.push({t:firstUplift,type:'uplift',side:p.side,local:first.site.x,u:first.site.u})
      }
    }
    const incoming=subduct(p.incoming,p.side*p.turn,p.speed,state.t,t)
    return {...p,turn,samples,firstUplift,incoming}
  })
  const west=state.plates[0]
  const contact=advanceContact(state.contact,-west.turn,-plates[0].turn,state.t,t,events,speeds[0]*west.factor)
  const rate=plates[0].speed+plates[1].speed
  const opening=plates[1].turn-plates[0].turn
  let connected=true
  for (const [segment,[a,b]] of transforms.entries()) {
    const gap=Math.abs(a[0]-b[0])
    if (opening<gap-1e-12) connected=false
    if (rate && state.opening<gap-1e-12 && opening>=gap-1e-12) {
      const when=Math.min(t,state.t+(gap-state.opening)/rate)
      events.push({t:when,type:'joined',segment})
    }
  }
  events.sort((a,b)=>a.t-b.t)
  const axisDistance=state.axisDistance+Math.abs(plates[1].speed-plates[0].speed)*dt/2
  return {t,plates,contact,opening,axisDistance,seams:deposit(state,t,rate),connected,events}
}

function checkTime(t) {
  if (!Number.isFinite(t) || t<0 || t>END) throw new RangeError('Zeit außerhalb des Szenarios')
}

function checkDrive(t,side,factor) {
  checkTime(t)
  if (![1,-1].includes(side) || !Number.isFinite(factor) || factor<0 || factor>2) {
    throw new RangeError('Ungültiger Plattenantrieb')
  }
}

// The only external history consists of user interventions. Derived states
// are immutable checkpoints. Replaying a different branch never changes an
// already sampled state, even on a seek backwards across an intervention.
export class Simulation {
  constructor(changes=[],blockOffset=null,material=null) {
    this.material=material===null?null:materialProperties(material)
    this.blockOffset=blockOffset
    this.block=blockOffset===null ? null : prepareBlock(blockOffset,this.material)
    this.changes=changes.map(({t,side,factor})=>{
      checkDrive(t,side,factor)
      return {t,side,factor}
    }).sort((a,b)=>a.t-b.t || a.side-b.side)
    this.checkpoints=[]
    let state=initialState(this.block)
    const factors=[1,1]
    let i=0, t=0, automatic=false
    for (;;) {
      while (i<this.changes.length && this.changes[i].t===t) {
        const input=this.changes[i++]
        factors[indexOf(input.side)]=input.factor
      }
      if (automatic || !this.checkpoints.length || state.plates.some((p,j)=>p.factor!==factors[j])) {
        state=changeDrive(advance(state,t),factors)
        this.checkpoints.push(state)
      }
      // Split even a single long seek at full contact, transfer and
      // activation. Apply a simultaneous user intervention only once.
      const transition=nextTransition(state)
      const next=this.changes[i]?.t ?? Infinity
      // Coalesce roundoff at the run horizon just as at a simultaneous
      // intervention. Never advance past END or manufacture a tiny last cut.
      const limit=Math.min(next,END)
      automatic=transition<=limit+1e-10
      if (!automatic && !Number.isFinite(next)) break
      t=automatic && transition<limit-1e-10 ? transition : limit
    }
  }

  withDrive(t,side,factor) {
    checkDrive(t,side,factor)
    const changes=this.changes.filter(c=>c.t!==t || c.side!==side)
    const previous=changes.findLast(c=>c.t<t && c.side===side)?.factor ?? 1
    if (factor!==previous) changes.push({t,side,factor})
    return new Simulation(changes,this.blockOffset,this.material)
  }

  withBlock(offset) {
    return new Simulation(this.changes,offset,this.material)
  }

  withMaterial(material) {
    return new Simulation(this.changes,this.blockOffset,material)
  }

  get transfer() {
    return this.checkpoints.at(-1).contact
  }

  // Distances behind M1 start at the outer edge, and their clock starts
  // only when the new trench opens, never at the earlier docking event.
  rearReached(distance,{crossing=false}={}) {
    const t=this.transfer?.openedAt
    if (t==null) return null
    if (!crossing && distance<=1e-12) return t
    return this.reached(-1,this.block.detach+distance,{crossing})
  }

  at(t) {
    checkTime(t)
    return this.checkpoints.findLast(p=>p.t<=t)
  }

  stateAt(t) {
    return advance(this.at(t),t)
  }

  // The axis at side 0 moves with the mean velocity of its two neighbours.
  turn(side,t) {
    const state=this.at(t)
    const angle=p=>p.turn+p.side*p.speed*(t-state.t)
    return side ? angle(state.plates[indexOf(side)]) : (angle(state.plates[0])+angle(state.plates[1]))/2
  }

  // First arrival of an outer trench (±1) or of half the total opening (0).
  // An idle interval contributes neither distance nor new crust.
  reached(side,distance,{crossing=false}={}) {
    for (let i=0; i<this.checkpoints.length; i++) {
      const state=this.checkpoints[i]
      const until=this.checkpoints[i+1]?.t ?? END
      const plate=state.plates[indexOf(side)]
      const start=side ? plate.turn*side : state.opening/2
      const rate=side ? plate.speed : (state.plates[0].speed+state.plates[1].speed)/2
      const end=start+(until-state.t)*rate
      // A point exactly under a stopped trench remains visible until the
      // next advancing interval. First contact itself can precede that.
      if (!rate || (crossing ? end<=distance+1e-12 : end<distance-1e-12)) continue
      return Math.min(until,state.t+Math.max(0,distance-start)/rate)
    }
    return null
  }
}

export const baseline=new Simulation()
