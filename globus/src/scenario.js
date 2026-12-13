// The scenario is digitised in the frame of the Euler pole. Longitude is
// an angle about that pole. The second coordinate is the point's dot product
// with the pole. This chart has constant area density and no seam in the basin.
export const DEG = Math.PI / 180
export const chart = (lon, lat) => [lon * DEG, Math.sin(lat * DEG)]
export const RADIUS = 6371 // km
export const END = 100 // Myr since breakup
export const INTERVAL = 5 // Myr of formation in a band

// The basin is centred 14° north of the Euler equator. Its northern end
// opens markedly more slowly than its southern end at the same angular rate.
export const CENTER_LAT = 14
const site = (x, y) => chart(x, y + CENTER_LAT)

// These curves are shared by the initial rift, both margins and every isochron.
// A jump between two ends at equal latitude is a transform, never a ridge.
export const ridges = [
  [[6,-45], [5,-43], [4.5,-39], [3.4,-37], [3,-35], [3.5,-33], [2.9,-31]],
  [[.7,-31], [.5,-28], [-1.7,-24], [-1.6,-22], [-2.4,-19], [-2,-15], [1,-12], [1.8,-10]],
  [[5.6,-10], [4.8,-7], [5.5,-5], [3,-1], [1.2,0], [1.5,1.8], [-1.7,5], [-2.4,8]],
  [[-7.2,8], [-6.4,10], [-6.6,12], [-5,15], [-2.4,17], [-2.2,19]],
  [[-.6,19], [.5,23], [2.2,25], [2.6,29], [1.9,31], [2.6,34], [1.8,38]],
  [[-1.5,38], [-3,40], [-3.6,43], [-6.4,46], [-6,48]]
].map(points => points.map(p => site(...p)))

export const rift = ridges.flat()
export const transforms = ridges.slice(1).map((next, i) => [ridges[i].at(-1), next[0]])
export const south = rift[0][1]
export const north = rift.at(-1)[1]

// Continue the plate boundary past both ends of the continental rift. The
// first stretch follows the exposed flank of Noria in the north and of Talas
// in the south. The other side already carries oceanic crust at time zero.
// Both ends converge on the Euler poles where all velocities vanish.
const northFlank = [rift.at(-1), chart(-7,64), chart(-7.3,65.6), chart(-9.7,68), chart(-10,70)]
const southFlank = [chart(17,-37), chart(14,-35), chart(13,-33), chart(10,-32), rift[0]]
const toNorth = [chart(-14,72.8), chart(-18,75), chart(-17.2,78), chart(-21,83), chart(-21,90)]
const fromSouth = [chart(10,-90), chart(10,-72), chart(15,-63), chart(14,-57), chart(18,-50), chart(16,-43)]
const northAxis = [...northFlank, ...toNorth]
const southAxis = [...fromSouth, ...southFlank]
export const axes = [...ridges, southAxis, northAxis]
export const initialBoundary = [...southAxis.slice(0,-1), ...rift, ...northAxis.slice(1)]

// Trenches follow the advancing margins offshore, bridging bays. Their
// positions are prescribed in the frame of the overriding plate.
const fronts = [
  [[-26,-90],[-26,-62],[-22,-45],[-20,-33],[-23,-24],[-31,-16],[-34,-11],
   [-45,-8],[-50,-2],[-50,8],[-55,18],[-57,27],[-55,33],[-51,38],[-50,48],
   [-48,54],[-40,58],[-35,62],[-34,69],[-39,76],[-42,83],[-42,90]],
  [[35,-90],[35,-65],[32,-45],[35,-36],[39,-27],[40,-24],[48,-18],[52,-10],
   [56,-6],[53,3],[54,10],[51,19],[47,28],[43,33],[43,42],[46,49],[44,55],
   [35,59],[26,64],[21,70],[16,80],[16,90]]
].map(path => path.map(p => chart(...p)))

// Traces of an earlier spreading episode, in the fixed outer plate. Each
// segment starts at its oldest isochron. Offsets are measured towards the
// former ridge, away from the basin. No contact dates are specified here.
export const paleoFloor = {
  oldest: 100, interval: 10, width: 5*DEG, count: 6,
  west: [
    [[-33,-90],[-32,-56],[-28,-39],[-31,-26],[-36,-15]],
    [[-39,-15],[-40,-11],[-51,-7],[-55,2],[-54,10],[-58,18],[-63,25]],
    [[-65,25],[-61,33],[-54,42],[-52,49],[-51,55],[-44,62],[-42,71],[-49,90]]
  ],
  east: [
    [[44,-90],[42,-62],[37,-47],[42,-35],[46,-27]],
    [[47,-27],[48,-21],[56,-11],[58,-4],[58,8],[60,17],[53,25],[50,32]],
    [[52,32],[50,43],[49,50],[49,55],[39,61],[27,69],[23,82],[25,90]]
  ]
}

