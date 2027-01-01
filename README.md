# vectorTectonic

Generate a reproducible game world on a sphere from a seed. Its geological history should explain the shape of the vector regions and their local detail.

The [starting world](INITIAL_WORLD.md#starting-world-contract) has individual cratons inside one continental envelope on plate P. The inherited ocean has material everywhere. Only local stretches of its plate boundaries are known.

## Open the seeded starting world

Install Rust through [rustup](https://rustup.rs/) and a native linker. On macOS, install the Xcode Command Line Tools. The desktop viewer needs a graphics-capable session. [rust-toolchain.toml](rust-toolchain.toml) selects Rust and Cargo 1.100.0. The first build downloads the toolchain and the dependencies pinned in [Cargo.lock](Cargo.lock).

```sh
cargo run --locked -p tectonic-host -- --globe
cargo run --locked -p tectonic-host -- --globe 2056
cargo run --locked -p tectonic-host -- --globe --mesh 2056
```

Try **Crust** with seed **0** for four cratons, **64** for two and **1028** for five. Select a colored core to inspect its material. Switch between **Crust** and **Water** on **2056** to see a bay with land beyond it.

The viewer opens the paused world at t₀ with seed 0 by default. Enter a whole number from 0 to 65,535 and press Enter or **Generate** to replace the world and clear both selections. An invalid seed leaves the current world active.

- Drag to rotate and scroll or use **+** and **−** to zoom. **Reset view** restores the starting camera. **Center** aims it at the active selection.
- Compare the **Water** shore with the **Crust** boundary to see the submerged shelf. The **Subduction** view draws the active section of each front with teeth toward the upper plate. **Material edges** shows the stored region boundaries in the Crust view.
- **Heat** shows relative cooling and warming. **Weakness** maps the [assumed material properties](INITIAL_WORLD.md#inherited-weakness-at-the-starting-date) from blue (stronger) through turquoise to orange and red (weaker). Click a point to mark its value on the scale. A shared edge can have two readings. Gray marks unknown properties. Both views keep their colors independent of lighting and refine close views in the background.
- In **Crust**, select **Mesh · Relief** to inspect continental ground triangles, including the submerged shelf. **Mesh · Display** traces the triangles Bevy draws on continental crust. Select **Shelf**, press **Center** and zoom in. Rotate the globe or resize the window vertically to see detail follow the camera and pixel scale. **Reset view** restores the original tessellation. Relief and exact location readings stay fixed. **Off** hides both overlays. The optional `--mesh` flag starts in Crust with Relief enabled. Neither mesh determines material strength or simulates deformation.
- Click the sphere to inspect the core's location result and surface pick bound in metres. Near boundaries the inspector offers exact region, edge and junction observations. Use **q₀**, **Shared edge**, **Junction** and **Shelf** for exact probes. In Plates or Subduction, compare **Remote ocean** with an **Inherited** front. The first shows inherited material with unresolved plate membership. The front centers identify the upper and lower banks and the attached slab. Expand **Front extents** to inspect both closed ends and points just beyond them.
- **Pin m₀** or **Other markers** opens the separate material reading. The aqua ring marks the fixed location and the amber diamond marks the material pin. Expand **Neighbors and provenance** for edge neighbors, point-only contacts and the records for each incident side. **Hide neighboring region** changes the view while the inspector retains the region's records.

The core owns spherical contours, material IDs, heights and dated observations. The view tessellates them for display and uses the reference sphere for picking. The [starting-world profile](INITIAL_WORLD.md#the-seeded-vector-profile) explains the seed variation, water and numerical checks.

## Save and reopen a starting world

Enter a local path in **Snapshot file** and choose **Save** or **Load**. A successful load clears both selections and rebuilds the view. If loading fails, the current world and selections remain usable and the header shows the error.

```sh
cargo run --locked -p tectonic-host -- --globe 64 --save /tmp/seed-64.vts
cargo run --locked -p tectonic-host -- --globe --load /tmp/seed-64.vts
```

With `--save` the host writes the file before opening the window. `--load` opens the file with no seed input. The [validation report](SNAPSHOT_VALIDATION.md) records the cases, tolerances and limits.

## Run without a window

```sh
cargo run --locked -p tectonic-host -- --headless 0
cargo run --locked -p tectonic-host -- --headless 64 --save /tmp/seed-64.vts
cargo run --locked -p tectonic-host -- --headless --load /tmp/seed-64.vts
```

Headless mode prints the exact q₀ and m₀ reads through the core. Put `--inspect` or `--inspect-reverse` after `--headless` for the full set of named observations in either visit order. Run the existing hand-built two-material fixture with no arguments.

```sh
cargo run --locked -p tectonic-host
```

## Run the regression tests

The [free geometry checks](crates/tectonic-host/src/globe/tests/free_geometry.rs) cover an irregular polygon, a partial fault and an independent point. The [projected-cube checks](crates/tectonic-core/tests/initial_world.rs) reproduce the [worked example](INITIAL_WORLD.md#a-generated-case-worked-by-hand). Both run in the test suite without opening a window.

[tectonic-core](crates/tectonic-core/src/lib.rs) owns the fixture, material IDs, elapsed model years, revision and read operation. The dependency tree contains the core and its serialization and checksum dependencies. The second command runs the core tests without Bevy, including the dated snapshot and headless fixture checks.

```sh
cargo tree --locked -p tectonic-core --edges all
cargo test --locked -p tectonic-core
cargo test --locked --workspace
```

The [viewer](crates/tectonic-host/src/globe/mod.rs) uses Bevy 0.20.1 and Egui. Its [tests](crates/tectonic-host/src/globe/tests.rs) compare core reads with exact and cursor observations, rotation, zoom, layer changes and missing or reordered regions. The [fixture tests](crates/tectonic-host/src/tests.rs) cover headless view rebuilds, camera switching and probe order. [E-008](DECISIONS.md#e-008) records the ownership decision.

## Explore the research

- [Project goal and sources](weltenbau/README.md)
- [Research overview](weltenbau/vertiefung/synthese/README.md)
- [Tectonic driving forces and matched controls](TECTONIC_DRIVERS.md)
- [Material mechanics, unloading and immediate relief](MATERIAL_MECHANICS.md)
- [Reconstructing the history of a place and its material](MATERIAL_HISTORY.md)
- [Feature catalog](weltenbau/vertiefung/synthese/Katalog.md)
- [Proposed roadmap and acceptance checks](weltenbau/vertiefung/synthese/Roadmap.md)

## Work on the project

- [Current work and handoffs](https://github.com/users/timjonaswechler/projects/3/views/3) · Private GitHub Project
- [Working agreement](AGENTS.md)
- [Decision log](DECISIONS.md)
- [World queries and Bevy integration](ARCHITECTURE.md)
