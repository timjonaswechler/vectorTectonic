//! Common steps on the frozen IMP-14 experiment. No regional clocks.
//! The numerical mesh is disposable. Each body has one homogeneous physical
//! field, including both flanks, so splitting it copies intensive values and
//! partitions extensive ones exactly by reference volume.
use super::*;

pub(super) const KIND: &str = "adaptive-strip-si-v1";

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
pub struct Policy {
    pub half_time: bool,
    pub half_space: bool,
    pub rotate: bool,
    pub retries: u64,
    pub cells: u64,
}

impl Default for Policy {
    fn default() -> Self {
        let caps = control::control().2.caps;
        Self {
            half_time: false,
            half_space: false,
            rotate: false,
            retries: caps.retries,
            cells: caps.cells,
        }
    }
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize)]
pub struct Ledger {
    /// Rejected proposal and exact replacement endpoint.
    pub rejected: Vec<(u64, u64, u64)>,
    /// First threatened yield, by participant. Never coarsen on unloading.
    pub refined: [Option<u64>; 3],
    pub cell_visits: u64,
    pub peak_cells: u64,
}

impl Policy {
    pub(super) fn dates(
        self,
        log: &mut Ledger,
        from: u64,
        end: u64,
        target: u64,
        mut step: u64,
        before: [Phase; 3],
    ) -> Result<Vec<u64>, Stop> {
        if self.half_time {
            step /= 2;
        }
        // Use the smaller common step while any tangent is plastic.
        if before.contains(&Phase::Hardening) {
            step = step.div_ceil(2);
        }
        let mut dates = Vec::new();
        let mut t = from;
        while t < end {
            let proposed = (t + step).min(target);
            let mut next = proposed;
            if proposed > end {
                // Reject before solving across an interior event. Its exact
                // point bracket is stronger than repeated blind bisection.
                if self.retries == 0 {
                    return Err(Stop::Limit);
                }
                log.rejected.push((t, proposed, end));
                next = end;
            }
            // Leave room for an integer midpoint in both embedded solves.
            if end - next == 1 {
                next -= 1;
            }
            if next - t < 2 {
                return Err(Stop::Limit);
            }
            dates.push(next);
            t = next;
        }
        Ok(dates)
    }

    /// Rectangles on each portion in (axial fraction, cross-section
    /// fraction). A quarter turn exchanges the long and short axes.
    pub fn shape(self, refined: bool) -> (u32, u32) {
        let n = 2 << (u32::from(self.half_space) + u32::from(refined));
        if self.rotate { (n, 2 * n) } else { (2 * n, n) }
    }

    pub(super) fn check(self, log: &mut Ledger, frame: &Frame, reverse: bool) -> Result<(), Stop> {
        let mut cells = 0;
        for j in 0..3 {
            let i = if reverse { 2 - j } else { j };
            let r = &frame.records[i];
            // Within one maximum loading step of yield (4 Pa / 1000 yr).
            // Exact milli-Pa on the initial ramp. Subtracting rounded
            // stresses would miss the equality at year 490. Once refined,
            // unloading never drops the retained support.
            if frame.year <= 1000
                && 1000. * r.initial_resistance_pa
                    <= f64::from(r.stage.per_mille.unsigned_abs()) * 4. + 40.
            {
                log.refined[i].get_or_insert(frame.year);
            }
            let (nx, ny) = self.shape(log.refined[i].is_some());
            let count = 3 * nx * ny;
            cells += u64::from(count);
            if cells > self.cells {
                return Err(Stop::Limit);
            }
            audit_region(r, nx, ny, reverse, |x| r.follow_m(x))?;
        }
        log.peak_cells = log.peak_cells.max(cells);
        log.cell_visits += cells;
        Ok(())
    }
}

// Store constant support, law and temperature once at S0 and every varying
// field at every accepted date. Full replay must reproduce this byte-for-byte.
pub(super) fn compact(frame: &Frame) -> (u64, [(i16, [f64; 15]); 3]) {
    (
        frame.year,
        frame.records.each_ref().map(|r| {
            (
                r.stage.per_mille,
                [
                    r.force_n,
                    r.stress_pa,
                    r.resistance_pa,
                    r.elastic,
                    r.recovered_increment,
                    r.signed_plastic,
                    r.accumulated_plastic,
                    r.transverse,
                    r.thickness_m,
                    r.solid_m,
                    r.water_m,
                    r.plastic_work_j,
                    r.elastic_energy_j,
                    r.external_work_j,
                    r.work_residual_j,
                ],
            )
        }),
    )
}

// The same gate accepts the affine solution and rejects localized fields
// with identical endpoint displacement, including on a rotated mesh.
fn audit_region(
    r: &Record,
    nx: u32,
    ny: u32,
    reverse: bool,
    position: impl Fn(f64) -> f64,
) -> Result<(), Stop> {
    let count = 3 * nx * ny;
    let mut work = 0.;
    let mut length = 0.;
    let mut reaction = 0.;
    let mut peak: f64 = 0.;
    for k in 0..count {
        let cell = if reverse { count - 1 - k } else { k };
        let row = cell / ny;
        let part = (row / nx) as usize;
        let start = [0., 40000., 60000.][part];
        let dx = [40000., 20000., 40000.][part] / f64::from(nx);
        let x = start + dx * f64::from(row % nx);
        // Reconstruct from nodal displacements. Integrate the
        // work density independently of the stored volume total.
        let width = position(x + dx) - position(x);
        let strain = width / dx - 1.;
        peak = peak.max(strain.abs());
        if (strain - r.elastic - r.signed_plastic).abs() >= 0.00005 {
            return Err(Stop::Invariant);
        }
        let da = 3. / f64::from(ny);
        let a = r.accumulated_plastic;
        work +=
            dx * da * (0.5 * r.stress_pa * r.elastic + a * (r.initial_resistance_pa + 500. * a));
        if row == 3 * nx - 1 {
            reaction -= r.stress_pa * da;
        }
        if cell % ny == 0 {
            length += width;
        }
    }
    if (work - r.external_work_j).abs() >= 1e-7
        || (reaction + r.force_n).abs() >= 1e-10
        || (length - r.follow_m(100000.)).abs() >= 0.5
        || (peak - (r.elastic + r.signed_plastic).abs()).abs() >= 0.00005
    {
        return Err(Stop::Invariant);
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn one_cell_band_with_the_right_total_fails() {
        let branch = Branch {
            case: Case::Both,
            detached: false,
        };
        let body = Body::new(branch, 0, &control::control().2).unwrap();
        let r = body
            .solve_to(&control::control().2, &[0, 1000])
            .unwrap()
            .pop()
            .unwrap();
        for rotate in [false, true] {
            for half_space in [false, true] {
                let (nx, ny) = Policy {
                    rotate,
                    half_space,
                    ..Policy::default()
                }
                .shape(true);
                let width = 20000. / f64::from(nx);
                let band = |x: f64| x + 400. * ((x - 50000.) / width).clamp(0., 1.);
                assert_eq!(band(100000.), r.follow_m(100000.));
                assert_eq!(audit_region(&r, nx, ny, rotate, band), Err(Stop::Invariant));
            }
        }
    }
}
