import test from 'node:test';
import assert from 'node:assert/strict';
import { createScenario, optimize, nearestFirst, eligibility, distance } from './model.mjs';

test('scarce tool is preserved: three suggestions instead of two greedy suggestions', () => {
  const { requests, helpers } = createScenario();
  const plan = optimize(requests, helpers, 3);
  assert.equal(plan.count, 3);
  assert.equal(nearestFirst(requests, helpers, 3).count, 2);
  assert.equal(plan.assignments.find(a => a.requestId === 'r1').helperId, 'h2');
  assert.equal(plan.assignments.find(a => a.requestId === 'r2').helperId, 'h1');
  assert.equal(new Set(plan.assignments.map(a => a.helperId)).size, plan.count);
});

test('hard constraints exclude unavailable, recent notification, missing tool, out of range and declined pair', () => {
  const { requests, helpers } = createScenario();
  const [battery] = requests;
  assert.equal(eligibility(battery, helpers[3], 8), 'busy');
  assert.equal(eligibility(battery, helpers[5], 8), 'cooldown');
  assert.equal(eligibility(battery, helpers[2], 8), 'equipment');
  assert.equal(eligibility(battery, helpers[1], 1), 'distance');
  assert.equal(eligibility(battery, helpers[0], 8, ['r1:h1']), 'declined');
  const plan = optimize(requests, helpers, 3, ['r1:h1', 'r1:h2']);
  assert.ok(plan.unmatched.includes('r1'));
  assert.ok(!plan.assignments.some(a => a.requestId === 'r1'));
});

test('expanding radius exposes a valid alternative after a refusal', () => {
  const { requests, helpers } = createScenario();
  assert.equal(optimize(requests, helpers, 3, ['r2:h1']).count, 2);
  const expanded = optimize(requests, helpers, 5, ['r2:h1']);
  assert.equal(expanded.count, 3);
  assert.equal(expanded.assignments.find(a => a.requestId === 'r2').helperId, 'h5');
});

test('empty availability never produces a suggestion; single request picks nearest eligible', () => {
  const empty = createScenario('empty');
  assert.equal(optimize(empty.requests, empty.helpers, 8).count, 0);
  const single = createScenario('single');
  assert.equal(optimize(single.requests, single.helpers, 3).assignments[0].helperId, 'h1');
  assert.equal(optimize([], [], 3).count, 0);
});

test('minimum total distance among maximum-cardinality solutions, deterministic ties', () => {
  const requests = [{ id: 'a', service: 'battery', x: 0, y: 0 }, { id: 'b', service: 'battery', x: 10, y: 0 }];
  const helpers = [
    { id: 'x', available: true, skills: ['battery'], x: 1, y: 0 },
    { id: 'y', available: true, skills: ['battery'], x: 9, y: 0 },
  ];
  const plan = optimize(requests, helpers, 5);
  assert.equal(plan.totalKm, 0.2);
  assert.deepEqual(plan.assignments.map(a => a.helperId), ['x', 'y']);
  helpers[0].x = helpers[1].x = 5;
  assert.deepEqual(optimize(requests, helpers, 5), optimize([...requests].reverse(), [...helpers].reverse(), 5));
});

test('across availability, radius and refusal variations every suggested pair remains eligible and optimum never loses coverage', () => {
  for (let mask = 0; mask < 64; mask++) {
    const { requests, helpers } = createScenario();
    helpers.forEach((h, i) => { h.available = Boolean(mask & (1 << i)); });
    for (const radius of [1, 3, 5, 8]) {
      for (const declined of [[], ['r1:h1'], ['r2:h5']]) {
        const plan = optimize(requests, helpers, radius, declined);
        assert.ok(plan.count >= nearestFirst(requests, helpers, radius, declined).count);
        assert.equal(new Set(plan.assignments.map(a => a.helperId)).size, plan.count);
        assert.equal(new Set(plan.assignments.map(a => a.requestId)).size, plan.count);
        for (const pair of plan.assignments) {
          const r = requests.find(r => r.id === pair.requestId);
          const h = helpers.find(h => h.id === pair.helperId);
          assert.equal(eligibility(r, h, radius, declined), 'eligible');
          assert.equal(pair.km, distance(r, h));
        }
      }
    }
  }
});

test('bounded demo refuses unbounded input and invalid radius', () => {
  assert.throws(() => optimize(Array(7).fill({}), [], 3), RangeError);
  assert.throws(() => optimize([], [], NaN), RangeError);
});
