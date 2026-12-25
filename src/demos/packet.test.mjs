import assert from 'node:assert/strict';
import { bytesOf, crcIbm, crcX25, languages } from './packet.ts';

const hex = (s) => s.replace(/\s/g, '').match(/../g).map((x) => parseInt(x, 16));

// checksums against the examples in the vendors' own documents
assert.equal(crcX25(hex('0D01 0123456789012345 0001')), 0x8cdd);
const sample = hex('000000000000003608010000016B40D8EA30010000000000000000000000000000000105021503010101425E0F01F10000601A014E0000000000000000010000C7CF');
assert.equal(crcIbm(sample.slice(8, -4)), 0xc7cf);
assert.equal(languages.codec8.read(sample).time, 1560161086);

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, `${a} is not ${b}`);
const full = languages.jt808.read(hex('7e0200004b012345678901004d00000000000c0006005e3aa0065e0d91000c016d005226122518000030011b31010de11c00000000000000000000000000000000000000000000000000000000e4020064f002034af501019b7e'));
near(full.lat, -6.175392); near(full.lng, 106.827153);
assert.deepEqual([full.speed, full.course, full.satellites, full.time], [36.5, 82, 13, 1798192800]);

for (const [name, language] of Object.entries(languages)) {
  for (const r of [{ time: 1798160600, lat: -6.2088, lng: 106.8456, speed: 42, course: 143, satellites: 11 }, { time: 1798160600, lat: 1.126, lng: -12.6, speed: 125, course: 359, satellites: 0 }, { time: 1798160600, lat: -6.126, lng: 106.7, speed: 12, course: 126, satellites: 14 }]) {
    const back = language.read(bytesOf(language.write(r)));
    near(back.lat, r.lat); near(back.lng, r.lng);
    assert.deepEqual([back.time, back.speed, back.course, back.satellites], [r.time, r.speed, r.course, r.satellites], name);
  }
}
console.log('packets ok');
