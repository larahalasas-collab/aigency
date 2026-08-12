/**
 * Database seed — factory prisma bundle + AI Gency demo data.
 * Runs on first deploy (package.json "prisma": { "seed": "npx tsx prisma/seed.ts" }).
 * Idempotent: safe to re-run (upserts users/org, skips content when already seeded).
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { seedAdmin } from './seed-admin';
import { seedAgents } from './seed-agents';

const prisma = new PrismaClient();

const ORG_SLUG = 'ai-gency';
const ADMIN_EMAIL = 'admin@aigency.com';
const DEMO_PASSWORD = 'Demo@12345';

// Telegram bindings come from ENV, never a named person (§17: users are defined by
// ROLE). Unset in dev → no binding (the webhook simply ignores unknown senders).
const CONTENT_TELEGRAM_USER_ID = process.env.CONTENT_TELEGRAM_USER_ID || null;
const OWNER_TELEGRAM_USER_ID = process.env.OWNER_TELEGRAM_USER_ID || null;

/** One demo user per role — mirrored byte-for-byte in __factory/test-config.json. */
const DEMO_USERS = [
  { email: 'owner@aigency.com', name: 'Layla Owner', role: 'owner' },
  { email: 'manager@aigency.com', name: 'Omar Manager', role: 'manager' },
  { email: 'sales@aigency.com', name: 'Sara Rep', role: 'sales' },
  { email: 'sales2@aigency.com', name: 'Yusuf Rep', role: 'sales' },
  { email: 'content@aigency.com', name: 'Nour Creator', role: 'content' },
  { email: 'client@aigency.com', name: 'Faisal Client', role: 'client' },
] as const;

/** Content pillar mix the planner must maintain (§4). */
const PILLARS = {
  saudi_opportunity: 0.3, // Saudi market opportunity
  how_to_enter: 0.3, // MISA/CR, Noon/Amazon.sa/Salla, payments, warehousing
  success_story: 0.2, // client success stories
  behind_scenes: 0.2, // behind the scenes & trust
};

/** Per-platform China-peak local publish time (§3, §12). */
const PUBLISH_PEAK = {
  douyin: '20:00',
  rednote: '21:00',
  wechat_mp: '08:00',
  wechat_channels: '19:30',
  livestream: '20:00',
};

const SENSITIVE_TOPICS = ['clients', 'government', 'legal', 'religion', 'politics'];

/** The 4 platform accounts + livestream, seeded as DATA (§3). weeklyTarget drives cadence. */
const PLATFORM_ACCOUNTS = [
  { platform: 'douyin', handle: '抖音Halas', surface: 'app', weeklyTarget: 6 },
  { platform: 'rednote', handle: '沙特商务通Halas', surface: 'app', weeklyTarget: 5 },
  { platform: 'wechat_mp', handle: 'Halas公众号', surface: 'app', weeklyTarget: 1 },
  { platform: 'wechat_channels', handle: 'Halas视频号', surface: 'app', weeklyTarget: 7 },
  { platform: 'livestream', handle: 'Halas直播', surface: 'app', weeklyTarget: 1 },
] as const;

/** Days from now → Date (negative = past). */
function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

