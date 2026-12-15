import { describe, expect, it } from 'vitest';
import { GAP_REASON_LABELS, narrowingText, requirementBadgeVariant, REQUIREMENT_STATE_LABELS } from './requirements';

describe('narrowingText', () => {
  it('says everything when nothing narrows it', () => {
    expect(narrowingText({ area: null, unitClass: null })).toBe('Semua area, semua kelas unit');
  });

  it('names the Area and Unit class it is narrowed to', () => {
    expect(narrowingText({ area: { name: 'Pit 1' }, unitClass: null })).toBe('Area Pit 1, semua kelas unit');
    expect(narrowingText({ area: null, unitClass: { name: 'HD 785' } })).toBe('Semua area, kelas unit HD 785');
    expect(narrowingText({ area: { name: 'Pit 1' }, unitClass: { name: 'HD 785' } })).toBe('Area Pit 1, kelas unit HD 785');
  });
});

describe('labels', () => {
  it('calls a Requirement before its date "akan wajib"', () => {
    expect(REQUIREMENT_STATE_LABELS.UPCOMING).toBe('Akan wajib');
    expect(requirementBadgeVariant('UPCOMING')).toBe('secondary');
    expect(requirementBadgeVariant('IN_FORCE')).toBe('outline');
    expect(requirementBadgeVariant('INACTIVE')).toBe('outline');
  });

  it('has a label for every reason', () => {
    expect(Object.keys(GAP_REASON_LABELS).sort()).toEqual(['EXPIRED', 'MISSING', 'PENDING', 'SUSPENDED']);
  });
});
