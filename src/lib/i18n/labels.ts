/**
 * i18n-lib — domain enum labels.
 *
 * The CRM/Sales/Content/Campaigns/Analytics modules share a fixed set of
 * enumerations (lead level, status, touch channel/direction, source, platform,
 * currency, content stage, publication + campaign status). Their DB values are
 * stable lowercase codes; their DISPLAY strings are localised here so every
 * module renders the same label for the same code.
 *
 * FALLBACK CONTRACT ("zh keys fall back to en"): each label table provides `en`
 * and `ar` fully and `zh` where a real translation exists. `tLabel()` resolves
 * requested-locale → `en`, so a missing `zh` (or `ar`) entry renders the English
 * label rather than a raw code — never a blank or a key path.
 */
import { DEFAULT_LOCALE, type Locale } from './locales';

/** A label available in some subset of locales; `en` is REQUIRED (the fallback). */
type LocalizedLabel = { en: string } & Partial<Record<Locale, string>>;

/** Resolve a localized label to the requested locale, falling back to `en`. */
export function tLabel(label: LocalizedLabel | undefined, locale: Locale): string {
  if (!label) return '';
  return label[locale] || label[DEFAULT_LOCALE] || '';
}

/** Look up + localise a code in a label table; unknown codes echo the code. */
function resolve<T extends string>(
  table: Record<T, LocalizedLabel>,
  code: T | string | null | undefined,
  locale: Locale,
): string {
  if (!code) return '';
  const entry = (table as Record<string, LocalizedLabel>)[code];
  return entry ? tLabel(entry, locale) : String(code);
}

/* ------------------------------------------------------------------ */
/* Lead level — L0 (cold) … L3 (hot). L2/L3 trigger auto-assignment.   */
/* ------------------------------------------------------------------ */
export const LEAD_LEVELS = ['L0', 'L1', 'L2', 'L3'] as const;
export type LeadLevel = (typeof LEAD_LEVELS)[number];

export const LEAD_LEVEL_LABELS: Record<LeadLevel, LocalizedLabel> = {
  L0: { en: 'L0 · New', ar: 'L0 · جديد', zh: 'L0 · 新' },
  L1: { en: 'L1 · Aware', ar: 'L1 · مُطّلع', zh: 'L1 · 认知' },
  L2: { en: 'L2 · Interested', ar: 'L2 · مهتم', zh: 'L2 · 有意向' },
  L3: { en: 'L3 · Hot', ar: 'L3 · ساخن', zh: 'L3 · 高意向' },
};
export const leadLevelLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(LEAD_LEVEL_LABELS, code, locale);

