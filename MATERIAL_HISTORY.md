# What happened here, and where did the material go?

**TECH-05.1 · Design study.** Pick a direction after the run. At each requested date, find the material then occupying that direction. To follow the original material instead, invert its map **once at the starting date**, then carry that material coordinate through later maps and transfers. Join each path to events where and when they intersect. A timeline can be the result of this query. The expensive requirement is retaining spatial and temporal detail sufficient to distinguish the possible answers.

[Worked records](#two-reads-from-one-save) · [A crossing](#a-point-chosen-afterwards) · [Changing meshes](#one-frozen-date) · [Restart](#reading-backwards-and-continuing) · [Alternatives](#what-to-retain)

## Evidence boundary

- **Agreed.** [E-003 through E-008](DECISIONS.md#e-003) require autonomous, explainable regional deformation with contemporary relief and library-owned history. [E-009 through E-013](DECISIONS.md#e-009) separate dated geological geometry, display contours, unresolved ocean membership and local resistance, and limit the starting contact exception. Keep a remote ocean portion even when its carrier and velocity are unknown.
- **Observed at the start.** At 706ac50 the [headless seed 64 round trip](README.md#run-without-a-window) printed identical year 0, revision 0 reads for q₀ and m₀ on face 1000, material 20002, plate 0, ground 240 m. [Schema 2](crates/tectonic-core/src/snapshot.rs) wraps [starting records](crates/tectonic-core/src/initial_world/persistence.rs) including surface, materials, relief, markers, fronts, slabs, thermal field and properties. The seed remains in the report. Restore checks the initial date and rejects nonempty events. [W1](validation/W1.md) reports unavailable later reads, unknown prior strain and formation history, sampled replay and build-dependent low bits. The [v9 fields](TECTONIC_DRIVERS.md#fixed-starting-observation) are dimensionless. They supply neither calibrated loads nor a damage chronology.
- **Research basis, via existing reviews.** [W4a–c](weltenbau/vertiefung/synthese/Welt.md#w4a) distinguish effective and observation dates, historical inventory and surviving fractions, and area versus stock. [G1 and G4](SPHERICAL_GEOMETRY.md#technical-evidence) document shared arc traversal and assumptions behind conservative remapping. [M3 and M4](MATERIAL_MECHANICS.md#source-register) give precedents for marker transport and incremental hardening. None establishes that an event outline reconstructs an interior displacement or that a stock average preserves yield history.

Everything below is a proposal or a manufactured check. The strip, crossing, unloading and physical split are separate fixtures. They do not extend the saved v9 run.

## Four kinds of record

Use a history and branch key, stable typed IDs, committed revision and effective elapsed model years. Retain the observation date, source, units, frame, assumptions and error bounds separately. Use [planet-fixed unit directions](ARCHITECTURE.md#shared-conventions-under-consideration), stored radius in metres and oriented local bases. Resolve changes with the successor visible at its start, retaining the preceding side for inspection.

| Record | Content and purpose |
| --- | --- |
| Current state | Shared oriented curves, sectors, portions, carrier knowledge, layers and live stock. For each material patch retain a reference domain, map to the sphere and local fields needed by the next update. Include contact links, load and boundary state, evolving thermal inputs, thickness, ground and water. |
| Historical evidence | Immutable dated versions or reconstructible changes, observations with their supports, predecessor maps, stock contributions and exits. Preserve retired pieces. A value measured at one anchor constrains only that anchor unless a reconstruction rule is supplied. |
| Causal event | One ID, interval, cause references and evidence, participants with roles and subdomains, dated geometry or its motion rule, effect field and links to before/after versions. Record distinct effects on different sides. Earlier occurrence alone establishes no cause. |
| Derived lookup | Time ranges, conservative spatial envelopes over the whole motion, reverse links to events and descendants, mesh intersections, display tiles and query caches. Rebuild from retained records. Key caches by branch, revision, date and layer. A full scan is the reference check. |

Record continuous updates even when no named event occurs. An event describing uplift may omit horizontal motion, accumulated plastic strain and stored stress. Conversely a pair of states can hide a closed excursion and its cause. Reuse unchanged versions by reference with explicit validity. Missing coverage differs from a certified unchanged interval.

## Two reads from one save

Store the [TECH-02 strip](SPHERICAL_GEOMETRY.md#a-closed-example-with-a-local-cut) once at t0. Radius 6,371 km, equatorial x east from +X, meridian ends at latitudes ±10 km divided by radius, minor great-circle top and bottom sides, exterior N. L, M, R and N share carrier P. Keep eLM oriented north, L forward, M reverse. The initial along-strip knots are 0, 40, 60, 100 km. In each portion store the reference fraction ξ and map x = west + ξ width on the equator. For m retain (M, 1/20). A new point on this line can obtain its own ξ by inversion. Off the line this one-dimensional rule supplies no material correspondence.

A late save contains that base and two ordered changes. Each replaces the four knot positions, regenerates the same incident arcs by the strip rule and records the observation at m. The t labels order the observations without asserting durations.

| Effective record | Knots in km | locate at q = 41 km | follow m in M | Solid at m and latest height event |
| --- | --- | --- | --- | --- |
| Base t0 | 0, 40, 60, 100 | M | 41 km | 100 m, none |
| Change t1 | 0, 41, 61.5, 102.5 | eLM with L and M | 41 + 20.5/20 = 42.025 km | 130 m, H1 |
| Change t2 | 0, 42, 63, 105 | L | 42 + 21/20 = 43.05 km | 100 m, H2 |

H1 records +30 m through t1, H2 records −30 m through t2 on the same anchor, both with unknown physical cause. Their order follows effective dates. Do not copy 130 m to either t1 edge side. At t2 the current occupant of q has L coordinate 41/42. Its own past differs from that of m. M still has L and R as along-strip neighbors. No plate transfer occurred.

Read t2, evict L from the view, read t1 then t0. The height histories returned are [H1,H2], [H1], [] with no writes. A flat twin with identical geometry has 100/100/100 m and no height events. Dropping the middle observation and its change evidence collapses both to the same endpoints. In another branch replacing the final knots by 0,40,65,105 gives q inside M and m at 40 + 25/20 = 41.25 km. The same span hides 25% versus 5% middle extension. Even identical boundary motion would allow different interior maps, for example ξ and ξ² agree at both ends.

## A point chosen afterwards

Add a separate synthetic branch between t0 and t1. Define phase u from 0 to 1 linear in elapsed time over this interval only. Scale every equatorial knot by 1 + u/40. Thus eLM moves from 40 to 41 km. Prescribe this **one** shared regional exposure record.

| Field | Saved value |
| --- | --- |
| Event X, cause | Active for 0 ≤ u < 1. Input F is a prescribed moving source with unit dimensionless peak. Deeper origin unknown. X records its local thermal contribution, with no implied mechanical change. |
| Vector support | Planet-fixed chart x = radius × longitude, y = radius × latitude in km. Center c = 39 + 3u km, meridian sides c ± 0.25 km and parallel sides y = ±1 km. Keep the end geometry as the limiting outline. |
| Effect and participants | Inside, H = 1 − 4 abs(x − c) with distances in km, zero outside or inactive. Use the same source ID on both banks. Clip to dated L and M separately, retaining the intersected portion references and source rule. Background zero. |
| Material field | Retain D = ξ on M, D = 0 on L, defined independently of X. These are imposed material values. Damage evolution, temperature in K and strength in Pa remain unspecified. |

The center outruns eLM by 2 km per unit phase. The footprint has positive width on both sides for 3/8 < u < 5/8. At u = 1/2 the center and edge coincide at 40.5 km. Both sides see H = 1 from **one** X. A regional tally counts X once even if two clipped supports reference it.

After saving, choose p = (40.5, 0) km. A time index selects X and its swept x range [38.75,42.25] admits p. Test the actual geometry and effect at each date. Solving abs(40.5 − 39 − 3u) < 0.25 gives positive exposure for 5/12 < u < 7/12. The site goes from M through the shared edge to L. Its original material has ξ = 0.025 and moves to 40.5 × 1.025 = 41.5125 km at t1. At half phase it is at 41.00625 km, outside X, still with D = 0.025. Its exposure instead satisfies abs(1.5 − 1.9875u) < 0.25, or 100/159 < u < 140/159. The two histories use the same event.

The limiting outline [41.75,42.25] misses p entirely. A final-outline search loses a real hit. Neighbor (43,0) never intersects. At t1 even (42,0) has zero contribution. At u = 1/4 p is inside the swept envelope but outside the footprint. A candidate index alone gives false positives. Clip in time as well as space, include tangencies separately from positive effects and report unresolved entry and exit brackets if motion is only bounded.

### Independent resolutions

| Layer | Support, reconstruction and check |
| --- | --- |
| Geological geometry and motion | Dated spherical curves with shared incidence. Use explicit maps in material charts, with inverse and orientation checks per patch. Resolve endpoints, both banks and full junction fans. Subdivide curved approximations to a declared angular bound. Unknown or folded inverse returns candidates or failure. |
| Material memory | Independent reference patches with one-sided coefficients, tensor basis, composition, damage, stress, signed plastic strain and accumulated scalar a. Evaluate the affine D from endpoints, insert ξ = 1/2 with D = 1/2, then remove it. At ξ = 0.025 the result stays 0.025. Retain jumps as separate supports. A new quadrature point samples these records. |
| Regional heat | In X use nodes at c − 0.25, c, c + 0.25 and linear segments within the clipped band. Add both midpoints with H = 0.5 while holding D fixed. At c + 0.125 both resolutions give 0.5. Removing the peak yields zero everywhere and fails. Evaluate v9 by its own saved modes. |
| Relief and water | Keep dated solid supports with their own chart interpolation or explicit column rule, and a separate water reference in m. Preserve isolated observations as such. A shoreline additionally needs connectivity. A new display triangulation cannot supply missing heights. |
| Calculation and display | Intersect calculation cells with physical supports before integration. Independently double drawing subdivisions and pick the original directions against each layer's dated contour. Require unchanged IDs, H, D and histories. Neither operation changes physical resolution by itself. |

The affine cases are exact in real arithmetic. For sampled fields require reconstruction bounds over each support including unresolved extrema, motion and interpolation error. Refine one layer at a time against the retained function or an independent finer reference. A smooth picture or agreement at the nodes alone supplies no bound. Without one, label intermediate values estimates and keep ambiguous classifications unresolved.

## One frozen date

1. **Calculation only.** At t1 cut M on the equator through q and m as in [TECH-02](SPHERICAL_GEOMETRY.md#refine-and-coarsen-at-t1). Calculation vertices, edges and faces go (8,10,4) → (10,13,5) → (8,10,4). The geological counts stay (8,10,4). Match subdivisions on both banks. Keep q on eLM, its ±1 m probes in L and M respectively, the northern junction in cyclic order L,M,N and m once in M by typed ID even when two cells reference it.
2. **Stocks.** Each reflected half has area about 205,000,092.698 m². For uniform tracer contribute old kg times overlap area divided by old area within each origin and layer. Audit source rows, destination columns and coverage multiplicity in both directions. L plus M gives 20 + 80 → 20 + 40 + 40 → 20 + 80 kg. Fail 39/41, 21/79 by origin, or a duplicate south replacing north. If only the total is known each child could contain 0 to 80 kg subject to the total. Require a distribution or refuse exact transfer.
3. **Local memory.** Separately freeze the [TECH-05 strip](MATERIAL_MECHANICS.md#one-material-history-including-relief) at year 1000. Split and recombine its uniform tracer as above. Preserve the tagged M sample once with stress/E = 0.002, elastic xx = 0.002, plastic xx = a = 0.002, position 50.20 km and ground 231 m. For the averaging challenge put this history and a quiet control on equal-area subdomains of one coarse calculation support. Keep both records, with a = 0 on the quiet side. These are independent column histories. Rotate tensors into a common frame and verify residuals, yield, work and height before accepting any projection.
4. **Release.** For M, Y/E = 0.001 + 0.5a = 0.002. Replacing both a values by 0.001 makes this 0.0015. Separately, averaging the signed residual xx to 0.001 corrupts relief. At zero local stress the actual residual is 0.002, so Δh = −30,000 × 0.002/2 = −30 m and z = 240 + 0.15 Δh = **235.50 m**. The averaged residual gives −15 m and **237.75 m**. The quiet column stays at 240 m. In reversed flow a can grow while signed strain cancels. Retain both independently.

Keep a numerical transfer journal with revisions, overlaps and errors separate from event history. Compare each cycle with the original, including the neighbor ring. Leave the old revision live if supports overlap ambiguously, a necessary subfield would disappear or bounds fail. Coarsening the calculation can save work while retaining fine material data.

**Contact gate.** Repeat [BUG-02 controls](validation/W1.md#counterexamples) directly and after restore, with unchanged order, cyclic offsets and reversed traversal preserving physical sides. Require seed 0 original tips, both banks, IDs and slab links, seed 2 midpoint normal within 2 × 10⁻¹² rad, and off-section misses. Two contacts were lost and the normal changed by about 3.05 × 10⁻¹⁰ rad in the reported cyclic cases. Keep affected loads and dependent motion unresolved. A wider search or a fictitious detachment would hide the failure. Only an evidenced cut removes the direct pull from a deep remnant. The [driver controls](TECTONIC_DRIVERS.md#matched-comparison) still require zero response for an unloaded stress-free weak sample and unknown traction on an uncalibrated path.

### A physical change of inventory

Separate synthetic branch, tracer kg from one origin A, boundary of account the tracked surface layer. At s0 store 80 kg uniformly on reference area coordinate r in [0,1]. At s1 a prescribed separation creates B on [0,0.6) and C on [0.6,1] with 48 and 32 kg. At s2 the last quarter of C, r in [0.9,1], leaves the surface into deep record D with 8 kg. Join B and the remaining 24 kg of C in successor J with two distinct source patches. Retire the inputs in the same transition. Use the original r as patch coordinate, retaining the dated placement map of each piece for spatial queries. This accounting fixture gives no new geographic positions or physical cause beyond the prescribed transfers.

Follow A at s2 by partitioning its reference intervals and counting each terminal contribution once. J has 72 kg from A via two paths, D has 8 kg. Counting J once per path at its full weight gives 144 kg. Keeping only the first incoming patch drops 24 kg. A marker at r = 0.95 follows C to D and has no surface direction at s2. Reading s0 still returns A with 80 kg. Filtering s0 by surface survival gives 72 kg. A merge of carriers alone need not mix material. If genuine mixing destroys point correspondence, report known fractions and unresolved individual fate. Reject conflicting exclusive claims on an interval. Keep external supply, burial, lateral movement, overprinting and unknown remainder distinct. This tracer balance establishes neither rock mass nor volume from surface area and leaves [W4c](weltenbau/vertiefung/synthese/Welt.md#w4c) open.

## Reading backwards and continuing

**Paper restart.** Take a complete checkpoint of the TECH-05 column at year 0 and another at 1000. Retain a change at 500 and save at 1500 with a change relative to 1000. In each change store the resulting normalized stress, elastic and plastic components, a, position, thickness, ground and path phase. Keep the fixture's linear load path, reversal, constants, zero water and reference column with the base. Validate parent revisions and all referenced versions, then apply replacements forward from the last checkpoint at or before each read in a private working copy.

| Request after load | Source | σ/E, a | M position and solid height |
| --- | --- | --- | --- |
| 1500 | 1000 + unloading change | 0.001, 0.002 | 50.15 km, 233.25 m |
| 500 | 0 + loading change | 0.001, 0 | 50.05 km, 237.75 m |
| Extra read 1250 | 1000 plus prescribed linear unloading to 1250 | 0.0015, 0.002 | 50.175 km, 232.125 m |
| 1000 | checkpoint | 0.002, 0.002 | 50.20 km, 231 m |
| Continue from 1500 to 2000 | release remaining elastic strain | 0, 0.002 | 50.10 km, 235.50 m |

The inserted read uses total axial strain 0.0035 and Δh = −52.5 m. It leaves the live cursor, pending input, next ID and event list untouched. Compare with direct continuation and with no extra read. Equal stress at 500 and 1500 cannot replace path memory. Without the prescribed path, endpoint records alone leave 1250 unavailable. Interpolation across a yield transition can be wrong even with linear applied stress. A missing change breaks dependent reads until a self-contained checkpoint. Report the gap and nearest supported dates. Reject a broken required restart chain before replacing live state.

**Continuation contract.** Keep the complete current state above, reference configurations, constitutive variables and parameters, driver and constraint state, pending physical inputs, time and integration history required by the chosen method, ID allocator, rule and numeric versions, deterministic ordering and any stream state needed after creation. Retain adaptive state if rebuilding it changes the next result. Include the historical base and changes for promised past reads. A current restart alone may discard those reads. Restore without regeneration, region visits or new random draws. Rebuild only proven disposable structures. Reject unavailable rules or incomplete dependencies. A history containing only X, H1 and H2 cannot resume unloading.

**Future acceptance.** Compare uninterrupted, restored and reversed regional reads including an intermediate request. Require exact branch-local IDs, fan order, lineage, event order and causes, dates, unknowns, stored observations and one contribution per share. For recomputed values include reference and numerical uncertainty. Use [TECH-02 limits](SPHERICAL_GEOMETRY.md#error-budget-for-the-example) on the strip (0.0005 m, 0.0005 m², 0.0005 kg) and [TECH-05 limits](MATERIAL_MECHANICS.md#refinement-and-replay) on its analytic column (errors below 0.5 m position, 0.005 m height, 0.00005 strain and σ/E). Keep unrounded references. Use the rational crossings above as exact oracles. Set application-specific spatial and time bounds before dynamic tests. Prehistory, unsampled excursions and sub-resolution variation without evidence remain unknown.

## What to retain

Compare each candidate on the same q/m strip, moving X, two plastic histories and released column. Hold shared vector topology and causal records common. Spatial and temporal choices combine independently.

| Spatial representation | Reconstruction and retained data | Update cost | Late regional read | Restart |
| --- | --- | --- | --- | --- |
| Material markers | Store moving samples with frames and memory. Exact at m, can miss X or a thin yielded patch between samples. | Move, rotate, maintain coverage and record reseeding ancestry. | Search neighbors within each bank. A late p needs a justified reconstruction or stays unknown. | Keep weights, distribution and transfer state. Positions alone lose a. |
| Independent adaptive material patches | Retain maps and local coefficients on reference subdomains, including both residuals. Loss below supported scale remains possible. | Split where bounds fail, intersect with calculation cells and audit overlaps. | Invert only candidate maps and sample each incident patch. Follow lineage across splits. | Retain fine subfields, bases and mapping versions even after mesh merges. |
| Vector regions with local fields | Store contour versions plus interior maps and field functions. Compact for affine strip and X. One region mean fails release. | Update curves, clip effects, refit fields or introduce local pieces at jumps. | Test dated containment and evaluate functions. Complex regions may require many pieces. | Keep coefficients, discontinuities and internal state. Outlines alone lose ξ motion. |

| Temporal representation | Reconstruction and retained data | Update cost | Late regional read | Restart |
| --- | --- | --- | --- | --- |
| Timeline per sampled point | Keep every observation for each chosen site and marker. Extra p and between-date hits need other data. | Append for each sample at each date. | Direct known series, gaps elsewhere. | Needs separate complete state. |
| Complete dated states | Retain every patch at each date plus interval rules for X. Preserves middle height. | Copy full state each time. | Select date directly, scan or index patches. | Direct at complete dates. |
| Checkpoints and recorded changes | Retain base and every changed value, creation, retirement and ordering dependency. Exact at committed dates if lossless. | Track differences and periodically copy state. | Apply chain from earlier base. Regional shortcuts need all dependencies, including incoming pieces. | Validate chain and recover integration state. |
| Checkpoints and replay | Keep complete bases, rules, inputs, ordering and numerical context. Recomputes only reproducible paths. | Record inputs and verify replay against reference observations. | May recompute the whole coupled domain to answer p. | Divergence at yield or contact invalidates replay. Keep a verified restart. |

**Illustrative count.** Take 100 dates, 1,000 material patches and 10,000 preselected point series. Count one point observation or one complete patch version as a logical record, with different payload sizes. Ten checkpoints at indices 0,10,…,90 leave 90 other dates. Assume 20 patches change at each such date. Per-point histories require 1,000,000 observations plus restart data. Complete states take 100,000 patch versions. Checkpoints plus changes take 10,000 + 1,800 = 11,800 versions and at most nine change batches per read. If every patch moves independently the count returns to 100,000. Replay with one input batch per transition retains 10,000 checkpoint versions plus 99 batches and needs up to nine transitions. Count shared X once per history, excluding common geometry, events, indexes, headers and any external rule storage from these counts. No byte or timing ranking follows. Measure total retained bytes, peak update memory, update time, cold regional latency and restore cost at matched error.

**Recommendation.** Use full dated states as the small reference. Compare lossless changes against them with shared vector geometry, independent material patches and separate thermal functions. Prefer retaining interior records wherever a fitted regional function fails the local tests. Keep event causes and interval geometry alongside both. Cache popular timelines only as derived answers.

**Minimum exchange for TECH-06.** Read a consistent revision with geometry, supports, driver evidence, memory and uncertainty. Accept a proposed dated transition with before/after maps, field changes, causal links, lineage, fluxes and continuation state. Validate jointly or return the prior revision and unresolved claims. Expose read-only locate, follow, event intersection and checkpoint restore with coverage and error reports. Preserve causal order, group simultaneous independent effects by stable key and refuse unresolved competing claims. No event scheduling follows from this interface.

**Open questions.** Which spatial and temporal contrasts must remain resolvable, which maps remain invertible through deformation, what physical stock and mixing rules apply, and which numerical configurations reproduce continuation? Checkpoint spacing, calibration, solver, storage format and method adoption remain open. No autonomous trajectory, runtime benchmark or VAL-01 result is implied.
