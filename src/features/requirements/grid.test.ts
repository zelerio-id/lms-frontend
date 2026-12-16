import { expect, test } from 'vitest';
import type { Requirement } from '@/api/requirements';
import { cellKey, siteGrids } from './grid';

const rule = (site: string, position: string, type: string, state: Requirement['state'], area?: string) =>
  ({
    site: { id: site, name: site },
    position: { id: position, name: position },
    credentialType: { id: type, name: type },
    area: area ? { id: area, name: area } : null,
    unitClass: null,
    state,
  }) as Requirement;

test('one grid per site, with only the positions and types it uses', () => {
  const grids = siteGrids([rule('B', 'Helper', 'MCU', 'IN_FORCE'), rule('A', 'Driver', 'SIMPER', 'IN_FORCE')]);
  expect(grids.map((grid) => [grid.name, grid.positions.map((p) => p.name), grid.credentialTypes.map((c) => c.name)])).toEqual([
    ['A', ['Driver'], ['SIMPER']],
    ['B', ['Helper'], ['MCU']],
  ]);
});

test('the strongest state wins a cell, whatever the order', () => {
  const rules = [rule('A', 'Driver', 'MCU', 'INACTIVE'), rule('A', 'Driver', 'MCU', 'IN_FORCE'), rule('A', 'Driver', 'MCU', 'UPCOMING')];
  for (const order of [rules, [...rules].reverse()]) {
    expect(siteGrids(order)[0]!.cells.get(cellKey('Driver', 'MCU'))?.state).toBe('IN_FORCE');
  }
});

test('a cell is narrowed only while no rule of its state covers everything', () => {
  const narrow = rule('A', 'Driver', 'MCU', 'IN_FORCE', 'Pit');
  const whole = rule('A', 'Driver', 'MCU', 'IN_FORCE');
  const cell = (rules: Requirement[]) => siteGrids(rules)[0]!.cells.get(cellKey('Driver', 'MCU'));
  expect(cell([narrow])?.narrowed).toBe(true);
  expect(cell([narrow, whole])?.narrowed).toBe(false);
  expect(cell([whole, narrow])?.narrowed).toBe(false);
});
