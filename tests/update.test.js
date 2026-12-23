import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldAsk } from '../www/js/update.js';

const DAY = 24 * 60 * 60 * 1000;
const ready = { updateAvailability: 2, availableVersionCode: '5' };

test('asks only when Google Play has a newer version', () => {
  assert.equal(shouldAsk(ready, null, 0), true);
  assert.equal(shouldAsk({ updateAvailability: 1 }, null, 0), false);
  assert.equal(shouldAsk(undefined, null, 0), false);
});
test('"Later" is respected for three days, or until another version', () => {
  const later = { version: '5', time: 0 };
  assert.equal(shouldAsk(ready, later, 2 * DAY), false);
  assert.equal(shouldAsk(ready, later, 4 * DAY), true);
  assert.equal(shouldAsk({ ...ready, availableVersionCode: '6' }, later, DAY), true);
});