/* ------------------------------------------------------------------ */
/* Lead status flow: new → engaging → negotiating → qualified →        */
/* client / lost. "lost" requires a lost_reason (enforced server-side). */
/* ------------------------------------------------------------------ */
export const LEAD_STATUSES = [
  'new',
  'engaging',
  'negotiating',
  'qualified',
  'client',
  'lost',
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_STATUS_LABELS: Record<LeadStatus, LocalizedLabel> = {
  new: { en: 'New', ar: 'جديد', zh: '新' },
  engaging: { en: 'Engaging', ar: 'تفاعل', zh: '沟通中' },
  negotiating: { en: 'Negotiating', ar: 'تفاوض', zh: '洽谈中' },
  qualified: { en: 'Qualified', ar: 'مؤهل', zh: '已确认' },
  client: { en: 'Client', ar: 'عميل', zh: '成交客户' },
  lost: { en: 'Lost', ar: 'خاسر', zh: '流失' },
};
export const leadStatusLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(LEAD_STATUS_LABELS, code, locale);

/** Ordered funnel stages for the conversion-funnel analytics (excludes `lost`). */
export const FUNNEL_STAGES: LeadStatus[] = [
  'new',
  'engaging',
  'negotiating',
  'qualified',
  'client',
];

/** Terminal statuses that exempt a touch from requiring a next_action_at. */
export const TERMINAL_STATUSES: LeadStatus[] = ['client', 'lost'];

/* ------------------------------------------------------------------ */
/* Touch channel + direction (touch history).                          */
/* ------------------------------------------------------------------ */
export const TOUCH_CHANNELS = ['whatsapp', 'call', 'dm', 'email', 'other'] as const;
export type TouchChannel = (typeof TOUCH_CHANNELS)[number];

export const TOUCH_CHANNEL_LABELS: Record<TouchChannel, LocalizedLabel> = {
  whatsapp: { en: 'WhatsApp', ar: 'واتساب', zh: 'WhatsApp' },
  call: { en: 'Call', ar: 'مكالمة', zh: '电话' },
  dm: { en: 'Direct message', ar: 'رسالة مباشرة', zh: '私信' },
  email: { en: 'Email', ar: 'بريد إلكتروني', zh: '邮件' },
  other: { en: 'Other', ar: 'أخرى', zh: '其他' },
};
export const touchChannelLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(TOUCH_CHANNEL_LABELS, code, locale);

export const TOUCH_DIRECTIONS = ['in', 'out'] as const;
export type TouchDirection = (typeof TOUCH_DIRECTIONS)[number];

export const TOUCH_DIRECTION_LABELS: Record<TouchDirection, LocalizedLabel> = {
  in: { en: 'Inbound', ar: 'وارد', zh: '接收' },
  out: { en: 'Outbound', ar: 'صادر', zh: '发送' },
};
export const touchDirectionLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(TOUCH_DIRECTION_LABELS, code, locale);

/* ------------------------------------------------------------------ */
/* Lead source — MANDATORY on every lead: publication / campaign /      */
/* direct-or-other.                                                     */
/* ------------------------------------------------------------------ */
export const LEAD_SOURCES = ['publication', 'campaign', 'direct', 'other'] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

export const LEAD_SOURCE_LABELS: Record<LeadSource, LocalizedLabel> = {
  publication: { en: 'Publication', ar: 'منشور', zh: '内容发布' },
  campaign: { en: 'Campaign', ar: 'حملة', zh: '营销活动' },
  direct: { en: 'Direct', ar: 'مباشر', zh: '直接' },
  other: { en: 'Other', ar: 'أخرى', zh: '其他' },
};
export const leadSourceLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(LEAD_SOURCE_LABELS, code, locale);

/* ------------------------------------------------------------------ */
/* Platforms (lead handle + publication targets).                      */
/* ------------------------------------------------------------------ */
export const PLATFORMS = [
  'instagram',
  'tiktok',
  'snapchat',
  'x',
  'linkedin',
  'facebook',
  'youtube',
  'whatsapp',
  'website',
  'other',
] as const;
export type Platform = (typeof PLATFORMS)[number];

export const PLATFORM_LABELS: Record<Platform, LocalizedLabel> = {
  instagram: { en: 'Instagram', ar: 'إنستغرام', zh: 'Instagram' },
  tiktok: { en: 'TikTok', ar: 'تيك توك', zh: 'TikTok' },
  snapchat: { en: 'Snapchat', ar: 'سناب شات', zh: 'Snapchat' },
  x: { en: 'X', ar: 'إكس', zh: 'X' },
  linkedin: { en: 'LinkedIn', ar: 'لينكدإن', zh: 'LinkedIn' },
  facebook: { en: 'Facebook', ar: 'فيسبوك', zh: 'Facebook' },
  youtube: { en: 'YouTube', ar: 'يوتيوب', zh: 'YouTube' },
  whatsapp: { en: 'WhatsApp', ar: 'واتساب', zh: 'WhatsApp' },
  website: { en: 'Website', ar: 'الموقع', zh: '网站' },
  other: { en: 'Other', ar: 'أخرى', zh: '其他' },
};
export const platformLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(PLATFORM_LABELS, code, locale);

/* ------------------------------------------------------------------ */
/* Content pipeline stages (Kanban).                                   */
/* ------------------------------------------------------------------ */
export const CONTENT_STAGES = [
  'idea',
  'draft',
  'producing',
  'review',
  'ready',
  'scheduled',
  'published',
] as const;
export type ContentStage = (typeof CONTENT_STAGES)[number];

export const CONTENT_STAGE_LABELS: Record<ContentStage, LocalizedLabel> = {
  idea: { en: 'Idea', ar: 'فكرة', zh: '创意' },
  draft: { en: 'Draft', ar: 'مسودة', zh: '草稿' },
  producing: { en: 'Producing', ar: 'قيد الإنتاج', zh: '制作中' },
  review: { en: 'Review', ar: 'مراجعة', zh: '审核' },
  ready: { en: 'Ready', ar: 'جاهز', zh: '就绪' },
  scheduled: { en: 'Scheduled', ar: 'مجدول', zh: '已排期' },
  published: { en: 'Published', ar: 'منشور', zh: '已发布' },
};
export const contentStageLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(CONTENT_STAGE_LABELS, code, locale);

/* ------------------------------------------------------------------ */
/* Publication status (one row per target platform).                   */
/* ------------------------------------------------------------------ */
export const PUBLICATION_STATUSES = ['draft', 'scheduled', 'published', 'failed'] as const;
export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number];

export const PUBLICATION_STATUS_LABELS: Record<PublicationStatus, LocalizedLabel> = {
  draft: { en: 'Draft', ar: 'مسودة', zh: '草稿' },
  scheduled: { en: 'Scheduled', ar: 'مجدول', zh: '已排期' },
  published: { en: 'Published', ar: 'منشور', zh: '已发布' },
  failed: { en: 'Failed', ar: 'فشل', zh: '失败' },
};
export const publicationStatusLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(PUBLICATION_STATUS_LABELS, code, locale);

/* ------------------------------------------------------------------ */
/* Campaign status.                                                    */
/* ------------------------------------------------------------------ */
export const CAMPAIGN_STATUSES = [
  'proposed',
  'active',
  'completed',
  'needs_review',
] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export const CAMPAIGN_STATUS_LABELS: Record<CampaignStatus, LocalizedLabel> = {
  proposed: { en: 'Proposed', ar: 'مقترحة', zh: '待定' },
  active: { en: 'Active', ar: 'نشطة', zh: '进行中' },
  completed: { en: 'Completed', ar: 'مكتملة', zh: '已完成' },
  needs_review: { en: 'Needs review', ar: 'بحاجة لمراجعة', zh: '需审核' },
};
export const campaignStatusLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(CAMPAIGN_STATUS_LABELS, code, locale);

/* ------------------------------------------------------------------ */
/* Content approval decision (client portal).                          */
/* ------------------------------------------------------------------ */
export const APPROVAL_DECISIONS = ['pending', 'approved', 'changes_requested'] as const;
export type ApprovalDecision = (typeof APPROVAL_DECISIONS)[number];

export const APPROVAL_DECISION_LABELS: Record<ApprovalDecision, LocalizedLabel> = {
  pending: { en: 'Pending', ar: 'قيد الانتظار', zh: '待处理' },
  approved: { en: 'Approved', ar: 'موافَق عليه', zh: '已批准' },
  changes_requested: { en: 'Changes requested', ar: 'طُلبت تعديلات', zh: '要求修改' },
};
export const approvalDecisionLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(APPROVAL_DECISION_LABELS, code, locale);
