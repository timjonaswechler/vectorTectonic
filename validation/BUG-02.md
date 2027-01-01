# Inherited front contacts under cyclic reindexing

[TECH-06 check K](../SIMULATION_LOOP.md) concerns contact identity. The [original W1 result](W1.md#counterexamples) records the failure before repair. [E-013](../DECISIONS.md#e-013) permits the observed position uncertainty for the starting prototype only.

## Reproduction and geometry

On 7e4856691194d3f3a26103fb9ba4d47221b5cc3b the positive assertion over the four W1 outcomes failed. Directly and after JSON restore, rotating left once lost two of four seed 0 tips to faces 1030 and 1020. Their shifts were 4.91051 × 10⁻¹⁰ and 3.68056 × 10⁻¹⁰ rad. The seed 2 marked edge 1 midpoint normal changed by 3.05333 × 10⁻¹⁰ rad.

At a shared vertex b, the rounded magnitudes of (a × b) · c and (c × b) · a straddled the candidate cutoff of 16 machine epsilons. This changed which run of arcs reached the common-plane check. [Arc::share_support](../crates/tectonic-core/src/geometry/arc.rs) now uses |((a − b) × (c − b)) · b|. The magnitude is algebraically identical. Exchanging a and c swaps the operands of one cross product and preserves the rounded magnitude. The cutoff, whole-run certification and lookup bands stay fixed.

## Repeat

Run the [W1 commands](W1.md#repeat-from-the-repository-root) in order. Inspect all four W1 contact lines and the final contact verdict separately from exit status. To isolate the [permutation test](../crates/tectonic-core/src/initial_world/fronts/tests.rs), run

```sh
cargo test --locked -p tectonic-core --lib inherited_contacts_survive_every_loop_origin_and_orientation
```

The direct original order supplies the probes for all 40 cases (two seeds, five starting vertices, two storage directions, direct and restored). Reversing the edges also reverses face uses to preserve physical sides. Each original tip and segment midpoint must return exactly one matching front with the same bank, plate, slab and upper and lower materials. Tip displacement and normal error must each stay within 2 × 10⁻¹² rad. Both unmarked extensions and offsets of ±10⁻¹⁰ rad across each midpoint must miss every front. The workspace suite also splits straight sections, samples beside shallow turns and checks that a resolved bend retains distinct planes.

## Results on 2027-01-01

**Contact K.** All 40 cases passed. The unchanged W1 controls independently reported PASS on both seeds directly and after restore. At offset one all four seed 0 tips and both seed 2 tips retained contact. The largest reported tip displacement was 1.77 × 10⁻¹⁵ rad and the seed 2 marked midpoint normal difference was zero.

**Regression checks.** All 114 workspace tests and the separate inspector check passed. Across 257 worlds the four archive streams and all four audit CSVs matched the W1 hashes. The W3 renderer comparisons, replay and integrated pass completed with 13,144 integrated site entries. These checks cover static contacts in the tested cases. They establish no motion or transfer behavior.
