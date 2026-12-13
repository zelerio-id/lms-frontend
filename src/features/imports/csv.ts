/** One CSV cell, quoted when it holds a comma, quote or line break. */
const cell = (value: string) => (/[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

/** The failed rows as a CSV in the template's columns plus the reasons, so it can be fixed and sent again. */
export function failedRowsCsv(headers: string[], rows: { cells: Record<string, string>; errors: string[] }[]): string {
  const lines = [[...headers, 'Alasan'].map(cell).join(',')];
  for (const row of rows) {
    lines.push([...headers.map((header) => row.cells[header] ?? ''), row.errors.join('; ')].map(cell).join(','));
  }
  // The BOM makes Excel read the file as UTF-8.
  return `﻿${lines.join('\r\n')}\r\n`;
}
