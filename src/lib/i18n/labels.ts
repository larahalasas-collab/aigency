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
/* User roles (§2) — codes are the stable strings the auth bundle uses */
/* (see src/lib/auth/role-gates.ts). Localised for the registry/inbox  */
/* UI so "content" renders as the content officer in every locale.     */
/* ------------------------------------------------------------------ */
export const ROLES = ['owner', 'admin', 'manager', 'content', 'sales', 'client'] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, LocalizedLabel> = {
  owner: { en: 'Owner', ar: 'المالك', zh: '所有者' },
  admin: { en: 'Admin', ar: 'مسؤول', zh: '管理员' },
  manager: { en: 'Manager', ar: 'مدير', zh: '经理' },
  content: { en: 'Content officer', ar: 'مسؤول المحتوى', zh: '内容负责人' },
  sales: { en: 'Sales', ar: 'مبيعات', zh: '销售' },
  client: { en: 'Client', ar: 'عميل', zh: '客户' },
};
export const roleLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(ROLE_LABELS, code, locale);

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
  // ── China-first publishing surfaces (primary for the agent team) ──
  'douyin',
  'xiaohongshu',
  'wechat_mp',
  'wechat_channels',
  'livestream',
  // ── Existing/global CRM + publication targets ──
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
  douyin: { en: 'Douyin', ar: 'دوين', zh: '抖音' },
  xiaohongshu: { en: 'RedNote', ar: 'ريد نوت', zh: '小红书' },
  wechat_mp: { en: 'WeChat Official', ar: 'وي تشات (حساب رسمي)', zh: '公众号' },
  wechat_channels: { en: 'WeChat Channels', ar: 'قنوات وي تشات', zh: '视频号' },
  livestream: { en: 'Livestream', ar: 'بث مباشر', zh: '直播' },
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

/** Per-platform hashtag caps (the enforced default when an org omits hashtagMaxJson). */
export const PLATFORM_HASHTAG_MAX: Partial<Record<Platform, number>> = {
  douyin: 5,
  xiaohongshu: 5,
  wechat_mp: 5,
  wechat_channels: 5,
  instagram: 30,
  tiktok: 5,
  x: 5,
};
/** The global default hashtag cap (§12: ≤ 5 unless the org overrides per platform). */
export const DEFAULT_HASHTAG_MAX = 5;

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

/* ================================================================== */
/* AGENT TEAM — registry, runs, publishing queue, inbound triage.     */
/* Codes are the stable lowercase DB strings from the change request; */
/* labels are localised so every module renders one consistent label. */
/* ================================================================== */

/* ------------------------------------------------------------------ */
/* Agent registry — the 9 specialised agents (§5) + their exec hosts. */
/* ------------------------------------------------------------------ */
export const AGENT_KEYS = [
  'manager',
  'planner',
  'copywriter',
  'editor',
  'publisher',
  'community',
  'qualifier',
  'analyst',
  'promoter',
] as const;
export type AgentKey = (typeof AGENT_KEYS)[number];

export const AGENT_KEY_LABELS: Record<AgentKey, LocalizedLabel> = {
  manager: { en: 'Manager', ar: 'المدير', zh: '经理' },
  planner: { en: 'Planner', ar: 'المُخطِّط', zh: '策划' },
  copywriter: { en: 'Copywriter', ar: 'كاتب المحتوى', zh: '文案' },
  editor: { en: 'Editor', ar: 'المونتير', zh: '剪辑' },
  publisher: { en: 'Publisher', ar: 'الناشر', zh: '发布' },
  community: { en: 'Community', ar: 'المجتمع', zh: '社群' },
  qualifier: { en: 'Qualifier', ar: 'مُقيّم العملاء', zh: '筛选' },
  analyst: { en: 'Analyst', ar: 'المحلل', zh: '分析' },
  promoter: { en: 'Promoter', ar: 'الترويج المدفوع', zh: '投放' },
};
export const agentKeyLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(AGENT_KEY_LABELS, code, locale);

/** Execution host — WHERE an agent runs (chosen by account safety, §2/§14). */
export const AGENT_HOSTS = ['cloud', 'browser', 'device'] as const;
export type AgentHost = (typeof AGENT_HOSTS)[number];

export const AGENT_HOST_LABELS: Record<AgentHost, LocalizedLabel> = {
  cloud: { en: 'Cloud (LLM)', ar: 'السحابة (نموذج ذكاء)', zh: '云端（大模型）' },
  browser: { en: 'Browser', ar: 'المتصفح', zh: '浏览器' },
  device: { en: 'Device (Mirror)', ar: 'جهاز (المرآة)', zh: '设备（镜像）' },
};
export const agentHostLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(AGENT_HOST_LABELS, code, locale);

