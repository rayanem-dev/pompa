import type { Reading, Shift, Delivery, Tank, Dip } from './types';

export const num = (v: unknown) => (typeof v === 'number' && isFinite(v) ? v : 0);

export const litres = (r: Pick<Reading, 'index_start' | 'index_end'>) =>
  r.index_end == null ? 0 : Math.max(0, r.index_end - r.index_start);

export const amount = (r: Reading) => litres(r) * r.price;

export function shiftTotals(shift: Shift, readings: Reading[]) {
  const mine = readings.filter((r) => r.shift_id === shift.id && !r.deleted);
  const l = mine.reduce((s, r) => s + litres(r), 0);
  const expected = mine.reduce((s, r) => s + amount(r), 0);
  const received = num(shift.cash) + num(shift.card) + num(shift.coupons);
  return { litres: l, expected, received, gap: received - expected };
}

/** Theoretical volume = initial + received deliveries − litres sold from nozzles linked to the tank. */
export function tankTheoretical(tank: Tank, deliveries: Delivery[], readings: Reading[], shifts: Shift[], until?: string) {
  const inb = deliveries
    .filter((d) => d.tank_id === tank.id && !d.deleted && (!until || d.date <= until))
    .reduce((s, d) => s + d.volume_received, 0);
  const closed = new Set(shifts.filter((s) => s.status === 'closed' && !s.deleted && (!until || (s.closed_at ?? '') <= until)).map((s) => s.id));
  const out = readings.filter((r) => r.tank_id === tank.id && !r.deleted && closed.has(r.shift_id)).reduce((s, r) => s + litres(r), 0);
  return tank.initial_volume + inb - out;
}

export function lastDip(tankId: string, dips: Dip[]) {
  return dips.filter((d) => d.tank_id === tankId && !d.deleted).sort((a, b) => b.date.localeCompare(a.date))[0];
}

export const toDay = (iso: string) => iso.slice(0, 10);
export const today = () => new Date().toISOString().slice(0, 10);
export const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
