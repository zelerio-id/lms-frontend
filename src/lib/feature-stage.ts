import type { User } from './session';

/** How much of the product a Tenant's menus show (backend `Tenant.featureStage`). */
export const STAGES = [1, 2, 3, 4] as const;
export type FeatureStage = (typeof STAGES)[number];

export const ALL_FEATURES: FeatureStage = 4;

/** From this stage on a Tenant sees compliance: statuses, gaps and the compliance dashboard. */
export const COMPLIANCE_STAGE: FeatureStage = 3;

/** The first stage that shows each tenant page. A page not listed here always shows. */
const PAGE_STAGE: Record<string, FeatureStage> = {
  classes: 2,
  assessments: 2,
  sops: 2,
  actions: 3,
  compliance: 3,
  'gap-report': 3,
  'competency-matrix': 3,
  'credential-verification': 3,
  'evidence-export': 3,
  retention: 3,
  dispensations: 4,
  visitors: 4,
  kiosks: 4,
  'unit-classes': 4,
};

/** The stage of one of the user's Tenants. A session stored before stages existed shows everything. */
export function stageOf(user: User | undefined, tenantId: string): number {
  return user?.roles.find((grant) => grant.tenant?.id === tenantId)?.tenant?.featureStage ?? ALL_FEATURES;
}

/** Whether a tenant page's URL belongs in the menus at this stage. Menus only: the API decides access. */
export function pageInStage(url: string, stage: number): boolean {
  const page = /^\/tenants\/[^/]+\/([^/]+)/.exec(url)?.[1];
  return (page ? (PAGE_STAGE[page] ?? 1) : 1) <= stage;
}
