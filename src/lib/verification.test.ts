import { describe, expect, it } from 'vitest';
import { pdfBlobUrl, svgDataUrl, verifyPath, VERIFICATION_LABELS } from './verification';

describe('verification', () => {
  it('labels every colour in words, not just by colour', () => {
    for (const label of Object.values(VERIFICATION_LABELS)) expect(label.title.length).toBeGreaterThan(3);
  });

  it('builds the link a QR opens', () => {
    expect(verifyPath('abc_DEF-123')).toBe('/verify/abc_DEF-123');
  });

  it('turns an SVG into an image source', () => {
    expect(svgDataUrl('<svg a="1"/>')).toBe('data:image/svg+xml;charset=utf-8,%3Csvg%20a%3D%221%22%2F%3E');
  });

  it('makes a blob link from base64 PDF bytes', () => {
    expect(pdfBlobUrl(btoa('%PDF-1.7'))).toMatch(/^blob:/);
  });
});
