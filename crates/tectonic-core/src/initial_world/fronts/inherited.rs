//! Prototype prior on the closed offshore contact. All distances are radians.
use super::*;
use crate::initial_world::{
    continent::Draw,
    vector::{APRON, EXTERIOR},
};

pub(super) fn leg(g: &Subdivision, traversal: EdgeUse) -> Option<FrontSegment> {
    let edge = traversal.edge;
    let [mut left, mut right] = g.incidence(edge)?.map(|s| g.face(s.face).unwrap());
    if !traversal.forward {
        std::mem::swap(&mut left, &mut right);
    }
    if (left.id, right.id) != (APRON, EXTERIOR) {
        return None;
    }
    let normal = g.minor_arc_normal(edge)?;
    let lower_to_upper = if traversal.forward {
        normal
    } else {
        Direction::from_xyz(normal.xyz().map(|x| -x))?
    };
    Some(FrontSegment {
        traversal,
        interval: [0., 1.],
        left: left.material,
        right: right.material,
        upper_side: UpperSide::Left,
        lower_to_upper,
    })
}

pub(super) fn length(g: &Subdivision, s: FrontSegment) -> f64 {
    s.direction(g, 0.)
        .unwrap()
        .angle(s.direction(g, 1.).unwrap())
}

// Intersect the selected interval with successive legs. A second lap lets
// the last section wrap across the anchor without creating a second ID.
pub(super) fn section(
    g: &Subdivision,
    path: &[FrontSegment],
    start: f64,
    end: f64,
) -> Vec<FrontSegment> {
    let mut along = 0.;
    let mut result = Vec::new();
    for &leg in path.iter().chain(path) {
        let span = length(g, leg);
        let next = along + span;
        if start < next && end > along {
            let interval = [start, end].map(|d| {
                if d <= along {
                    0.
                } else if d >= next {
                    1.
                } else {
                    (d - along) / span
                }
            });
            result.push(FrontSegment { interval, ..leg });
        }
        if next >= end {
            break;
        }
        along = next;
    }
    result
}

// The chart origin is inside the generated apron rim, and +Y lies
// outside the gnomonic chart. Other contacts can use their recorded
// interior and exterior witnesses when those poles do not bracket them.
fn reference(g: &Subdivision) -> (Direction, Direction) {
    let origin = Direction::from_xyz([1., 0., 0.]).unwrap();
    let outside = Direction::from_xyz([0., 1., 0.]).unwrap();
    if matches!(g.locate(origin,0.),Ok(Location::Face(id)) if id!=EXTERIOR)
        && g.locate(outside, 0.) == Ok(Location::Face(EXTERIOR))
    {
        (origin, outside)
    } else {
        (
            g.face(APRON).unwrap().witness,
            g.face(EXTERIOR).unwrap().witness,
        )
    }
}

// Measure from the first exit along a fixed route between the two
// sides. Rank crossings by physical distance from the origin, never by
// the order in which the supporting legs happen to be stored.
fn anchor(g: &Subdivision, path: &[FrontSegment]) -> Result<f64, InvalidStart> {
    let (origin, outside) = reference(g);
    let a = origin.xyz();
    let b = outside.xyz();
    let normal = Direction::from_xyz(chart::cross(a, b))
        .unwrap_or_else(|| {
            // Antipodal witnesses admit any meridian through the origin.
            let axis = if a[0].abs() < 0.5 {
                [1., 0., 0.]
            } else {
                [0., 1., 0.]
            };
            Direction::from_xyz(chart::cross(a, axis)).unwrap()
        })
        .xyz();
    let forward = chart::cross(normal, a);
    let height = |p: Direction| chart::dot(normal, p.xyz());
    let mut along = 0.;
    let mut nearest = f64::INFINITY;
    let mut offset = None;
    for &leg in path {
        let span = length(g, leg);
        let point = |t| leg.direction(g, t).unwrap();
        // An outward crossing goes from negative to positive because
        // the apron is on the left. Count a join only on the departing leg.
        if height(point(0.)) <= 0. && height(point(1.)) > 0. {
            // A minor arc crosses the plane at most once in its interior.
            // Bisect in angle to avoid cancellation near antipodal ends.
            let (mut lo, mut hi) = (0., 1.);
            for _ in 0..f64::MANTISSA_DIGITS {
                let mid = (lo + hi) * 0.5;
                if height(point(mid)) <= 0. {
                    lo = mid;
                } else {
                    hi = mid;
                }
            }
            let crossing = point(lo);
            let distance = origin.angle(crossing);
            if chart::dot(forward, crossing.xyz()) > 0. && distance < nearest {
                nearest = distance;
                offset = Some(along + lo * span);
            }
        }
        along += span;
    }
    offset.ok_or(InvalidStart::InvalidFrontInventory)
}

pub(in crate::initial_world) fn inherited(
    g: &Subdivision,
    seed: u16,
) -> Result<(Vec<Zone>, Vec<Slab>), InvalidStart> {
    // Only the apron outer loop is proposed as an eligible contact. The
    // apron is on the left by construction, including the closing edge.
    let path = g.face(APRON).unwrap().loops[0]
        .iter()
        .map(|&u| leg(g, u).ok_or(InvalidStart::InvalidFrontInventory))
        .collect::<Result<Vec<_>, _>>()?;
    let total: f64 = path.iter().map(|&s| length(g, s)).sum();
    let mut draw = Draw(u32::from(seed).wrapping_mul(0x9e37_79b9) ^ 0x4652_4e54);
    let count = 1 + (4. * draw.unit()) as u16;
    let slot = total / f64::from(count);
    let phase = anchor(g, &path)? + total * draw.unit();
    let mut zones = Vec::new();
    let mut slabs = Vec::new();
    for i in 0..count {
        let span = draw.between(0.18, 0.65) * slot;
        let start =
            (phase + slot * f64::from(i) + draw.between(0.05 * slot, 0.95 * slot - span)) % total;
        let id = ZoneId::Inherited(i);
        let slab = SlabId::Inherited(i);
        let lower_bank = LowerBank::Local { zone: id };
        zones.push(Zone {
            id,
            date: DATE,
            upper_plate: P,
            lower_bank,
            segments: section(g, &path, start, start + span),
            slab: Some(slab),
        });
        slabs.push(Slab {
            id: slab,
            lower_bank,
            date: DATE,
        });
    }
    Ok((zones, slabs))
}
