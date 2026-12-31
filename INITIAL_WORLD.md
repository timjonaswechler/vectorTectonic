# Inspecting model C before the first step

**TECH-03 design study** · [Model C](weltenbau/vertiefung/synthese/Antrieb.md) and [the start check](weltenbau/vertiefung/synthese/Roadmap.md#a--ausgangswelt-erzeugen-und-auf-der-kugel-abfragen) require a connected landmass on one carrier, an outer ocean, existing subduction and regional heat. [E-008](DECISIONS.md#e-008) assigns ownership to the Rust library.

## Starting-world contract

The [runnable profile](#the-seeded-vector-profile) implements [E-011](DECISIONS.md#e-011). Material covers the globe. Plate membership in the inherited ocean remains unresolved beyond the recorded local contacts.

Each inherited [front](INITIAL_FRONTS.md) lies on a local plate boundary. In this profile the outer ocean descends beneath the plate carrying the continent. That plate can extend offshore. Moving the shoreline cannot move the trench or reverse its polarity. The date of continental assembly does not establish a local seafloor age.

### What the sources establish

[Worldbuilding Pasta, Part Va](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html) explicitly omits old ocean boundaries in the paragraphs immediately before 850 Ma. The author then chooses a rift and subduction zones and distinguishes younger seafloor at 800 Ma. [Our GPlates notes](weltenbau/vertiefung/blog/Q12.md#tp-12-004--making-your-first-supercontinent--b-026) and [Artifexian 10, 05:38–16:56](weltenbau/vertiefung/video/Log-10.md) describe separate core polygons and a common envelope. In [episode 12, 04:05–09:44](weltenbau/vertiefung/video/Log-12.md), the author already knows the motion when placing the initial trenches. This is unavailable to the generator. Neither the number of cores nor the first fracture in a drawing is an input rule.

The primary text of Part Va was checked on 2026-12-30. The tutorial and episode details above come from the project’s earlier section and frame reviews. [Niu 2014, sections 5.1–5.3](https://yaolingniu.webspace.durham.ac.uk/wp-content/uploads/sites/234/2021/04/2014Niu-GTM.pdf#page=7) contrasts extension at a distant ridge with extension in a weak upper plate. This motivates a counterexample to automatic coastal rifting. It supplies no calibrated starting forces.

### Inherited weakness at the starting date

The [v9 comparison](crates/tectonic-core/src/initial_world/weakness.rs) implements [E-012](DECISIONS.md#e-012) at the starting date. Each portion ID owns composition and inherited state with separate provenance. The inspector reports those inputs, local damage and relative weakness for each incident sector. The Weakness layer samples the same function on each side of a shared contour. Gray means unknown. The provisional `potential_weakness` flag remains visible separately and contributes nothing. Earlier profiles and the cube supply no such properties.

**Assumptions** · Compare at common temperature and loading. Use the dimensionless index `(C + D) / 2` with C = 0.2 for assumed mafic ocean and 0.6 for assumed felsic continent. Give cratons and ocean an intact baseline D = 0. On other continental portions assume a broad trend in prior damage, D = (1 + u·p)/2 at unit direction p. Store u = +Y in the planet-fixed frame on each such portion. This deliberately simple trend tests variation within a material. Its direction, composition ordering and equal weights are arbitrary comparison choices. No measurements, deformation dates or actual collision history follow from them. Missing composition or inherited state leaves the index unknown. Neither thermal values nor display or relief triangles enter this comparison.

**Control** · On seed 0, interior markers 0 and 1 of face 1000 give 0.55 + y/4 under zero thermal deviation. At +X compare an explicitly assumed old collision belt on that same portion with its healed counterpart. With normal +Y the synthetic damage is `max(0, 1 − (y/0.2)²)²` versus zero, giving 0.8 versus 0.3 at the center. Only the comparison fixture assigns a belt. Generated worlds infer none from location between cratons. With no applied load and assumed zero stored stress, marker positions, distances and material contours stay fixed and the event list remains empty. This static check cannot establish a dynamical response, strength in pascals or a failure threshold.

[Worldbuilding Pasta, Part Va](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html) identifies faults around old collision sutures and abandoned rift arms as possible sites of renewed deformation. In the Artifexian reviews, [TV-10-11](weltenbau/vertiefung/video/Log-10.md) routes a rift around stable cores and [TV-17-04](weltenbau/vertiefung/video/Log-17.md) shows it crossing an old suture repeatedly. These are drawing choices. [Structural inheritance in rifts](https://se.copernicus.org/articles/15/989/2024/) gives a physical reason to test orientation relative to loading. Even a developed shear zone can remain inactive.

**Proposed [T2a](weltenbau/vertiefung/synthese/Tektonik.md#t2a) comparison.** At a plausible join between assembled continental blocks, record an assumed former collision belt on the material. Compare lower resistance there with a healed belt under identical loading and [thermal conditions](INITIAL_HEAT.md). Being between cores alone is insufficient evidence. Only include a failed rift arm if its earlier extension is recorded or explicitly assumed. This requires no simulated prehistory. Neither case supplies a future crack path. With no load or stored stress both must stay intact under [E-007](DECISIONS.md#e-007).

### Proposed construction and observable checks

1. **Cores and surrounding crust.** Generate individually identifiable polygons on the sphere and a common envelope with intervening material. Include a case with a fully interior core and one with an asymmetric margin. Count each patch of crust once. The envelope may contain several cores moving together. Keep the two observation cores for the deformation check without making them the only possible cores.
2. **Ground and water.** Derive dry land from ground elevation and the starting water level. Verify one connected landmass, also across the map seam. Raising water over a sloped shelf changes the shore while core membership, the crust edge and assigned plates remain stable.
3. **Inherited seafloor.** Every location has material and provenance. An unknown formation date and an unresolved plate are independent facts. A remote ocean read returns the material and a reason for unresolved membership. Two unresolved reads cannot establish a shared plate or an intervening plate boundary. A change of material alone cannot close a plate loop.
4. **Local contacts and heat.** Store the active curve, orientation, two local sides and attached slab. A local lower side must remain identifiable without assigning all distant ocean to its plate. Probe the midpoint, endpoints and just beyond them. Beyond a tip the front ends, even if a material contour continues. Place heat independently of any future rupture. Keep the [separate forcing checks](weltenbau/vertiefung/synthese/Antrieb.md). If a force calculation requires an unknown remote motion, identify the missing input. Never substitute zero velocity.
5. **Calculation and display.** Derive both from the recorded objects. Refine near a curved boundary or local field variation and coarsen in a quiet interior. A changed triangle count must leave the preceding observations, material stock, IDs and neighbors intact. Draw only the known parts of the plate layer. The crust and water layers still cover the globe where applicable.

Repeat the probes after a seed-free restore, changing the order of location queries and using the other view. Preserve existing explicit plate assignments in older saves. Treat an absent required record as corruption. Only an explicitly recorded unknown is valid. Compare the same seed across repeated generations of the same profile. A new profile must be distinguishable from prior histories even if a seed is reused.

### Reproducible baseline

Run `cargo run --locked -p tectonic-core --example start_audit`. It reads generated objects and checks material and front records after saving and restoring. The sample covers 256 evenly spaced seeds from 0 to 65535 at interval 257 plus seed 64. Each byte repeats in the evenly spaced subset, so this is a structural probe with limited bit combinations.

On `dafa76c` the 257 worlds gave 257 different sorted crust-edge length signatures after division by perimeter and rounding to six decimal places. Continental crust occupied 8.7178–13.2027% of the sphere. Every world had twelve rim portions, two cores both touching oceanic crust, three carriers and two fronts. That generator assigned cores only to wedges adjoining oceanic crust. The angular perturbations preserved a common radial center. A bay hidden behind a headland along a ray from that center was impossible.

The signatures distinguish edge lengths and are sensitive to subdivision. Adding points along an unchanged curve can change the signature. For a replacement, verify the inland core by adjacency and geometric containment, check that an indentation can cross the same outward ray more than once, and inspect both a local front and the unresolved far ocean. Repeating the signature count alone cannot pass these checks.

## The seeded vector profile

Both `--globe` and `--headless` use `InitialWorld::create`. The [continental generator](crates/tectonic-core/src/initial_world/continent.rs) creates two monitored cratons and attempts to place up to three more. The seed varies spacing, orientation, aspect, size and polygon vertices. The separation margin, finite placement budget and size range are prototype choices. They have no geological calibration.

The generator uses a gnomonic chart centered on +X. It joins padded core extents across the intervening crust, varying the two sides independently. A single closed polygon outlines each craton. The surrounding material uses those same edges in reverse as holes. The matrix and two small marginal portions form one envelope with the cores. Every piece has a separate material ID and shares carrier P. The two marginal portions hosted the example heat anomalies through v7. This construction still favors a single longitudinal axis and wholly enclosed cores. It cannot generate every continental outline.

Spade triangulates the supplied contours with constraints for relief interpolation. The inland slope samples have no material IDs. The shelf follows the outside loop and selects a valid diagonal at each tapered end. These triangles serve the initial height field. Adaptive mechanical refinement remains a separate question.

**Checks** · The same 257 seeds contained two to five inland cores, with 36 to 52 crust edges and three portions adjoining the ocean. None of the cores touched oceanic crust. Continental crust covered 5.6414–11.3518% of the sphere in this sample. On seed 2056 the [transect test](crates/tectonic-core/tests/vector_world.rs) starts at +X and heads along a great circle at 54° in the YZ plane. Four probes encounter dry continent, ocean, dry continent and ocean in that order. A radial outline cannot reproduce the second land crossing.

**Identity** · New worlds use `model-c-vector-v9` with root history IDs starting at 589824 and saved material properties. Version 8 starts at 524288 and introduced signed heat. Version 7 starts at 458752 and retains the two +20 K margins. Version 6 saves retain their strongest-harmonic sections and history IDs starting at 393216. Version 5 saves retain their Y-based sections and history IDs starting at 327680. Version 4 saves retain the earlier corner-based sections and history IDs starting at 262144. Version 3 saves retain their history IDs starting at 196608 and their two stored local sections. The snapshot schema remains version 2. Loading `model-c-vector-v1` or `model-c-vector-v2` restores the original polygons, explicit P/W/E assignments and history without regenerating the continent. A craton enclosed by a single material has one adjacent marker group. The second neighbor field is explicitly null in that case.

The ground field interpolates linearly over support triangles before projection onto the sphere. The 0 m water contour is the clip of that field at sea level, inside the continental edge. The shelf falls to −120 m at the crust boundary. A +120 m comparison raises the water surface over the same ground, crust and carriers. Core water connectivity checks strict wet and dry pieces across intervals of positive length. The desktop view uses the original S0 water level.

**Ocean and fronts** · The apron and the exterior each have an inherited material record. Both carry an explicit unresolved assignment because the old ocean boundaries were omitted. The apron rim still separates the two materials. The far-side point at −X supports relief only. In **Plates**, the fill on P shows where membership is known. The change to unresolved fill supplies no evidence for a plate edge. `PlateMembership::same_plate` returns no answer if either side is unresolved.

The [front generator](crates/tectonic-core/src/initial_world/fronts/inherited.rs) treats the apron’s outer loop as the eligible offshore contact. It measures angular distance with the apron on the left. The reference point is the first outward crossing of the great-circle route from the chart center (+X) toward +Y. The generated rim surrounds +X and lies entirely inside the chart. For contacts elsewhere, the two stored face witnesses supply the route if the chart poles do not bracket the contact. This assumes a distinct exit on the oriented loop. The generator bisects the crossing in angular distance and keeps every original leg. This replaces the harmonic reference and changes placement while preserving sampled counts and lengths. A separate seed stream rotates one to four equal slots around the loop. Each section spans 18–65% of its slot, with a random start leaving at least 5% free at either end. These uncalibrated prototype choices limit clustering and permit wraparound. They supply no initiation rule or motion.

The stored traversal, closed angular intervals, date and local bank and slab IDs define one front across any internal vertices. When a point sampled on a minor arc becomes a vertex, its record preserves the parent endpoints. A child leg between those endpoints or their samples uses the original plane even next to a shallow bend. Plain vertex directions retain their existing representation. Its local upper side belongs to P. The exterior descends. Neither side assigns distant ocean membership. A query at a join reports one contact with the incoming leg. The true tips must lie inside edges with distinguishable unmarked continuations. **Plates** and **Subduction** draw only the marked stretches. See the [fixed examples](INITIAL_FRONTS.md).

**Initial fields** · Versions 8 and 9 store a dated signed thermal field independently of material properties. Its dimensionless value is the mean of twelve sine waves with saved axes and phases and wave number π on the unit sphere. Earlier saves preserve their sector-specific kelvin excesses. The inventory retains reference markers, provisional flags, unknown formation ages and baseline stress assumptions. The empty event list represents the paused starting date. See [W1-02](INITIAL_HEAT.md) for measured coverage and the proposed independent thermal layer.

The checks use stored region witnesses, arc fractions and height-support rays chosen independently of display triangles. The angular comparison band is `2e-12` rad. The declared position, height and area bounds are 0.0005 m, 0.000001 m and 10 m². Tests probe 1e-9 rad beyond the front endpoints, compare wet and dry sides at two levels, and split and rejoin one convex coastal portion for seeds 0, 64 and 2056. The new interior calculation edge changes the cell result while the material, marker, date, events, ground, water and original shared boundaries give the same readings. The cut API supports convex, single-loop regions with minor-arc sides.

The [audit](crates/tectonic-core/examples/start_audit.rs) reports one known plate, two unresolved oceanic material portions for each of the 257 seeds. The numbers with one, two, three and four active fronts were 64, 64, 74 and 55. The 634 fronts include single-arc and multi-arc sections. Lengths along the curve ranged from 0.256698 to 3.674983 radians. Run `cargo run --locked -p tectonic-core --example front_audit` for the first and last traversal fractions, edge sequence, length and adjacent materials. An optional directory argument compares the original v3 snapshots named by decimal seed, excluding identity, zones, slabs and changed thermal and material fields. Run `heat_audit` with a v7 directory and `material_audit` with a v8 directory to compare the later transitions. The continental area percentages and normalized edge lengths match the previous profile at the reported precision. The [reload checks](crates/tectonic-core/tests/vector_world.rs) include the −X ocean probe and original schema-2 saves from versions 1 through 6. Later dates, deformation and cross-platform numerical replay remain outside these checks.

## Projected-cube fixture

The rest of this study describes the original synthetic family, used in regression tests through `InitialWorld::cube_fixture`. Its cube coordinates, 12 by 12 layout, one portion per square and count checks apply to that family. The 0 and 64 fixture seeds deliberately share the same chart-derived crust contour and material addresses.

## Choice of starting distribution

Compare the same requirements at the same declared water level, with the same geometry checks, marker policy and save contents.

| Criterion | Construct compatible regions first | Sample independent fields, then reject | Select a complete authored world |
| --- | --- | --- | --- |
| One continent and ocean | Reserve an interior, a submerged margin and an exterior. Verify the resulting contours. | Test every draw for disconnected highs, flooded cores and isolated lows. | Check each entry when authored and again on load. |
| Variation and bias | Explicit choices expose correlations. Repeated shapes and preferred axes are conspicuous. | Irregular shapes are possible. Acceptance changes the distribution and may favor broad connections. | Diversity is limited to the catalog. An author can inadvertently encode a desired outcome. |
| Replay and diagnosis | Each choice has a permanent address. One pass, then a result or a specific error. | Pin the sampler, draw order, tie rules and attempt limit. Report exhaustion and rejected candidates. | Pin entry order and contents. Easy to replay, harder to isolate one input. |
| Matched controls and cost | Vary a single factor and retain the other records. One global validation. | Rejection can change unrelated factors. Save a valid draw before controls. Potentially many validations. | Paired variants need manual upkeep. No sampling beyond selection. |

The first option makes errors easiest to localize for [VAL-01](https://github.com/users/timjonaswechler/projects/3/views/8?pane=issue&itemId=359796935). Reconsider it if results track template axes, if repeated layouts dominate, or if broader distributions become the question. Compare valid fractions, spatial coverage, sensitivity to rotation, cost of creation and one remote read before generalizing. None of these alternatives supplies evidence for the frequency of a geological arrangement.

## From seed to S0

The only player input is a seed. A fixed rule profile supplies the schema, geometry recipe, units, numerical policy and admissible choices. For this bounded study use an unsigned 16-bit integer, including zero, with two little-endian bytes for interchange [I1](#technical-evidence). Reject out-of-range input. Number bits `b0` through `b15` from least significant to most significant. This allows all 65,536 inputs to be enumerated. It deliberately exposes neighboring seeds with similar worlds. A larger generator could use a named sampler with fixed per-choice addresses and test vectors. A default random stream alone offers insufficient replay guarantees [I2](#technical-evidence).

Use the [proposed TECH-01 frame](ARCHITECTURE.md#shared-conventions-under-consideration). A direction is a planet-fixed unit vector with +Z north, +X at zero latitude and longitude and +Y east there. Angles are in radians. Give this family a radius of 6,000,000 m. Read the radius from each history so that the separate TECH-02 strip retains its own scale. At t0 elapsed time is exactly 0 model years, revision 0. No rate conversion is needed. Distances below are surface arcs in m unless labeled otherwise. Areas use m². Elevations increase outward from the reference sphere.

### 1. Obtain the abstract faces

Geometry supplies stable vertices, directed edges with two opposite uses, oriented face interiors, cyclic incidence, local coordinates and a way to locate a direction. The generator assigns properties by these IDs. Drawing and calculation subdivisions must map back to them. It must be possible to query an edge before loading either side.

The following input makes the probes reproducible by hand. The project chose the subdivision count. Source I3 supplies only the projection precedent.

- Take a cube with coordinates from −6 to 6 on each axis. Divide each side into 12 by 12 unit squares. Identify coincident vertices and edges across sides, then project rays from the center to the unit sphere. A straight side segment projects to a short great-circle arc. Each ray meets the cube surface once, with shared incidence at ties. See [I3](#technical-evidence) for the projection precedent.
- Label vertices by integer triples before rotation. Direct each edge from the lexicographically smaller endpoint to the larger. Label faces by signed side and the two lower cell coordinates in remaining X, Y, Z order. On +X, `F(i,j)` spans Y from i to i+1 and Z from j to j+1. Orient loops with the interior on the left. Retain the sign of each edge use.
- Rotate the entire construction by `b0 + 2 b1` positive quarter turns about +Y. One turn maps `(x,y,z)` to `(z,y,−x)`. This tests equatorial, polar and seam placements. All labels below use the original chart. Convert any chart point to a world direction by rotating and normalizing it.

Use the original labels as typed keys within a history. Key edges by ordered endpoints and the two cores, zones, slabs and anomalies by type and west/east role in the original chart. Enumerate keys lexicographically within each type, using numeric coordinate order. Start cyclic lists at their least directed use and retain cyclic orientation. A control branch keeps the original keys. Qualify new records by branch. Neither creation order in memory nor a renderer handle can break a tie.

### 2. Assign carriers and material

Give the −Y and +Y sides to oceanic carriers W and E respectively. Give all four other sides to P. Mark +X faces with `−5 ≤ i ≤ 4` and `−4 ≤ j ≤ 3` as continental. All remaining faces carry oceanic crust, including the apron on P. Thus an edge between carriers can have oceanic crust on both sides.

Give each original face a typed material portion keyed by that face, with a separate carrier reference and an empty cover sequence. Record an initial inventory, no recorded predecessor, share one and no surface exit. Core membership groups existing portions without adding area.

| Starting attribute | Assignment | Reason and limit |
| --- | --- | --- |
| Two old stable cores | West column i = −3 and east column i = 2, both in rows −1 and 0. Extend each through row 1 if b4 or b5 respectively is set. | Leaves four intervening columns and parallel comparisons. Stability is a material class. No permanent rigidity or exact age follows. |
| Other continental material | Use ordinary continental material elsewhere. If b6 is set, mark only `F(−1+b7,0)` as potentially weaker. Otherwise b7 has no effect. | A local contrast can be absent. It supplies neither a load nor a connected failure path. |
| Inherited state | Assume zero stored stress in Pa for this reference family. Prior strain, quantitative strength and formation dates are unknown because prehistory was omitted. | Measure changes relative to S0. Zero change at the reference date says nothing about earlier deformation. |

The same rules can produce identical worlds for different seeds. Keep the first differing choice and its basis in the creation report. Never select a start by running it forward.

### 3. Set ground and water, then derive the shore

Assign one solid height h to each shared vertex. Apply the first matching row. Chart coordinates here denote **vertices**, including rectangle endpoints.

| Support | h in m |
| --- | ---: |
| On +X, −3 ≤ Y ≤ 3 and −2 ≤ Z ≤ 2, plus the two shoulders at `(Y,Z) = (−2+4 b2,3)` and `(−2+4 b3,−3)` | 240 + 120 b14 |
| Remaining +X vertices with −5 ≤ Y ≤ 5 and −4 ≤ Z ≤ 4 | −120 |
| Everywhere else | −3800 − 400 b15 |

These are synthetic highland, shelf and deep floor contrasts. They exercise inundation without requiring an age-depth relation. Use a single continuous height field. Divide each chart square from its low-low to high-high corner for interpolation only. Interpolate linearly in the planar triangle after intersecting the direction ray with the cube. Both sides use the same height along a shared edge. Preserve the reference field through refinement. The diagonal has no material significance.

Set the initial level w to 0 m on the same datum. Clip each triangle at w. Flood the strictly lower pieces from the center of the opposite (−X) side through shared intervals of positive length. Water depth is `w − h` there. The solid surface under this water is the seafloor, including drowned continental crust. Dry ground above w and the connected sea meet at the coast. At equality report contact and inspect the adjacent sectors. A point contact alone opens no passage. An isolated low has unknown local water supply and cannot be called sea [L2b](weltenbau/vertiefung/synthese/Landschaft.md#l2b).

This family requires one connected positive-area dry component and one connected exterior water component, with no unresolved basins. The high vertices form a connected rectangle with two attached shoulders. All low vertices have paths around it to the exterior. Each strict high or low triangle piece reaches a vertex of its sign. Every triangle touching a high vertex lies within the continental footprint. Consequently the shore lies inside that footprint and all emergent land is on P. Verify the clipped pieces even when this construction predicts success. A fixed level is a starting assumption. It gives no water budget for later dates.

### 4. Attach existing zones and heat

On each +X edge chain at Y = −6 and Y = 6 take three successive unit segments in increasing Z, beginning at `−2+b8` and `−2+b9` respectively. Record two existing active zones. Each names its ordered signed edges, oceanic lower portions, upper portions on P and a distinct inherited sinking slab ID attached to that lower plate along the chain. Slabs are separate deep inventory outside the surface ledger. Remaining carrier contacts have no assigned process.

Facing increasing Z, left is the outward unit normal crossed with the forward tangent. At Y = −6, W is left and P is right. At Y = 6, E is right and P is left. Record polarity as the upper side [I4](#technical-evidence) and the cross-front direction from lower to upper. Reversing traversal swaps left and right while preserving the physical parties and direction. Attachment is an assumption. Slab depth, mass, dip, age, traction, front velocity and intake remain undetermined. An active label alone consumes no area [T3b](weltenbau/vertiefung/synthese/Tektonik.md#t3b).

Give one regional temperature excess to each of `F(−3+2 b10,−1+b11)` and `F(1+b12,−1+b13)`. Use +20 K above a common reference there and 0 K excess elsewhere. Save each footprint, anomaly ID, difference, reference and date. Read the value on each incident side at a discontinuity. This coarse contrast lets warmth coincide with a core or intervening material independently of the weakness flag. Absolute temperature, depth profile, duration, transport and mechanical effects remain open. No preassigned uplift accompanies it.

### 5. Register the observations

Before any change, select all faces in columns −3 through 2 and rows −1 and 0. In each, register three material points at local chart offsets `(1/2,1/4)`, `(3/4,1/4)` and `(1/2,3/4)`. Store each marker ID by portion and point ordinal, its material coordinates, reference direction and height. Save the ordered triangles, their orientation, pairwise arc distances and links to corresponding points in adjacent groups. Use increasing chart columns for the across comparison and rows for the along comparison. Both reach the same core columns. Retain all groups even if some subsequently stay quiet.

Freeze the first point in F(0,0) as fixed direction q₀ and track its material marker m₀ separately. The groups support the later [spatial comparison](weltenbau/vertiefung/synthese/Roadmap.md#verteilung). They confer no special properties on the observed material. The [four controls](weltenbau/vertiefung/synthese/Antrieb.md#kombination) would branch from this same inventory with the same markers. TECH-04 and TECH-05 still have to justify loads, resistance, thermal effects and response. Unknown inputs cannot silently become zero.

## When the library can return S0

Validate a private candidate before returning S0. Run the same checks on a candidate S0 reload before replacing a live session. Apply these start conditions only at t0. A later change may legitimately split the land.

1. **Coverage.** Check witnesses, oriented loops, edge twins, complete vertex fans and exactly one portion and carrier per open piece, including the ocean. The cube input has 864 faces, 1,728 edges and 866 vertices before calculation cuts. Check local coverage as well as total area against `4πR²`. A missing wedge plus an equal overlap fails twice.
2. **Inventory.** Check typed references, positive areas, connected carrier regions, two distinct continental cores with intervening material, a continuous dry connection on P, the exterior sea, field coverage, polarity, slab links and two distinct positive regional anomalies. Reject a zone with reversed parties, a detached initial slab, a missing height or an assumption passed off as a measured age.
3. **Observations.** Verify every marker against its original interior and carrier. Require nondegenerate triangles, consistent units, a complete record of assumptions and an empty simulated event history. Only initial state and reference observations are admissible. Reject prescribed velocities, future dates, rupture paths, planned transfers and delayed random choices in any layer.
4. **Uncertainty.** For these inputs compare integer labels and chart fractions exactly. Retain the defining directions and incidence for exact boundary probes. Require equal identity, order, knowledge, time and classification across repeats. Before numerical trials bound the combined construction, transfer and query errors in m, m² and elevation m. For a gap of width d and a per-side position bound e require `2e < d`. For a wet/dry sign require the height difference to exceed the combined height and level error, or an exact sign. Unresolved contact is reported with candidates and bounds. If validity depends on it, withhold S0.

On failure return the stage, profile, invariant, date, participating IDs or chart region, expected and observed evidence and uncertainty. Keep a reproducible input in the diagnostic report. No retries, silently filled gaps, fallback continent or seed change. For example, deleting the W slab link fails at its three edges even if all land tests pass. A missing formation date is allowed with a reason. A rule requiring that date later must expose the missing input or use an explicitly justified assumption.

**Save before opening a view.** Persist history and branch identity, revision and clock, rule and schema identifiers, numerical settings, frame, radius, datum, signed topology, material and cover records, lineage, ID allocation state, initial fields with support and interpolation, zones, slab links, anomaly references, sea source and level, markers, observation directions, provenance and empty event list. Save the actual geometry and field values, including those outside visible regions. Keep seed and selection diagnostics in a separate creation report. On `resume`, check compatibility, rebuild indexes and derived water connectivity, then revalidate from the records alone. No generator, seed, camera, entity ID or random draw is needed. A different ruleset needs a compatible reading contract or an explicit refusal.

## Two ways to inspect a point

### A generated case worked by hand

Seed 0 leaves the chart unrotated. Both cores occupy the two central rows. There is no weakness flag. The anomalies are on F(−3,−1) and F(1,−1). Both fronts span Z from −2 to 1. The solid levels are +240, −120 and −3800 m.

- At t0, q₀ is the unit direction of `(6,1/2,1/4)`, equivalently `(24,2,1)`. The ray hits the open interior of F(0,0). Its portion is ordinary intervening continental material on P, with no cover and 0 K excess. West, east, south and north neighbors are F(−1,0), F(1,0), F(0,−1) and F(0,1), all on P. All four corners are at +240 m, so h = +240 m. The point is dry at w = 0 m. Following m₀ yields that same direction and portion. Its origin is initial inventory, formation date unknown, last event absent because no step has occurred.
- At `(6,4.5,0.5)` the floor is −120 m on continental F(4,0), depth 120 m. At `(6,5.5,0.5)` the oceanic F(5,0) on **the same P** has h = (−120 − 3800)/2 = −1960 m and depth 1960 m. Both points lie on interpolation diagonals and each has one geological occupant. At Y = 6 the eastern front has F(5,0) on P to the left and the +Y face with lower coordinates (5,0) on E to the right. Both report −3800 m and oceanic crust. The slab belongs to E. At elapsed time T [undated starting seafloor](weltenbau/vertiefung/synthese/Grundlagen.md#aussenozean) still present is at least T years old.
- **Water-only counterexample.** Along Z = 0.5 from Y = 3 to 4, h drops linearly from +240 to −120 m. The shore crosses at Y = 3 + 2/3. In a read-only comparison at w = +120 m it crosses at 3 + 1/3. At Y = 3.5 the +60 m ground goes from dry to 60 m under connected water. Keep the solid field, portion, neighbors, P, crust transition at Y = 5 and plate boundary at Y = 6 fixed. A separate low behind a higher sill must remain outside the sea. No change to the original S0 or its event history is allowed.

**Edge and vertex in the same start.** At `(6,1,−1/2)` request edge `(6,1,−1) → (6,1,0)` in both directions. Its stored left side is F(0,−1) at 0 K excess and its right side F(1,−1) at +20 K. At its upper vertex the cyclic sectors are F(0,−1), F(1,−1), F(1,0), F(0,0), up to a cyclic shift. Each returns its own continental portion on P, h = +240 m, w = 0 m, empty cover, inherited origin and no simulated event at t0. Only F(1,−1) is warm. It touches F(0,0) at a point and is absent from q₀'s edge neighbors. Compare the [TECH-02 probes](SPHERICAL_GEOMETRY.md#cross-check-on-the-generated-faces) before and after reload.

### The shared TECH-01 profile

Use the [closed TECH-02 strip](SPHERICAL_GEOMETRY.md#a-closed-example-with-a-local-cut) as a **separate synthetic history**. This isolates interface errors from generation. None of its distances, heights or later changes is a sampling rule. At t0 the intervals along the equator are 0–40,000, 40,000–60,000 and 60,000–100,000 m. Take longitude x/R from +X, R = 6,371,000 m. Choose q at x = 41,000 m and marker m in M at that direction before any later observation. Its along-profile fraction is 1/20. N is the surrounding face.

Use one history, branch, physical date and committed revision per read. Geometry supplies the direction, classification, oriented uses, neighbors and support coordinates. The starting inventory supplies typed `portion(X)` for each `face(X)`, `plate(P)`, crust, cover, dated values, references and knowledge. For a fully specified t0 read assume continental portions, empty cover, +100 m on all four faces, w = 0 m, no local front or anomaly and inherited origins with unknown formation dates. These are local query fixtures. They do not constitute a valid model C globe.

| Probe | Required geometry at that date | Joined answer from the library |
| --- | --- | --- |
| Interior q at t0 | M, with west L, east R, north and south N | M on P, dry at +100 m. Profile neighbors L and R, distinct edge neighbors L, R and N. `follow(m)` returns M at q. |
| Equator x = 40,000 m at t0 | One `eLM`, south to north. L uses it forward on the left, M in reverse on the right. | Return L/P and M/P separately at +100 m, w = 0 m, from either region. L borders M and N, M borders L, R and N. Neither side owns the point alone. |
| J at the north end of `eLM` at t0 | Vertex at longitude 40,000/R, latitude 10,000/R. Incident arcs L/M, M/N and N/L. Cyclic sectors L, M, N viewed from outside. | Return L/P, M/P, N/P with the same heights and separate origins. N borders L, M and R. No new portion at the vertex. |

Use the same vertex and edge identities at their dated positions for the supplied t1 observation. The edge has reached q. The marker is at `41,000 + 20,500/20 = 42,025 m` in M. Its +130 m observation gives no height for q. Query each edge side's dated field or report missing data. At t2 the fixture places q in L and m at 43,050 m in M. Neither t1 nor t2 has a numerical duration here. Asking S0 alone for either must return unavailable with t0 as the only recorded date.

Repeat the three reads before and after a seed-free reload of the fixture. The [calculation cut at t1](SPHERICAL_GEOMETRY.md#refine-and-coarsen-at-t1) must leave q on eLM, m inside M exactly once and J incident to L, M and N. Use the [strip error budget](SPHERICAL_GEOMETRY.md#error-budget-for-the-example) for this comparison alone. Under [W1b](weltenbau/vertiefung/synthese/Welt.md#w1b) use the successor at a resolved change. A calculation revision at one date creates no new effective event.

### Globe and headless parity

| First interaction | Equivalent library read and expected result |
| --- | --- |
| Enter the seed and open the paused globe at t0. | `create(seed)`, validate, `snapshot(S0)`. Read the entire inventory without a scene. |
| Rotate, zoom, switch between material, carriers, ground, water, fronts and heat, then select the saved q₀. | `locate(history,t0,q₀)` at the displayed revision. Show IDs, side values, signs, datum, units, uncertainty, source and reason for no event. A cursor pick must first yield a planet-fixed direction with a pick error. |
| Pin m₀ and compare the neighboring groups. | `follow(history,t0,m₀)` returns the reference position, material coordinates, carrier, neighboring portions, marker frame, unchanged reference geometry and matching height. Keep the fixed and tracked selections separate. |
| Select an exact edge or junction with the other region unloaded. | Use the saved geometric witness for `locate`. Expand every incident sector. Distinguish shared arcs from vertex-only contacts and preserve repeated uses. |
| Close the scene and reopen the same save. | `resume(snapshot,rules)`. Discard stale revision results and repeat both reads before rebuilding the view. |

Repeat creation, reverse polar and equatorial visits, move the longitude cut, change zoom and add redundant reads. Compare the same direction in the same history before and after seed-free reload. Use seeds 1 and 2 as rotated counterparts of seed 0, rotating probes with the world. Seed 64 alone adds the weakness to F(−1,0). Check unchanged topology, elevation and empty event history. An extra read, a finer calculation or a visible seam must create no new geological party. Compare continuous quantities against declared bounds and keep the first discrepancy.

## Limits of the interface

The [TECH-02 contract](SPHERICAL_GEOMETRY.md#contract-with-the-starting-world) and the table above agree on the interior, edge and junction, including the extra neighbor N outside the line profile. A face key is a convenient original portion key only in this construction. Geometry may map several faces to one portion. Keep the IDs typed, preserve edge intervals and evaluate the saved height support even when a calculation cut crosses a marker.

The study establishes a paper comparison. The strip's large exterior face tests orientation, while the cube tests many small faces. A general reader needs both. The initial chart aligns material samples, heat and relief supports. Edges between equal classes are inventory divisions with no implied physical weakness. A later mechanics study must test for artificial alignment of deformation with those divisions. Numerical bounds for a particular representation, field transfer across a new mesh and parity after an actual save remain to be demonstrated. [E-003 through E-007](DECISIONS.md#e-003) require later dated relief and an autonomous deformation case. This study makes no prediction of motion, failure, event time or number of continents.

## Technical evidence

Primary documentation reviewed on 2026-12-28. These observations concern representation and reproducibility. The seed allocation, distributions, dimensions and hand calculations above are study choices.

| ID | Source and scope |
| --- | --- |
| I1 | Rust [u16::from_le_bytes](https://doc.rust-lang.org/std/primitive.u16.html#method.from_le_bytes) defines the byte order for a two-byte integer. This fixes decoding alone. |
| I2 | [rand 0.10.0, StdRng](https://docs.rs/rand/0.10.0/rand/rngs/struct.StdRng.html) describes the default generator as nonportable. The bounded family needs no random stream. |
| I3 | The S2 developer guide on [cells and coordinate systems](https://s2geometry.io/devguide/s2cell_hierarchy.html) describes projecting six cube sides and using geodesic edges. Its hierarchy and spacing differ from the uniform chart here. |
| I4 | GPlates [Geological Information Model](https://www.gplates.org/docs/gpgim/), `gpml:SubductionPolarityEnumeration`, defines the overriding side relative to vertex order and allows unknown polarity. Requiring a known side and an attached slab is specific to these initial zones. |
