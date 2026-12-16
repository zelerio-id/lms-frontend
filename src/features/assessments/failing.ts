import type { Assessment } from '@/api/assessments';

type Result = Pick<Assessment, 'outcome' | 'assessedAt'> & { person: { id: string }; credentialType: { id: string } };

/** Per Credential type, the workers whose newest assessment for it is a fail. */
export function failingByType(assessments: readonly Result[]): Map<string, number> {
  const newest = new Map<string, Result>();
  for (const a of assessments) {
    const key = `${a.credentialType.id}:${a.person.id}`;
    const seen = newest.get(key);
    if (!seen || Date.parse(a.assessedAt) > Date.parse(seen.assessedAt)) newest.set(key, a);
  }
  const counts = new Map<string, number>();
  for (const a of newest.values()) if (a.outcome === 'FAILED') counts.set(a.credentialType.id, (counts.get(a.credentialType.id) ?? 0) + 1);
  return counts;
}
