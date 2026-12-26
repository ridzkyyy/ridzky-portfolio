import assert from 'node:assert/strict';
import { find, press } from './listbox.ts';

for (const key of ['ArrowDown', 'ArrowUp', 'Enter', ' ']) assert.deepEqual(press(key, null, 2, 5), { lit: 2 });
for (const key of ['Tab', 'Escape', 'Home', 'x']) assert.equal(press(key, null, 2, 5), null);

assert.deepEqual(press('ArrowDown', 2, 0, 5), { lit: 3 });
assert.deepEqual(press('ArrowUp', 2, 0, 5), { lit: 1 });
assert.deepEqual(press('ArrowDown', 4, 0, 5), { lit: 4 });
assert.deepEqual(press('ArrowUp', 0, 0, 5), { lit: 0 });
assert.deepEqual(press('Home', 3, 0, 5), { lit: 0 });
assert.deepEqual(press('End', 1, 0, 5), { lit: 4 });
for (const key of ['Enter', ' ', 'Tab']) assert.deepEqual(press(key, 3, 0, 5), { lit: null, pick: 3 });
assert.deepEqual(press('Escape', 3, 0, 5), { lit: null });
assert.equal(press('x', 3, 0, 5), null);

const list = ['a farm', 'a kitchen', 'a mine', 'see a map', 'a market', 'a fleet'];
assert.equal(find(list, 'k', 0), 1);
assert.equal(find(list, 'K', 0), 1);
assert.equal(find(list, 'map', 0), 3);
assert.equal(find(list, 'a map', 0), 3);
assert.equal(find(list, 'm', 0), 2);
assert.equal(find(list, 'mm', 2), 3);
assert.equal(find(list, 'mmm', 3), 4);
assert.equal(find(list, 'm', 4), 2);
assert.equal(find(list, 'fl', 0), 5);
assert.equal(find(list, 'fa', 0), 0);
assert.equal(find(list, 'z', 3), 3);
assert.equal(find(list, 'itchen', 3), 3);
