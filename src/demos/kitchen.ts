export const ITEMS = [
  { id: 'beras', per: 0.1, stock: 160 },
  { id: 'ayam', per: 0.08, stock: 90 },
  { id: 'wortel', per: 0.02, stock: 40 },
  { id: 'kol', per: 0.03, stock: 48 },
  { id: 'kecap', per: 0.01, stock: 14 },
  { id: 'minyak', per: 0.005, stock: 10 },
] as const;

export function order({ per, stock }: { per: number; stock: number }, meals: number) {
  const need = Math.round(per * meals * 10) / 10;
  return { need, buy: Math.max(0, Math.round((need - stock) * 10) / 10) };
}
