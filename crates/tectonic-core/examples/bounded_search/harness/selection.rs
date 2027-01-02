//! Certified input to the selector, not a spherical intersection solver.
//! Each integer centre represents an open 1 m square in a short-arc chart.
//! Contacts are exact half-integers. Affine maps extend to either bank
//! independently. The grid partitions reference supports, never defines IDs.
use serde::Serialize;

#[derive(Clone, Debug, Serialize)]
pub struct Pair {
    pub cores: [u32; 2],
    pub unique_short_arc: bool,
    // Facing edges (twice metres), None for an uncertified transect.
    pub facing: [Option<[i32; 2]>; 7],
}
#[derive(Clone, Debug, Serialize)]
pub struct Start {
    pub pairs: Vec<Pair>,
    pub portions: Vec<Portion>,
}
#[derive(Clone, Debug, Serialize)]
pub struct Portion {
    pub id: u32,
    pub x: [i32; 2], // inclusive centres
    pub core: Option<u32>,
}
#[derive(Clone, Copy, Debug, Eq, PartialEq, Ord, PartialOrd, Serialize)]
pub struct Patch {
    pub origin: u32,
    pub u: i32,
    pub v: i32,
}
#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct Probe {
    pub reference: Patch,
    pub chart_x: i32,
    pub eligible: bool,
}
#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct Selection {
    pub cores: [u32; 2],
    pub q: [i32; 2],
    pub marker: Patch,
    pub probes: Vec<Probe>,
}

pub fn chart(seed: u8) -> Start {
    Start {
        pairs: vec![
            Pair {
                cores: [2, 3],
                unique_short_arc: true,
                facing: [
                    None,
                    Some([-5, 5]),
                    Some([-5, 5]),
                    Some([-5, 5]),
                    Some([-5, 5]),
                    Some([-5, 5]),
                    None,
                ],
            },
            Pair {
                cores: [1, 2],
                unique_short_arc: false,
                facing: [None; 7],
            },
        ],
        portions: vec![
            Portion {
                id: 2,
                x: [-3, -3],
                core: Some(2),
            },
            Portion {
                id: 100 + u32::from(seed),
                x: [-2, 2],
                core: None,
            },
            Portion {
                id: 3,
                x: [3, 3],
                core: Some(3),
            },
        ],
    }
}

pub fn select(start: &Start, excluded: &mut Vec<String>) -> Option<Selection> {
    let mut pairs: Vec<_> = start.pairs.iter().collect();
    pairs.sort_by_key(|p| p.cores);
    for pair in pairs {
        if pair.cores[0] == pair.cores[1] {
            excluded.push(format!("{:?}: same stable core", pair.cores));
            continue;
        }
        if !pair.unique_short_arc {
            excluded.push(format!("{:?}: ambiguous arc", pair.cores));
            continue;
        }
        match band(start, pair) {
            Ok(selection) => return Some(selection),
            Err(reason) => excluded.push(format!("{:?}: {reason}", pair.cores)),
        }
    }
    None
}

fn band(start: &Start, pair: &Pair) -> Result<Selection, &'static str> {
    let [a, b] = pair.facing[3].ok_or("no central corridor")?;
    if !(-5..=5).contains(&a) || !(-5..=5).contains(&b) || a >= b || (a + b) % 4 != 0 {
        return Err("unsupported midpoint");
    }
    let q = (a + b) / 4;
    let mut probes = Vec::new();
    let mut marker = None;
    let mut rows = pair.facing;
    for side in [vec![2, 1, 0], vec![4, 5, 6]] {
        let mut previous = rows[3];
        for i in side {
            rows[i] = rows[i].filter(|[l, r]| previous.is_some_and(|[x, y]| *l < y && *r > x));
            previous = rows[i];
        }
    }
    if rows[0].is_some() || rows[6].is_some() {
        return Err("missing lateral comparison");
    }
    for (i, row) in rows.iter().enumerate() {
        let v = i as i32 - 3;
        let mut edges = [false; 2];
        for x in -3..=3 {
            let mut owners = start.portions.iter().filter(|p| p.x[0] <= x && x <= p.x[1]);
            let p = owners.next().ok_or("missing inverse")?;
            if owners.next().is_some() {
                return Err("ambiguous inverse");
            }
            let reference = Patch {
                origin: p.id,
                u: x - p.x[0],
                v,
            };
            let eligible = row.is_some_and(|[l, r]| l < 2 * x && 2 * x < r) && p.core.is_none();
            if let Some([l, r]) = row {
                // This chart certifies one contiguous interval per row.
                // A third core removes that certificate, even if q survives.
                if *l < 2 * x && 2 * x < *r && p.core.is_some() {
                    return Err("intervening core breaks corridor");
                }
                edges[0] |= 2 * x + 1 == *l && p.core == Some(pair.cores[0]);
                edges[1] |= 2 * x - 1 == *r && p.core == Some(pair.cores[1]);
            }
            if v == 0 && x == q && eligible {
                marker = Some(reference);
            }
            probes.push(Probe {
                reference,
                chart_x: x,
                eligible,
            });
        }
        if row.is_some() && edges != [true, true] {
            return Err("uncertified facing edges");
        }
    }
    Ok(Selection {
        cores: pair.cores,
        q: [q, 0],
        marker: marker.ok_or("unsupported central marker")?,
        probes,
    })
}
