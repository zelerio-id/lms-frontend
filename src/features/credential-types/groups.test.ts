import { expect, test } from 'vitest';
import { groupTypes } from './groups';

test('groups in display order, permits with regulator cards, inactive last, empty groups left out', () => {
  const groups = groupTypes([
    { name: 'SIO', category: 'REGULATOR_CARD', active: false },
    { name: 'MCU', category: 'MEDICAL', active: true },
    { name: 'SIMPER', category: 'INTERNAL_PERMIT', active: true },
    { name: 'Induksi', category: 'INDUCTION', active: true },
  ] as const);
  expect(groups.map((g) => [g.key, g.types.map((t) => t.name)])).toEqual([
    ['induction', ['Induksi']],
    ['permits', ['SIMPER', 'SIO']],
    ['medical', ['MCU']],
  ]);
});
