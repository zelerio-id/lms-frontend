import { describe, expect, it } from 'vitest';
import { failedRowsCsv } from './csv';

describe('failedRowsCsv', () => {
  it('keeps the template columns and appends the reasons', () => {
    const csv = failedRowsCsv(['Nomor induk', 'Nama'], [{ cells: { 'Nomor induk': 'BK-1', Nama: 'Budi, S.' }, errors: ['Site: tidak ditemukan', 'NIK: salah'] }]);
    expect(csv).toBe('﻿Nomor induk,Nama,Alasan\r\nBK-1,"Budi, S.",Site: tidak ditemukan; NIK: salah\r\n');
  });

  it('quotes quotes', () => {
    expect(failedRowsCsv(['A'], [{ cells: { A: 'a"b' }, errors: [] }])).toContain('"a""b"');
  });
});
