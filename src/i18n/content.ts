// Public copy only: no employer, client or vendor names, no internal hosts.
import { en } from './en';
import { id } from './id';
import type { Content, Lang } from './types';

export type { Content, Lang } from './types';
export const CONTENT: Record<Lang, Content> = { en, id };
