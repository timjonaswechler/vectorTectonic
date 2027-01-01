use std::f64::consts::PI;
use tectonic_core::geometry::{Direction, strain::*};

fn close(value: f64, expected: f64, limit: f64) {
    assert!(
        (value - expected).abs() < limit,
        "{value} vs {expected}, limit {limit}"
    );
}

#[test]
fn seam_rotation_shear_and_shortening() {
    let point = |lon: f64, lat: f64| Direction::from_lon_lat(lon, lat).unwrap();
    let turn = |p: Direction| {
        let [x, y, z] = p.xyz();
        Direction::from_xyz([-y, x, z]).unwrap()
    };
    for h in [0.01, 0.005, 0.0025] {
        let anchor = point(PI - h / 2., 0.3);
        let across = point(PI - h / 2. + PI / 2., 0.);
        let points = [point(-PI + h / 2., 0.3), point(PI - h / 4., 0.3 + h)];
        let old = log_offsets(anchor, across, points).unwrap();
        let new = log_offsets(turn(anchor), turn(across), points.map(turn)).unwrap();
        let f = deformation(old, new).unwrap();
        for v in [
            f.extension[0],
            f.extension[1],
            f.angle_loss_rad,
            f.rotation_rad,
            f.area_ratio - 1.,
        ] {
            close(v, 0., 1e-12);
        }
    }
    let basis = [[1., 0.], [0., 1.]];
    for k in [-0.1_f64, 0.1] {
        let f = deformation(basis, [[1., 0.], [k, 1.]]).unwrap();
        close(f.angle_loss_rad, k.atan(), 5e-6);
        close(f.extension[1], 1.01_f64.sqrt() - 1., 5e-5);
        assert_eq!((f.area_ratio, f.extension[0]), (1., 0.));
    }
    let f = deformation(basis, [[0.98, 0.], [0., 1.01]]).unwrap();
    close(f.extension[0], -0.02, 5e-5);
    close(f.extension[1], 0.01, 5e-5);
    close(f.area_ratio, 0.9898, 5e-5);
    assert_eq!(f.angle_loss_rad, 0.);
    for bad in [
        [[1., 0.], [2., 1e-12]],
        [[0., 0.], [1., 0.]],
        [[1., 0.], [0., -1.]],
    ] {
        assert!(deformation(bad, basis).is_none());
        assert!(deformation(basis, bad).is_none());
    }
}

// Prescribed positions in kilometres, solely for testing the observation.
fn profile(x: f64, y: f64, broad: bool) -> [f64; 2] {
    let taper = if y.abs() >= 100. {
        0.
    } else {
        (PI * y / 200.).cos().powi(2)
    };
    let shift = if broad {
        0.05 * x
    } else {
        0.25 * (x - 40.).clamp(0., 20.) * taper
    };
    [x + shift, y]
}

fn probe(x: f64, y: f64, broad: bool, h: f64) -> Deformation {
    let origin = profile(x, y, broad);
    let old = [[h, 0.], [0., h]];
    let new = old.map(|[dx, dy]| {
        let p = profile(x + dx, y + dy, broad);
        [p[0] - origin[0], p[1] - origin[1]]
    });
    deformation(old, new).unwrap()
}

#[test]
fn two_105_km_profiles_and_taper() {
    for broad in [true, false] {
        let at = |x| profile(x, 0., broad)[0];
        assert_eq!([at(0.), at(50.), at(100.)], [0., 52.5, 105.]);
        assert_eq!(at(60.) - at(40.), if broad { 21. } else { 25. });
        assert_eq!(41. < at(40.), broad);
        close(at(41.), if broad { 43.05 } else { 41.25 }, 5e-7);
        if !broad {
            assert_eq!(at(80.) - 80., 5.);
        }
        for (x, side, inside) in [
            (20., 1., false),
            (40., -1., false),
            (40., 1., true),
            (50., 1., true),
            (60., -1., true),
            (60., 1., false),
            (80., 1., false),
        ] {
            let f = probe(x, 0., broad, side * 0.001);
            let e = if broad {
                0.05
            } else if inside {
                0.25
            } else {
                0.
            };
            close(f.extension[0], e, 5e-5);
            close(f.extension[1], 0., 5e-5);
            close(f.angle_loss_rad, 0., 5e-6);
        }
    }
    for (y, e) in [(0., 0.25), (50., 0.125), (100., 0.), (110., 0.)] {
        close(probe(50., y, false, 0.001).extension[0], e, 5e-5);
    }
    for x in [50., 80.] {
        let expected = -(x - 40.0_f64).min(20.) * 0.25 * PI / 200.;
        for h in [0.5, 0.25, 0.125] {
            let f = probe(x, 50., false, h);
            let error = (f.angle_loss_rad - expected.atan()).abs();
            eprintln!("x={x} km h={h} km shear error={error:e} rad");
            close(f.angle_loss_rad, expected.atan(), 5e-6);
            close(f.columns[1][0], expected, 5e-5);
        }
    }
}

