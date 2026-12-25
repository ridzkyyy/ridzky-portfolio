import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
// node wants the json import marked, the bundler does not
registerHooks({ load: (url, ctx, next) => next(url, url.endsWith('.json') ? { ...ctx, importAttributes: { type: 'json' } } : ctx) });
const { EYE_CLOSED_BELOW, MOUTH_OPEN_ABOVE, eyeOpen, look, mouthOpen, pose, triangles } = await import('./face.ts');

const p = new Float32Array(468 * 3), at = (shut, wide) => { pose(p, shut, wide); return [eyeOpen(p), mouthOpen(p)]; };
const [eye, mouth] = at(0, 0), [shut] = at(1, 0), [, wide] = at(0, 1);
console.log({ eye, mouth, shut, wide });
assert.ok(eye > 0.27 && eye < 0.36 && mouth < 0.2, 'awake');
assert.ok(shut < 0.08, 'eyes shut'); assert.ok(wide > 0.7 && wide < 1.3, 'mouth open');
for (const [a, b] of [[0, 0.3], [0.3, 0.6], [0.6, 1]]) { assert.ok(at(a, 0)[0] > at(b, 0)[0]); assert.ok(at(0, a)[1] < at(0, b)[1]); }
assert.equal(look(eye, mouth, 0), 'calm'); assert.equal(look(EYE_CLOSED_BELOW - 0.01, 0, 0.3), 'blink'); assert.equal(look(EYE_CLOSED_BELOW - 0.01, 0, 2), 'asleep'); assert.equal(look(eye, MOUTH_OPEN_ABOVE + 0.01, 0), 'yawn');
assert.equal(triangles.length, 898 * 3);
console.log('face ok');
