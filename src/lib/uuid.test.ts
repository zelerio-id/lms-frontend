import { describe, expect, it } from 'vitest';
import { isUuid } from './uuid';

describe('isUuid', () => {
  it('accepts v4 and v7 ids', () => {
    expect(isUuid('01a26f0c-2292-76e8-bfcb-c720bf3e9136')).toBe(true);
    expect(isUuid('3f2b8c1e-5d4a-4b6f-9a7e-1c2d3e4f5a6b')).toBe(true);
  });

  it('rejects anything else', () => {
    expect(isUuid('')).toBe(false);
    expect(isUuid('not-a-uuid')).toBe(false);
    expect(isUuid('01a26f0c-2292-76e8-bfcb-c720bf3e913')).toBe(false);
  });
});