mod common;
use common::control;
use tectonic_core::{
    MaterialId,
    continuation::frozen::Tensor,
    geometry::PlateId,
    preflight::{Term::*, contract::Contract, strip::Law::*, strip::*, *},
};

fn support(r: Response) -> Support {
    Support {
        section: r.section,
        carrier: PlateId(0),
        strength: Strength::Specified,
        neighbors: [MaterialId(0), MaterialId(2)],
    }
}

fn pulse(step: u64, ramp: u64, peak: i16) -> Vec<Stage> {
    (0..=2 * ramp)
        .step_by(step as usize)
        .map(|year| {
            let scale = year.min(2 * ramp - year) as i64 * i64::from(peak);
            assert_eq!(scale % ramp as i64, 0);
            Stage {
                year,
                per_mille: (scale / ramp as i64) as i16,
            }
        })
        .collect()
}

// The calculation mesh integrates extension and energy on the reference
// strip. Nodes are disposable. A cell can cross either portion boundary.
// The display uses an independent triangulation of the deformed top.
fn reconstruct(record: &Record, cells: usize, angle: f64) -> (f64, f64) {
    let axial = record.elastic + record.signed_plastic;
    let strain = Tensor {
        xx: axial,
        yy: record.transverse,
        rr: record.transverse,
        xy: 0.,
    }
    .in_frame(angle);
    let mut x = 0.;
    let mut work = 0.;
    let mut marker = None;
    for i in 0..cells {
        let node = |j| 100_000. * j as f64 / cells as f64;
        let (a, b) = (node(i), node(i + 1));
        let local = strain.in_frame(-angle);
        close(local.xy, 0., 1e-15);
        let stretch = 1. + local.xx;
        if a <= 50_000. && 50_000. < b {
            assert!(marker.replace(x + (50_000. - a) * stretch).is_none());
        }
        x += (b - a) * stretch;
        work += (record.elastic_energy_j + record.plastic_work_j) * (b - a) / 100_000.;
    }
    close(x, record.follow_m(100_000.), 0.5);
    (marker.unwrap(), work)
}

fn display(records: &[Record], segments: usize) -> Vec<[[f64; 3]; 3]> {
    let mut triangles = vec![];
    for r in records {
        for i in 0..segments {
            let vertex = |j: usize, y: f64| {
                [
                    r.follow_m(100_000. * j as f64 / segments as f64),
                    y,
                    r.solid_m,
                ]
            };
            let [a, b, c, d] = [
                vertex(i, 0.),
                vertex(i + 1, 0.),
                vertex(i + 1, 1.),
                vertex(i, 1.),
            ];
            triangles.extend([[a, b, c], [c, d, a]]);
        }
    }
    triangles
}

fn run(l: Loads, r: Response, d: &Contract, law: Law, path: &[Stage]) -> Vec<Record> {
    run_sample(l, r, d, support(r), law, path)
}

fn run_sample(
    l: Loads,
    r: Response,
    d: &Contract,
    material: Support,
    law: Law,
    path: &[Stage],
) -> Vec<Record> {
    let read = || solve(l, r, d, material, law, path).unwrap();
    let result = read();
    let coarse = display(&result, 2);
    let fine = display(&result, 7);
    assert_ne!(coarse, fine);
    assert_eq!(read(), result);
    result
}

