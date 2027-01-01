# What can load the material between two cratons?

[Starting world](INITIAL_WORLD.md#the-seeded-vector-profile) · [Starting evidence](validation/W1.md) · [Four controls](weltenbau/vertiefung/synthese/Antrieb.md#kombination) · [First deformation](DECISIONS.md#e-007)

A sinking slab can pull on its attached lower plate. To explain a change between cratons we also need the force passed to the upper plate and the reactions elsewhere on that plate. Regional heating could change where a given load is accommodated. **The starting world identifies possible paths. It cannot yet tell us whether the intervening crust is in tension.**

This is a proposed interface and a set of paper tests for TECH-04. Only the starting observations below come from the running prototype. No forcing law, motion, event or strength calibration has been approved.

## Evidence and limits

Source check, 2026-12-31. The linked German findings retain the original sources and scope of inspection.

| Finding | What it supports | Limit |
| --- | --- | --- |
| [TS-037](weltenbau/vertiefung/synthese/Literatur.md#ts-037), [Niu 2014](https://yaolingniu.webspace.durham.ac.uk/wp-content/uploads/sites/234/2021/04/2014Niu-GTM.pdf), §§5.1–5.3, Figs. 7–9, South America passage checked | The author distinguishes slab rotation, trench retreat and suction. In one interpretation extension is accommodated at a distant weak ridge. | A conceptual alternative to local back-arc extension. No universal sign, range or fraction transferred. |
| [TS-089](weltenbau/vertiefung/synthese/Literatur.md#ts-089), Gerya 2014, concluding synthesis on subduction and collision, via project review | Breakoff in hotter Precambrian scenarios motivates tracking the deep remnant separately. | No local breakoff criterion for this world. Loss of direct tension is the connectivity test below. |
| [TP-08-003](weltenbau/vertiefung/blog/Q08.md#tp-08-003--extroversion--b-006008-b-011), Worldbuilding Pasta Va, Extroversion, via project review | Heat retention beneath a continent and margin-related upwelling are competing stories. Extension could itself precede upwelling. | A worldbuilding account supplies hypotheses, no distribution of heat sources. |
| [TS-027](weltenbau/vertiefung/studien/Relief.md#ts-027--hebung-rift-und-flutbasalt-folgen-keiner-einheitlichen-reihenfolge), Saunders et al. 2007, Deccan discussion p. 295 via [heat study](INITIAL_HEAT.md#what-the-sources-support) | Early extension and later separation have distinct dates. | A dome or a volcanic province alone cannot date the onset of stretching. |

## Fixed starting observation

Repeat the [headless save and seed-free load](README.md#run-without-a-window) for seed 64, model-c-vector-v9, year 0, revision 0. Read the JSON after the header. In the planet-fixed frame (+X origin, +Y east, +Z north), evaluate the [mean of the twelve saved sine modes](crates/tectonic-core/src/initial_world/thermal.rs) at each direction of face 1000. Each term is sin(π axis·direction + phase). Evaluate [relative weakness](crates/tectonic-core/src/initial_world/weakness.rs) for portion 20002 as (0.6 + (1 + y)/2)/2. These are independent dimensionless comparisons. Values below are rounded to six decimals.

| Marker ordinal on plate 0 | Signed heat H | Relative weakness W | Ground (m) |
| --- | ---: | ---: | ---: |
| 0 | −0.066994 | 0.583447 | 240 |
| 1 | −0.022011 | 0.586014 | 240 |
| 2 | −0.028632 | 0.559359 | 240 |

All three are cool relative to the common reference. Even here ordering by H would swap markers 0 and 2 in a weakness ranking. The felsic composition, diffuse +Y damage trend and equal weights are assumptions. No damage chronology follows. The old flag has no weight. The two whole +20 K margins and optional coincident weakness are historical fixtures.

There are three fronts in this save. On the first leg of Inherited(0), edge 87, portion 20005 is upper left and 20006 lower right. Use the local lower identity and attached slab 0. Both ocean portions have unresolved global membership. At −X expect one inherited ocean sector, provenance, H ≈ +0.032322 and no front. The local polarity, heat and material information survive that uncertainty. Remote velocity, relative motion requiring it, far-side closure and any dependent net load remain unknown. Joining lower plates, extending a trench or anchoring the ocean at zero would introduce new information ([E-011](DECISIONS.md#e-011)).

Use recorded [subarcs](INITIAL_FRONTS.md), banks, links and both tips unchanged in every driver comparison. Check traversal reversal, joins once, unmarked extensions, redraw, calculation remesh and restored records in reverse query order. IDs and physical sides must survive, even when left and right swap. Pick the dated contour of each layer independently ([E-009](DECISIONS.md#e-009), [E-010](DECISIONS.md#e-010)).

**Motion gate.** Repeat the [W1 controls](validation/W1.md#counterexamples) at 2 × 10⁻¹² rad, directly and after restore. The 257 generated starts passed sampled checks. Cyclic reindexing lost two seed 0 tip contacts and changed a seed 2 normal (BUG-02). [E-013](DECISIONS.md#e-013) permits fixed starting comparisons only. Quarantine an ambiguous path as unknown. Require preserved identity and normal before using it for motion. A missing lookup cannot record a geological detachment.

## Proposed causal paths

[E-014](DECISIONS.md#e-014) records the choice to track slab geometry at depth and resolve the location of load transfer. Use the [interactive cross-section](docs/decisions/dec-15.html) to compare a concentrated load with distributed contact at the same cut. The example does not assign forces to seed 64.

```text
density excess + gravity + connected slab geometry
    ↓ downward force, projected through the attached part
lower plate balance ← bending, basal and interface resistance, other margins
    ↓ interface traction pair                 surrounding flow, if evidenced
upper plate boundary load ←───────────────── pressure / basal traction
    ↓ balance through connected material and reactions at other boundaries
stress across the intercraton region ← prior stress and constraints
    ↓ compare with local resistance ← composition, damage, thermal state
TECH-05 response → strain history and solid elevation → next dated state
                                                        ↓
                           recheck contacts and exposures before next balance

regional H → calibrated temperature? → resistance change
                                    ↘ density change? → buoyancy → vertical balance
```

**Accounting assumptions.** For a short front segment of length L (m), a uniform slab density excess Δρ (kg/m³) over attached volume V (m³) gives a downward excess weight Δρ g V (N), with g in m/s². Divide by L for N/m of trench. This scale still needs dip, load-bearing section, bending, drag and coupling. For a heterogeneous slab integrate over connected volume once, allocating shared volume only once. A downward weight has no automatic horizontal sign. No v9 record supplies the required density contrast or volume.

At each point let n point from lower to upper in the tangent plane, r outward and s = r × n. Report components in (n,s,r), positive landward across this trench, along s and up. Stress is tensile positive. For interface traction t on the upper side (Pa), the opposite side receives −t at the same contact. Integrating t over contact area and dividing by L gives the equivalent line load. Use one representation per contribution. Never add slab weight again on the upper plate. A freely slipping interface eliminates its shear transfer. Normal pressure or independently supported flow may remain. A retreat rate alone specifies neither.

**Hinterland test.** Cut a narrow straight strip of the upper plate from the margin through the matrix between the cores. In a quasi-static axial comparison, sum external forces on its margin-side part, including side and basal tractions. The exposed inland cut carries the opposite resultant. With +n inland, a seaward boundary force −F and no other loads on this part require +F at the cut (tension), provided the far side reacts. A local +F reaction before the cut leaves zero axial resultant there. Reversing the pair gives compression. For uniform section area A (m²) the mean axial stress is resultant/A in Pa. Zero mean can hide bending or opposing stresses. This free-body example distinguishes transmission from a distance-only decay rule. It supplies no prescribed force in a generated world.

On the sphere compare forces in a common Cartesian frame and moments about the center (N m), then resolve local components. Check both flanks, lateral paths around cores, other fronts, ridge and basal contributions and reactions. A disconnected route contributes nothing through that route. Other paths may bypass it. Without closure report the residual or missing terms. Equal and opposite external loads can balance while straining the interior. Rigid translation in a local example or common spherical rotation need not strain it.

**Time and loss.** Reassess the connected volume, contact interval, polarity, competing loads and resistance at each dated state and on either side of an event. In a branch at a declared cut date remove only the link to the deep remnant of slab 0. Its direct pull changes from eligible (magnitude unknown) to exactly zero. In a symbolic nonzero test P → 0. Retain the deep inventory, any attached stump, adjacent fronts, heat and stress history. Recompute interface and flow terms with their own evidence. Do not retain suction merely by renaming P. A blocked front can still transmit stress. Exhausting a ridge supply changes intake possibilities without proving a cut. Reassess approach, separation, shear or rest on each affected arc under remaining loads. Even after unloading, relaxation is possible with stored stress. Neither an instantaneous stop nor a new rift follows.

## Regional heat tests

The following alternatives share the same starting geometry, dates and samples. Prefer an independent layer for comparison because it can represent a crossing and survive a change of material partition. A material-carried continuous field can also pass the initial spatial test. Motion distinguishes the two.

| Question | Proposed interpretation and missing evidence | Discriminating observation and recipient |
| --- | --- | --- |
| Origin | Inherit H only. Unknown source, depth, age and prehistory. Insulation, margin circulation and ascent after extension imply different timing. | Compare onset with residence under the continent, front migration and first strain. A later rise cannot explain earlier strain. W1 records provenance, TECH-04 requires a dated cause before adding feedback. |
| Count and spacing | Twelve modes are a representation. Count connected positive lobes on the sphere and compare great-circle distances between distinct peaks (rad), declaring treatment of ties and saddles. A discrete source model needs independent occurrence, size and spacing data. | Compare counts, separations and area fractions under refinement and front-only changes. Splitting a chart seam or adding a front must not duplicate a lobe. W1 owns starting spectra and selection. No preferred spacing follows. |
| Extent and intensity | Compare local H, sign, contour and gradient per radian. A face constant fails the partial test. A carried gradient may need explicit continuity across a join. | Use the paired tests below on both banks before and after remeshing. W1 supplies support and reference, TECH-05 receives local readings. |
| Evolution | A frozen planet-fixed field persists at a location. A passively carried field persists on a marker. A moving source needs its own trajectory (m/year), duration and input. Diffusion needs diffusivity (m²/s), boundary conditions and time conversion. Decay needs a timescale (years) and background. | Move a test marker out of a warm patch. Compare the old site and marker at the same later date. Track peak, width and spatial integral to distinguish translation, conservative spreading and loss. TECH-04 supplies the assumed history, TECH-05 returns marker positions. v9 has no year 1 reading. |
| Interaction | Test thermal softening at fixed composition, damage, pressure and strain rate. Unknown K scale, depth profile and rheology prevent even a calibrated contrast. Slab-related flow could change exposure only with a separate transport history. | Hold loading fixed and move only the footprint. A resistance change may redistribute strain. A new tensile source would need separate evidence. TECH-05 compares response, TECH-04 audits loads. |

For a separate buoyancy hypothesis require a reference density, thermal expansion coefficient (1/K), ΔT (K), affected thickness and gravity. A density deficit integrated with gravity over depth gives an upward pressure scale (Pa). Compensation, confinement and vertical support still control elevation. Constrained expansion would also require a constitutive and boundary model. Exclude both additional loading paths from the four controls. In the [100 km dome example](weltenbau/vertiefung/synthese/Antrieb.md#waerme) the same 1 km rise can lengthen the line by about 20 m or bring the ends about 20 m closer at fixed length. Height alone cannot select a strain history.

## Matched comparison

Fork the same seed 64 archive. Keep the three markers, cratons 1003 and 1004, all contacts, material properties, relief, reference frame and initial stress (assumed zero) fixed. Suppress contributions at the interface without deleting records. Disable unrelated incremental loads, imposed motion and terrain feedback. Assume a balanced reference state. Heat off means zero anomaly in the comparison, never zero absolute temperature. For the first comparison freeze the field in the planet frame and allow heat to modify resistance only. A run with both switches on represents model C. The others are controls.

| Case | Expected observation at the same state | Unknown | Reject if |
| --- | --- | --- | --- |
| 0 · neither | No incremental load or stored stress. W still varies. No extension, shortening, shear or fracture. | Absolute strength | Weakness initiates a change. |
| A · subduction | Direct paths eligible on attached lower sides. Upper transfer requires balance and coupling. | Magnitude, local sign and permanence | Intake is assigned as extension or pull is copied onto the upper side. |
| B · heat | H sampled as saved, with possible resistance contrast. No load or stored stress, hence no mechanical change. | Physical temperature and resistance | Warmth produces tension, prescribed uplift or motion. |
| C · both | At fixed geometry and coupling, same applied terms as A and thermal samples as B. Response can redistribute or remain unchanged. | Interaction after geometry evolves | An extra pull appears solely because W or H changed, or rupture is guaranteed. |

For every row repeat with the deep link cut. In 0 and B the suppressed contribution stays zero. In A and C only its direct term must vanish, with unchanged initial H and W. Compare before any subsequent relaxation. For a common measured output Y at the same marker and date, compare C−A with B−0, and C−B with A−0. The difference of differences measures departure from additivity. Do not subtract unknowns as zeros or infer a mechanism from that contrast alone.

1. **Shift heat only.** For a synthetic replacement of H at year 0 use the [cap shape](INITIAL_HEAT.md#fixed-checks-for-implementation) with unit dimensionless peak and radius half the smaller of the 0–1 and 0–2 angular separations. Center it on marker 0, then on 1. By construction the three readings change from (1,0,0) to (0,1,0) on one material. Keep W at the table values. Repeat B and C with each placement. A and 0 must be insensitive. Compare each marker against itself to remove the inherited gradient as a confounder.
2. **Cross a boundary.** Independently repeat the equatorial A/B fixture in INITIAL_HEAT. At −2°, −16°, +1° the 6° cap centered at −2° gives 20, 0, 11.25 K. Both sectors at 0° read 1280/81 K. Moving only the center to −16° gives 0, 20, 0 K. Keep the same contributor across the crossing. These fixture units do not convert H to kelvin.
3. **Change inheritance only.** At fixed H, loading and composition replace diffuse inheritance on 20002 by intact. D becomes zero and W becomes 0.3 at all three markers. No front, applied load or heat sample changes. Repeat all four cases. Without load or stored stress neither branch may deform. For a separate composition control at fixed D, substituting mafic for felsic lowers W by 0.2. Neither difference is a strength in Pa.
4. **Hold intake fixed.** In the [local section](weltenbau/vertiefung/synthese/Antrieb.md#subduktion), velocities in mm/year along n are 40 lower, 10 trench and 10 near marker. Intake is 40−10 = 30. Inland marker velocities 10, 15 and 5 give separation rates 0, +5 and −5 respectively. Adding the same velocity to all four leaves both differences unchanged. All at 40 gives zero intake. These are kinematic checks, never prescribed velocities for the world.

## Exchange with TECH-05

Each record needs history, branch, revision, elapsed model year, validity interval, reference frame, units, source and uncertainty. Distinguish observed inventory, assumed value, disabled term, proven absence and unknown with reason. Keep missing bounds explicit. Re-evaluate a changed contact before using a cached result.

| Direction | Minimum content |
| --- | --- |
| World → drivers | Dated spherical geometry, radius (m), portion and marker IDs, front interval and length, incident sectors, local basis, slab links and provenance. Supply available motions relative to a named frame (m/year), thermal history and independent material history. |
| Drivers → TECH-05 | For each supported path give source and recipient IDs, active interval, contact pair, signed traction (Pa) or equivalent line load (N/m), support and reactions. Identify unknown coupling and competing terms. Return eligibility alone when uncalibrated. Pass H, W and their separate inputs, reference, depth and temperature in K if known. Pass previous stress (Pa) separately from new loads. The initial scalar zero is an assumption, no measured stress tensor exists. |
| TECH-05 → next evaluation | Return dated geometry and motion, contact changes, reactions, stored stress, resistance at the stated loading regime (Pa where defined), updated material state and uncertainty. Preserve lineage through refinement. Report rigid motion, reversible and permanent strain separately (dimensionless, extension positive, shortening negative, shear with stated basis), and solid height in m positive up relative to the same datum. Record water level separately. |

Compare fixed places and tracked material at the start, on both sides of any event and at a common end date. Sample profiles across and along the affected region into stable neighbors. Compare width and strain distribution, marker distances, material fate and ground history. A 100 to 105 km span could mean 5% everywhere or 25% in an original 20 km band with the rest unchanged. The three starting markers alone cannot resolve that distinction. Repeat from the same seed and restored archive without new draws, reversing visits and adding an intermediate query. Require the same events, lineage and readings within declared uncertainties. Do not demand cross-build byte equality beyond [W1's evidence](validation/W1.md#archive-cost).

The [acceptance checks](weltenbau/vertiefung/synthese/Roadmap.md#abnahme-verformung) still require an autonomous deforming seed and replay with relief. A quiet outcome is admissible. Neither this design nor a static archive validates deformation. Mechanical method selection, calibrated response, breakup and whole-mantle or core evolution are outside this study.
