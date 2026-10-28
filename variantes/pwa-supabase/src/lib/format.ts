let currency = 'DA';
let locale = 'fr-FR';
export const setFormat = (c: string, lng: string) => {
  currency = c;
  locale = lng === 'ar' ? 'ar-DZ-u-nu-latn' : 'fr-FR';
};
export const money = (v: number) => `${new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(v || 0)} ${currency}`;
export const vol = (v: number) => `${new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(v || 0)} L`;
export const dateTime = (iso: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso));
export const dateOnly = (iso: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(iso));

export function downloadCsv(name: string, rows: (string | number)[][]) {
  const esc = (c: string | number) => `"${String(c).replace(/"/g, '""')}"`;
  const blob = new Blob(['﻿' + rows.map((r) => r.map(esc).join(';')).join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