#[test]
fn balanced_strip_refinement_and_concurrent_relief() {
    let (loads, r, d) = control();
    let mut worst = [0_f64; 5];
    for law in [Hardening, ElasticControl] {
        for peak in [1000, -1000, 0] {
            let coarse = run(loads, r, &d, law, &pulse(500, 1000, peak));
            let raised = run(
                loads,
                Response { water_m: 10., ..r },
                &d,
                law,
                &pulse(500, 1000, peak),
            );
            for (base, wet) in coarse.iter().zip(raised) {
                assert_eq!(
                    wet,
                    Record {
                        water_m: 10.,
                        ..base.clone()
                    }
                );
                close(wet.above_water_m(), base.above_water_m() - 10., 0.005);
            }
            for step in [500, 250, 125] {
                let path = pulse(step, 1000, peak);
                let records = run(loads, r, &d, law, &path);
                let mut max_work = 0_f64;
                let mut max_position = 0_f64;
                let mut recovered = 0.;
                for (i, s) in records.iter().enumerate() {
                    let year = i as u64 * step;
                    assert_eq!(s.stage, path[i]);
                    assert_eq!(s.support, support(r));
                    let t = year as f64;
                    let sign = f64::from(peak) / 1000.;
                    let elastic = sign * t.min(2000. - t) / 500000.;
                    let p = if law == Hardening {
                        sign * (t - 500.).clamp(0., 500.) / 250000.
                    } else {
                        0.
                    };
                    let e = elastic + p;
                    let expected = 240. - 2250. * e;
                    let errors = [
                        (s.follow_m(50000.) - 50000. * (1. + e)).abs(),
                        (s.solid_m - expected).abs(),
                        (s.elastic + s.signed_plastic - e).abs(),
                        (s.stress_pa / 2000. - elastic).abs(),
                        s.water_m.abs(),
                    ];
                    for (n, error) in errors.into_iter().enumerate() {
                        assert!(error < [0.5, 0.005, 5e-5, 5e-5, 0.005][n]);
                        worst[n] = worst[n].max(error);
                    }
                    close(s.reference_at_m(50000.), 50000. / (1. + e), 0.5);
                    close(
                        s.follow_m(60000.) - s.follow_m(40000.),
                        20000. * (1. + e),
                        0.5,
                    );
                    close(s.elastic, elastic, 1e-15);
                    close(s.signed_plastic, p, 1e-15);
                    close(s.accumulated_plastic, p.abs(), 1e-15);
                    close(s.transverse, -e / 2., 1e-15);
                    close(s.thickness_m, 30000. - 15000. * e, 0.005);
                    close(s.resistance_pa, 2. + 1000. * p.abs(), 1e-14);
                    close(s.force_n, 3. * s.stress_pa, 1e-14);
                    close(
                        s.plastic_work_j,
                        300000. * (2. * p.abs() + 500. * p * p),
                        1e-9,
                    );
                    close(
                        s.elastic_energy_j,
                        300000. * 1000. * elastic * elastic,
                        1e-9,
                    );
                    assert_eq!(s.work_residual_j, 0.);
                    recovered += s.recovered_increment;
                    close(recovered, sign * (t - 1000.).max(0.) / 500000., 1e-15);
                    if peak == 0 {
                        assert_eq!(
                            (s.stretch(), s.solid_m, s.thickness_m, s.external_work_j),
                            (1., 240., 30000., 0.)
                        );
                        assert_eq!(
                            (s.signed_plastic, s.accumulated_plastic, s.elastic),
                            (0., 0., 0.)
                        );
                    }
                    if year % 500 == 0 {
                        let mut common = s.clone();
                        // Increment lengths differ. Compare the accumulated
                        // recovery above and all state variables here.
                        common.recovered_increment =
                            coarse[(year / 500) as usize].recovered_increment;
                        assert_eq!(common, coarse[(year / 500) as usize]);
                    }
                    for (cells, angle) in [(3, 0.), (6, 0.37), (12, 0.37), (3, 0.)] {
                        let (x, work) = reconstruct(s, cells, angle);
                        max_position = max_position.max((x - 50000. * (1. + e)).abs());
                        max_work = max_work.max((work - s.external_work_j).abs());
                    }
                }
                assert!(max_position < 0.5 && max_work < 1e-9);
                eprintln!(
                    "{law:?} peak={peak} step={step} mesh position={max_position:e} m work={max_work:e} J"
                );
            }
        }
    }
    eprintln!("M maxima position, solid, strain, stress/E, water {worst:?}");
}

