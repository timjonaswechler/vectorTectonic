# Starting-world snapshot validation

IMP-06 was exercised from base `c273e6c9d21c0646b037407fb53d27c1f326b72f` with the local implementation on macOS 27.2.1, Apple M1 Pro, Metal and Rust 1.100.0. The first three candidates passed 43, 46 and 50 workspace tests. The current candidate passes 53, including the 37 baseline tests.

## Reproduce

```sh
cargo fmt --all -- --check
git diff --check
cargo tree --locked -p tectonic-core --edges all
cargo test --locked --workspace
cargo test --locked -p tectonic-core the_dated_strip_reopens -- --nocapture
cargo test --locked -p tectonic-core replay_qualifies_overlapping_local_ids
cargo test --locked -p tectonic-core rejects_future_formation
cargo test --locked -p tectonic-core rejects_vector_fronts
cargo test --locked -p tectonic-core rejects_marked_front_span
cargo test --locked -p tectonic-host collapsed_front_reload
cargo test --locked -p tectonic-host narrow_front_uses_only_finite_geometry
cargo test --locked -p tectonic-core replays_front_with_narrow_but_distinguishable_unmarked_gaps
cargo test --locked -p tectonic-core rejects_unsupported_fields_throughout_nested_vector_records
cargo test --locked -p tectonic-core rejects_unknown_fields_in_free_geometry_features
cargo test --locked -p tectonic-host snapshot_globe_repeats_named_probes
cargo test --locked -p tectonic-core refining_a_coastal_portion -- --nocapture

snapshot_dir=$(mktemp -d)
for seed in 0 64; do
  cargo run --locked -q -p tectonic-host -- --headless --inspect "$seed" --save "$snapshot_dir/$seed.vts" > "$snapshot_dir/$seed.fresh"
  cargo run --locked -q -p tectonic-host -- --headless --inspect-reverse --load "$snapshot_dir/$seed.vts" > "$snapshot_dir/$seed.restored"
  LC_ALL=C sort "$snapshot_dir/$seed.fresh" > "$snapshot_dir/$seed.fresh.sorted"
  LC_ALL=C sort "$snapshot_dir/$seed.restored" > "$snapshot_dir/$seed.restored.sorted"
  diff -u "$snapshot_dir/$seed.fresh.sorted" "$snapshot_dir/$seed.restored.sorted"
done

cargo run --locked -p tectonic-host -- --globe 0 --save "$snapshot_dir/live.vts"
cargo run --locked -p tectonic-host -- --globe --load "$snapshot_dir/64.vts"
```

In the globe, select **q₀** and **Pin m₀**, then **Shared edge** and **Junction** with an incident region hidden. Choose **Shelf** in Water and Crust. Open **Front extents** in Subduction and compare Start and End with Before and After. Rotate, zoom and center on a selection. Use **Load** with the same file and repeat in reverse order. A successful load clears the selections and makes hidden regions visible again. Type a different snapshot path and **Load** to switch seeds. **Save** writes the displayed world to that path.

The following creates rejection cases and two valid short-front controls with recomputed checksums. Try the rejected files in the same window with both a fixed reading and a pin already set.

```sh
python3 - "$snapshot_dir" <<'PY'
from pathlib import Path
import sys
import zlib

folder = Path(sys.argv[1])
mutations = [
    ("broken", b'"slab":"West"', b'"slab":"East"'),
    ("future", b'"formation_year":{"Unknown":"OmittedPrehistory"}', b'"formation_year":{"Known":1}'),
    ("whole-front", b'"interval":[0.21,0.73]', b'"interval":[0,1]'),
    ("near-start", b'"interval":[0.21,0.73]', b'"interval":[1e-12,0.73]'),
    ("near-end", b'"interval":[0.21,0.73]', b'"interval":[0.21,0.999999999999]'),
    ("material-velocity", b'"formation_year":', b'"velocity_m_per_year":42,"formation_year":'),
    ("front-velocity", b'"interval":', b'"velocity_m_per_year":42,"interval":'),
    ("collapsed", b'"interval":[0.21,0.73]', b'"interval":[0.01,0.010000000000000002]'),
    ("subpixel", b'"interval":[0.21,0.73]', b'"interval":[0.01,0.0100000001]'),
    ("short", b'"interval":[0.21,0.73]', b'"interval":[0.01,0.0105]'),
]
for seed in (0, 64):
    header, records = (folder / f"{seed}.vts").read_bytes().split(b"\n", 1)
    prefix = header.rsplit(b" ", 1)[0]
    for name, old, new in mutations:
        edited = records.replace(old, new, 1)
        assert edited != records
        checksum = f" {zlib.crc32(edited):08x}\n".encode()
        (folder / f"{seed}-{name}.vts").write_bytes(prefix + checksum + edited)
PY
for file in broken future whole-front near-start near-end material-velocity front-velocity collapsed; do
  cargo run --locked -p tectonic-host -- --headless --load "$snapshot_dir/0-$file.vts"
done
cargo run --locked -p tectonic-host -- --headless --load "$snapshot_dir/64-collapsed.vts"
for seed in 0 64; do
  cargo run --locked -p tectonic-host -- --headless --inspect --load "$snapshot_dir/$seed-subpixel.vts"
  cargo run --locked -p tectonic-host -- --headless --inspect --load "$snapshot_dir/$seed-short.vts"
done
```

