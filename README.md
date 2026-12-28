# vectorTectonic

Generate a reproducible game world on a sphere from a seed. Its geological history should explain the shape of the vector regions and their local detail.

## Run the test fixture

Install Rust via [rustup](https://rustup.rs/) and a native linker (on macOS, the Xcode Command Line Tools). Run these commands from the repository root. [rust-toolchain.toml](rust-toolchain.toml) selects Rust and Cargo 1.100.0. The first build needs access to the toolchain and crates. [Cargo.lock](Cargo.lock) fixes the dependency versions.

```sh
cargo build --locked --workspace
cargo run --locked -p tectonic-host
```

The host runs one Bevy update without a window or renderer, prints the hand-built fixture and exits. The two probes sample a single model date. There is no generated world or simulation step.

```text
Test fixture (hand-built)
A: material 41, 1200 model years, revision 7
B: material 73, 1200 model years, revision 7
```

## Check the boundary

[tectonic-core](crates/tectonic-core/src/lib.rs) owns the fixture, material IDs, elapsed model years, revision and read operation. The first command should print only the core package. The second runs its [headless test](crates/tectonic-core/tests/fixture.rs) independently.

```sh
cargo tree --locked -p tectonic-core --edges all
cargo test --locked -p tectonic-core
cargo test --locked --workspace
```

The [host](crates/tectonic-host/src/main.rs) uses Bevy 0.20.1 directly through `bevy_app` for the plugin and schedule, `bevy_ecs` for the session and views, and `bevy_camera` for camera activation. The [workspace tests](crates/tectonic-host/src/tests.rs) compare direct reads with plugin results after removing and rebuilding a view, switching cameras and reversing the probe order. See [E-008](DECISIONS.md#e-008) for the ownership decision.

## Explore the research

- [Project goal and sources](weltenbau/README.md)
- [Research overview](weltenbau/vertiefung/synthese/README.md)
- [Feature catalog](weltenbau/vertiefung/synthese/Katalog.md)
- [Proposed roadmap and acceptance checks](weltenbau/vertiefung/synthese/Roadmap.md)

## Work on the project

- [Current work and handoffs](https://github.com/users/timjonaswechler/projects/3/views/3) · Private GitHub Project
- [Working agreement](AGENTS.md)
- [Decision log](DECISIONS.md)
- [World queries and Bevy integration](ARCHITECTURE.md)
