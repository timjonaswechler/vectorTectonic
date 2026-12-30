# Shared boundaries on a sphere

**TECH-02 design study.** Keep one dated subdivision of the sphere in the [independent Rust library](DECISIONS.md#e-008). Let the calculation subdivide a face locally while both neighbors still refer to the same geological boundary. Let the renderer sample that boundary at any zoom. The decisive test is a calculation cut through both the fixed location **q** and the moving marker **m** at t1. Only q should report two materials.

The design below tests the [proposed TECH-01 conventions](ARCHITECTURE.md#shared-conventions-under-consideration) against [W2](weltenbau/vertiefung/synthese/Welt.md#w2), [W3](weltenbau/vertiefung/synthese/Welt.md#w3) and [W4](weltenbau/vertiefung/synthese/Welt.md#w4). It assumes a spherical reference surface. Algorithms, numerical limits and interfaces remain proposals. No prototype, physical separation, fracture rule or autonomous deformation result is included.

## What a location means

Use the right-handed planet frame of TECH-01. A unit direction points outward. North is +Z, zero longitude on the equator is +X and east there is +Y. Use radians and a radius in metres. A direction identifies a place independently of solid height. Measure surface distance by central angle times radius and area by solid angle times radius squared. Keep material length along a deformed profile separate from both reference arc length and projected map distance.

| Record | Meaning at one committed date |
| --- | --- |
| Vertex and edge | One vertex ID per junction. An edge has ordered endpoints and a chain of minor great-circle arcs. Each consecutive pair must be distinct and non-antipodal. Require an intermediate direction for an ambiguous or longer path. A bend alone needs no new junction. |
| Face and use | A connected interior with oriented boundary cycles, including any holes. Each edge has two opposite uses with incident face, previous, next and twin. Keep the face on the left of its use. For the stored direction the left tangent normal is outward direction crossed with forward tangent. |
| Portion and carrier | Partition the surface wherever the underlying material or kinematic assignment changes. Record one carrier state per open face. A known carrier can allow internal deformation. In the inherited ocean, [unresolved membership](DECISIONS.md#e-011) is a valid state and has no plate ID. Multiple faces may refer to a portion or plate. Keep crust, core membership, dated cover layers and their origins distinct. A covered piece still exists. |
| Fields and features | Attach marker frames, deformation, loading history and solid elevation to their dated supports. Retain active zone ID, polarity, slab connection and thermal field independently. A material edge on one plate need not be active. A plate edge need not be a coast. |
| Computation and view | Cells reference faces and portions. A cell side on a boundary refers to an interval on the shared edge. Render triangles reference a committed revision and may be discarded. Neither cell nor triangle IDs serve as material IDs. |

[E-010](DECISIONS.md#e-010) governs which contours a view draws. For example, a land view follows the shoreline even where the continental crust continues underwater. A fault on a shared edge uses only its recorded interval.

Split a geological edge where its incident pair changes. Collect the outgoing uses around a vertex in cyclic order in its tangent plane, viewed from outside. Preserve repeated sectors of the same face. Define neighbors by a shared arc of positive length and report vertex-only contacts separately. Do not infer traversability from a common point.

### Construction and lookup

1. Establish which side each supplied region occupies using oriented cycles and a known interior witness. On a sphere either side of a simple ring could have been intended. Check the witness, nesting and holes even for a region larger than a hemisphere. Reject self-crossings, duplicate arcs, unregistered intersections, zero-length uses, broken cycles and incomplete vertex fans. Split intended intersections once for all participants.
2. Overlay the supplied boundaries, retaining the original coverage labels. On every resulting open piece require exactly one underlying material assignment and one explicit carrier state. A local front can end inside an arc without closing a plate polygon. Test the incident sectors at every vertex and the two uses along each arc. Also check the sum against `4πR²`. A global sum cannot locate a missing wedge. For a local replacement overlay old and new partitions including adjacent faces and certify that the exterior boundary is unchanged.
3. For `locate`, test the dated direction against vertices, then bounded arcs, then open faces. For an arc from a to b check coplanarity with the origin **and** inclusion between the endpoints on the minor arc. For an interior, walk from a known face across successive twins along a transverse path. Retry with a deterministic waypoint if the path hits a vertex or follows an edge. A spatial index can narrow the candidates only if it includes every possible incident side.
4. Return the complete fan at a junction, both uses at an edge, or one face in its interior. A support point within an edge still returns that edge. Use robust sign tests with increased precision for ambiguous arithmetic. An exact shared construction can certify incidence. If input or construction uncertainty still admits different answers, return the candidates, error region and reason. Never snap to the first visited side.

Use a single direction at each pole. Longitude there is immaterial. A map cut may duplicate drawing vertices at ±π, with both copies referencing the same source. Compute tangent order in 3D even at a pole. Use the same rule across tile boundaries and choose a deterministic first use by ID when serializing a cycle.

### Alternatives for the authoritative geometry

| Representation | Shared sides and queries | Poles and map cuts | Local edits and cost |
| --- | --- | --- | --- |
| Oriented shared arcs and faces [G1](#technical-evidence) | Follow twins and vertex fans directly. Curves need explicit approximation bounds. | Direction space covers the sphere. Chart subdivisions remain internal. | Change a chain once and validate both cycles. Intersection and coverage checks are required. |
| Separate spherical rings per region | Find all coincident portions and reconcile endpoints before an edge query. Independent simplification can open a gap. | Same direction space, same interior ambiguity. | Cheap to replace one ring. Matching and checking its neighbors repeats work unless shared incidence is retained. |
| Hierarchical spherical cells [G2](#technical-evidence) with one label per leaf | Straightforward cell lookup. An oblique contact moves with resolution unless cut geometry and its incidence are added. | Cube faces avoid a longitude cut. Cross-face neighbors still need matching. | Local children and parents are explicit. A thin band may require many leaves. Mixed parents need separate portion records. |

Prefer the first for explicit geological boundaries. The last remains useful for indexing. Compare memory and build time for a complete history, then time and records read for one late regional query with its neighbors unloaded. No performance ranking has been measured.

## A closed example with a local cut

Extend [one point, two histories](ARCHITECTURE.md#one-point-two-histories) with a synthetic strip on a sphere of radius `R = 6,371,000 m`. Along the equator let eastward arc distance x from +X give longitude `x/R`. At each of the four distances below, join latitudes `−10,000/R` and `+10,000/R` by a meridian arc. Join neighboring northern endpoints and neighboring southern endpoints by minor great-circle arcs. These sides bow slightly away from the equator. The remaining face N occupies the complement of the strip. All four faces are on P.

| Observation | West end, L/M, M/R, east end in m | Fixed q at 41,000 m | Marker m in M, position in m | Solid height at m |
| --- | --- | --- | --- | --- |
| t0 | 0, 40,000, 60,000, 100,000 | M | 41,000 | 100 m |
| t1 | 0, 41,000, 61,500, 102,500 | L and M | 42,025 | 130 m |
| t2 | 0, 42,000, 63,000, 105,000 | L | 43,050 | 100 m |

Choose m at t0. Its reference coordinate is `(41,000 − 40,000) / 20,000 = 1/20` of the way through M. Apply that fraction to each current equatorial M interval in this uniform profile. Keep the marker ID and its material coordinates even when the containing calculation cell changes. This interpolation is specific to the example. The dates are ordered observations in elapsed model years, with t0 at zero and no assumed durations for t1 or t2.

### Contract with the starting world

In the following table a face X refers to typed IDs `face(X)`, `portion(X)` and `plate(P)`. Use one history, branch, physical date and committed revision per read. Geometry supplies the direction, classification, oriented incidence, face neighbors and mapping to material support. TECH-03 supplies the initial assignments and the values behind each ID. The library joins them in one answer.

Use the [shared TECH-03 profile](INITIAL_WORLD.md#the-shared-tech-01-profile) at t0. All four portions are inherited continental material on P with unknown formation dates, empty cover, no front or anomaly and dry ground at +100 m above the 0 m water level. This deliberately simple inventory tests queries only. It lacks the ocean required by model C.

| Read | Geometry returns | Required material and field answer |
| --- | --- | --- |
| Interior at t0, q | M. Across its west and east edges are L and R. Across its north and south sides is N. The TECH-01 profile lists only the along-profile neighbors. | M on P, marker m at q, solid 100 m. Initial origin and formation knowledge, no simulated event yet. |
| Shared edge at t0, x = 40,000 m, or q at t1 | One `eLM`, south to north. L uses it forward on the west, M in reverse on the east. Starting from either side yields the same ordered pair. | Both portions on P, with each side's own field values and history. No plate transfer. At t1 m is already 1,025 m east of q. |
| Junction J at the north end of eLM at either date | The vertex, arcs L/M, M/N and N/L and the cyclic sectors L, M, N viewed from outside. Use that date's endpoint. | All three portions on P. Keep three side records even when all report the same height. No extra material at J. |

For each side request the dated crust and cover, carrier, origin, last effective event or reason for none, solid and water heights in m relative to a common datum, uncertainty and applicable zone references. Record positive elevation outward. Missing initial ages remain unknown. At elapsed time T an undated initial seafloor is at least T years old. Require the frame, radius, units, typed ID correspondence and validated topology before exposing S0. Only initial data and preselected markers belong in S0. The later rows are separate test inputs.

Use half-open validity intervals with the successor visible on a resolved change. A calculation revision at one date does not advance the clock. Preserve the earlier records. A t1 request against S0 alone returns unavailable. In the complete profile at t2, `follow(m)` returns M on P and the height events H1 then H2. Reopening t1 returns H1 alone, even after reading t2 first. The t1 edge heights are unspecified. The +130 m observation belongs to m.

### Cross-check on the generated faces

This section exercises the projected-cube fixture. Under [E-009](DECISIONS.md#e-009), the chart keys below are local to the example. General geological features can start and end between mesh vertices and cross cell boundaries.

The [seed 0 example](INITIAL_WORLD.md#a-generated-case-worked-by-hand) uses its own history, radius 6,000,000 m, t0 at 0 model years and revision 0. Keep the saved radius with each history. Its q₀ and m₀ are distinct from the strip probes. Take unit directions through these +X chart points, with the original integer triples as vertex keys. Every incident portion below is continental on P, at +240 m with water level 0 m and no simulated event.

| Probe | Expected geometry and joined values |
| --- | --- |
| `(6,1/2,1/4)` | q₀ and m₀ coincide in F(0,0). Return its original portion, 0 K excess and neighbors F(−1,0), F(1,0), F(0,−1), F(0,1). Retain m₀ by portion and first point ordinal. |
| `(6,1,−1/2)` | The edge key is the ordered pair `(6,1,−1) → (6,1,0)`. Left F(0,−1) has 0 K excess and right F(1,−1) has +20 K. Both uses share the same height support. |
| `(6,1,0)` | Return the four sectors F(0,−1), F(1,−1), F(1,0), F(0,0) in cyclic order. Only the second is warm. F(0,0) touches the warm portion at the vertex alone. |

These are compatible with the strip contract. The two examples exercise different vertex degrees. Preserve the original chart and triangle interpolation when remeshing. Interpolating height by arc fraction instead of the saved planar chart fraction can move a shoreline. The common checks still need numeric bounds for a generated world and a real save and reload.

### Refine and coarsen at t1

Freeze the fields and all physical events. Cut the calculation cell for M along the equator from q to the midpoint of the M/R edge. Both endpoints are new calculation vertices. The new internal side passes through m. Leave the two neighboring cells whole and subdivide their matching sides. The split creates two equal areas by reflection across the equator.

| Calculation at t1 | Shared side as seen from L and M | M inventory | Query result |
| --- | --- | --- | --- |
| Before | L traverses eLM from south to J. M traverses J to south. | One cell, share 1 | q on eLM, m inside M |
| Refined | L traverses south to q to J. Northern M uses J to q, southern M uses q to south. Apply the same two-sided split at M/R. | Two cells, shares 1/2 and 1/2 | q still on eLM, m still inside M, J unchanged |
| Coarsened | Retire the internal side. Restore both unsplit uses at each end if no other cell needs the subdivision. | One cell, share 1 | Same three answers and event history |

The geological subdivision has 8 vertices, 10 edges and 4 faces throughout. Counting calculation subdivisions including the unchanged exterior gives `(8,10,4) → (10,13,5) → (8,10,4)`. Both meshes reference **one** marker m. Cells touching it may each reference it, but a reduction counts its typed ID once. On the equator at 40,999 m and 41,001 m the open-face answers are L and M respectively. At 41,000 m, arriving from either point must return both.

**Area check.** For a strip cell of equatorial width w let `h = 10,000/R` and `d = w/(2R)`. At longitude u relative to its centre, the plane of the northern great circle gives `tan(latitude) = tan(h) cos(u) / cos(d)`. Integrating the area between the reflected arcs gives `A = 4R² atan(sin(h) tan(d))` for these short spans. Thus M at t1 covers about **410,000,185.397 m²** and each half **205,000,092.698 m²**. Numerical integration of `R² sin(latitude)` from −d to d for the northern half gives 205,000,092.69831643 m². Compare using unrounded values. Treating the sides as parallels would test a different region.

**Inventory check.** Assign a synthetic tracer of 80 kg uniformly per unit reference area in M at t1 and 20 kg in L. The local ledger reads `20 + 80 → 20 + 40 + 40 → 20 + 80 kg`. Keep L and M as separate origins. A result of 21 and 79 kg balances globally but misplaces 1 kg from M. The tracer is supplied test data. Surface area alone establishes neither rock volume nor mass. For those require a defined stock, thickness, density as appropriate, and dated fluxes across its boundary [W4c](weltenbau/vertiefung/synthese/Welt.md#w4c).

## When to change resolution

Zoom can change the number of segments drawn along an arc. Use the same edge parameters on both sides, preserve protected passages and mark unresolved detail at coarse scales. A pick returns to the dated world direction for classification. Camera motion, map cuts and region visits may never request a simulation update, allocate domain IDs or change connectivity.

The calculation may request more detail when a reconstructed field misses a marker observation, neighboring responses differ beyond their uncertainty, or a protected narrow feature is unresolved. Use the same dated state and a stable order of affected IDs. Test coarsening by reconstructing the proposed parent and comparing with the retained fine observations and bounds across the whole support. Leave it fine if that comparison is inconclusive.

| Strategy | Neighbor agreement | Transfer and reversal | Failure to watch for |
| --- | --- | --- | --- |
| Nested local cuts and sibling merges | Publish identical ordered edge intervals to both sides, including coarse neighbors. | Parent links identify contributors. Merge only a complete sibling set. Retain dated fine records. | A forced cut can leave poor cell shapes. A merge can erase a narrow strain peak. |
| Replace the local mesh inside a fixed rim | Lock the rim, every protected boundary and junction. Rebuild incidence on both sides of any changed interval. | Intersect old and new cells per portion, storing all contributing overlaps. Reversing the mesh change alone cannot restore averaged detail. | More intersection work and small slivers. Repeated averaging can smear a gradient. |

Prefer nested cuts for the first check. The sibling pattern has a precedent in [G3](#technical-evidence). Compare local replacement if repeated cuts cannot resolve changing shapes. Measure the changed cell count, validation time, transfer residuals and retained history bytes on identical inputs. A failed transfer leaves the prior revision readable with the date, region and failed invariant.

### Transfer rules

1. **Partition each stock separately.** At a single date intersect each old support i with each new support j within the same portion and layer. Require positive source area and nonnegative overlap areas `Aij`. Verify that the overlaps tile both the old and new supports exactly once. For a quantity `Qi` uniform per area on i, contribute `Qi × Aij / Ai` to j. Summing over j returns Qi because the fractions sum to one. This is the extensive form of [G4](#technical-evidence). For a nonuniform stock integrate its recorded distribution over each overlap. Without that distribution give bounds or refuse the transfer. With only 80 kg known, either half could hold anywhere from 0 to 80 kg subject to the common total.
2. **Preserve provenance.** Store the old and new cell IDs, portion, layer, support, date, revision, share basis and uncertainty for every contribution. Keep material ID, formation history, carrier, marker coordinates, causes and event references intact. Record mesh ancestry separately. Retain unknown values as unknown. Do not select an origin by largest overlap. A recorded exit from the surface stays in the historical ledger. A remesh has no physical source, sink or transfer to a different plate.
3. **Respect the field.** Re-evaluate solid height and deformation from the dated reconstruction on the same material. Express directions in the same material frame before comparison. Only average a field whose definition calls for a mean. Never sum heights or silently average opposing strain histories. If equal halves have 0% and 10% extension, a 5% mean loses both local answers. Retain the subfield or reject that merge.
4. **Validate together.** Check all changed cells, the full neighbor ring and every affected marker before publication. Keep the saved assignment of IDs and the field data needed to repeat a refinement without drawing from the seed. Compare against the original revision after each cycle to detect drift.

### Error budget for the example

These are proposed reporting requirements for a manufactured check, without a claim about achievable precision or geological accuracy. Use independent reference values from the strip formula and symmetry. Require exact agreement of typed geological IDs, incident order, provenance, coverage multiplicity, dated events and marker count. No numerical allowance repairs a missing side.

| Observable | Measure at each stage and after the round trip | Limit for this example |
| --- | --- | --- |
| Geometry | Maximum great-circle displacement of corresponding markers and maximum nearest-arc distance in both directions along each boundary | 0.0005 m for millimetre reporting, well below half the 1 m separation of the nearest side probe from q |
| Area | Absolute residual per support against the reference, both overlap row and column residuals and area of the symmetric difference per portion | 0.0005 m² for the displayed three decimals. Check gaps and overlaps separately even below this bound. |
| Tracer and shares | Absolute error per origin and destination against expected contributions, plus absolute stock residual per origin and total | 0.0005 kg at gram reporting precision. For M divide by 80 kg to obtain a share limit of 0.00000625. |
| History and fields | Difference at the same marker and date in solid height and stored strain, plus water level where given | Zero for unchanged stored values and dates. H1 and H2 retain order. No new event. |

Include reference, input and numerical uncertainty in each comparison. Pass only if the upper bound on the error meets the limit. Report an interval straddling a limit as unresolved. For example, two M children with 39 and 41 kg fail individually even though the residual of their sum is zero.

For a generated world set the spatial budget before testing from representation error and the narrowest passage to preserve. Require the combined uncertainty of opposite sides to stay below their clearance. Bound area uncertainty by the area of the affected boundary bands plus integration error. Keep contact unresolved if the possible positions overlap. For an evolving calculation also compare the first event's participants, location and time bracket with a finer run from the same state. TECH-05 and TECH-06 still need field, spatial and timing limits tied to the model. A frozen transfer test cannot establish convergence.

## Counterchecks for a later run

| Change only this condition | Expected observation |
| --- | --- |
| Zoom, tile order or view availability | Read the strip headlessly, load L then M and in reverse, drop either view and reopen a seed-free save. Query q, m and J again. The same directed uses, marker, stock, plate and history survive. Draw both sides from common edge samples or stitch to the same trace. A stale selection must be resolved against its displayed revision or rejected. |
| Longitude cut or pole | Centre the map cut on eLM. Query q as both +π and −π in that chart. In a separate rigid rotation carry J to the north pole and then across it, rotating probes and frames too. Every pole longitude at coincidence yields the same cyclic fan. Distances, areas and identities survive. |
| Coverage | Remove the northern M half and duplicate its southern half. Total area still agrees. The overlay finds multiplicities zero and two. Reject a one-sided split at q even if the curves coincide. |
| Query uncertainty | Give an equatorial pick at 41,001 m a ±2 m uncertainty at t1. Both interiors and the edge are possible. A certified q still returns the edge. |
| Water level | With a continuous slope through 100 m and a connected ocean, raise water from 90 to 110 m. The 100 m point becomes submerged. Derive the new shore from the dated solid surface, level and water connection. Plate, solid elevation and crust stay fixed. A low enclosed basin needs independent water evidence. |
| Spatial history | Use the [alternative profile](weltenbau/vertiefung/synthese/Roadmap.md#verteilung) at t2. The same 105 km span now gives 40/25/40 km, q inside M and m at 41,250 m. M extends by 25% instead of 5%. Compare parallel marker lines along the zone and stable surroundings as well. A coarser view cannot supply missing loading or explain deformation. |

The [starting conditions](weltenbau/vertiefung/synthese/Grundlagen.md#ausgangswelt) and [driving-force controls](weltenbau/vertiefung/synthese/Antrieb.md#kombination) remain separate requirements. These checks isolate the geometry needed to observe [E-003 through E-007](DECISIONS.md#e-003). They provide no mechanism for the observed changes.

## Technical evidence

Primary references checked on 2026-12-28. The observations concern the cited sections only. The fixture, comparisons and transfer policy are design inferences. No library binding, benchmark or replay was tested.

| ID | Observation and limit |
| --- | --- |
| G1 | CGAL 6.2.1, [halfedge traversal](https://doc.cgal.org/6.2.1/Arrangement_on_surface_2/index.html#arr_sssectr_halfedge) and [great-circle arcs](https://doc.cgal.org/6.2.1/Arrangement_on_surface_2/index.html#arr_ssectr_spherical). Twin uses reverse endpoints and share the curve. The spherical traits support great-circle arcs. Antipodal endpoints alone leave the circle ambiguous. This supplies no material semantics. |
| G2 | S2 [Cells](https://s2geometry.io/devguide/s2cell_hierarchy.html), opening description and `S2Cell::Contains`. A projected cube gives six root cells with geodesic sides and recursive four-way subdivision. A closed cell includes its boundary. Cell containment alone cannot identify geological sides. |
| G3 | [p4est public header](https://github.com/cburstedde/p4est/blob/master/src/p4est.h#L204-L220), refinement and coarsening callbacks. The latter receives four siblings. Our two-child cut is a separate proposal. |
| G4 | ESMF 8.3.1 [reference manual](https://earthsystemmodeling.org/docs/release/ESMF_8_3_1/ESMF_refdoc/node3.html#sec:rwg_conserve), §§12.3.4–12.5. First-order conservative transfer assumes constant source values and preserves an area integral with the appropriate normalization. Second-order reconstruction can exceed the source range. Integral preservation alone says nothing about identity or history. |
