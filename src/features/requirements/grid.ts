import type { Requirement } from '@/api/requirements';
import type { RequirementState } from '@/lib/requirements';

export interface GridCell {
  /** The strongest state among the rules in this cell. */
  state: RequirementState;
  /** True when no rule in that state covers the whole Position: all are narrowed to an Area or Unit class. */
  narrowed: boolean;
}

export interface SiteGrid {
  id: string;
  name: string;
  positions: { id: string; name: string }[];
  credentialTypes: { id: string; name: string }[];
  /** Keyed by `cellKey`. */
  cells: Map<string, GridCell>;
}

export const cellKey = (positionId: string, credentialTypeId: string) => `${positionId}:${credentialTypeId}`;

const STRENGTH: Record<RequirementState, number> = { INACTIVE: 0, UPCOMING: 1, IN_FORCE: 2 };

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

/** Rules as one Position by Credential type grid per Site. */
export function siteGrids(rules: readonly Requirement[]): SiteGrid[] {
  const sites = new Map<string, { name: string; rules: Requirement[] }>();
  for (const rule of rules) {
    const site = sites.get(rule.site.id) ?? { name: rule.site.name, rules: [] };
    site.rules.push(rule);
    sites.set(rule.site.id, site);
  }
  return [...sites]
    .map(([id, site]) => {
      const positions = new Map(site.rules.map((rule) => [rule.position.id, rule.position]));
      const types = new Map(site.rules.map((rule) => [rule.credentialType.id, rule.credentialType]));
      const cells = new Map<string, GridCell>();
      for (const rule of site.rules) {
        const key = cellKey(rule.position.id, rule.credentialType.id);
        const narrowed = !!(rule.area || rule.unitClass);
        const cell = cells.get(key);
        if (!cell || STRENGTH[rule.state] > STRENGTH[cell.state]) cells.set(key, { state: rule.state, narrowed });
        else if (rule.state === cell.state && !narrowed) cell.narrowed = false;
      }
      return {
        id,
        name: site.name,
        positions: [...positions.values()].sort(byName),
        credentialTypes: [...types.values()].sort(byName),
        cells,
      };
    })
    .sort(byName);
}
