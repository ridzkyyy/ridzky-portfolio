/** The name comes after the #, so the browser never sends it to the server. */
export const guestHref = (name: string) => `#tamu=${encodeURIComponent(name)}`;

export function guestFromHash(hash: string): string | null {
  if (!hash.startsWith('#tamu=')) return null;
  try {
    return tidy(decodeURIComponent(hash.slice(6))) || null;
  } catch {
    return null;
  }
}
export const LONGEST = 28;
export const tidy = (name: string) => [...name.replace(/[^\p{L}\p{M} .,'&-]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, LONGEST).join('').trim();
