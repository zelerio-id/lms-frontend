import { expect, test } from 'vitest';
import { positionFamily, unitKind } from './kinds';

test.each([
  ['Operator Dump Truck', 'operators'],
  ['Driver Light Vehicle', 'operators'],
  ['Mekanik Alat Berat', 'technical'],
  ['Electrician', 'technical'],
  ['Pengawas Lapangan', 'supervision'],
  ['Petugas K3', 'supervision'],
  ['Helper', 'other'],
])('position %s is %s', (name, family) => {
  expect(positionFamily(name)).toBe(family);
});

test.each([
  ['Bulldozer', 'dozer'],
  ['Excavator 40-100 ton', 'excavator'],
  ['Light Vehicle', 'light'],
  ['Dump Truck', 'truck'],
  ['Water Truck', 'water'],
  ['HD 785', 'truck'],
])('unit class %s is drawn as %s', (name, kind) => {
  expect(unitKind(name)).toBe(kind);
});
