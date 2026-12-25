export type Group = 'road' | 'site' | 'ai' | 'daily' | 'engine';

interface Entry {
  group: Group;
  picture: string;
  phone?: string;
  more?: string[];
  story?: string;
  href?: string;
}

const entries = {
  fleet: { group: 'road', picture: 'fleet-history', story: 'fleet' },
  erp: { group: 'daily', picture: 'erp-deal', story: 'erp' },
  video: { group: 'road', picture: 'video-wall', story: 'video' },
  harvest: { group: 'site', picture: 'harvest', phone: 'harvest-foreman', more: ['harvest-late', 'harvest-haul', 'harvest-advice', 'harvest-foreman'] },
  bot: { group: 'ai', picture: 'erp-bot' },
  rekap: { group: 'daily', picture: 'rekap-menu', story: 'rekap' },
  fatigue: { group: 'ai', picture: 'fatigue' },
  hub: { group: 'engine', picture: 'hub-packet', story: 'hub' },
  control: { group: 'site', picture: 'control' },
  wedding: { group: 'daily', picture: 'wedding' },
  office: { group: 'daily', picture: 'office' },
  'mcp-lab': { group: 'ai', picture: 'mcp-lab', href: 'https://mcp-lab.vercel.app' },
  safety: { group: 'ai', picture: 'safety', more: ['safety-list'] },
  idle: { group: 'site', picture: 'idle' },
  payload: { group: 'site', picture: 'payload' },
  pipeline: { group: 'engine', picture: 'pipeline', story: 'pipeline' },
  haul: { group: 'site', picture: 'haul' },
  console: { group: 'road', picture: 'console' },
  'fleet-mcp': { group: 'ai', picture: 'fleet-mcp', href: 'https://fleet-mcp.vercel.app' },
  support: { group: 'road', picture: 'support' },
  alarm: { group: 'engine', picture: 'alarm' },
  trips: { group: 'engine', picture: 'trips' },
  canbus: { group: 'engine', picture: 'canbus' },
  bridges: { group: 'engine', picture: 'bridges' },
} satisfies Record<string, Entry>;

export type WorkId = keyof typeof entries;
export const WORK: Record<WorkId, Entry> = entries;
export const workIds = Object.keys(entries) as WorkId[];

export const TALL = new Set([
  'erp-deal', 'erp-quote', 'erp-plan', 'erp-stock', 'erp-unit', 'erp-handover', 'erp-invoice', 'erp-renewal', 'erp-people', 'erp-hire', 'erp-safe', 'erp-help', 'erp-bot',
  'harvest-foreman', 'idle', 'console', 'wedding', 'video-prestart',
]);
