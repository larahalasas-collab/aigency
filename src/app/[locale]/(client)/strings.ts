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
  // Stat cards
  pending: string;
  approved: string;
  projects: string;
  // Empty state
  emptyTitle: string;
  emptyBody: string;
  // Item card
  platformsLabel: string;
  stageLabel: string;
  hashtagsLabel: string;
  yourResponse: string;
  // Status badges
  statusPending: string;
  statusApproved: string;
  statusChanges: string;
  // Actions
  approve: string;
  requestChanges: string;
  cancel: string;
  submitChanges: string;
  saving: string;
  commentPlaceholder: string;
  commentRequired: string;
  // Feedback
  savedApproved: string;
  savedChanges: string;
  errorGeneric: string;
};

const DICT: Record<string, PortalStrings> = {
  en: {
    title: 'Client Portal',
    welcome: 'Welcome back',
    subtitle: 'Review and approve the work your team shares with you.',
    signedInAs: 'Signed in as',
    signOut: 'Sign out',
    signingOut: 'Signing out…',
    approvals: 'Shared for your review',
    pending: 'Awaiting your review',
    approved: 'Approved by you',
    projects: 'Shared with you',
    emptyTitle: 'Nothing awaiting your review',
    emptyBody: 'When your team shares work for approval, it will appear here.',
    platformsLabel: 'Platforms',
    stageLabel: 'Stage',
    hashtagsLabel: 'Hashtags',
    yourResponse: 'Your response',
    statusPending: 'Awaiting your review',
    statusApproved: 'Approved',
    statusChanges: 'Changes requested',
    approve: 'Approve',
    requestChanges: 'Request changes',
    cancel: 'Cancel',
    submitChanges: 'Send request',
    saving: 'Saving…',
    commentPlaceholder: 'Describe the changes you would like…',
    commentRequired: 'Please describe the changes you would like.',
    savedApproved: 'Approved. Thank you!',
    savedChanges: 'Your change request was sent to the team.',
    errorGeneric: 'We could not save your response. Please try again.',
  },
  ar: {
    title: 'بوابة العملاء',
    welcome: 'مرحبًا بعودتك',
    subtitle: 'راجع أعمالك التي يشاركها فريقك ووافق عليها.',
    signedInAs: 'مسجّل الدخول باسم',
    signOut: 'تسجيل الخروج',
    signingOut: 'جارٍ تسجيل الخروج…',
    approvals: 'مشاركات بانتظار مراجعتك',
    pending: 'بانتظار مراجعتك',
    approved: 'وافقت عليها',
    projects: 'تمت مشاركتها معك',
    emptyTitle: 'لا يوجد ما ينتظر مراجعتك',
    emptyBody: 'عندما يشارك فريقك عملاً للموافقة، سيظهر هنا.',
    platformsLabel: 'المنصّات',
    stageLabel: 'المرحلة',
    hashtagsLabel: 'الوسوم',
    yourResponse: 'ردّك',
    statusPending: 'بانتظار مراجعتك',
    statusApproved: 'تمت الموافقة',
    statusChanges: 'طُلبت تعديلات',
    approve: 'موافقة',
    requestChanges: 'طلب تعديلات',
    cancel: 'إلغاء',
    submitChanges: 'إرسال الطلب',
    saving: 'جارٍ الحفظ…',
    commentPlaceholder: 'اكتب التعديلات التي ترغب بها…',
    commentRequired: 'يرجى وصف التعديلات التي ترغب بها.',
    savedApproved: 'تمت الموافقة، شكرًا لك!',
    savedChanges: 'تم إرسال طلب التعديل إلى الفريق.',
    errorGeneric: 'تعذّر حفظ ردّك. يرجى المحاولة مرة أخرى.',
  },
  zh: {
    title: '客户门户',
    welcome: '欢迎回来',
    subtitle: '查看并批准团队与您分享的作品。',
    signedInAs: '登录身份',
    signOut: '退出登录',
    signingOut: '正在退出…',
    approvals: '待您审核的分享',
    pending: '等待您的审核',
    approved: '您已批准',
    projects: '与您分享',
    emptyTitle: '暂无待审核内容',
    emptyBody: '当您的团队分享作品以供批准时，将显示在此处。',
    platformsLabel: '平台',
    stageLabel: '阶段',
    hashtagsLabel: '标签',
    yourResponse: '您的回复',
    statusPending: '等待您的审核',
    statusApproved: '已批准',
    statusChanges: '已请求修改',
    approve: '批准',
    requestChanges: '请求修改',
    cancel: '取消',
    submitChanges: '发送请求',
    saving: '正在保存…',
    commentPlaceholder: '请描述您希望的修改…',
    commentRequired: '请描述您希望的修改。',
    savedApproved: '已批准，谢谢！',
    savedChanges: '您的修改请求已发送给团队。',
    errorGeneric: '无法保存您的回复，请重试。',
  },
};

export function getPortalStrings(locale: string): PortalStrings {
  return DICT[locale] ?? DICT.en;
}
