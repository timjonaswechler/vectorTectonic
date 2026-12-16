// Two elasto-plastic margins in series. z is the retreat of a surface
// front relative to its undeformed position. All lengths are in km.
// These dimensionless material ratios are laboratory controls, not measured
// constants. Elastic stiffness is inversely proportional to specimen width.
import { WIDTH } from './contact.js'
import { R } from './sphere.js'

export const materials={
  soft:   { label:'Weich', modulus:0.6, yield:0.055, hardening:0.45, coupling:260 },
  normal: { label:'Mittel',modulus:1,   yield:0.08,  hardening:0.5,  coupling:360 },
  hard:   { label:'Fest',  modulus:1.3, yield:0.095, hardening:0.65, coupling:390 },
  rigid:  { label:'Starr', rigid:true }
}

const basalYield=0.095, basalHardening=0.35
const endWeight=(i,n)=>i===0 || i===n-1 ? 0.5 : 1

export function margin(material,width,half,step,lower=false) {
  const prop=materials[material], n=1+2*half/step
  if (!Object.hasOwn(materials,material) || !Number.isInteger(n) || n<3 || width<=0 || step<=0 ||
      lower && prop.rigid) throw new RangeError('Ungültiger Plattenrand.')
  // Independent of specimen size. A stiffer margin transmits the load
  // farther inland for the same shortening. The 1,000 km scale is a
  // laboratory parameter, not a measured width of a mountain belt.
  const transfer=prop.rigid ? 0 : 1000*prop.modulus
  const stiffness=prop.rigid ? 0 : prop.modulus*WIDTH/width
  const link=prop.rigid ? 0 : stiffness*(prop.coupling*width/(WIDTH*step))**2
  // Each material coordinate owns a strip on the undeformed sphere.
  const weights=Float64Array.from({length:n},(_,i)=>endWeight(i,n)*step*Math.cos((i*step-half)/R))
  return {material,n,width,half,step,weights,stiffness,link,transfer,rigid:Boolean(prop.rigid),
    yield:prop.rigid ? Infinity : prop.yield*width,hardening:prop.hardening,lower,threshold:basalYield*width}
}

export function blankMargin({n}) {
  const field=()=>new Float64Array(n)
  return {z:field(),p:field(),under:field(),retained:field(),loss:field(),gain:field(),flux:field()}
}

// For a paired row solve for a=zA and b=D-zB. A closed pair shares
// one unknown a=b. An open pair has a>b and no contact force. Ordering
// unknowns by row leaves just two off-diagonals on either side.
function system(size) {
  const diag=new Float64Array(size), one=diag.slice(),two=diag.slice(),rhs=diag.slice()
  function clear() {
    diag.fill(0)
    one.fill(0)
    two.fill(0)
    rhs.fill(0)
  }
  function solve(n) {
    // LDL elimination on a positive-definite band matrix, in place.
    for (let i=0;i<n;i++) {
      if (i+1<n) {
        const f=one[i]/diag[i]
        diag[i+1]-=f*one[i]
        rhs[i+1]-=f*rhs[i]
        if (i+2<n) {
          const g=two[i]/diag[i]
          one[i+1]-=g*one[i]
          diag[i+2]-=g*two[i]
          rhs[i+2]-=g*rhs[i]
        }
      }
    }
    for (let i=n-1;i>=0;i--) {
      if (i+1<n) rhs[i]-=one[i]*rhs[i+1]
      if (i+2<n) rhs[i]-=two[i]*rhs[i+2]
      rhs[i]/=diag[i]
    }
    return rhs
  }
  return {clear,diag,one,two,rhs,solve}
}

function variables(spec,old) {
  return {spec,old,ids:new Int32Array(spec.n),active:new Uint8Array(spec.n),
    z:new Float64Array(spec.n),p:old.p.slice(),under:old.under.slice()}
}

// Local constitutive law, e = elastic shortening.
// z = e + p + u,  p = max(p_old,(e-Y)/H), u = max(u_old,(e-T)/Hu).
// A basal glide plane enables u on at most one side. For a chosen pair
// of active branches e is affine in z, so it can be eliminated exactly.
function assemble(matrix,body,closure,right) {
  const {spec,ids,active,old}=body
  const {diag,one,two,rhs}=matrix
  const {n,stiffness,link,hardening,threshold}=spec
  for (let i=0;i<n;i++) {
    const id=ids[i], prev=ids[i-1]
    if (id>=0) {
      const flow=active[i]&1, basal=active[i]&2
      const c=(flow ? -spec.yield/hardening : old.p[i]) +
        (basal ? -threshold/basalHardening : old.under[i])
      const k=endWeight(i,n)*stiffness/(1+(flow ? 1/hardening : 0)+(basal ? 1/basalHardening : 0))
      diag[id]+=k
      rhs[id]+=k*(right ? closure-c : c)
    }
    if (!i) continue
    // A negative index is a prescribed displacement against rigid B.
    if (prev>=0) diag[prev]+=link
    if (id>=0) diag[id]+=link
    if (prev<0 && id>=0) rhs[id]+=link*closure
    else if (id<0 && prev>=0) rhs[prev]+=link*closure
    else if (id>=0) (id-prev===1 ? one : two)[prev]-=link
  }
}

