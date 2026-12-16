/**
 * Positions and Unit classes are only names, so how they are grouped and drawn
 * is read from the name. A name nothing matches still shows, under the fallback.
 */

export const POSITION_FAMILIES = ['operators', 'technical', 'supervision', 'other'] as const;
export type PositionFamily = (typeof POSITION_FAMILIES)[number];

const POSITION_WORDS: [PositionFamily, RegExp][] = [
  // Before the operators: a "Pengawas Operator" supervises.
  ['supervision', /\b(pengawas|supervisor|foreman|mandor|superintendent|manager|manajer|k3|hse|she|safety)\b/i],
  ['technical', /\b(mekanik|mechanic|electrician|listrik|elektrik|teknisi|technician|welder|las|engineer)\b/i],
  ['operators', /\b(operator|driver|sopir|supir|pengemudi)\b/i],
];

export function positionFamily(name: string): PositionFamily {
  return POSITION_WORDS.find(([, words]) => words.test(name))?.[0] ?? 'other';
}

export type UnitKind = 'dozer' | 'excavator' | 'water' | 'fuel' | 'forklift' | 'bus' | 'crane' | 'light' | 'truck';

const UNIT_WORDS: [UnitKind, RegExp][] = [
  ['dozer', /dozer|grader|compactor|tractor|traktor/i],
  ['excavator', /excavator|ekskavator|backhoe|loader|shovel/i],
  ['water', /water|\bair\b/i],
  ['fuel', /fuel|solar|bbm/i],
  ['forklift', /forklift/i],
  ['bus', /\bbus\b/i],
  ['crane', /crane|derek|drill|bor\b/i],
  ['light', /light vehicle|\blv\b|pick ?up|\bmobil\b/i],
];

export function unitKind(name: string): UnitKind {
  return UNIT_WORDS.find(([, words]) => words.test(name))?.[0] ?? 'truck';
}
