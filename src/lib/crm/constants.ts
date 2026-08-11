/** Shared CRM/content/campaign enum-like constants + badge tone maps. */
export type BadgeTone = 'default' | 'secondary' | 'outline' | 'success' | 'warning' | 'destructive';

export const LEAD_STATUSES = ['new', 'engaging', 'negotiating', 'qualified', 'client', 'lost'] as const;
export const LEAD_LEVELS = ['L0', 'L1', 'L2', 'L3'] as const;
export const PLATFORMS = ['instagram', 'tiktok', 'whatsapp', 'x', 'snapchat', 'other'] as const;
export const CHANNELS = ['whatsapp', 'call', 'dm', 'email', 'other'] as const;
export const DIRECTIONS = ['in', 'out'] as const;
export const SOURCE_TYPES = ['publication', 'campaign', 'direct', 'other'] as const;
export const CONTENT_STAGES = ['idea', 'draft', 'producing', 'review', 'ready', 'scheduled', 'published'] as const;
export const CAMPAIGN_STATUSES = ['proposed', 'active', 'completed', 'needs_review'] as const;
export const CURRENCIES = ['SAR', 'USD', 'CNY'] as const;

/** A lead is "open" when not yet won/lost. */
export const OPEN_LEAD_STATUSES = ['new', 'engaging', 'negotiating', 'qualified'] as const;

export const STATUS_TONE: Record<string, BadgeTone> = {
  new: 'secondary',
  engaging: 'default',
  negotiating: 'warning',
  qualified: 'success',
  client: 'success',
  lost: 'destructive',
};

export const LEVEL_TONE: Record<string, BadgeTone> = {
  L0: 'outline',
  L1: 'secondary',
  L2: 'warning',
  L3: 'success',
};

export const CAMPAIGN_TONE: Record<string, BadgeTone> = {
  proposed: 'secondary',
  active: 'success',
  completed: 'outline',
  needs_review: 'warning',
};

export const STAGE_TONE: Record<string, BadgeTone> = {
  idea: 'outline',
  draft: 'secondary',
  producing: 'secondary',
  review: 'warning',
  ready: 'default',
  scheduled: 'default',
  published: 'success',
};
