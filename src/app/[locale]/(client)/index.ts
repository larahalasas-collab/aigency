/**
 * client-portal module barrel.
 * Route files (layout.tsx / portal/page.tsx) are wired by the Next.js App Router;
 * this barrel exports the module's reusable pieces.
 */
export { PortalDashboard } from './PortalDashboard';
export { getPortalStrings, type PortalStrings } from './strings';