#[test]
fn yield_reversal_and_duration() {
    let (l, r, mut d) = control();
    let twin = run(l, r, &d, Hardening, &pulse(500, 500, 500));
    assert_eq!(
        twin.iter().map(|s| s.solid_m).collect::<Vec<_>>(),
        [240., 237.75, 240.]
    );
    let stages = [0, 499, 500, 501, 999, 1000, 999, 0]
        .into_iter()
        .zip([0, 499, 500, 501, 999, 1000, 1001, 2000])
        .map(|(per_mille, year)| Stage { year, per_mille })
        .collect::<Vec<_>>();
    let records = run(l, r, &d, Hardening, &stages);
    assert_eq!(records[2].signed_plastic, 0.);
    assert_eq!(records[3].signed_plastic, 0.000004);
    assert_eq!(records[4].signed_plastic, 0.001996);
    assert_eq!(records[6].signed_plastic, 0.002);
    assert_eq!(records[6].recovered_increment, 0.000002);
    assert_eq!(records[7].stress_pa, 0.);
    let reversal = [0, 750, 0, -1000, 0];
    let stages: Vec<_> = reversal
        .into_iter()
        .enumerate()
        .map(|(i, per_mille)| Stage {
            year: i as u64 * 500,
            per_mille,
        })
        .collect();
    let last = run(l, r, &d, Hardening, &stages).pop().unwrap();
    assert_eq!(
        (
            last.signed_plastic,
            last.accumulated_plastic,
            last.plastic_work_j
        ),
        (0., 0.002, 1800.)
    );
    d.caps.horizon_years = 4000.;
    for law in [Hardening, ElasticControl] {
        let undated = Response {
            seconds_per_year: Unknown,
            peak_creep_per_s: Unknown,
            ..r
        };
        let normal = run(l, undated, &d, law, &pulse(500, 1000, 1000));
        let doubled = run(l, undated, &d, law, &pulse(1000, 2000, 1000));
        for (mut a, b) in normal.into_iter().zip(doubled) {
            a.stage.year *= 2;
            assert_eq!(a, b);
        }
    }
}

