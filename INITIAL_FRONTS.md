# Where an inherited subduction front starts and ends

[W1-01](https://github.com/users/timjonaswechler/projects/3/views/2?pane=issue&itemId=362942254) · Design study for the [starting world](INITIAL_WORLD.md#starting-world-contract). The following selection rule is a proposal. It leaves motion, new initiation, consumption and heat evolution open.

**Recommendation.** Represent a front as one dated section of a continuous, oriented contact on the sphere. Give the section its own identity, two physical endpoints, a consistent upper side, an identifiable local lower bank and an attached slab. A bend can lie inside the front. Adding a point on the same arc must leave the entire front in place.

## What justifies the initial choices?

[Worldbuilding Pasta, Part Va, Early Cuvieric](https://worldbuildingpasta.blogspot.com/2020/01/an-apple-pie-from-scratch-part-va.html) places several zones around a supercontinent in a hand-authored breakup. [Artifexian 12, 04:05–09:44](https://www.youtube.com/watch?v=VzUVkigh34w&t=245s) uses an already chosen movement direction to place offshore lines, including a shortcut across an indentation. See the [earlier frame review, TV-12-04](weltenbau/vertiefung/video/Log-12.md). These examples supply possible shapes. Neither provides a probability law for the number, spacing or length of fronts.

[E-011](DECISIONS.md#e-011) supplies the assumption of inherited activity. [E-009](DECISIONS.md#e-009) and [E-010](DECISIONS.md#e-010) separate geological geometry from mesh and display. The generator cannot use a future rupture or a desired plate velocity to choose today's contacts.

## Proposed construction

1. **Find admissible stretches.** Start with connected ocean contact curves with two distinct local sides. Require an oceanic lower bank, an upper side locally linked to P and a compatible slab attachment. Break a candidate at a branch, a gap or a change in bank identity, polarity or attachment. A coast, material seam or triangle edge alone establishes none of these. In the prototype, the offshore apron and exterior supply a controlled test pair.
2. **Choose a section.** Parameterize each stretch by cumulative angular distance. Use a stable physical anchor and direction, independent of edge numbering. On a loop, keep the same anchor across reindexing and allow a section to wrap through it. Reject retracing, conflicting overlaps and endpoints indistinguishable from their outside probes. Retain at least one active stretch and leave unmarked ocean unresolved. A missing admissible pair means the start cannot be justified.
3. **Use the seed only to select among admissible initial alternatives.** For a first comparison, weight eligible positions by available arc length so that splitting one edge gives it no extra chances. For a given trial length, use only positions where the full section fits. Store the selected curve, endpoints, date, orientation, banks, slab and reason. Replay reads this record. Count, length distribution, minimum spacing and correlations with inherited structure remain model choices. No requirement for opposite margins, paired heat or a fixed count follows.
4. **Query the whole front.** Resolve one contact at an internal join and include both true tips. Return no front on either unmarked continuation. Reverse left and right when reversing traversal while preserving the physical upper side and slab. Neither bank measurement away from the contact resolves a remote plate. A loss of direct attachment must be visible to [TECH-04](https://github.com/users/timjonaswechler/projects/3/views/2?pane=issue&itemId=360214504).

**Alternative.** Generate an independent offshore curve first and construct compatible local banks along it. This can bridge a bay without following its shoreline. It also requires checking for land crossings, missing bank coverage, contradictory attachments and unintended closure. Prefer the existing continuous contact for the first comparison because its banks can already be queried. Test the alternative if the available contact constrains the desired shape. Neither choice can infer a front from the coastline.

## Fixed examples for a later implementation

Use an eastward equatorial contact from 0° to 30° longitude, north upper on P, south local lower, slab S. Values below are test coordinates. Measure angles along the contact. Probe both tips at offsets of ±1e-9 rad, as well as exactly at the tips. Use the existing 2e-12 rad angular comparison band.

| Input | Expected observation |
| --- | --- |
| A, 6° through 18° | Length 12°. From west to east the two tip triples give off/on/on and on/on/off. |
| B, 9° through 27° on the same support | Length 18°. The point at 21° is active only in B. Banks and polarity are unchanged. |
| Insert a vertex at 12° | A spans 6° + 6°, B spans 3° + 15°. At the join there is one front with the original ID and slab S. |
| Reverse traversal | A uses distances 12°–24° from the eastern end, B uses 3°–21°. North becomes the right side. |
| Bend the support north by 90° at 12° and continue for 18° | A ends at longitude 12°, latitude 6°. The upper side follows the left side of both legs. Compare each leg separately at the bend. |
| Remove the lower bank on the second leg | Reject both crossing sections. No unrecorded bridge, invented side or truncated front. |
| Use 21%–73% of one edge, then split at 12° and reuse the first edge | Length falls from 15.6° to 6.24°. Reject this rule even if the drawing looks plausible. |

Repeat with a calculation cut, a save and seed-free restore, reversed read order and a changed camera. Compare physical positions, local sides, polarity, slab, date and provenance. Check both bank interiors at ±1e-6 along the local cross-front tangent, normalized back to the sphere. A remote ocean point must retain material and unresolved membership. Compare a cursor ray with the core at its measured uncertainty. An uncertain hit cannot establish an exact contact.

## Measured baseline at `eef7823`

Run `cargo test --workspace --locked` and `cargo run --locked -p tectonic-core --example start_audit`. All 61 tests passed. All 257 seeds had one known plate, two unresolved ocean portions and two fronts. The audit reports counts and continental shape. Additional read-only probes measured all 514 fronts, each on one arc from 0.21 to 0.73 of its length. They ranged from 882.8 to 2070.7 km at radius 6000 km.

| Seed 2056 | Support edge | Angular length (rad) | Length (km) | Upper / lower material | Slab |
| --- | --- | --- | --- | --- | --- |
| West | 97 | 0.240915451 | 1445.5 | 20006 / 20007 | West |
| East | 92 | 0.298810416 | 1792.9 | 20006 / 20007 | East |

Both upper sides were left in stored traversal. The identical material pair supports distinct local lower banks. The IDs above describe this example only.

**Reproduction of the extra probes.** For each audit seed, use each segment's `probe_directions` and the two midpoint bank offsets above. Compute endpoint separation as twice the arcsine of half the unit-vector chord. Add normalized rays (−1, 0, 0) and (−1, 0.4, 0.1). Compare all 16 exact readings in reverse order after restoring the snapshot. All 4112 comparisons matched. For seed 2056 a temporary headless host test also compared `GlobeSession::select` with `InitialWorld::locate` for all 16 exact points and 16 orbit rays before and after reload. It used a camera centered on each point and the 0.001 argument to `sphere_observation`. All 64 matched. These diagnostics were run separately from the checked-in suite.

**Remaining gap.** The [current validator](crates/tectonic-core/src/initial_world/fronts.rs) requires distinguishable outside readings on every vector segment while contiguous segments must meet at a vertex. The [persistence checks](crates/tectonic-core/src/initial_world/persistence.rs) reject vector segments reaching a vertex. A calculation cut does not test splitting the supporting geological arc. The first implementation check should encode A across the redundant vertex and compare whole-front tips with the unchanged single-arc case. Preserve rejection of collapsed extents and invalid banks. The examples above are design expectations, with no multi-edge generator or visual acceptance claimed.
