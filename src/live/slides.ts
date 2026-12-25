export const slides = ['kebun', 'dapur', 'nikahan', 'kantor', 'truk'] as const;
export type Slide = (typeof slides)[number];

export type Fact =
  | { on: 'kebun'; block: string; hectares: number; profit: number; tons: number; view: 'profit' | 'harvest' }
  | { on: 'dapur' | 'kantor'; row: string }
  | { on: 'truk'; clock: string; km: number; parked: number | null };