/** Agent status — active or paused (§6). */
export const AGENT_STATUSES = ['active', 'paused'] as const;
export type AgentStatus = (typeof AGENT_STATUSES)[number];

export const AGENT_STATUS_LABELS: Record<AgentStatus, LocalizedLabel> = {
  active: { en: 'Active', ar: 'نشط', zh: '启用' },
  paused: { en: 'Paused', ar: 'متوقف', zh: '暂停' },
};
export const agentStatusLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(AGENT_STATUS_LABELS, code, locale);

/** AgentRun outcome — every agent execution is logged ok|error (§5). */
export const AGENT_RUN_STATUSES = ['ok', 'error'] as const;
export type AgentRunStatus = (typeof AGENT_RUN_STATUSES)[number];

export const AGENT_RUN_STATUS_LABELS: Record<AgentRunStatus, LocalizedLabel> = {
  ok: { en: 'OK', ar: 'ناجح', zh: '成功' },
  error: { en: 'Error', ar: 'خطأ', zh: '失败' },
};
export const agentRunStatusLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(AGENT_RUN_STATUS_LABELS, code, locale);

/* ------------------------------------------------------------------ */
/* Platform accounts (PlatformAccount) — surface + auth status (§6).  */
/* ------------------------------------------------------------------ */
export const ACCOUNT_SURFACES = ['app', 'browser'] as const;
export type AccountSurface = (typeof ACCOUNT_SURFACES)[number];

export const ACCOUNT_SURFACE_LABELS: Record<AccountSurface, LocalizedLabel> = {
  app: { en: 'App (Mirror)', ar: 'التطبيق (المرآة)', zh: 'App（镜像）' },
  browser: { en: 'Browser', ar: 'المتصفح', zh: '浏览器' },
};
export const accountSurfaceLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(ACCOUNT_SURFACE_LABELS, code, locale);

export const AUTH_STATUSES = ['active', 'expired'] as const;
export type AuthStatus = (typeof AUTH_STATUSES)[number];

export const AUTH_STATUS_LABELS: Record<AuthStatus, LocalizedLabel> = {
  active: { en: 'Active', ar: 'نشط', zh: '有效' },
  expired: { en: 'Expired', ar: 'منتهٍ', zh: '已过期' },
};
export const authStatusLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(AUTH_STATUS_LABELS, code, locale);

/* ------------------------------------------------------------------ */
/* Publishing — method (mirror-first) + PublishJob queue status (§8).  */
/* ------------------------------------------------------------------ */
export const PUBLISH_METHODS = ['mirror', 'manual'] as const;
export type PublishMethod = (typeof PUBLISH_METHODS)[number];

export const PUBLISH_METHOD_LABELS: Record<PublishMethod, LocalizedLabel> = {
  mirror: { en: 'Mirror', ar: 'المرآة', zh: '镜像发布' },
  manual: { en: 'Manual', ar: 'يدوي', zh: '手动' },
};
export const publishMethodLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(PUBLISH_METHOD_LABELS, code, locale);

export const PUBLISH_JOB_STATUSES = [
  'queued',
  'claimed',
  'running',
  'done',
  'failed',
  'canceled',
] as const;
export type PublishJobStatus = (typeof PUBLISH_JOB_STATUSES)[number];

export const PUBLISH_JOB_STATUS_LABELS: Record<PublishJobStatus, LocalizedLabel> = {
  queued: { en: 'Queued', ar: 'في الطابور', zh: '排队中' },
  claimed: { en: 'Claimed', ar: 'محجوز', zh: '已认领' },
  running: { en: 'Running', ar: 'قيد التنفيذ', zh: '进行中' },
  done: { en: 'Done', ar: 'تم', zh: '完成' },
  failed: { en: 'Failed', ar: 'فشل', zh: '失败' },
  canceled: { en: 'Canceled', ar: 'ملغى', zh: '已取消' },
};
export const publishJobStatusLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(PUBLISH_JOB_STATUS_LABELS, code, locale);

/* ------------------------------------------------------------------ */
/* Inbound triage (InboundMessage) — category + queue status (§9).    */
/* ------------------------------------------------------------------ */
export const INBOUND_CATEGORIES = [
  'business_prospect',
  'general_question',
  'individual',
  'student',
  'competitor',
  'spam',
  'off_topic',
  'other',
] as const;
export type InboundCategory = (typeof INBOUND_CATEGORIES)[number];