// Trial factors only. S_A=3 Pa and S_B=6 Pa at 500 K, g=1-D/2,
// f=1-(T-500 K)/200 K over 500..600 K. Never infer these from H or W.
#[test]
fn matched_material_controls_and_limits() {
    let (l, r, d) = control();
    let path = pulse(500, 1000, 1000);
    use Composition::{A, B};
    let sample = |composition, damage: f64, temp: f64, peak| {
        let strength = match composition {
            A => 3.,
            B => 6.,
        };
        let y = strength * (1. - damage / 2.) * (1. - (temp - 500.) / 200.);
        let material = Response {
            yield_pa: Range { low: y, high: y },
            temperature_k: Known(temp),
            ..r
        };
        let provenance = Strength::Trial {
            composition,
            damage,
        };
        let source = Support {
            strength: provenance,
            ..support(material)
        };
        let records = run_sample(l, material, &d, source, Hardening, &pulse(500, 1000, peak));
        for record in &records {
            assert_eq!(record.support.strength, provenance);
            assert_eq!(record.temperature_k, temp);
            assert_eq!(record.initial_resistance_pa, y);
        }
        assert_eq!(records[0].resistance_pa, y);
        let plastic = (4. * f64::from(peak) / 1000. - y).max(0.) / 1000.;
        close(records[2].signed_plastic, plastic, 1e-15);
        close(records[4].accumulated_plastic, plastic, 1e-15);
        close(records[4].solid_m, 240. - 2250. * plastic, 0.005);
        records
    };
    let intact = sample(B, 0., 500., 1000);
    let other = sample(A, 0., 500., 1000);
    let warm = sample(B, 0., 600., 1000);
    for (a, b) in other.iter().zip(&warm) {
        assert_ne!(a.support.strength, b.support.strength);
        assert_ne!(a.temperature_k, b.temperature_k);
        assert_eq!(a.signed_plastic, b.signed_plastic);
        assert_eq!(a.solid_m, b.solid_m);
    }
    // A changed provenance with a stale preflight threshold must fail.
    assert!(solve(l, r, &d, other[0].support, Hardening, &path).is_none());
    let low = sample(B, 0.25, 500., 1000);
    let high = sample(B, 0.75, 500., 1000);
    assert_eq!(
        (intact[4].solid_m, other[4].solid_m, warm[4].solid_m),
        (240., 237.75, 237.75)
    );
    assert_eq!((low[0].resistance_pa, high[0].resistance_pa), (5.25, 3.75));
    assert_eq!(
        (low[4].signed_plastic, high[4].signed_plastic),
        (0., 0.00025)
    );
    for s in sample(A, 1., 600., 0) {
        assert_eq!(
            (
                s.stress_pa,
                s.elastic,
                s.accumulated_plastic,
                s.plastic_work_j,
                s.solid_m
            ),
            (0., 0., 0., 0., 240.)
        );
    }
    for y in [3.8, 4., 4.2] {
        let m = Response {
            yield_pa: Range { low: y, high: y },
            ..r
        };
        let result = run(l, m, &d, Hardening, &path);
        let ordered = synthetic(l, m, &d).ordered.unwrap();
        assert_eq!(result[2].elastic, ordered.elastic_recovery);
        assert_eq!(result[4].signed_plastic, ordered.signed_plastic);
        close(
            result[4].signed_plastic,
            if y < 4. { 0.0002 } else { 0. },
            1e-15,
        );
    }
    for bad in [
        Response {
            distortion_limit: 0.0039,
            ..r
        },
        Response {
            yield_pa: Range {
                low: 3.8,
                high: 4.2,
            },
            ..r
        },
        Response {
            temperature_k: Known(601.),
            ..r
        },
        Response {
            instantaneous_support: false,
            ..r
        },
        Response {
            thickness_m: Unknown,
            ..r
        },
        Response {
            initial_stress_pa: Unknown,
            ..r
        },
    ] {
        assert!(solve(l, bad, &d, support(bad), Hardening, &path).is_none());
    }
    for bad in [
        Loads {
            traction_pa: Unknown,
            ..l
        },
        Loads {
            behind_n: Known(11.999),
            ..l
        },
        Loads { cut_m: 2., ..l },
    ] {
        assert!(solve(bad, r, &d, support(r), Hardening, &path).is_none());
    }
}

#[test]
fn rigid_seam_rotation_requires_resolved_offsets() {
    let point = |lon: f64, lat: f64| Direction::from_lon_lat(lon, lat).unwrap();
    let turn = |p: Direction| {
        let [x, y, z] = p.xyz();
        Direction::from_xyz([-y, x, z]).unwrap()
    };
    let lat = 0.707;
    let across = point(-PI / 2., 0.7);
    let measure = |h: f64| {
        let anchor = point(PI - h, lat);
        let points = [point(-PI + h, lat + 1e-5), point(-PI + h, lat + 2e-5)];
        let old = log_offsets(anchor, across, points)?;
        let new = log_offsets(turn(anchor), turn(across), points.map(turn))?;
        deformation(old, new)
    };
    assert!(measure(5e-12).is_none());
    let f = measure(5e-6).unwrap();
    eprintln!("resolved seam control {f:?}");
    close(f.angle_loss_rad, 0., 5e-6);
    close(f.rotation_rad, 0., 5e-6);
    for e in [f.extension[0], f.extension[1], f.area_ratio - 1.] {
        close(e, 0., 5e-5);
    }

    let origin = point(0., 0.);
    let east = point(PI / 2., 0.);
    let square = |h| [point(h, 0.), point(0., h)];
    assert!(log_offsets(origin, east, square(1e-11)).is_none());
    assert!(log_offsets(origin, east, square(1e-6)).is_some());
    assert!(log_offsets(origin, point(1e-11, 0.), square(1e-5)).is_none());
    assert!(log_offsets(origin, east, [point(PI - 1e-11, 0.), point(0., 0.1)]).is_none());
    for unit in [1e-200, 1., 1e200] {
        let old = [[unit, 0.], [0., unit]];
        let new = [[unit, 0.], [0.1 * unit, unit]];
        close(
            deformation(old, new).unwrap().angle_loss_rad,
            0.1_f64.atan(),
            5e-6,
        );
    }
}
