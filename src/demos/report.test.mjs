import assert from 'node:assert/strict';
import { lastDigit, read } from './report.ts';

const full = ['Pemasangan GPS', 'Pak Tono', 'B 1234 XYZ', '4901•••••••7518', '0812••••7890', '278 KM', 'online', 'Sari'];
const say = (change) => read(full.map((line, i) => change[i] ?? line).filter((line) => line !== '-').join('\n'));

assert.equal(lastDigit('49015420323751'), '8'); assert.equal(lastDigit('35209900176148'), '1');
const ok = say({});
assert.deepEqual(ok.missing, []); assert.equal(ok.doubt, undefined); assert.equal(ok.imeiAsTyped, undefined);
assert.deepEqual(ok.found, { plate: 'B 1234 XYZ', imei: '4901•••••••7518', sim: '0812••••7890', odometer: '278', status: 'online', technician: 'Pak Tono', recorder: 'Sari' });
assert.deepEqual(ok.lines, ['title', 'technician', 'plate', 'imei', 'sim', 'odometer', 'status', 'recorder']);

assert.deepEqual(read(['Pak Tono', ...full.slice(2, 7).reverse(), 'Sari', full[0]].join('\n')).found, ok.found);

assert.deepEqual(say({ 3: '490154203237518', 4: '081234567890' }), ok);

const last = say({ 3: '4901•••••••7510' }); assert.equal(last.found.imei, '4901•••••••7518'); assert.equal(last.imeiAsTyped, '4901•••••••7510'); assert.equal(last.doubt, undefined);
assert.equal(say({ 3: '490154203937518' }).doubt, 'imei');

assert.deepEqual(say({ 4: '-' }).missing, ['sim']);
assert.deepEqual(say({ 6: 'offline' }).missing, ['status']);
assert.deepEqual(say({ 7: '-' }).missing, ['recorder']);
assert.deepEqual(say({ 0: '-' }).missing, ['title']);
assert.equal(say({ 4: '8962100012345678901' }).found.sim, `8962${'•'.repeat(11)}8901`);
assert.equal(say({ 5: '278.000.000 km' }).doubt, 'odometer');
for (const line of ['rusak', 'odometer rusak', 'Odometer: 278 km', 'ODO 278KM']) assert.deepEqual(say({ 5: line }).missing, []);
assert.equal(say({ 1: 'Simon' }).found.technician, 'Simon');
assert.equal(say({ 2: 'nopol: b1234xyz' }).found.plate, 'B 1234 XYZ');
assert.deepEqual(read('').missing.length, 7);
console.log('reports ok');
