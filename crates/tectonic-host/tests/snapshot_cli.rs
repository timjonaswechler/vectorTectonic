use std::process::Command;

#[test]
fn fresh_processes_replay_the_same_named_probes_in_reverse_order() {
    let dir = tempfile::tempdir().unwrap();
    for seed in ["0", "64"] {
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
        assert_eq!(fresh.len(), 15);
        assert_eq!(fresh, restored.into_iter().rev().collect::<Vec<_>>());
    }
}
