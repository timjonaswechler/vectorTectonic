use tectonic_core::{
    MaterialId,
    geometry::{
        Date, Direction, EdgeId, FaceId, Location, QueryError, VertexId,
        free_demo::{DemoWorld, FaultId, PointId, Probe, ReadError},
    },
};

const DATE: Date = Date {
    elapsed_years: 1200,
    revision: 7,
};
const LAND: FaceId = FaceId(41);
const OUTSIDE: FaceId = FaceId(73);

fn degrees(lon: f64, lat: f64) -> Direction {
    Direction::from_lon_lat(lon.to_radians(), lat.to_radians()).unwrap()
}

fn angle(a: Direction, b: Direction) -> f64 {
    let b = b.xyz();
    a.xyz()
        .into_iter()
        .zip(b)
        .map(|(x, y)| x * y)
        .sum::<f64>()
        .clamp(-1.0, 1.0)
        .acos()
}

#[test]
fn dated_free_polygon_has_its_own_point_and_materials() {
    let world = DemoWorld::sample();
    assert_eq!(world.surface().date(), DATE);
    assert_eq!(world.surface().counts(), (7, 7, 2));
    assert_eq!(world.surface().radius_m(), 6_371_000.0);
    for (i, (lon, lat)) in [
        (-34.0, -19.0),
        (-10.0, -34.0),
        (4.0, -13.0),
        (25.0, -32.0),
        (34.0, 4.0),
        (10.0, 27.0),
        (-29.0, 19.0),
    ]
    .into_iter()
    .enumerate()
    {
        let vertex = world.surface().vertex(VertexId(101 + i as u64)).unwrap();
        assert_eq!(vertex.direction, degrees(lon, lat));
    }

    for (query, face, material, neighbor, point) in [
        (degrees(0.0, 0.0), LAND, 601, OUTSIDE, None),
        (degrees(42.0, 8.0), OUTSIDE, 602, LAND, None),
        (degrees(-12.0, 9.0), LAND, 601, OUTSIDE, Some(PointId(801))),
        // The contour indents between its two southern tips.
        (degrees(4.0, -23.0), OUTSIDE, 602, LAND, None),
        (degrees(180.0, 0.0), OUTSIDE, 602, LAND, None),
    ] {
        let read = world.read(DATE, query, 0.0).unwrap();
        assert_eq!(read.date, DATE);
        assert_eq!(read.location, Location::Face(face));
        assert_eq!(read.regions.len(), 1);
        assert_eq!(read.regions[0].face, face);
        assert_eq!(read.regions[0].material, MaterialId(material));
        assert_eq!(read.regions[0].neighbors, [neighbor]);
        assert_eq!(read.point, point);
        assert_eq!(read.fault, None);
    }
    assert_eq!(world.point().direction, degrees(-12.0, 9.0));
    assert_eq!(world.point().id, PointId(801));
    assert_eq!(
        world.read(
            Date {
                revision: 8,
                ..DATE
            },
            world.point().direction,
            0.0
        ),
        Err(ReadError::UnavailableDate)
    );
    assert_eq!(
        world.read(DATE, world.point().direction, f64::NAN),
        Err(ReadError::InvalidQuery(QueryError::InvalidUncertainty))
    );
}

#[test]
fn the_fault_has_closed_ends_strictly_inside_one_shared_edge() {
    let original = DemoWorld::sample();
    let bytes = original.snapshot().unwrap();
    let world = DemoWorld::resume(&bytes).unwrap();
    assert_eq!(world.snapshot().unwrap(), bytes);
    assert_eq!(world.identity(), original.identity());
    assert_eq!(world.surface().date(), DATE);
    assert_eq!(world.surface().radius_m(), 6_371_000.0);
    assert_eq!(world.point(), original.point());
    let fault = world.fault();
    let edge = EdgeId(205);
    assert_eq!(fault, DemoWorld::sample().fault());
    assert_eq!(fault.id, FaultId(701));
    assert_eq!(fault.edge, edge);
    assert_eq!(fault.fractions, [0.23, 0.72]);
    let [start, end] = [degrees(10.0, 27.0), degrees(-29.0, 19.0)];
    let span = angle(start, end);
    assert!((fault.length_rad() - span * 0.49).abs() <= 1e-10);
    for (probe, fraction, expected) in [
        (Probe::BeforeFault, 0.1, None),
        (Probe::FaultStart, 0.23, Some(fault.id)),
        (Probe::FaultMiddle, 0.475, Some(fault.id)),
        (Probe::FaultEnd, 0.72, Some(fault.id)),
        (Probe::AfterFault, 0.88, None),
    ]
    .into_iter()
    .rev()
    {
        let query = probe.direction(&world);
        assert!((angle(start, query) - fraction * span).abs() <= 1e-10);
        assert!((angle(query, end) - (1.0 - fraction) * span).abs() <= 1e-10);
        let read = world.read(DATE, query, 0.0).unwrap();
        assert_eq!(read, original.read(DATE, query, 0.0).unwrap());
        assert_eq!(read.location, Location::Edge(edge));
        assert_eq!(read.regions.len(), 2);
        assert_eq!(read.regions[0].face, LAND);
        assert_eq!(read.regions[0].material, MaterialId(601));
        assert_eq!(read.regions[0].neighbors, [OUTSIDE]);
        assert_eq!(read.regions[1].face, OUTSIDE);
        assert_eq!(read.regions[1].material, MaterialId(602));
        assert_eq!(read.regions[1].neighbors, [LAND]);
        assert_eq!(read.fault, expected);
        assert_eq!(read.point, None);
    }
    for (point, id) in [(start, VertexId(106)), (end, VertexId(107))] {
        let read = world.read(DATE, point, 0.0).unwrap();
        assert_eq!(read.location, Location::Vertex(id));
        assert_eq!(read.fault, None);
    }
    let [start, end] = fault.ends;
    for (endpoint, other) in [(start, end), (end, start)] {
        // A short chord extrapolation stays on the shared great circle just
        // past the endpoint. The exact read excludes the fault there.
        let a = endpoint.xyz();
        let b = other.xyz();
        let beyond =
            Direction::from_xyz(std::array::from_fn(|i| a[i] + 1e-7 * (a[i] - b[i]))).unwrap();
        let read = world.read(DATE, beyond, 0.0).unwrap();
        assert_eq!(read.location, Location::Edge(edge));
        assert_eq!(read.fault, None);
        let uncertain = world.read(DATE, beyond, 1.0).unwrap();
        assert!(matches!(uncertain.location, Location::Uncertain { .. }));
        assert_eq!(uncertain.fault, Some(fault.id));
    }
}
