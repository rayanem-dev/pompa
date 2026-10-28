import Dexie, { type Table } from 'dexie';
import type {
  Fuel, Tank, Pump, Nozzle, Delivery, Dip, Shift, Reading, Product, StockMove, Station, Profile, TableName, Base,
} from './types';

class PompaDB extends Dexie {
  fuels!: Table<Fuel, string>;
  tanks!: Table<Tank, string>;
  pumps!: Table<Pump, string>;
  nozzles!: Table<Nozzle, string>;
  deliveries!: Table<Delivery, string>;
  dips!: Table<Dip, string>;
  shifts!: Table<Shift, string>;
  readings!: Table<Reading, string>;
  products!: Table<Product, string>;
  stock_moves!: Table<StockMove, string>;
  stations!: Table<Station, string>;
  profiles!: Table<Profile, string>;
  meta!: Table<{ key: string; value: string }, string>;

  constructor() {
    super('pompa');
    const common = 'id, station_id, dirty, updated_at';
    this.version(1).stores({
      fuels: common,
      tanks: common,
      pumps: common,
      nozzles: `${common}, pump_id`,
      deliveries: `${common}, tank_id, date`,
      dips: `${common}, tank_id, date`,
      shifts: `${common}, status, attendant_id, opened_at`,
      readings: `${common}, shift_id`,
      products: common,
      stock_moves: `${common}, product_id, date`,
      stations: 'id',
      profiles: 'id, station_id',
      meta: 'key',
    });
  }
}

export const db = new PompaDB();

export const uid = () => crypto.randomUUID();
export const nowIso = () => new Date().toISOString();

type Writable<T> = Omit<T, keyof Base> & Partial<Base>;

/** Insert or update a record, flagging it for synchronisation. */
export async function save<T extends Base>(table: TableName, stationId: string, data: Writable<T> & { id?: string }): Promise<string> {
  const id = data.id ?? uid();
  const row = { ...data, id, station_id: stationId, updated_at: nowIso(), dirty: 1 as const };
  await (db.table(table) as Table<T, string>).put(row as unknown as T);
  window.dispatchEvent(new Event('pompa:dirty'));
  return id;
}

/** Soft delete so the deletion can propagate to the server. */
export async function remove(table: TableName, id: string) {
  await db.table(table).update(id, { deleted: true, dirty: 1, updated_at: nowIso() });
  window.dispatchEvent(new Event('pompa:dirty'));
}

export const live = <T extends { deleted?: boolean }>(rows: T[] | undefined): T[] => (rows ?? []).filter((r) => !r.deleted);

export async function getMeta(key: string) {
  return (await db.meta.get(key))?.value;
}
export async function setMeta(key: string, value: string) {
  await db.meta.put({ key, value });
}

export async function wipeLocal() {
  await Promise.all(db.tables.map((t) => t.clear()));
}
