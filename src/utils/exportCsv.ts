function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let str = String(value);
  // Prevent CSV formula injection when opened in spreadsheet apps like Excel
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export interface CsvColumnSpec<T> {
  header: string;
  value: (row: T, index: number) => unknown;
}

export interface CsvExportOptions {
  /** Prepend continuous S.No column when not already supplied (defaults to true). */
  includeSerialNumber?: boolean;
  /** 1-based starting serial number matching the active table page (defaults to 1). */
  startNumber?: number;
}

/** Downloads an array of rows as a UTF-8 BOM CSV file readable cleanly in Excel. */
export function exportRowsToCsv<T>(
  filename: string,
  rows: readonly T[],
  columns: readonly CsvColumnSpec<T>[],
  options: CsvExportOptions = {}
): void {
  if (typeof document === 'undefined') return;
  const { includeSerialNumber = true, startNumber = 1 } = options;
  const hasSerialColumn = columns.some(
    (c) => c.header.trim().toLowerCase() === 's.no'
  );
  const effectiveColumns: CsvColumnSpec<T>[] =
    includeSerialNumber && !hasSerialColumn
      ? [
          {
            header: 'S.No',
            value: (_row, index) => startNumber + index,
          },
          ...columns,
        ]
      : [...columns];

  const headerLine = effectiveColumns.map((c) => escapeCsvCell(c.header)).join(',');
  const dataLines = rows.map((row, rowIndex) =>
    effectiveColumns.map((c) => escapeCsvCell(c.value(row, rowIndex))).join(',')
  );
  const csvContent = `\uFEFF${[headerLine, ...dataLines].join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
