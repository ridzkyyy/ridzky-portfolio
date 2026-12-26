export type Lit = number | null; // null while the list is closed
export interface Move { lit: Lit; pick?: number }

export function press(key: string, lit: Lit, at: number, size: number): Move | null {
  if (lit === null) return ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key) ? { lit: at } : null;
  switch (key) {
    case 'ArrowDown': return { lit: Math.min(lit + 1, size - 1) };
    case 'ArrowUp': return { lit: Math.max(lit - 1, 0) };
    case 'Home': return { lit: 0 };
    case 'End': return { lit: size - 1 };
    case 'Enter': case ' ': case 'Tab': return { lit: null, pick: lit };
    case 'Escape': return { lit: null };
    default: return null;
  }
}

export function find(list: string[], typed: string, from: number): number {
  const text = typed.toLowerCase(), again = [...text].every((c) => c === text[0]);
  const start = ' ' + (again ? text[0] : text), first = again ? from + 1 : from;
  for (let n = 0; n < list.length; n++) {
    const i = (first + n) % list.length;
    if ((' ' + list[i].toLowerCase()).includes(start)) return i;
  }
  return from;
}
