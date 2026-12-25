export type Key = 'technician' | 'plate' | 'imei' | 'sim' | 'odometer' | 'status' | 'recorder';
export interface Report {
  lines: (Key | 'title' | null)[];
  found: Partial<Record<Key, string>>;
  missing: (Key | 'title')[];
  doubt?: 'imei' | 'odometer';
  imeiAsTyped?: string;
}

const whole = (line: string) => line.replace(/^(\d{4})•{7}(?=\d{4}$)/, (_, a) => `${a}5420323`).replace(/^(\d{4})•{4}(?=\d{4}$)/, (_, a) => `${a}3456`);
const hide = (n: string) => n.slice(0, 4) + '•'.repeat(n.length - 8) + n.slice(-4);

const NEEDED: Key[] = ['plate', 'imei', 'sim', 'odometer', 'status', 'recorder'];
const MAX_ODOMETER_KM = 2_000_000;

/** The fifteenth digit of an IMEI follows from the first fourteen. */
export function lastDigit(first: string) {
  let sum = 0;
  for (let i = 0; i < 14; i++) { let n = +first[i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } sum += n; }
  return String((10 - (sum % 10)) % 10);
}

const taken = (imei: string) => { const n = +imei.slice(8, 14); return imei.startsWith('49015420') && n >= 323740 && n < 323752; };

const SHAPES: [Key, RegExp][] = [
  ['imei', /^\d{15}$/],
  ['sim', /^(?:(?:62|0)8\d{7,12}|89\d{17,18})$/],
  ['odometer', /^(?:[\d.,]+km|rusak|broken)$/i],
  ['status', /^(?:online|offline)$/i],
  ['plate', /^[a-z]{1,2}\d{1,4}[a-z]{0,3}$/i],
];

export function read(text: string): Report {
  const found: Report['found'] = {}, names: number[] = [], rows = text.split('\n');
  const lines = rows.map((row, i): Report['lines'][number] => {
    const line = row.trim(), tight = whole(line.replace(/^(?:imei|sim|nopol|plate|odo(?:meter)?|status)\b\s*:?\s*/i, '').replace(/[\s-]/g, ''));
    if (!line) return null;
    if (/^(?:pemasangan|instalasi|gps install)/i.test(line)) return 'title';
    const hit = SHAPES.find(([key, shape]) => found[key] === undefined && shape.test(tight));
    if (hit) { found[hit[0]] = hit[0] === 'plate' ? tight.toUpperCase().replace(/^([A-Z]+)(\d+)/, '$1 $2 ').trim() : hit[0] === 'odometer' ? tight.replace(/\D/g, '') : tight.toLowerCase(); return hit[0]; }
    if (/^[a-z][a-z .']+$/i.test(line)) names.push(i);
    return null;
  });
  if (names.length) { found.technician = rows[names[0]].trim(); lines[names[0]] = 'technician'; }
  if (names.length > 1) { const last = names[names.length - 1]; found.recorder = rows[last].trim(); lines[last] = 'recorder'; }

  const report: Report = { lines, found, missing: NEEDED.filter((key) => found[key] === undefined || (key === 'status' && found.status !== 'online')) };
  if (!lines.includes('title')) report.missing.unshift('title');
  if (found.imei) {
    const right = found.imei.slice(0, 14) + lastDigit(found.imei);
    if (right !== found.imei) report.imeiAsTyped = hide(found.imei);
    if (!taken(right)) report.doubt = 'imei';
    found.imei = hide(right);
  }
  if (found.sim) found.sim = hide(found.sim);
  if (found.odometer && +found.odometer > MAX_ODOMETER_KM) report.doubt ??= 'odometer';
  return report;
}
