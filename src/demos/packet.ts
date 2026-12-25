export interface Reading { time: number; lat: number; lng: number; speed: number; course: number; satellites: number }
export interface Part { field: string; bytes: number[] }
interface Language { write(r: Reading): Part[]; read(bytes: number[]): Reading }

const big = (v: number, size: number) => Array.from({ length: size }, (_, i) => Math.floor(v / 256 ** (size - 1 - i)) & 255);
const num = (b: number[], at: number, size: number) => b.slice(at, at + size).reduce((v, x) => v * 256 + x, 0);
const signed = (v: number) => (v > 0x7fffffff ? v - 0x100000000 : v);
const flat = (parts: Part[]) => parts.flatMap((p) => p.bytes);
const bcd = (v: number) => (Math.floor(v / 10) << 4) | v % 10;
const unbcd = (b: number) => (b >> 4) * 10 + (b & 15);

/** CRC-16/X.25, used by GT06. */
export const crcX25 = (b: number[]) => { let c = 0xffff; for (const x of b) { c ^= x; for (let i = 0; i < 8; i++) c = c & 1 ? (c >> 1) ^ 0x8408 : c >> 1; } return c ^ 0xffff; };
/** CRC-16/IBM, used by Codec 8. */
export const crcIbm = (b: number[]) => { let c = 0; for (const x of b) { c ^= x; for (let i = 0; i < 8; i++) c = c & 1 ? (c >> 1) ^ 0xa001 : c >> 1; } return c; };

/** JT/T 808 sends China time, this many seconds ahead of UTC. */
const CHINA = 8 * 3600;
const clock = (time: number) => { const d = new Date(time * 1000); return [d.getUTCFullYear() - 2000, d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()]; };
const unclock = (p: number[]) => Date.UTC(2000 + p[0], p[1] - 1, p[2], p[3], p[4], p[5]) / 1000;

const gt06: Language = {
  write(r) {
    const flags = (r.course & 1023) | (r.lat >= 0 ? 1024 : 0) | (r.lng < 0 ? 2048 : 0) | 4096;
    const inside: Part[] = [
      { field: 'kind', bytes: [0x22] }, { field: 'time', bytes: clock(r.time) }, { field: 'satellites', bytes: [(12 << 4) | r.satellites] },
      { field: 'lat', bytes: big(Math.trunc(Math.abs(r.lat) * 1_800_000), 4) }, { field: 'lng', bytes: big(Math.trunc(Math.abs(r.lng) * 1_800_000), 4) },
      { field: 'speed', bytes: [r.speed] }, { field: 'course', bytes: big(flags, 2) },
      { field: 'cell', bytes: [...big(510, 2), 10, ...big(4660, 2), ...big(22221, 3)] }, { field: 'serial', bytes: big(7, 2) },
    ];
    const body: Part[] = [{ field: 'length', bytes: [flat(inside).length + 2] }, ...inside];
    return [{ field: 'start', bytes: [0x78, 0x78] }, ...body, { field: 'check', bytes: big(crcX25(flat(body)), 2) }, { field: 'end', bytes: [0x0d, 0x0a] }];
  },
  read(b) {
    const flags = num(b, 20, 2);
    return { time: unclock(b.slice(4, 10)), satellites: b[10] & 15, lat: (num(b, 11, 4) / 1_800_000) * (flags & 1024 ? 1 : -1), lng: (num(b, 15, 4) / 1_800_000) * (flags & 2048 ? -1 : 1), speed: b[19], course: flags & 1023 };
  },
};

const codec8: Language = {
  write(r) {
    const body: Part[] = [
      { field: 'codec', bytes: [8] }, { field: 'count', bytes: [1] }, { field: 'time', bytes: big(r.time * 1000, 8) }, { field: 'priority', bytes: [0] },
      { field: 'lng', bytes: big(Math.round(r.lng * 1e7) >>> 0, 4) }, { field: 'lat', bytes: big(Math.round(r.lat * 1e7) >>> 0, 4) }, { field: 'altitude', bytes: big(12, 2) },
      { field: 'course', bytes: big(r.course, 2) }, { field: 'satellites', bytes: [r.satellites] }, { field: 'speed', bytes: big(r.speed, 2) },
      { field: 'io', bytes: [0, 1, 1, 0xef, 1, 0, 0, 0] }, { field: 'count', bytes: [1] },
    ];
    const all = flat(body);
    return [{ field: 'start', bytes: [0, 0, 0, 0] }, { field: 'length', bytes: big(all.length, 4) }, ...body, { field: 'check', bytes: big(crcIbm(all), 4) }];
  },
  read(b) { return { time: num(b, 10, 8) / 1000, lng: signed(num(b, 19, 4)) / 1e7, lat: signed(num(b, 23, 4)) / 1e7, course: num(b, 29, 2), satellites: b[31], speed: num(b, 32, 2) }; },
};

/** 7E marks the edges of a JT/T 808 message, so inside it is written as two bytes. */
const escape = (b: number[]) => b.flatMap((x) => (x === 0x7e ? [0x7d, 2] : x === 0x7d ? [0x7d, 1] : [x]));
const unescape = (b: number[]) => { const out: number[] = []; for (let i = 0; i < b.length; i++) out.push(b[i] === 0x7d ? (b[++i] === 2 ? 0x7e : 0x7d) : b[i]); return out; };

const jt808: Language = {
  write(r) {
    const report: Part[] = [
      { field: 'alarm', bytes: [0, 0, 0, 0] }, { field: 'status', bytes: big(0xc0003 | (r.lat < 0 ? 4 : 0) | (r.lng < 0 ? 8 : 0), 4) },
      { field: 'lat', bytes: big(Math.round(Math.abs(r.lat) * 1e6), 4) }, { field: 'lng', bytes: big(Math.round(Math.abs(r.lng) * 1e6), 4) }, { field: 'altitude', bytes: big(12, 2) },
      { field: 'speed', bytes: big(r.speed * 10, 2) }, { field: 'course', bytes: big(r.course, 2) }, { field: 'time', bytes: clock(r.time + CHINA).map(bcd) }, { field: 'satellites', bytes: [0x31, 1, r.satellites] },
    ];
    const body: Part[] = [{ field: 'kind', bytes: [2, 0] }, { field: 'length', bytes: big(flat(report).length, 2) }, { field: 'phone', bytes: [0x08, 0x12, 0x34, 0x56, 0x78, 0x90] }, { field: 'serial', bytes: big(7, 2) }, ...report];
    const whole = [...body, { field: 'check', bytes: [flat(body).reduce((v, x) => v ^ x, 0)] }].map((p) => ({ ...p, bytes: escape(p.bytes) }));
    return [{ field: 'start', bytes: [0x7e] }, ...whole, { field: 'end', bytes: [0x7e] }];
  },
  read(raw) {
    const b = unescape(raw.slice(1, -1)), status = num(b, 16, 4), size = num(b, 2, 2) & 1023; let satellites = 0;
    for (let i = 40; i < 12 + size; i += 2 + b[i + 1]) if (b[i] === 0x31) satellites = b[i + 2];
    return { lat: (num(b, 20, 4) / 1e6) * (status & 4 ? -1 : 1), lng: (num(b, 24, 4) / 1e6) * (status & 8 ? -1 : 1), speed: num(b, 30, 2) / 10, course: num(b, 32, 2), time: unclock(b.slice(34, 40).map(unbcd)) - CHINA, satellites };
  },
};

export const languages = { gt06, codec8, jt808 };
export type LanguageId = keyof typeof languages;
export const bytesOf = flat;
