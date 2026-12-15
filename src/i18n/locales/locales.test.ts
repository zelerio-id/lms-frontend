import { describe, expect, it } from 'vitest';
import { en } from './en';
import { id } from './id';

type Tree = { [key: string]: string | Tree };

function leaves(tree: Tree, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out[path] = value;
    else Object.assign(out, leaves(value, path));
  }
  return out;
}

const placeholders = (text: string) => [...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]).sort();

const base = (key: string) => key.replace(/_(zero|one|two|few|many|other)$/, '');

describe('locales', () => {
  const idLeaves = leaves(id as Tree);
  const enLeaves = leaves(en as Tree);

  it('have the same keys in both languages', () => {
    expect([...new Set(Object.keys(enLeaves).map(base))].sort()).toEqual([...new Set(Object.keys(idLeaves).map(base))].sort());
  });

  it('leave no text empty', () => {
    for (const [key, text] of [...Object.entries(idLeaves), ...Object.entries(enLeaves)]) {
      expect(text.trim(), key).not.toBe('');
    }
  });

  it('use the same placeholders in both languages', () => {
    for (const [key, text] of Object.entries(idLeaves)) {
      expect(placeholders(enLeaves[key] ?? ''), key).toEqual(placeholders(text));
    }
  });
});
