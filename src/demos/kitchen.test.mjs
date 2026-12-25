import assert from 'node:assert/strict';
import { ITEMS, order } from './kitchen.ts';

const need = (meals) => Object.fromEntries(ITEMS.map((i) => [i.id, order(i, meals).need]));
assert.deepEqual(need(1200), { beras: 120, ayam: 96, wortel: 24, kol: 36, kecap: 12, minyak: 6 });
assert.deepEqual(order({ per: 0.08, stock: 90 }, 1200), { need: 96, buy: 6 });
assert.deepEqual(order({ per: 0.08, stock: 90 }, 100), { need: 8, buy: 0 });
