import assert from 'node:assert/strict';
import { LONGEST, guestFromHash, guestHref, tidy } from './guest.ts';

for (const name of ['Budi', 'Bu Sari & keluarga', "Ma'ruf", 'Ñusta Pérez']) assert.equal(guestFromHash(guestHref(name)), name);
assert.equal(guestFromHash('#work'), null);
assert.equal(guestFromHash('#tamu='), null);
assert.equal(guestFromHash('#tamu=%E0%A4%A'), null);
assert.equal(guestFromHash(guestHref('<b>https://x.id/1</b>')), 'bhttpsx.idb');
assert.equal(guestFromHash(guestHref('a'.repeat(300))).length, 28);
const fancy = '𝓡'.repeat(LONGEST + 5);
assert.equal(tidy(fancy), '𝓡'.repeat(LONGEST));
assert.equal(guestFromHash(guestHref(tidy('A' + fancy))), 'A' + '𝓡'.repeat(LONGEST - 1));
