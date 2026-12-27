import test from 'node:test';
import assert from 'node:assert';
import { bucketOf, points, limiter, factsOf, numbersGrounded } from '../server/logic.js';

test('buckets and points', () => {
  assert.equal(bucketOf(6), '6-10');
  assert.equal(points('6-10', '6-10'), 10);
  assert.equal(points('0-5', '6-10'), 3);
  assert.equal(points('0-5', '11+'), 0);
});
test('sixth chat message in 10s is rejected', () => {
  const allow = limiter();
  for (let i = 0; i < 5; i++) assert.ok(allow('a', i));
  assert.equal(allow('a', 6), false);
  assert.ok(allow('a', 20000));
});
test('wide runs are not credited to the batter', () => {
  const f = factsOf([{ innings: 1, batter: 'A', bowler: 'B', runs: 1, extra: 'wide', score: {} }]);
  assert.equal(f.batting.A, 0);
});
test('invented numbers are rejected', () => assert.equal(numbersGrounded('He has 99', { runs: 4 }), false));
