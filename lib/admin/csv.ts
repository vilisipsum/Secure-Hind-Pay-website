// Quote every cell, neutralise leading spreadsheet control characters and
// preserve the original data in Postgres. Exported JSON is a single CSV field.
export function cell(value: unknown) {
  const raw = value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
  const text = /^[\s\uFEFF]*[=+\-@＝＋－＠\t\r\n]/u.test(raw) ? "'" + raw : raw;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function toCSV(columns: string[], rows: Record<string, unknown>[]) {
  return (
    "\uFEFF" +
    [
      columns.map(cell).join(","),
      ...rows.map((row) => columns.map((name) => cell(row[name])).join(",")),
    ].join("\r\n") +
    "\r\n"
  );
}
