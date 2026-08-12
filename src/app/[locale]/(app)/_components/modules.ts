/**
 * Single source of truth for the app's module pages.
 * Both the sidebar nav (client) and the page components read this so the two can
 * never drift. `href` is locale-relative — components prefix `/${locale}`.
 */
export type ModuleKey =
  | 'dashboard'
  | 'content'
  | 'inbox'
  | 'worklist'
  | 'agents'
  | 'campaigns'
  | 'leads'
  | 'attribution'
  | 'sales'
  | 'metrics'
  | 'analytics'
  | 'playbook'
  | 'notifications'
  | 'settings';

export interface AppModule {
  key: ModuleKey;
  href: string;
}

export const APP_MODULES: AppModule[] = [
  { key: 'dashboard', href: '/dashboard' },
  { key: 'content', href: '/content' },
  { key: 'inbox', href: '/inbox' },
  { key: 'worklist', href: '/worklist' },
  { key: 'agents', href: '/agents' },
  { key: 'campaigns', href: '/campaigns' },
  { key: 'leads', href: '/leads' },
  { key: 'attribution', href: '/attribution' },
  { key: 'sales', href: '/sales' },
  { key: 'metrics', href: '/metrics' },
  { key: 'analytics', href: '/analytics' },
  { key: 'playbook', href: '/playbook' },
  { key: 'notifications', href: '/notifications' },
  { key: 'settings', href: '/settings' },
];
