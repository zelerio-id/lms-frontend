import type { CredentialCategory } from '@/api/credential-types';

export const GROUP_KEYS = ['induction', 'training', 'voc', 'permits', 'external', 'medical'] as const;
export type GroupKey = (typeof GROUP_KEYS)[number];

const GROUP_OF: Record<CredentialCategory, GroupKey> = {
  INDUCTION: 'induction',
  INTERNAL_TRAINING: 'training',
  VOC: 'voc',
  INTERNAL_PERMIT: 'permits',
  REGULATOR_CARD: 'permits',
  EXTERNAL_CERTIFICATE: 'external',
  MEDICAL: 'medical',
};

/** The non-empty groups in display order; inside a group active types come first, each in the order given. */
export function groupTypes<T extends { category: CredentialCategory; active: boolean }>(types: readonly T[]): { key: GroupKey; types: T[] }[] {
  return GROUP_KEYS.map((key) => ({
    key,
    types: types.filter((type) => GROUP_OF[type.category] === key).sort((a, b) => Number(b.active) - Number(a.active)),
  })).filter((group) => group.types.length > 0);
}
