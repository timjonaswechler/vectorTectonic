# A world query with and without Bevy

**Accepted boundary** · [E-008](DECISIONS.md#e-008) assigns the geological world to an independent Rust library and game integration to a Bevy plugin. [E-003 to E-007](DECISIONS.md#e-003) define the outcome. The remaining interfaces and conventions are proposals. The examples are hand-built checks for [VAL-01](https://github.com/users/timjonaswechler/projects/3/views/8?pane=issue&itemId=359796935). No generator, save system or mechanics model has been tested.

## One point, two histories

Imagine a line across the material between two stable cores. Use the [three segments in the roadmap](weltenbau/vertiefung/synthese/Roadmap.md#verteilung) as a local distance scale in km, with its left end fixed. At the start the segments are L, M and R, all on plate P. Mark point **q** at 41 km in the world frame and **m** on the material there. Choose the markers before examining any change.

| Dated read | At the fixed point q | Following marker m | Solid height at m |
| --- | --- | --- | --- |
| Start t0, lengths 40 / 20 / 40 | M on P, neighbors L and R | M at 41 km | 100 m |
| Intermediate t1, lengths 41 / 20.5 / 41 | Shared edge, both L and M on P | M at 42.025 km | 130 m |
| Later t2, lengths 42 / 21 / 42 | L on P, M to its right | M at 43.05 km, neighbors L and R | 100 m |

These are three observations of uniform stretch in an illustrative profile. At t1 both incident faces reference one edge. At t2 the location has changed occupants without a plate transfer. A query that keeps looking up q loses m. A query that only compares final heights misses the excursion. A second height history of 100 / 100 / 100 m must be distinguishable.

For an event-order check, label the rise of m through t1 as H1 and its subsequent fall through t2 as H2. Read t2 first, unload L and then read t1. The history through t2 must still list H1 before H2, and t1 must report H1 as the latest height change. The labels describe the fixture alone. They never enter a generated starting state.

Now keep the same starting state and final length, but use 40 / 25 / 40 km at t2. The middle grows by 25% instead of 5%, both outer portions stay unchanged and q remains inside M. With uniform stretch within M, m ends at 41.25 km. Neither profile supplies a cause, a permanent strain classification or an autonomous positive case.

## Interface and lifecycle

The names describe operations and data, leaving Rust signatures and storage open. Only creation and advancement produce new geological state. A read always names a world history and date.

| Operation | Contract |
| --- | --- |
| `create(seed)` | Use the configured model and generation rules once. Return a validated initial state S0 or the failed invariant and affected region. Persist all generated fields needed for later refinement. No future motion, event schedule or rupture path. |
| `snapshot(state)` | Capture one complete, consistent state and its dated history after a validated update. Include the model and schema identifiers, units, reference frame, time, ID allocation state, topology, fields, material lineage, events and any pending physical state needed to continue. Exclude view caches and engine handles. |
| `resume(snapshot, rules)` | Check compatibility, invariants and references before replacing a live session. Rebuild indexes. Refuse an incomplete or incompatible save with a reason. No seed, random draw or loaded region required. |
| `advance(state)` | Request the next model-defined transition. Publish geometry, material, relief and events together. An unresolved conflict returns the last valid state, participants, time interval and missing rule. Step selection belongs to TECH-06. |
| `locate(history, date, direction)` | Return the dated interior, shared edge or junction with all incident sides, material portions, carriers, neighbors, solid and water heights, origin and last effective event or reason for none. Report uncertain membership explicitly. [E-011](DECISIONS.md#e-011) separates unresolved ocean plate identity from uncertainty about a point near a boundary. |
| `follow(history, date, originalPortionOrMarker)` | Return position, carrier, neighbors, marker geometry, deformation, heights, causes and provenance at that date. Return each descendant share once, including a recorded exit from the surface. Keep earlier states readable. |

1. **Headless** — Generate S0 with model C. Read q at t0 and retain m and surrounding marker groups across and along the zone. Save S0 before any scene exists. Continue directly and separately from the save with seed access removed.
2. **History** — In each branch, reach the same model dates. Save again at t2, reopen and read t1 and t2 in either order. Retrieve t0 as well. A continuation save must preserve the history needed for these reads. For an unavailable date, return the available interval and a reason. Never substitute the latest state. An extra read cannot insert a step.
3. **Bevy** — Load the same save through the plugin. Convert a selection to a world direction and call the same two operations with the displayed revision and date. A saved selection can supply q and m directly without picking. At t1 display both edge sides. At t2 show L under the cursor and M in the tracked selection. Discard stale view results after a reload or revision change. Removing the globe leaves both answers available.

## Who owns the data?

**Under E-008** a headless caller and a Bevy plugin depend on the Rust library. The library has no Bevy dependency. It owns the simulation clock, event order and stable identities as well as the data used to answer historical queries.

**Proposed adapter** — A plugin resource holds the session or its handle. Systems submit explicit commands and read committed revisions. Entities and components hold cameras, game objects, visible regions, mesh handles and references to domain IDs. An optional egui inspector reads the same answers. Refresh changed regions after publication and invalidate all view references on a session change.

| Criterion | Dedicated Rust structures and Bevy adapter | Authoritative Bevy ECS |
| --- | --- | --- |
| Headless test | Call the library with no engine setup. | Run a persistent simulation `World` and systems without rendering. |
| Geometry and history | Vertex, oriented edge, face, material and history records link by typed IDs. A single update validates both sides. | Components can represent those records. Systems must coordinate changes across entities and retain retired history separately from entity lifetimes. |
| Save and reload | Serialize domain records and rebuild derived indexes. | Export the same records from a consistent ECS state. Restore entities and remap references by domain ID before running systems. |
| Replay | Explicit transitions and ordered inputs. Parallel merges still require a defined order. | Scheduling can express dependencies. Query iteration and entity allocation cannot supply geological order. |
| Game integration | The adapter refreshes changed regions. Revision handling and data transfer cost work. | Gameplay systems can use component queries directly. Unloading a view must leave every simulation entity intact. |
| What could change the choice | Measure view synchronization, memory, full history cost and a single late regional read. | Reconsider if frequent direct game access outweighs mapping and scheduling costs under the same checks. |

Both use Rust and support a renderer-free run [A1–A4](#technical-evidence). The deciding benefit for VAL-01 is being able to inspect a complete save and its history with ordinary library calls. A Bevy resource containing the library already provides a game integration point. Mirroring every vertex in a second writable world would require reconciling two answers after each edit.

## Shared conventions under consideration

| Concern | Proposed contract |
| --- | --- |
| Coordinates | Use a right-handed, planet-fixed unit direction. +Z points north, +X to latitude and longitude zero, +Y to 90° east. Input angles in radians, positive north and east. Longitude at a pole carries no identity. Keep the sphere radius in metres. Convert to scene axes and scale only in the adapter. |
| Geometry | One oriented edge record with opposite uses by neighboring faces. Keep vertices, edges and faces distinct from carriers, material, markers and events. Define positive edge travel from start to end and left by outward normal crossed with forward tangent. Report all sides at junctions. |
| Quantities | Distance and solid elevation in m, area in m², water level in m relative to the same datum, positive outward. Distinguish surface arc, material length and projected distance. Use m per model year for velocities, Pa for stress, K for temperature differences and dimensionless strain with extension positive. Include frame, direction, uncertainty and provenance. |
| Time | Elapsed model years from t0, increasing forward. Declare the year duration when converting rates. Record physical date separately from revision, formation age and observation date. Use half-open validity intervals, with the successor visible at a resolved change. Preserve before and after records. |
| Knowledge | Distinguish known value or bound, assumption with basis, unknown with reason, and inapplicable. Undated initial seafloor at elapsed time T is at least T years old. An unresolved cause cannot establish stability. |
| Identity | Persistent typed IDs within a history, reproducibly assigned across repeats. Keep a common origin across control branches and qualify later records by branch. Preserve predecessor, successor, share and fate. A drawing subdivision creates no geological event. |

### Replay and counterexamples

1. **Repeat** — Record generation algorithm, input ordering, model rules, numeric settings and build context. Compare fresh creation, uninterrupted continuation, seed-free reload and Bevy inspection. Visit regions A then B and B then A, add a t1 read and vary zoom. Compare exact identities, ancestry, neighbors, explanations and event order. Set bounds for position, area, height, strain and timing before execution. Cross-platform agreement needs evidence [A5](#technical-evidence).
2. **Ordering** — Read one revision, combine proposals in a reproducible order and validate all affected portions before publication. Preserve causal order. List independent simultaneous events by stable key within one dated group. Conflicting claims on the same portion require a joint rule or an unresolved interval. Sorting IDs cannot decide which physical claim wins. Keep the states bracketing the first discrepancy.
3. **Boundary** — Suppose each visible region creates its own edge and the first loaded side wins. At t1, visiting L first returns L alone and reversing visits returns M alone. Without a renderer there may be no edge. Reject all three answers. A shared record must return the same edge and both sides even before either view exists. A gap plus an equal overlap must fail despite the correct total area.
4. **Deformation** — Compare marker groups across and along the zone into stable surroundings. Read shape, spacing, shear, loading, resistance, stored stress, thermal effects, prior state and immediate solid elevation together. Distinguish rigid motion, reversible response and supported permanent change. Require a cause for any change or justified absence. Water level alone cannot move the solid surface. At least one autonomous case must exceed uncertainty.
5. **Controls** — From the same saved material compare neither contribution, subduction alone, heat alone and both, changing one contribution per comparison. In an isolated unloaded sample with no stored stress, weakness alone produces neither extension nor fracture. Lower strength alone adds no tension. Removing only the slab connection ends its direct pull. Any remaining motion needs separate support. Equal trench intake permits different inland responses in the [worked controls](weltenbau/vertiefung/synthese/Antrieb.md#subduktion). Controls cannot replace an autonomous run.

## Interfaces for the next studies

| Study | Independent design | Shared check |
| --- | --- | --- |
| TECH-02 · Geometry | Compare spherical representations, edge incidence, point classification and computational refinement. Work with synthetic labeled faces before distributions exist. | Supply dated topology and material correspondence through refinement and coarsening. Check opposite edge uses, poles, longitude seam, junctions, local coverage, transfer errors and conserved shares. Zoom only changes display detail. |
| TECH-03 · Starting world | Describe seed choices, exclusions and invalid starts against abstract faces. Include one connected landmass at the declared level on one plate, old cores, intervening material, outer ocean, oriented active zones and heat anomalies. | Populate S0 with material IDs, known or unresolved carriers, initial ground and seafloor, water level, polarity, slab connections, assumptions and markers. Distinguish coast, crust transition and plate boundary. Reuse the same dated queries for the globe and headless checks. |
| TECH-04 and TECH-05 | Drivers describe the path, units and direction of each contribution. Mechanics describes the response of the same portions, including relief. | Exchange dated IDs, geometry, marker frames, loads, resistance, stored state, uncertainty and cause. Return material changes, elevation, history and refinement needs together. Terrain feedback and response law remain open. |

Reconcile TECH-02 and TECH-03 on the same interior, edge and junction before proposing a prototype. Both must identify the same parties after save and reload. The [starting conditions](weltenbau/vertiefung/synthese/Grundlagen.md#ausgangswelt) and [time and material checks](weltenbau/vertiefung/synthese/Welt.md#w1b) constrain these interfaces. TECH-04 and TECH-05 also require a separately verified starting-world prototype. [TECH-06](SIMULATION_LOOP.md) proposes step selection, event handling and the VAL-01 validation plan.

## Open design choices

| Choice | Recommendation and trade-off |
| --- | --- |
| Packaging and host | Start with a Cargo workspace to test the library separately from the Bevy app. Keep internal modules together until separate packages justify their dependency overhead. A single package with optional features is viable if a headless build excludes Bevy. Use Rust for both callers to share types and tests. A foreign runtime would add conversion and distribution work without a required second host. |
| Saving history | Start with explicit versioned records and complete reference states for the small checks. Consider Serde for encoding. Handwritten encoding gives more layout control and more compatibility work. Compare full copies with checkpoints plus recorded changes for storage and historical read cost before selecting a format. Reject unsupported revisions until a migration is verified. |
| Replay | Prefer a named reproducible generator and fixed sampling rules over a default RNG. Retain the generated initial fields. Start with a serial reference order and compare parallel reductions against it. Define numeric bounds and supported targets before claiming portability. |
| Inspector | Compare Bevy UI with an optional egui inspector. Prefer Bevy UI unless egui's inspection controls justify another dependency. Either must work from the same read results. No UI package, performance budget or mechanics solver is selected. |

## Technical evidence

Primary API documentation checked on 2026-12-28. Versions identify the pages reviewed. These observations establish capabilities and constraints only. No compatibility build, performance measurement or replay trial was performed.

| ID | Observed in the source |
| --- | --- |
| A1 | Bevy 0.20.1 documents [standalone ECS](https://docs.rs/bevy_ecs/0.20.1/bevy_ecs/) and a window-independent schedule runner in [MinimalPlugins](https://docs.rs/bevy/0.20.1/bevy/struct.MinimalPlugins.html). |
| A2 | [Plugin build](https://docs.rs/bevy_app/0.20.1/bevy_app/trait.Plugin.html) configures the app. A [resource](https://docs.rs/bevy_ecs/0.20.1/bevy_ecs/resource/trait.Resource.html) has one instance per type per world. [bevy_egui 0.43.2](https://docs.rs/bevy_egui/0.43.2/bevy_egui/) shows plugin registration. |
| A3 | [Entity aliasing](https://docs.rs/bevy_ecs/0.20.1/bevy_ecs/entity/struct.Entity.html#aliasing) allows reuse after despawn. [Query iteration](https://docs.rs/bevy_ecs/0.20.1/bevy_ecs/system/struct.Query.html#method.iter) has no guaranteed order. |
| A4 | [Schedule chaining](https://docs.rs/bevy_ecs/0.20.1/bevy_ecs/schedule/trait.IntoScheduleConfigs.html#method.chain) orders successive systems within a schedule. [RunFixedMainLoop](https://docs.rs/bevy/0.20.1/bevy/app/struct.RunFixedMainLoop.html) consumes elapsed time. |
| A5 | [rand 0.10.5 StdRng](https://docs.rs/rand/0.10.5/rand/rngs/struct.StdRng.html) allows algorithm and platform differences. Rust documents unspecified precision for functions including [f64 sine](https://doc.rust-lang.org/std/primitive.f64.html#method.sin). |
| A6 | [Cargo workspaces](https://doc.rust-lang.org/cargo/reference/workspaces.html) share commands and a lockfile. [Serde 1.0.230](https://docs.rs/serde/1.0.230/serde/) provides generic serialization and deserialization. |