function recover(body,solution,closure,right,tied,start) {
  const {spec,old,ids,active,z,p,under}=body
  let changed=false
  for (let i=0;i<spec.n;i++) {
    const value=ids[i]<0 ? closure : solution[ids[i]]
    z[i]=right ? closure-value : value
    const flow=active[i]&1, basal=active[i]&2
    const free=z[i]-(flow ? -spec.yield/spec.hardening : old.p[i])-
      (basal ? -spec.threshold/basalHardening : old.under[i])
    const e=free/(1+(flow ? 1/spec.hardening : 0)+(basal ? 1/basalHardening : 0))
    let next=0
    // The correction reduces e when a mechanism yields. Requiring the
    // activation tolerance a second time *after* that correction would
    // alternate between two branches just above the yield threshold.
    if (e>spec.yield+spec.hardening*old.p[i]+(flow ? 0 : 1e-8)) next|=1
    // Coupling can shorten neighbouring rows, but a basal increment
    // needs an actual opposing surface. Old overlap remains attached.
    if (spec.lower && tied[i-start] && e>spec.threshold+basalHardening*old.under[i]+(basal ? 0 : 1e-8)) next|=2
    if (next!==active[i]) {
      changed=true
      active[i]=next
    }
    p[i]=next&1 ? (e-spec.yield)/spec.hardening : old.p[i]
    under[i]=next&2 ? (e-spec.threshold)/basalHardening : old.under[i]
  }
  return changed
}

function reaction({spec,z,p,under},i) {
  const slope=(i>0 ? z[i]-z[i-1] : 0)+(i<spec.n-1 ? z[i]-z[i+1] : 0)
  return endWeight(i,spec.n)*spec.stiffness*(z[i]-p[i]-under[i])+spec.link*slope
}

export function solvePair(a,b,offset,closure,oldA,oldB) {
  if (!Number.isInteger(offset) || offset<0 || offset+b.n>a.n ||
      a.step!==b.step || a.rigid || (a.lower && b.lower) || !Number.isFinite(closure)) {
    throw new RangeError('Unzulässige Kontaktgeometrie.')
  }
  const left=variables(a,oldA), right=variables(b,oldB)
  const matrix=system(a.n+b.n)
  const tied=new Uint8Array(b.n).fill(1), pressure=new Float64Array(b.n)
  for (let pass=0;pass<64;pass++) {
    let count=0
    for (let i=0;i<a.n;i++) {
      const j=i-offset
      left.ids[i]=b.rigid && tied[j] ? -1 : count++
      if (j>=0 && j<b.n && !b.rigid) right.ids[j]=tied[j] ? left.ids[i] : count++
    }
    matrix.clear()
    assemble(matrix,left,closure,false)
    if (!b.rigid) assemble(matrix,right,closure,true)
    const solution=matrix.solve(count)
    const adjustA=recover(left,solution,closure,false,tied,offset)
    const adjustB=!b.rigid && recover(right,solution,closure,true,tied,0)
    if (adjustA || adjustB) continue
    let changed=false
    for (let j=0;j<b.n;j++) {
      const i=offset+j
      const force=reaction(left,i)
      pressure[j]=tied[j] ? Math.max(0,force) : 0
      if (tied[j] ? force < -1e-7 : left.z[i]+right.z[j]<closure-1e-8) {
        tied[j]=1-tied[j]
        changed=true
      }
    }
    if (!changed) {
      const motion=({z,p,under})=>({z,p,under})
      return {a:motion(left),b:motion(right),pressure}
    }
  }
  throw new Error('Das Kontaktgleichgewicht konvergiert nicht.')
}
// Lateral flow of excess upper crust. Solve a conservative, no-flux
// smoothing equation for the *new* permanent shortening only. The same
// transfer leaves one row and enters its neighbour. Stored crust is never
// spread a second time just because the clock advances.
function transfers(spec,added) {
  const {step,n,weights}=spec
  const factor=(180/step)**2
  const upper=new Float64Array(n),q=new Float64Array(n)
  let west=0
  for (let i=0;i<n;i++) {
    const east=i===n-1 ? 0 : step*factor*Math.cos(((i+0.5)*step-spec.half)/R)
    const pivot=weights[i]+west+east-west*(upper[i-1]??0)
    upper[i]=east/pivot
    q[i]=(weights[i]*added[i]+west*(q[i-1]??0))/pivot
    west=east
  }
  for (let i=n-2;i>=0;i--) q[i]+=upper[i]*q[i+1]
  const flux=new Float64Array(n)
  for (let i=0;i<n-1;i++) {
    const face=step*factor*Math.cos(((i+0.5)*step-spec.half)/R)
    flux[i]=0.35*face*(q[i]-q[i+1])
  }
  return flux
}

// Erosion removes a fraction of the existing excess each Myr. The new
// source is integrated uniformly over dt, including during loading.
export function accumulate(spec,old,motion,erosion,dt,spread) {
  const {z,p,under}=motion
  const k=-Math.log1p(-erosion/100)
  const survival=Math.exp(-k*dt), source=k ? -Math.expm1(-k*dt)/(k*dt) : 1
  const added=p.map((v,i)=>v-old.p[i])
  const moved=spread && added.some(v=>v>0) ? transfers(spec,added) : null
  const retained=old.retained.slice(), loss=old.loss.slice(), flux=old.flux.slice()
  for (let i=0;i<spec.n;i++) {
    const incoming=moved ? ((moved[i-1]??0)-moved[i])/spec.weights[i] : 0
    const input=added[i]+incoming
    const now=retained[i]*survival+input*source
    loss[i]+=retained[i]+input-now
    retained[i]=now
    if (moved) flux[i]+=moved[i]
  }
  return {z,p,under,retained,loss,flux}
}
