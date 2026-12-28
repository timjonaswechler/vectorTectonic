use tectonic_core::{Fixture, MaterialId, Probe, Reading};

#[test]
fn headless_reads_keep_the_fixture_date_and_materials_in_any_order() {
    let fixture = Fixture::sample();
    let a = Reading {
        material: MaterialId(41),
        elapsed_years: 1200,
        revision: 7,
    };
    let b = Reading {
        material: MaterialId(73),
        ..a
    };

    assert_eq!(fixture.read(Probe::A), a);
    assert_eq!(fixture.read(Probe::B), b);
    assert_eq!(fixture.read(Probe::B), b);
    assert_eq!(fixture.read(Probe::A), a);
}