// Optional continental fragment carried by the exterior plate. Only the
// initial outline and material response are specified, never impact dates.
export const microcontinent = {
  id:'M1', name:'Mikrokontinent', offsetMin:-2, offsetMax:6,
  near:[
      [-56.72,46],[-56.55,46.36],[-56.18,46.6],[-56.04,47.05],
      [-55.5,47.26],[-55.44,47.58],[-55,48],[-55.31,48.55],
      [-55.78,48.83],[-55.73,49.06],[-55.42,49.25],[-55.71,49.52],
      [-55.63,49.98],[-55.95,50.48],[-55.96,50.86],[-56.29,51]
    ],
  far:[
      [-56.81,46],[-57.19,46.54],[-57.02,46.82],[-57.7,47.23],
      [-57.6,47.51],[-58.16,47.71],[-58.36,48.2],[-58.2,48.62],
      [-57.84,48.8],[-57.75,49.31],[-57.28,49.65],[-57.32,50.12],
      [-56.84,50.53],[-56.78,50.86],[-56.42,51]
    ],
  // Illustrative horizontal response scales in km, erosion time in Myr.
  blockScale:235, landScale:275, landWidth:315, decay:26,
  // Fraction of the imposed western drive after the entire block has jammed.
  jammedSpeed:.25,
  // Equivalent shortening and blocked drive, in mean widths of the block.
  // The original experiment uses a very strongly bonded base.
  basal:{min:1,max:4,reference:4,example:1.3},
  rear:{min:.1,max:2,example:.25}
}

// Initial angular speeds about the common pole, in radians per Myr. The
// two magnitudes are independent. Events can change either drive.
export const speeds = [.165 * DEG, .285 * DEG]

// Small-scale detail is confined to the exterior and craton outlines.
// It is generated once in the plate frame, never in screen space.
function outline(vertices, seed, roughness) {
  const result = []
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296 - .5
  }
  function edge(a, b, depth) {
    const dx = b[0] - a[0], dy = b[1] - a[1]
    // A degree of longitude gets shorter towards a pole. Make the
    // displacement in a local tangent plane to avoid needle-like headlands.
    const cos2 = 1 - ((a[1] + b[1]) / 2) ** 2
    if (depth === 0 || dx*dx*cos2 + dy*dy/cos2 < .005 ** 2) {
      result.push(a)
      return
    }
    const offset = random() * roughness
    const f = .5 + random() * .28
    const m = [a[0] + f * dx - offset * dy/cos2, a[1] + f * dy + offset * dx*cos2]
    edge(a, m, depth - 1)
    edge(m, b, depth - 1)
  }
  for (let i = 1; i < vertices.length; i++) edge(vertices[i - 1], vertices[i], 6)
  result.push(vertices.at(-1))
  return result
}

function fragment(side, name, anchor, outer, core, seed) {
  const west = side < 0
  const trench = fronts[west ? 0 : 1]
  const rim = outline([west ? rift[0] : southFlank[0], ...outer.map(p => site(...p)),
    west ? northFlank.at(-1) : rift.at(-1)], seed, .27)
  const coast = west ? [...rim, ...northFlank.slice(0,-1).reverse()]
    : [...southFlank.slice(1).reverse(), ...rim]
  // The inherited ocean closes along the same rim as the continent. It
  // occupies only the space between that rim, the offshore axis and trench.
  const inherited = [...(west ? southAxis.slice(0,-1) : fromSouth), ...rim,
    ...(west ? toNorth : northAxis.slice(1)), ...trench.slice().reverse()]
  const craton = outline([...core, core[0]].map(p => site(...p)), seed + 2, .21)
  // Traverse the common rift in opposite directions in the two closed rings.
  const ring = [...coast.slice(0, -1), ...rift.slice(1).reverse()]
  return { side, name, anchor: site(...anchor), coast, craton, trench, inherited,
    flank: west ? northFlank : southFlank,
    ring: west ? ring.reverse() : ring }
}

export const fragments = [
  fragment(-1, 'Noria', [-24, 11], [
    [1,-46], [-4,-49], [-10,-54], [-13,-53], [-10,-44], [-12,-39],
    [-11,-36], [-16,-31], [-23,-30], [-24,-26], [-28,-22], [-26,-15],
    [-34,-11], [-39,-16], [-44,-14], [-45,-8], [-41,-4], [-45,2],
    [-51,8], [-52,16], [-47,16], [-41,21], [-45,27], [-40,31],
    [-43,38], [-36,42], [-30,40], [-27,36], [-23,42], [-29,48],
    [-27,54], [-18,58]
  ], [
    [-35,11], [-30,21], [-30,27], [-24,30], [-19,27], [-20,23],
    [-14,19], [-16,13], [-14,8], [-17,4], [-16,-2], [-21,-7],
    [-28,-6], [-27,-1], [-32,3], [-31,7]
  ], 329),
  fragment(1, 'Talas', [23, -8], [
    [19,-52], [23,-54], [28,-51], [29,-46], [33,-44],
    [32,-40], [26,-38], [31,-32], [37,-35], [43,-30], [45,-23],
    [51,-20], [48,-16], [42,-17], [40,-13], [44,-8], [49,-5],
    [46,2], [40,4], [43,12], [38,17], [33,15], [31,9], [26,14],
    [26,20], [23,23], [30,26], [37,31], [40,38], [34,41], [29,37],
    [19,38], [15,43], [18,51], [12,54], [4,52], [1,48]
  ], [
    [11,-14], [16,-18], [16,-23], [22,-28], [28,-26], [35,-20], [30,-14],
    [36,-10], [31,-6], [32,-2], [24,5], [21,5], [14,3], [16,-4], [12,-7]
  ], 521)
]
