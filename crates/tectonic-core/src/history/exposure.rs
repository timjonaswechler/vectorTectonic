use super::*;

/// A reduced fraction of the prescribed t0–t1 interval only.
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct Phase(u32, u32);

impl Phase {
    pub fn new(n: u32, d: u32) -> Option<Self> {
        if d == 0 || n > d {
            return None;
        }
        let (mut a, mut b) = (n, d);
        while b != 0 {
            (a, b) = (b, a % b);
        }
        Some(Self(n / a, d / a))
    }
    pub fn ratio(self) -> (u32, u32) {
        (self.0, self.1)
    }
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Path {
    Site { east_m: i32, north_m: i32 },
    Material(Marker),
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Exposure {
    Miss,
    Touch(Phase),
    /// Positive strictly between the limits. Zero may itself be positive.
    Positive {
        start: Phase,
        end: Phase,
        includes_start: bool,
    },
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Event {
    X,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Bank {
    pub face: FaceId,
    pub heat: f64,
    pub damage: Option<f64>,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Sample {
    pub east_m: f64,
    pub location: Location,
    pub banks: Vec<Bank>,
    /// One shared prescribed source F, even when both banks participate.
    pub event: Option<Event>,
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub(super) struct MovingSource {
    center_m: [i32; 2],
    half_width_m: i32,
    half_height_m: i32,
    event: Event,
}

impl MovingSource {
    pub(super) fn reference() -> Self {
        Self {
            center_m: [39000, 42000],
            half_width_m: 250,
            half_height_m: 1000,
            event: Event::X,
        }
    }
}

// Both path endpoints share a denominator. The largest coordinate is i32
// metres, marker widths are <= 42,000 and phase components are u32.
struct Track {
    x: [i128; 2],
    y: i32,
    scale: i128,
}

impl Track {
    fn relative(&self, source: &MovingSource) -> [i128; 2] {
        std::array::from_fn(|i| self.x[i] - i128::from(source.center_m[i]) * self.scale)
    }
}

impl StripHistory {
    fn track(&self, path: Path) -> Option<Track> {
        match path {
            Path::Site { east_m, north_m } => {
                // One chart around the strip. Reject wrapped aliases.
                if east_m.unsigned_abs() > 20_015_086 || north_m.unsigned_abs() > 10_007_543 {
                    return None;
                }
                Some(Track {
                    x: [east_m.into(); 2],
                    y: north_m,
                    scale: 1,
                })
            }
            Path::Material(m) => {
                let i = m.face.0 as usize;
                let scale = i128::from(m.width);
                let x = std::array::from_fn(|t| {
                    let k = self.observations[t].knots;
                    i128::from(k[i]) * scale + i128::from(k[i + 1] - k[i]) * i128::from(m.offset)
                });
                Some(Track { x, y: 0, scale })
            }
        }
    }

    /// Intersect the actual relative trajectory with the two meridians.
    /// All available strip paths are slower than F, so relative x decreases.
    pub fn exposure(&self, path: Path) -> Option<Exposure> {
        let source = self.source.as_ref()?;
        let track = self.track(path)?;
        let [a, b] = track.relative(source);
        let w = i128::from(source.half_width_m) * track.scale;
        if track.y.abs() > source.half_height_m || a < -w || b >= w {
            return Some(Exposure::Miss);
        }
        let speed = a - b;
        let phase =
            |n: i128| Phase::new(n.clamp(0, speed).try_into().ok()?, speed.try_into().ok()?);
        let start = phase(a - w)?;
        let end = phase(a + w)?;
        if start == end {
            return Some(Exposure::Touch(start));
        }
        Some(Exposure::Positive {
            start,
            end,
            includes_start: a.abs() < w,
        })
    }

    /// Evaluate each layer on its own piecewise linear support. Refined
    /// representations insert midpoints without changing physical records.
    pub fn sample(&self, path: Path, phase: Phase, detail: Detail) -> Option<Sample> {
        let source = self.source.as_ref()?;
        let track = self.track(path)?;
        let (n, d) = (i128::from(phase.0), i128::from(phase.1));
        let at = |[a, b]: [i128; 2]| a * (d - n) + b * n;
        let x = at(track.x);
        let east_m = x as f64 / (d * track.scale) as f64;
        let k: [i128; 4] = std::array::from_fn(|i| {
            at([0, 1].map(|t: usize| i128::from(self.observations[t].knots[i])))
        });
        let surface = strip(k.map(|v| v as f64 / d as f64), 0);
        // Keep the scaled integer comparison through the endpoint parallels.
        let hit = k.map(|v| v * track.scale).binary_search(&x);
        let location = match track.y.abs().cmp(&10_000) {
            std::cmp::Ordering::Less => match hit {
                Ok(i) => Location::Edge(EdgeId([1, 3, 5, 6][i])),
                Err(i) => Location::Face([N, L, M, R, N][i]),
            },
            std::cmp::Ordering::Equal => endpoint_location(hit, track.y > 0),
            std::cmp::Ordering::Greater => surface
                .locate(direction(east_m, track.y.into())?, 0.)
                .ok()?,
        };
        let faces = match &location {
            Location::Face(f) => vec![*f],
            Location::Edge(e) => surface.incidence(*e)?.map(|v| v.face).to_vec(),
            Location::Vertex(v) => surface.fan(*v)?.iter().map(|s| s.face).collect(),
            Location::Uncertain { .. } => vec![],
        };
        let offset = at(track.relative(source));
        let w = i128::from(source.half_width_m) * track.scale * d;
        let active = n < d && track.y.abs() <= source.half_height_m && offset.abs() < w;
        let mut event = None;
        let banks = faces
            .into_iter()
            .map(|face| {
                let heat = if active && matches!(face, L | M) {
                    event = Some(source.event);
                    interpolate(&detail.heat_nodes(), offset as f64 / w as f64)
                } else {
                    0.
                };
                let damage = match face {
                    L => Some(0.),
                    M if track.y == 0 => {
                        let xi =
                            (x - k[1] * track.scale) as f64 / ((k[2] - k[1]) * track.scale) as f64;
                        Some(interpolate(&detail.damage_nodes(), xi))
                    }
                    _ => None,
                };
                Bank { face, heat, damage }
            })
            .collect();
        Some(Sample {
            east_m,
            location,
            banks,
            event,
        })
    }
}

#[derive(Clone, Copy, Debug, Default)]
pub struct Detail {
    pub refine_heat: bool,
    pub refine_damage: bool,
}

impl Detail {
    fn heat_nodes(self) -> Vec<(f64, f64)> {
        if self.refine_heat {
            vec![(-1., 0.), (-0.5, 0.5), (0., 1.), (0.5, 0.5), (1., 0.)]
        } else {
            vec![(-1., 0.), (0., 1.), (1., 0.)]
        }
    }
    fn damage_nodes(self) -> Vec<(f64, f64)> {
        if self.refine_damage {
            vec![(0., 0.), (0.5, 0.5), (1., 1.)]
        } else {
            vec![(0., 0.), (1., 1.)]
        }
    }
}

fn interpolate(nodes: &[(f64, f64)], x: f64) -> f64 {
    for pair in nodes.windows(2) {
        let [(a, p), (b, q)] = [pair[0], pair[1]];
        if (a..=b).contains(&x) {
            return p + (q - p) * ((x - a) / (b - a));
        }
    }
    0.
}
