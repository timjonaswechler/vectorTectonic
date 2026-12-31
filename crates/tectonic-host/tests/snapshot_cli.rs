use std::process::Command;

#[test]
fn fresh_processes_replay_the_same_named_probes_in_reverse_order() {
    let dir = tempfile::tempdir().unwrap();
    for seed in ["0", "64", "2056"] {
        let file = dir.path().join(format!("seed-{seed}.vts"));
        let run = |arguments: &[&str]| {
            let output = Command::new(env!("CARGO_BIN_EXE_tectonic-host"))
                .args(arguments)
                .arg(&file)
                .output()
                .unwrap();
            assert!(
                output.status.success(),
                "{}",
                String::from_utf8_lossy(&output.stderr)
            );
            String::from_utf8(output.stdout).unwrap()
        };
        let fresh = run(&["--headless", "--inspect", seed, "--save"]);
        let restored = run(&["--headless", "--inspect-reverse", "--load"]);
        let mut fresh = fresh.lines();
        let mut restored = restored.lines();
        assert_eq!(fresh.next(), restored.next());
        let fresh: Vec<_> = fresh.collect();
        let restored: Vec<_> = restored.collect();
        let world =
            tectonic_core::initial_world::InitialWorld::resume(&std::fs::read(&file).unwrap())
                .unwrap();
        assert_eq!(fresh.len(), 6 + 5 * world.zones().len());
        let remote = fresh
            .iter()
            .find(|line| line.starts_with("Remote ocean:"))
            .unwrap();
        assert!(remote.contains("Unresolved(InheritedOceanBoundariesUnrecorded)"));
        assert!(remote.contains("origin: InitialInventory"));
        for z in world.zones() {
            let zone = format!("{:?}", z.id);
            let at = |name| {
                fresh
                    .iter()
                    .find(|line| line.starts_with(&format!("{zone} front {name}:")))
                    .unwrap()
            };
            for name in ["Start", "Middle", "End"] {
                assert!(at(name).contains(&format!("lower_bank: Local {{ zone: {zone} }}")));
                assert!(at(name).contains(&format!("slab: {zone}")));
            }
            for name in ["Before", "After"] {
                assert!(at(name).contains("fronts: []"));
            }
        }
        assert_eq!(fresh, restored.into_iter().rev().collect::<Vec<_>>());
    }
}
