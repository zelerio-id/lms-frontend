import { describe, expect, it } from 'vitest';
import { ATTACHMENT_MAX_BYTES, attachmentProblem, formatBytes } from './attachments';

describe('attachmentProblem', () => {
  it('accepts PDF and images up to the size limit', () => {
    expect(attachmentProblem({ type: 'application/pdf', size: 1 })).toBeNull();
    expect(attachmentProblem({ type: 'image/png', size: ATTACHMENT_MAX_BYTES })).toBeNull();
  });

  it('refuses other types, empty files and oversize files', () => {
    expect(attachmentProblem({ type: 'text/plain', size: 10 })).toMatch(/PDF/);
    expect(attachmentProblem({ type: '', size: 10 })).toMatch(/PDF/);
    expect(attachmentProblem({ type: 'application/pdf', size: 0 })).toMatch(/kosong/);
    expect(attachmentProblem({ type: 'image/jpeg', size: ATTACHMENT_MAX_BYTES + 1 })).toMatch(/10 MB/);
  });
});

describe('formatBytes', () => {
  it('scales to KB and MB', () => {
    expect(formatBytes(559)).toBe('559 B');
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(1536)).toBe('1,5 KB');
    expect(formatBytes(3 * 1024 * 1024)).toBe('3 MB');
  });
});
