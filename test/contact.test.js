import { test } from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { angle, area, rotate, unit } from "../src/sphere.js";
import { R, advance, positionAt } from "../src/contact.js";
import { disk, headland, site } from "../src/contactExamples.js";

// Vorgaben für E1 im Projektziel. Zeit in Mio. Jahren, Ort als Bogenlänge in km.
const timeError = 0.001,
  locationError = 0.05;
function near(actual, expected, eps = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= eps, actual + " statt " + expected);
}
function contact(step, time, point) {
  assert.equal(step.contacts.length, 1);
  const event = step.contacts[0];
  near(step.time, time, timeError);
  near(event.time, step.time);
  near(R * angle(event.point, point), 0, locationError);
  return event;
}
function small(speed = 20, offset = 0) {
  return [disk("A", -10, 5, speed), disk("B", 10, 5, -speed, offset)];
}
const large = () => [disk("A", 0, 100, 20), disk("B", 275, 100, -10)];
function gap([a, b]) {
  return R * angle(a.center, b.center) - a.radius - b.radius;
}

test("E1: separated endpoints hide a collision within one million years", () => {
  const input = small();
  near(gap(input), 10);
  near(gap(input.map((p) => positionAt(p, 1))), 10);
  const hit = advance(input, 1);
  assert.equal(contact(hit, 0.25, site(0)).kind, "touch");
  near(hit.remaining, 0.75);
  near(gap(hit.pieces), 0);
  near(gap(input), 10);
  contact(advance(small(10), 1), 0.5, site(0));
});

test("The third step keeps half a million years for the next physical rule", () => {
  let pieces = large();
  for (const distance of [45, 15]) {
    const next = advance(pieces, 1);
    assert.deepEqual(next.contacts, []);
    near(next.remaining, 0);
    pieces = next.pieces;
    near(gap(pieces), distance);
  }
  const hit = advance(pieces, 1);
  contact(hit, 0.5, site(150));
  near(hit.remaining, 0.5);
  near(gap(hit.pieces), 0);
  contact(advance(hit.pieces, 0.5), 0, site(150));
});

test("Touch at the step end, divergence, stationary bodies and invalid overlap", () => {
  contact(advance(small(), 0.25), 0.25, site(0));
  for (const [speed, time] of [
    [20, 0.24],
    [-20, 1],
    [0, 2],
    [20, 0],
  ]) {
    const step = advance(small(speed), time);
    near(step.time, time);
    assert.deepEqual(step.contacts, []);
  }
  assert.throws(() => advance([disk("A", 0, 5, 0), disk("B", 8, 5, 5)], 1), /überdecken/);
  assert.throws(() => advance(small(), -1), /Schrittdauer/);
});

test("Grazing is detectable without a sign change. One metre more is a miss", () => {
  for (const duration of [1, 1.3, 3]) {
    const hit = advance(small(20, 10), duration);
    assert.equal(contact(hit, 0.5, site(0, 5)).kind, "tangent");
    near(gap(hit.pieces), 0);
    assert.deepEqual(advance(small(20, 10.001), duration).contacts, []);
    const crossing = advance(small(20, 9.999), duration);
    assert.equal(crossing.contacts[0].kind, "touch");
    assert.ok(crossing.time < 0.5);
  }
});

test("Two simultaneous contacts are independent of input order, a later pair waits", () => {
  const pieces = [
    disk("A", -20, 5, 20),
    disk("B", 0, 5, 0),
    disk("C", 20, 5, -20),
    disk("D", 45, 5, -40),
  ];
  for (const order of [pieces, [...pieces].reverse()]) {
    const step = advance(order, 2);
    near(step.time, 0.5);
    assert.deepEqual(step.contacts.map((hit) => hit.pair).sort(), [
      ["A", "B"],
      ["B", "C"],
    ]);
    for (const hit of step.contacts) near(angle(hit.point, site(hit.pair[0] === "A" ? -5 : 5)), 0);
  }
});

function rotated(pieces, q) {
  const turn = (v) => v.clone().applyQuaternion(q);
  return pieces.map((piece) => ({
    ...piece,
    omega: turn(piece.omega),
    ...(piece.center ? { center: turn(piece.center) } : { points: piece.points.map(turn) }),
  }));
}