## Observations

| Check | Observation |
| --- | --- |
| Seed 0 and seed 64, fresh processes | All 15 named records matched in opposite visit orders for each seed. Both worlds have radius 6,000,000 m, date t₀/revision 0 and empty event histories. q₀ and m₀ read region 1000, material 20000, carrier P and 240 m ground. Fixed and pinned selection identity, neighbor IDs, boundary sectors, front intervals and relief matched exactly. |
| Shelf and the two partial fronts | At the exact shelf witness, ground was −60 m within 0.000001 m and connected seawater covered continental material. Changing the comparison water level moved the shore and preserved the crust geometry. Both front ends belonged to their closed intervals. Probes 1e−9 rad beyond the ends still read the same two banks. Each returned an empty front list. |
| Restored calculation mesh | Split and coarsened a coastal portion. All named geological reads and the pinned marker matched before and after the cut. For portion 20001, the absolute split area residuals were 0.000244141 m² (seed 0) and 0.001953125 m² (seed 64), against 10 m². An added interior edge changed calculation cells and preserved material ownership. Position and elevation bounds were 0.0005 m and 0.000001 m. |
| Dated synthetic strip | Its fixture archive uses the shared surface records with explicit q, m and height-event observations. Reopening t₂, t₁, t₀ on the 6,371,000 m sphere returned q in L, on the L/M edge, and in M, respectively. m stayed in M on P. The measured separations were 2,050, 1,025 and 0 m within 0.0005 m. Heights were 100, 130 and 100 m within 0.000001 m. The history listed H1 then H2. The t₁ junction retained its L/M/N cyclic fan. The strip's baseline transfer bounds are 0.0005 m², 0.0005 kg and 0.00000625 for fractional share. |
| E-009 polygon | Restored region 41/material 601, region 73/material 602, point 801 and fault 701 on edge 205 at 1,200 model years/revision 7 on the 6,371,000 m sphere. The fault kept its closed fractional extent [0.23, 0.72] within the 1e−10 rad check tolerance. The 32- and 128-triangle test grids both cut the contour. The added fine interior edge left material 601 and neighbor 73 intact. Core boundary comparisons use 2e−12 rad. |
| Rejections | Headless and host tests rejected a mislinked slab, incompatible version and truncated file. The inspector session test kept the displayed world, fixed reading and pin across all three. Additional checks rejected missing relief, a missing date, absent marker data, an unknown frame and an unknown front edge. S0 rejected future q and m dates. The regenerated-seed counterexample restored altered inventory values and retained the stored coordinates even with different seed metadata. |

## Native observations

The seed-0 launch wrote the snapshot before the window opened. The inspector showed q₀ and marker 20000/0 at region 1000, and continued to show edge 0 and junction 1 with region 1001 hidden. Switching Water and Crust preserved the shelf reading at −60 m solid and 60 m seawater. A same-file reload cleared the selections. Loading seed 64 in the same window changed the contour and showed the weak region in Crust. That world also opened from its file in a fresh native process.

For restored seed 64, both closed West and East ends showed their front records on edges 42 and 37. The before/after buttons kept the corresponding oceanic bank and omitted the front record. The unloaded shared edge and junction remained inspectable after changing layer. The native session exercised orbit drag, zoom and centering. The Save button reproduced the same bytes. Mislinked slab, version 9 and truncation all showed errors in the header while retaining the current inspector. The seed-64 pin remained at material 20000 after the failed attempt to load the damaged seed-0 snapshot. Headless loading returned exit code 2 for each damaged file.

## Independent review corrections

The first candidate accepted two malformed seed-0 saves after recomputing CRC-32. One set the first material's formation year to `{"Known":1}` at t₀. The other extended the West vector front to `[0,1]`. Before repair, both new core regressions failed and the host installed the future formation record. After repair, both headless loads exit 2 with `FutureFormation` and `ImproperFrontExtent`, respectively. The host test also verifies that each rejected load preserves the active snapshot, fixed read and pinned marker. Known or assumed dates at or before t₀ remain readable. Vector fronts may include their own closed ends strictly inside the geological edge. The cube fixture still accepts its whole-edge fronts. The native Metal globe showed both errors while edge 0 and the pin on material 20000 remained inspectable. Reopening the valid file then cleared the selections.

Seed 0 and seed 64 reopened as history 0/branch 0 and history 64/branch 0, respectively. Their q₀ and m₀ shared local material 20000, carrier P and marker ordinal 0. A separate seed-0 snapshot explicitly stored branch 7. A fresh process read this identity on the same local records and returned identical probe data after accounting for the branch qualifier. A required-field check rejects a missing branch. The E-009 polygon retains its own history identity alongside its contour, fault and point.

