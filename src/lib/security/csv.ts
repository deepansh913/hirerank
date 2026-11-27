// CSV helpers with protection against spreadsheet formula injection.

/** Prefix dangerous leading characters so Excel/Sheets treat the value as text. */
export function sanitizeCsvCell(value: unknown): string {
  let s: string;
  if (value === null || value === undefined) s = "";
  else if (value instanceof Date) s = value.toISOString();
  else if (typeof value === "object") s = JSON.stringify(value);
  else s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return s;
}

export function toCsv(headers: string[], rows: unknown[][]): string {
  const escape = (cell: unknown) => {
    const s = sanitizeCsvCell(cell);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.map(escape).join(",")];
  for (const row of rows) lines.push(row.map(escape).join(","));
  return lines.join("\r\n") + "\r\n";
}
