/* Shared CSV helper — builds a CSV string and triggers download as a Blob.
 *
 *   const cols = [
 *     { key: "number", header: "Order #" },
 *     { key: "total",  header: "Total (₹)", format: (v) => v.toFixed(0) },
 *   ];
 *   downloadCsv("orders.csv", rows, cols);
 */

function escapeCell(value) {
  if (value == null) return "";
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsv(rows, columns) {
  const header = columns.map((c) => escapeCell(c.header)).join(",");
  const lines = rows.map((r) =>
    columns.map((c) => {
      const raw = typeof c.key === "function" ? c.key(r) : r[c.key];
      const formatted = c.format ? c.format(raw, r) : raw;
      return escapeCell(formatted);
    }).join(",")
  );
  return [header, ...lines].join("\n");
}

export function downloadCsv(filename, rows, columns) {
  if (typeof window === "undefined") return;
  const csv = toCsv(rows, columns);
  const blob = new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
