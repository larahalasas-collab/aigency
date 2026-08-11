/**
 * client-portal module — self-contained per-locale strings.
 *
 * Kept LOCAL to the module (not in the shared messages/<locale>.json) on purpose:
 * multiple modules build in parallel and last-write-wins on a shared JSON file
 * corrupts it. Every user-facing string here has a REAL translation for every
 * declared locale (en / ar / zh), so the language switcher genuinely flips the UI
 * (D2 bilingual coverage) without touching a sibling module's file.
 */
export type PortalStrings = {
  title: string;
  welcome: string;
  subtitle: string;
  signedInAs: string;
  signOut: string;
  signingOut: string;
  approvals: string;
  pending: string;
  approved: string;
  projects: string;
  emptyTitle: string;
  emptyBody: string;
};

const DICT: Record<string, PortalStrings> = {
  en: {
    title: 'Client Portal',
    welcome: 'Welcome back',
    subtitle: 'Review and approve your deliverables in one place.',
    signedInAs: 'Signed in as',
    signOut: 'Sign out',
    signingOut: 'Signing out…',
    approvals: 'Approvals',
    pending: 'Awaiting your approval',
    approved: 'Approved',
    projects: 'Projects',
    emptyTitle: 'Nothing awaiting your approval',
    emptyBody: 'When your team shares work for review, it will appear here.',
  },
  ar: {
    title: 'بوابة العملاء',
    welcome: 'مرحبًا بعودتك',
    subtitle: 'راجع أعمالك ووافق عليها من مكان واحد.',
    signedInAs: 'مسجّل الدخول باسم',
    signOut: 'تسجيل الخروج',
    signingOut: 'جارٍ تسجيل الخروج…',
    approvals: 'الموافقات',
    pending: 'بانتظار موافقتك',
    approved: 'تمت الموافقة',
    projects: 'المشاريع',
    emptyTitle: 'لا يوجد ما ينتظر موافقتك',
    emptyBody: 'عندما يشارك فريقك عملاً للمراجعة، سيظهر هنا.',
  },
  zh: {
    title: '客户门户',
    welcome: '欢迎回来',
    subtitle: '在一处查看并批准您的交付成果。',
    signedInAs: '登录身份',
    signOut: '退出登录',
    signingOut: '正在退出…',
    approvals: '审批',
    pending: '等待您的批准',
    approved: '已批准',
    projects: '项目',
    emptyTitle: '暂无待审批内容',
    emptyBody: '当您的团队分享作品以供审核时，将显示在此处。',
  },
};

export function getPortalStrings(locale: string): PortalStrings {
  return DICT[locale] ?? DICT.en;
}