The dated strip fixture reopened two branches of history 196608 in reverse date order. Both retained local material M, marker ordinal 0, the same edge and junction IDs, and a 6,371,000 m radius. At t₁ branch 0 returned 130 m and event H1, while branch 1 returned 100 m with an empty height-event history. At t₂ both returned 100 m. Branch 0 retained H1 then H2. The different intermediate heights came from their saved records.

## Second independent review corrections

The second candidate accepted seed-0 intervals `[1e-12,0.73]` and `[0.21,0.999999999999]` with valid CRCs. The affected endpoints resolved to the adjacent vertex. The new red tests also reproduced acceptance when the marked end was 1.5 comparison bands from its vertex. At that separation the endpoint can be on the edge while there is too little space for a certified unmarked read between the endpoint and vertex.

Validation now shares the inspector's five exact probe directions. The outside offset uses the actual angular length of the edge and is capped at half the unmarked gap. The default outside offset remains 1e−9 rad. The 2e−12 rad comparison band is used for both vertex classification and front membership. The endpoints and middle must classify as marked on their edge, and both exterior probes must classify as unmarked on the same edge. Both seeds passed a positive control with unmarked gaps of eight comparison bands (1.6e−11 rad). The whole-edge cube controls passed.

The second candidate also accepted and discarded `velocity_m_per_year: 42` in a material or front segment. The corrected v2 reader rejects unknown fields in the root and nested record objects. The mutation test covers 20 vector record locations and both free-geometry feature objects. The four reported files now return exit 2 with record or extent diagnostics. Valid v2 files for seeds 0 and 64 matched the second candidate byte for byte. All 15 named observations matched in reversed visit order in fresh processes. On macOS/Metal, all four failed loads left the seed-0 globe, selected edge 0 and pinned marker 20000/0 available. A subsequent valid load cleared both selections.

## Third independent review corrections

Before repair, both seeds accepted the CRC-valid interval `[0.01,0.010000000000000002]` with coincident Start, Middle and End directions. A companion interval spanning 1.5 comparison bands was also accepted even though its adjacent marked probes were unresolved. Validation now measures both Start–Middle and Middle–End on the actual sphere and requires each distance to exceed 2e−12 rad. The reported collapsed saves now return exit 2 with `ImproperFrontExtent`. The workspace regression verifies that a failed load keeps the active snapshot, fixed probe and pin on both seeds.

The separate `[0.01,0.0100000001]` control retained distinct marked directions about 2.745e−11 rad apart on seed 0 and 1.558e−11 rad apart on seed 64. Both exceed the core tolerance. The three directions round to one scene point in both cases. Before repair the mesh contained non-finite positions or normals. The view now omits the front overlay when its endpoints coincide in scene precision. The exact core and inspector probes remain available. A resolved but short front, `[0.01,0.0105]`, now draws a finite strip within the recorded extent and omits the tooth when it cannot fit. Previously the tooth extended beyond that span. The whole-edge cube controls, valid short core fronts and unmarked-gap controls pass. On macOS/Metal, both collapsed loads preserved the displayed seed, shared edge 0 and pin 20000/0. Both subpixel files loaded successfully and the West front probe still read shared edge 42 in the Subduction inspector.

Valid v2 files for both seeds and all 15 ordered readings matched the third candidate exactly. Fresh processes still matched in reverse visit order. History identity, prior rejection cases and the earlier fixture and refinement evidence remain covered by the locked suite.

## Storage and limits

Schema version 2 uses a versioned header, model identifier and CRC-32 over UTF-8 JSON. Loading a version 1 file returns an unsupported-version error. CRC-32 checks accidental damage. The payload stores history and branch IDs, the coordinate frame, units, dated contours, material records, relief interpolation supports, water datum, marker groups, slabs, fronts, anomalies and the empty S0 event list. The generation report is provenance. Repeating the same seeded profile and seed assigns the same root identity at creation. Reopening uses the stored identity. Core load validates the records and rebuilds topology and water connectivity. The host writes through a temporary file in the same directory and replaces the target after flushing the file. The snapshot format accepts files up to 1 MiB.

Persisted relief supports define the stored height field. Calculation subdivisions and Bevy meshes are rebuilt from those records and the geological geometry. View preferences and open selections are session state. The seeded profile supports S0 and has no event allocator or dynamics. The dated strip and free polygon are fixture evidence. The two retired viewers remain test fixtures. VAL-01 awaits its separately authorized autonomous deformation run.

The first host build failed to infer the seed parser's error type. A later test build lacked the area bound import. Both compiled after correction. The native run emitted the linker compact-unwind warning and Bevy's Metal bindless fallback. Native coverage is limited to the tested macOS/Metal configuration. Cross-platform replay, migration from other schema versions and recovery after power loss were outside this check.