test("Equivariance at the date line, north pole and a tilted rotation axis", () => {
  for (const [pieces, t, x] of [
    [large(), 2.5, 150],
    [headland(), 1.5, 10],
    [small(20, 10), 0.5, 0],
  ]) {
    const point = site(x, x === 0 ? 5 : 0);
    for (const target of [site(Math.PI * R), unit(0, 0, 1), unit(2, -3, 4)]) {
      const q = rotate(unit(0, 0, 1), -x / R);
      q.premultiply(rotate(unit(0, 1, 0), x === 0 ? 5 / R : 0));
      q.premultiply(rotate(unit(0, -1, 0), Math.asin(target.z)));
      q.premultiply(rotate(unit(0, 0, 1), Math.atan2(target.y, target.x)));
      const expected = point.clone().applyQuaternion(q);
      near(angle(expected, target), 0);
      contact(advance(rotated(pieces, q), 4), t, target);
    }
  }
});

test("Headland meets the middle of an arc before its flanks; step and mesh vary separately", () => {
  const hit = advance(headland(), 3);
  assert.deepEqual(contact(hit, 1.5, site(10)).features, [2, [3, 0]]);
  const [a, b] = hit.pieces;
  for (const v of [a.points[1], a.points[3]]) {
    near(R * (Math.atan2(b.points[0].y, b.points[0].x) - Math.atan2(v.y, v.x)), 45);
  }
  near(area(a.points), area(headland()[0].points), 1e-12);
  for (const [divisions, dt] of [
    [1, 0.4],
    [1, 0.11],
    [2, 3],
    [5, 3],
    [8, 3],
  ]) {
    let pieces = headland(divisions),
      elapsed = 0;
    while (elapsed < 2) {
      const step = advance(pieces, dt);
      if (step.contacts.length) {
        contact(step, 1.5 - elapsed, site(10));
        break;
      }
      elapsed += dt;
      pieces = step.pieces;
    }
    assert.ok(elapsed < 2);
  }
});

test("A vertex crossing the extension of a finite edge does not touch it", () => {
  const [a, b] = headland();
  const far = { ...b, points: [site(25, 150), site(150, 160), site(140, 200), site(25, 190)] };
  assert.deepEqual(advance([a, far], 4).contacts, []);
});

test("Mixed disk and polygon meet at the edge, with no sampling of the circular rim", () => {
  const b = headland()[1];
  const a = disk("A", -25, 5, 20);
  contact(advance([b, a], 3), 1.5, site(10));
});

test("Different Euler axes meet at a known place on crossing trajectories", () => {
  // At t=1 both centres are 5 km from the origin along the equator.
  // Tilting about the initial contact axis changes the approach direction.
  const a = disk("A", -25, 5, 20);
  const b = disk("B", 5, 5, 0);
  b.omega = new Vector3(0, 5 / R, -10 / R);
  b.center = positionAt(b, -1).center;
  contact(advance([a, b], 1.7), 1, site(0));
});

test("Both tips of one face reach a single finite arc simultaneously", () => {
  const [a, b] = headland();
  const fork = {
    ...a,
    points: [site(-140, -65), site(-20, -30), site(-50, 0), site(-20, 30), site(-140, 65)],
  };
  const hit = advance([fork, b], 2);
  assert.equal(hit.contacts.length, 2);
  near(hit.time, 1.5);
  for (const y of [-30, 30])
    assert.ok(hit.contacts.some((e) => R * angle(e.point, site(10, y)) < locationError));
  assert.throws(() => advance([fork, { ...fork, id: "copy" }], 1), /überdecken/);
});

test("The contact state carries each marker to the impact time without changing its origin", () => {
  const [a, b] = headland();
  a.marks = [{ id: "p1", point: site(-60), origin: "k1", plate: "A" }];
  const hit = advance([a, b], 2);
  const mark = hit.pieces[0].marks[0];
  near(angle(mark.point, site(-30)), 0);
  near(angle(a.marks[0].point, site(-60)), 0);
  assert.deepEqual([mark.id, mark.origin, mark.plate], ["p1", "k1", "A"]);
  near(hit.remaining, 0.5);
});
