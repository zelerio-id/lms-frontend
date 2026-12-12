import { describe, expect, it } from 'vitest';
import { depths, type Organisation } from './organisations';

const org = (id: string, parentId: string | null): Organisation => ({
  id,
  parentId,
  type: parentId ? 'SUBCONTRACTOR' : 'IUP_HOLDER',
  name: id,
  active: true,
  createdAt: '',
  updatedAt: '',
});

describe('depths', () => {
  it('counts levels from the top of the list', () => {
    const result = depths([org('root', null), org('a', 'root'), org('b', 'a'), org('c', 'root')]);
    expect(Object.fromEntries(result)).toEqual({ root: 0, a: 1, b: 2, c: 1 });
  });

  it('starts a branch at 0 when its parent is not in the list (a contractor admin subtree)', () => {
    const result = depths([org('bumi', 'hidden'), org('alpha', 'bumi')]);
    expect(Object.fromEntries(result)).toEqual({ bumi: 0, alpha: 1 });
  });
});
