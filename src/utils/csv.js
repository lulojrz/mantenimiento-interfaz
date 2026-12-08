const FORMULA_PREFIX = /^[\s\u0000-\u001f\u007f-\u009f\uFEFF]*[=+\-@]/;

export function escapeCsvCell(value) {
  const cell = String(value ?? "");
  const safeCell = FORMULA_PREFIX.test(cell) ? `'${cell}` : cell;
  return `"${safeCell.replace(/"/g, '""')}"`;
}
