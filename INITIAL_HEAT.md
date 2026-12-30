# Regional heat at the starting date

[W1-02](https://github.com/users/timjonaswechler/projects/3/views/2?pane=issue&itemId=362942280) · Design study for the [starting world](INITIAL_WORLD.md#starting-world-contract). No production distribution or temperature calibration has been approved.

**Recommendation.** Store a dated thermal layer on the sphere with its own contours. Two points in one piece of crust can have different temperature excesses. A single warm region can cross a material boundary. Keep inherited weakness on the material. The seed must never select a future break or a direction of motion.

## What the sources support

- [Worldbuilding Pasta, Part Va, Extroversion](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html), as recorded in [TP-08-003](weltenbau/vertiefung/blog/Q08.md#tp-08-003--extroversion--b-006008-b-011), discusses heat accumulating beneath a supercontinent and upwelling associated with circulation around its margins as alternatives. It also describes extension preceding upwelling. These are possible histories. A pair of trenches cannot locate or count heat sources. This study used the project review because live retrieval of the blog was blocked.
- [Saunders et al. 2007, Deccan discussion, p. 295](https://rcn.montana.edu/Publications/Pdf/2007/Saunders%20et%20al_regional%20uplift_mantle%20plumes.pdf#page=14) distinguish early extension from later separation. [TS-027](weltenbau/vertiefung/studien/Relief.md#ts-027--hebung-rift-und-flutbasalt-folgen-keiner-einheitlichen-reihenfolge) compares several provinces. Neither a fixed sequence of uplift and rifting nor a numerical excess follows from these examples.
- [Model C](weltenbau/vertiefung/synthese/Antrieb.md#kombination) includes regional heat and inherited fronts. A no-heat case is a control. The [starting conditions](weltenbau/vertiefung/synthese/Grundlagen.md#ausgangswelt) allow inherited weakness without predetermining rupture.

## Measured baseline

At `aa2c159` all 257 audit seeds produced two anomalies on entire continental faces 1001 and 1002, each +20 K relative to `CommonInitialReference`. The absolute reference temperature and depth are unspecified. The combined footprint covered 0.309–1.031% of continental crust. Seed 2056 covered 74,210 and 128,299 km² respectively, 0.587% combined. Neither face was marked weak there.

All 514 outlines followed material boundaries on all four edges. No active front shared a supporting edge or an incident material with a warm face. Of 257 starts, 129 had a weak region. In every such case the entire weak region coincided with one warm face. These are generator constraints. They provide no estimate of geological likelihood or correlation at a distance.

The [generator](crates/tectonic-core/src/initial_world/vector.rs) selects weakness only on those margins. The [sample](crates/tectonic-core/src/initial_world.rs) looks up a face ID, the [viewer](crates/tectonic-host/src/globe/scene.rs) colors the whole face and the [snapshot](crates/tectonic-core/src/initial_world/persistence.rs) expects two records. Changing the colors or randomly exchanging east and west leaves the problem intact.

## Continuous warm and cool regions

**Candidate for comparison.** Sample a smooth, low-frequency 3D noise field at the unit direction of each location on the sphere. Use a separate deterministic seed stream. Interpret the signed result as a relative anomaly around a common reference. A value below zero means cooler than the reference. The field is dimensionless until a scale in kelvin is justified. Its gradients span coasts and material boundaries. Warm and cool contours follow the values, with no preset region count or trench pairing. This is a starting condition with no implied driving force or damage.

Store the field version, realized noise state, scale, reference and frame so a saved world can be queried without the original world seed. Compare a warm and a cool sample with a continuous transect between them. The same point at ±180° must agree. Changing only a weakness flag, subdivision or front count must preserve every sample. Use the zero field as a control. The cap examples below test independent spatial support and replay. Their positive values and placement rules apply only to those examples.

## Discrete anomaly comparison

1. **Declare the experiment.** Model C requires regional heat. For the first comparison use a single inherited anomaly of unknown cause as the simplest positive control. Also test zero and several. A discrete profile needs an explicit count rule, admissible region, size and excess ranges and overlap policy. If missing, report the missing rule. Do not silently use two, copy a front count or retry until a continent breaks.
2. **Choose positions at the starting date.** For the neutral comparison sample by spherical area within the declared domain. Subdividing a polygon must give it no extra weight. Keep separate reproducible initial choices for heat, fronts and weakness. Test a continent-interior preference and a margin-related preference only as labelled alternatives. Record the hypothesis and any conditioning inputs. No preferred distance to a trench is established.
3. **Record each selection once.** Store stable ID, world date, spherical frame, support curve and interior, profile parameters, angle in radians, excess in K relative to a named reference, origin hypothesis, selection reason, uncertainty and profile version. Record unknown physical depth, absolute reference or prior age explicitly. Support may intersect multiple materials. Keep initial geometry, carriers, slab links, provenance and weakness unchanged. Replay uses the record without drawing again.
4. **Query and draw the same layer.** Return contributor IDs and local excess separately from material samples. Outside a known support the contribution is zero. Missing thermal coverage remains unknown. Reject incompatible references or unresolved overlapping contributions with a reason. Do not let iteration order pick a winner. Pick and draw the thermal contour at the selected date, independently of crust, coastline and calculation cells. Existing saves retain their original piecewise constant face footprints, including their recorded excess.

**Alternative.** A constant excess per material is cheap and exactly reproduces old saves. It fails the two-point check below. Splitting geological material to encode a thermal boundary would invent new geology. An independent field can still use a temporary calculation mesh as long as it reproduces the stored contours and samples.

## Fixed checks for implementation

These are synthetic inputs. At the equator place adjoining continental materials A west and B east of longitude 0°, both on P. Keep the same offshore contacts, slab links and remote unknown ocean in every case. Probe p at −2°, q at −16° and r at +1°. For a simple spherical cap use great-circle distance d from its center, radius R = 6° and excess `20 × max(0, 1 − (d/R)²)²` K. This convenient smooth test has no calibrated physical scale.

| Trial | Equatorial centers | p (A) | q (A) | r (B) |
| --- | --- | ---: | ---: | ---: |
| No heat | none | 0 | 0 | 0 |
| One crossing the boundary | −2° | 20 | 0 | 11.25 |
| Same strength displaced | −16° | 0 | 20 | 0 |
| Two disjoint regions | −2°, −16° | 20 | 20 | 11.25 |

- At 0° the crossing case gives both material sectors the same excess of 1280/81 K and one contributor ID. At +4° the contribution reaches zero. A center at +178° gives 11.25 K at −179°. Use an absolute test tolerance of 1e-10 K and the existing geometric tolerances.
- Mark A weak, then clear the flag. All four thermal rows must be identical across the two runs. Keep material IDs, provenance, front geometry, plate answers and date fixed. In the displaced case q alone is warm among these samples. A warm face flag cannot express this.
- Add a second overlapping cap centered at +1° without a combination rule. Expect an explicit unresolved combination at p, independent of input order. Test one support touching a valid front without changing polarity or creating a new plate boundary.
- Repeat after seed-free restore, reversed queries, a calculation cut through the cap and coarsening. Compare positions, readings, contributors and material records. A mesh edge in the interior must leave the thermal field intact. A point on a material seam must not double the excess.

## Verification and handoff

The existing 61 workspace tests passed. Run `cargo run --locked -p tectonic-core --example start_audit` for the fixed 257 seeds. Its counts alone do not measure heat. Additional temporary read-only checks joined each anomaly to its material, summed its area relative to continental area, intersected the supporting edges and banks with every front and compared the weakness flags. For each seed sample both face witnesses, eight edge midpoints, five probes per front and the remote negative X direction. All 5,397 readings matched in reverse order after reload. For seeds 0, 64 and 2056, split each warm quadrilateral separately between the midpoints of edges 0 and 2. All 126 repeated readings matched.

The four rows, material seam, rim and longitude wrap were checked independently by spherical arithmetic. The current generator cannot represent these fixtures. No future field implementation, production distribution or physical effect has passed a test here.

[TECH-04](https://github.com/users/timjonaswechler/projects/3/views/2?pane=issue&itemId=360214504) receives dated excesses and uncertainties to compare persistence, motion relative to material, evolution and interactions with slab attachment. [TECH-05](https://github.com/users/timjonaswechler/projects/3/views/2?pane=issue&itemId=360214545) evaluates resistance and deformation separately. No temperature excess alone prescribes a force, uplift or fracture.