export const INBOUND_CATEGORY_LABELS: Record<InboundCategory, LocalizedLabel> = {
  business_prospect: { en: 'Business prospect', ar: 'عميل محتمل', zh: '商务潜客' },
  general_question: { en: 'General question', ar: 'سؤال عام', zh: '一般咨询' },
  individual: { en: 'Individual', ar: 'فرد', zh: '个人' },
  student: { en: 'Student', ar: 'طالب', zh: '学生' },
  competitor: { en: 'Competitor', ar: 'منافس', zh: '同行' },
  spam: { en: 'Spam', ar: 'رسائل مزعجة', zh: '垃圾信息' },
  off_topic: { en: 'Off topic', ar: 'خارج الموضوع', zh: '无关' },
  other: { en: 'Other', ar: 'أخرى', zh: '其他' },
};
export const inboundCategoryLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(INBOUND_CATEGORY_LABELS, code, locale);

/** Only a qualified business prospect is worth logging as a supplier Lead (§9). */
export const LOGGABLE_INBOUND_CATEGORIES: InboundCategory[] = ['business_prospect'];

export const INBOUND_STATUSES = [
  'new',
  'triaged',
  'drafted',
  'approved',
  'sent',
  'dismissed',
  'filtered',
] as const;
export type InboundStatus = (typeof INBOUND_STATUSES)[number];

export const INBOUND_STATUS_LABELS: Record<InboundStatus, LocalizedLabel> = {
  new: { en: 'New', ar: 'جديد', zh: '新' },
  triaged: { en: 'Triaged', ar: 'مُصنّف', zh: '已分类' },
  drafted: { en: 'Drafted', ar: 'مسودة رد', zh: '已拟稿' },
  approved: { en: 'Approved', ar: 'معتمد', zh: '已批准' },
  sent: { en: 'Sent', ar: 'مُرسل', zh: '已发送' },
  dismissed: { en: 'Dismissed', ar: 'مُتجاهَل', zh: '已忽略' },
  filtered: { en: 'Filtered', ar: 'مُصفّى', zh: '已过滤' },
};
export const inboundStatusLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(INBOUND_STATUS_LABELS, code, locale);

/* ------------------------------------------------------------------ */
/* Content pillars (§4) — the mix the planner maintains. Weights are   */
/* the DEFAULT seed; the live mix lives per-org in settingsJson.       */
/* ------------------------------------------------------------------ */
export const CONTENT_PILLARS = [
  'saudi_opportunity',
  'how_to_enter',
  'client_success',
  'behind_scenes',
] as const;
export type ContentPillar = (typeof CONTENT_PILLARS)[number];

export const CONTENT_PILLAR_LABELS: Record<ContentPillar, LocalizedLabel> = {
  saudi_opportunity: {
    en: 'Saudi market opportunity',
    ar: 'فرصة السوق السعودي',
    zh: '沙特市场机会',
  },
  how_to_enter: {
    en: 'How to enter Saudi',
    ar: 'كيفية دخول السوق السعودي',
    zh: '如何进入沙特',
  },
  client_success: { en: 'Client success stories', ar: 'قصص نجاح العملاء', zh: '客户成功案例' },
  behind_scenes: { en: 'Behind the scenes & trust', ar: 'من وراء الكواليس والثقة', zh: '幕后与信任' },
};
export const contentPillarLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(CONTENT_PILLAR_LABELS, code, locale);

/** Default pillar mix (percentages sum to 100) — seeded into settingsJson.pillarsJson. */
export const DEFAULT_PILLAR_MIX: Record<ContentPillar, number> = {
  saudi_opportunity: 30,
  how_to_enter: 30,
  client_success: 20,
  behind_scenes: 20,
};

/* ------------------------------------------------------------------ */
/* Approval gate (§10) — pre (month 1) vs post (from month 2).         */
/* ------------------------------------------------------------------ */
export const APPROVAL_MODES = ['pre', 'post'] as const;
export type ApprovalMode = (typeof APPROVAL_MODES)[number];

export const APPROVAL_MODE_LABELS: Record<ApprovalMode, LocalizedLabel> = {
  pre: { en: 'Pre-approval', ar: 'موافقة مسبقة', zh: '事前审批' },
  post: { en: 'Post-review', ar: 'مراجعة لاحقة', zh: '事后审查' },
};
export const approvalModeLabel = (code: string | null | undefined, locale: Locale) =>
  resolve(APPROVAL_MODE_LABELS, code, locale);