async function main() {
  // 1) Bundle admin (email + password login).
  await seedAdmin(prisma);

  // 2) Organization (tenant). settingsJson carries the agent-ops config (§4, §10, §12).
  const settingsJson = JSON.stringify({
    pillarsJson: PILLARS,
    publishPeakJson: PUBLISH_PEAK,
    approvalMode: 'pre', // month 1: batch approved before shooting/publishing (§10)
    sensitiveTopics: SENSITIVE_TOPICS,
    timezone: 'Asia/Riyadh',
  });
  const hashtagMaxJson = JSON.stringify({
    instagram: 30,
    tiktok: 5,
    x: 3,
    snapchat: 10,
    // CN platforms (§3)
    douyin: 5,
    rednote: 5,
    wechat_mp: 5,
    wechat_channels: 5,
  });
  const org = await prisma.organization.upsert({
    where: { slug: ORG_SLUG },
    update: { settingsJson, hashtagMaxJson },
    create: {
      name: 'AI Gency',
      slug: ORG_SLUG,
      plan: 'pro',
      timezone: 'Asia/Riyadh',
      monthlyCap: 50000,
      monthlyCapCurrency: 'SAR',
      spendApprovalThreshold: 5000,
      hashtagMaxJson,
      settingsJson,
    },
  });

  // 3) Link the bundle admin user to the org.
  await prisma.user.update({
    where: { email: ADMIN_EMAIL },
    data: { organizationId: org.id, isActive: true },
  });

  // 4) One user per role. The Telegram binding is by ROLE, from env (never a person):
  //    the content officer (role=content) commands the manager bot; the owner receives
  //    sensitive-topic/spend escalations.
  const telegramByRole: Record<string, string | null> = {
    content: CONTENT_TELEGRAM_USER_ID,
    owner: OWNER_TELEGRAM_USER_ID,
  };
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const users: Record<string, string> = {};
  for (const u of DEMO_USERS) {
    const telegramUserId = telegramByRole[u.role] ?? null;
    const created = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, organizationId: org.id, isActive: true, telegramUserId },
      create: {
        email: u.email,
        passwordHash,
        name: u.name,
        role: u.role,
        organizationId: org.id,
        isActive: true,
        telegramUserId,
      },
    });
    users[u.email] = created.id;
  }
  console.log('[seed] org + role users ready:', org.slug);

  // 4b) Platform accounts (data-driven cadence, §3). Idempotent per (org, platform).
  for (const acc of PLATFORM_ACCOUNTS) {
    const existing = await prisma.platformAccount.findFirst({
      where: { organizationId: org.id, platform: acc.platform },
      select: { id: true },
    });
    if (existing) {
      await prisma.platformAccount.update({
        where: { id: existing.id },
        data: { handle: acc.handle, surface: acc.surface, weeklyTarget: acc.weeklyTarget },
      });
    } else {
      await prisma.platformAccount.create({
        data: {
          organizationId: org.id,
          platform: acc.platform,
          handle: acc.handle,
          surface: acc.surface,
          weeklyTarget: acc.weeklyTarget,
          authStatus: 'active',
        },
      });
    }
  }
  console.log('[seed] platform accounts ready');

  // 4c) The 9-agent registry (idempotent upsert by [org, key]).
  await seedAgents(prisma, org.id);

  // Reps available for auto-assignment.
  const rep1 = users['sales@aigency.com'];
  const rep2 = users['sales2@aigency.com'];

  // 5) Sample content + publications + metrics (skip if already seeded).
  const existingContent = await prisma.content.count({ where: { organizationId: org.id } });
  const publicationIds: string[] = [];
  if (existingContent === 0) {
    const contentSeed = [
      { title: '5 AI tools every marketer needs', stage: 'published', platforms: ['instagram', 'tiktok'], tags: ['ai', 'marketing', 'tools'] },
      { title: 'Behind the scenes: our content workflow', stage: 'published', platforms: ['instagram'], tags: ['bts', 'agency'] },
      { title: 'Ramadan campaign teaser', stage: 'scheduled', platforms: ['tiktok', 'snapchat'], tags: ['ramadan', 'campaign'] },
      { title: 'Client success story — retail brand', stage: 'review', platforms: ['instagram', 'x'], tags: ['casestudy', 'retail'] },
      { title: 'How we grew a page to 100k', stage: 'ready', platforms: ['tiktok'], tags: ['growth', 'howto'] },
      { title: 'Weekly design tips thread', stage: 'draft', platforms: ['x'], tags: ['design', 'tips'] },
      { title: 'Product launch reel concept', stage: 'producing', platforms: ['instagram'], tags: ['launch', 'reel'] },
      { title: 'Q&A: pricing your creative services', stage: 'idea', platforms: ['tiktok'], tags: ['pricing', 'creative'] },
    ];

    for (const [i, c] of contentSeed.entries()) {
      const content = await prisma.content.create({
        data: {
          organizationId: org.id,
          title: c.title,
          body: `${c.title} — full script and caption drafted by the content team.`,
          stage: c.stage,
          hashtagsJson: JSON.stringify(c.tags),
          clientVisible: c.stage === 'review' || c.stage === 'ready',
          authorId: users['content@aigency.com'],
        },
      });

      for (const [j, platform] of c.platforms.entries()) {
        const pubStatus = c.stage === 'published' ? 'published' : c.stage === 'scheduled' ? 'scheduled' : 'draft';
        const pub = await prisma.publication.create({
          data: {
            organizationId: org.id,
            contentId: content.id,
            platform,
            status: pubStatus,
            trackingSlug: `sl${i}${j}${Math.random().toString(36).slice(2, 8)}`,
            scheduledAt: pubStatus === 'scheduled' ? daysFromNow(2 + i) : null,
            publishedAt: pubStatus === 'published' ? daysFromNow(-(i + 1)) : null,
            metricsLoggedAt: pubStatus === 'published' ? daysFromNow(-1) : null,
          },
        });
        publicationIds.push(pub.id);

        if (pubStatus === 'published') {
          await prisma.metric.create({
            data: {
              organizationId: org.id,
              publicationId: pub.id,
              views: 1200 + i * 800 + j * 300,
              likes: 80 + i * 40,
              comments: 5 + i * 3,
              saves: 10 + i * 6,
              followersGained: 12 + i * 4,
              cost: 0,
              loggedAt: daysFromNow(-1),
            },
          });
        }
      }
    }
    console.log('[seed] content + publications + metrics ready');
  } else {
    const pubs = await prisma.publication.findMany({ where: { organizationId: org.id }, select: { id: true } });
    publicationIds.push(...pubs.map((p) => p.id));
  }

  // 6) Sample leads + touches (skip if already seeded).
  const existingLeads = await prisma.lead.count({ where: { organizationId: org.id } });
  if (existingLeads === 0) {
    const firstPub = publicationIds[0] ?? null;
    const leadSeed = [
      { platform: 'instagram', handle: '@retailco', name: 'Retail Co', level: 'L3', status: 'qualified', source: 'publication', rep: rep1, phone: '+966500000001', next: -2, service: 'Content retainer', value: 12000 },
      { platform: 'tiktok', handle: '@fitcoach', name: 'Fit Coach', level: 'L2', status: 'negotiating', source: 'publication', rep: rep2, phone: '+966500000002', next: 0, service: 'Ads management', value: 8000 },
      { platform: 'whatsapp', handle: '+966500000003', name: 'Cafe Noor', level: 'L2', status: 'engaging', source: 'campaign', rep: rep1, phone: '+966500000003', next: -1, service: 'Social media', value: 6000 },
      { platform: 'instagram', handle: '@glowbeauty', name: 'Glow Beauty', level: 'L1', status: 'engaging', source: 'direct', rep: null, phone: '+966500000004', next: 1, service: null, value: null },
      { platform: 'x', handle: '@techstartup', name: 'Tech Startup', level: 'L3', status: 'client', source: 'publication', rep: rep2, phone: '+966500000005', next: null, service: 'Full service', value: 20000 },
      { platform: 'snapchat', handle: '@localeats', name: 'Local Eats', level: 'L1', status: 'new', source: 'other', rep: null, phone: '+966500000006', next: null, service: null, value: null },
      { platform: 'instagram', handle: '@modehouse', name: 'Mode House', level: 'L2', status: 'negotiating', source: 'publication', rep: rep1, phone: '+966500000007', next: 3, service: 'Content retainer', value: 9000 },
      { platform: 'tiktok', handle: '@gymkingdom', name: 'Gym Kingdom', level: 'L0', status: 'new', source: 'direct', rep: null, phone: null, next: null, service: null, value: null },
      { platform: 'whatsapp', handle: '+966500000009', name: 'Dental Clinic', level: 'L2', status: 'qualified', source: 'campaign', rep: rep2, phone: '+966500000009', next: -3, service: 'Ads + content', value: 15000 },
      { platform: 'instagram', handle: '@artstudio', name: 'Art Studio', level: 'L1', status: 'engaging', source: 'direct', rep: rep1, phone: '+966500000010', next: 2, service: null, value: null },
      { platform: 'x', handle: '@lostdeal', name: 'Lost Deal Inc', level: 'L1', status: 'lost', source: 'other', rep: rep2, phone: null, next: null, service: null, value: null, lostReason: 'Budget too low' },
      { platform: 'tiktok', handle: '@freshjuice', name: 'Fresh Juice', level: 'L0', status: 'new', source: 'publication', rep: null, phone: '+966500000012', next: null, service: null, value: null },
    ];

    for (const l of leadSeed) {
      const lead = await prisma.lead.create({
        data: {
          organizationId: org.id,
          platform: l.platform,
          handle: l.handle,
          name: l.name,
          contactJson: l.phone ? JSON.stringify({ phone: l.phone }) : null,
          summary: `${l.name} — interested via ${l.source}.`,
          level: l.level,
          status: l.status,
          lostReason: l.lostReason ?? null,
          source: l.source,
          sourcePublicationId: l.source === 'publication' ? firstPub : null,
          assignedRepId: l.rep,
          service: l.service,
          expectedValue: l.value,
          currency: l.value ? 'SAR' : null,
          nextActionAt: l.next === null ? null : daysFromNow(l.next),
          lastTouchAt: l.rep ? daysFromNow(-1) : null,
        },
      });

      if (l.rep) {
        await prisma.touch.create({
          data: {
            organizationId: org.id,
            leadId: lead.id,
            userId: l.rep,
            channel: l.platform === 'whatsapp' ? 'whatsapp' : 'dm',
            direction: 'out',
            message: `Reached out to ${l.name} with the intro playbook.`,
            note: 'Awaiting reply.',
            nextActionAt: l.next === null ? null : daysFromNow(l.next),
            createdAt: daysFromNow(-1),
          },
        });
      }
    }
    console.log('[seed] leads + touches ready');
  }

  // 7) Sample campaign (promoted from a published publication).
  const existingCampaigns = await prisma.campaign.count({ where: { organizationId: org.id } });
  if (existingCampaigns === 0 && publicationIds.length > 0) {
    const campaign = await prisma.campaign.create({
      data: {
        organizationId: org.id,
        publicationId: publicationIds[0],
        name: 'AI tools awareness boost',
        budget: 10000,
        currency: 'SAR',
        status: 'active',
        spentAmount: 3200,
        approvedById: users['manager@aigency.com'],
      },
    });
    await prisma.spendEntry.create({
      data: { organizationId: org.id, campaignId: campaign.id, amount: 3200, currency: 'SAR', note: 'Week 1 spend' },
    });
    console.log('[seed] campaign + spend ready');
  }

  // 8) A couple of notifications for the manager (in-app bell demo).
  const existingNotifs = await prisma.notification.count({ where: { organizationId: org.id } });
  if (existingNotifs === 0) {
    await prisma.notification.createMany({
      data: [
        {
          organizationId: org.id,
          userId: users['manager@aigency.com'],
          type: 'stale_escalation',
          channel: 'in_app',
          title: 'Stale lead escalation',
          body: 'Cafe Noor has had no touch in over 48h.',
          entityType: 'lead',
        },
        {
          organizationId: org.id,
          userId: users['sales@aigency.com'],
          type: 'overdue_digest',
          channel: 'in_app',
          title: 'You have overdue follow-ups',
          body: '2 leads need attention today.',
          entityType: 'lead',
        },
      ],
    });
    console.log('[seed] notifications ready');
  }
}

main()
  .catch((e) => {
    console.error('[seed] failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
