export function orientations(Vector3, Quaternion) {
  const placements = {
    equator: new Quaternion(),
    seam: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI),
    pole: new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2),
  }

  // All bodies in a run share one Euler axis. The entire apparatus, including
  // the axis, can be placed anywhere. Coordinates x and y are arc lengths in km.
  function frame(orientation = placements.equator) {
    const basis = (x, y, z) => new Vector3(x, y, z).applyQuaternion(orientation)
    return { origin: basis(0, 0, 1), east: basis(1, 0, 0), pole: basis(0, 1, 0) }
  }

  return { placements, frame }
}
