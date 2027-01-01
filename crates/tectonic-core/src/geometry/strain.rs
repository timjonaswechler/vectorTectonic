//! Local finite kinematics. These observations imply no constitutive history.
use super::{Direction, TOLERANCE};

/// Two corresponding offsets in oriented orthonormal tangent axes.
pub type Offsets = [[f64; 2]; 2];

// Reserve a tenth of the M shear allowance per stencil for numerical
// conditioning. This screens binary64 roundoff in manufactured coordinates,
// not geological position uncertainty. Allow 32 unit-scale epsilons for
// direction normalization, frame construction, projection and log scaling.
const STENCIL_BUDGET: f64 = 5e-7;
const ROUNDING: f64 = 32. * f64::EPSILON;

/// Logarithms at one anchor. Project the supplied across direction into
/// its tangent plane. The along axis completes a right-handed frame.
/// Supply the transported across direction at the second anchor to remove
/// a known common rotation. Stretch and shear are independent of that spin.
pub fn log_offsets(
    anchor: Direction,
    across: Direction,
    points: [Direction; 2],
) -> Option<Offsets> {
    let n = anchor.0;
    let y = n.cross(across.0);
    let frame_sine = y.norm();
    if frame_sine <= TOLERANCE || ROUNDING / frame_sine >= STENCIL_BUDGET {
        return None;
    }
    let y = y.unit()?;
    let x = y.cross(n);
    let offset = |p: Direction| {
        // Subtract the anchor before projection so the nonzero roundoff
        // in x·n or y·n does not become a common translation of both logs.
        // Near the antipode subtract -n instead.
        let cosine = n.dot(p.0);
        let delta = if cosine >= 0. { p.0 - n } else { p.0 + n };
        let v = [x.dot(delta), y.dot(delta)];
        let s = v[0].hypot(v[1]);
        if s <= TOLERANCE {
            return None;
        }
        let scale = s.atan2(cosine) / s;
        // The spherical log amplifies transverse error by theta/sin(theta).
        Some((v.map(|u| u * scale), ROUNDING * scale))
    };
    let (a, ea) = offset(points[0])?;
    let (b, eb) = offset(points[1])?;
    let m = [a, b];
    // ||delta M||_F ||M^-1||_F screens both near-parallel directions
    // and tiny orthogonal stencils. Frame spin affects both columns in
    // common, so its angular uncertainty is checked separately above.
    let norm = a[0].hypot(a[1]).hypot(b[0].hypot(b[1]));
    let error = ea.hypot(eb) * norm / determinant(m).abs();
    (error < STENCIL_BUDGET).then_some(m)
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Deformation {
    /// Columns of the local map in the current frame.
    pub columns: Offsets,
    pub extension: [f64; 2],
    pub angle_loss_rad: f64,
    pub area_ratio: f64,
    pub rotation_rad: f64,
}

fn determinant([[a, b], [c, d]]: Offsets) -> f64 {
    a * d - b * c
}

/// Solve F [u v] = [U V]. Reject folds and stencils too close to rank one
/// (determinant relative to squared Frobenius norm). Use both sides of a
/// discontinuity separately, never a stencil spanning the jump.
pub fn deformation(reference: Offsets, current: Offsets) -> Option<Deformation> {
    // Work in units of each stencil's largest component. Even a well
    // conditioned flat stencil can overflow or underflow a raw determinant.
    let normalize = |m: Offsets| {
        let scale = m.into_iter().flatten().map(f64::abs).fold(0., f64::max);
        let m = m.map(|v| v.map(|x| x / scale));
        let norm2: f64 = m.into_iter().flatten().map(|x| x * x).sum();
        (determinant(m).abs() > f64::EPSILON.sqrt() * norm2).then_some((m, scale))
    };
    let (reference, old_scale) = normalize(reference)?;
    let (current, new_scale) = normalize(current)?;
    let ratio = new_scale / old_scale;
    let [[a, b], [c, d]] = reference;
    let [u, v] = current;
    let det = determinant(reference);
    let columns = [
        std::array::from_fn(|i| (d * u[i] - b * v[i]) / det * ratio),
        std::array::from_fn(|i| (a * v[i] - c * u[i]) / det * ratio),
    ];
    let [[xx, yx], [xy, yy]] = columns;
    let area_ratio = determinant(columns);
    let dot = xx * xy + yx * yy;
    if !area_ratio.is_finite() || area_ratio <= 0. || !dot.is_finite() {
        return None;
    }
    Some(Deformation {
        columns,
        extension: columns.map(|[x, y]| x.hypot(y) - 1.),
        angle_loss_rad: dot.atan2(area_ratio),
        area_ratio,
        rotation_rad: (yx - xy).atan2(xx + yy),
    })
}
