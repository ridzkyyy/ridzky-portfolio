import type { CSSProperties } from 'react';
import type { Chapter } from './chapters';

/** Paints an element in a chapter's colours. Everything inside reads --ground and --ink. */
export const groundOf = ({ ground, ink }: Pick<Chapter, 'ground' | 'ink'>) => ({ '--ground': ground, '--ink': ink }) as CSSProperties;
