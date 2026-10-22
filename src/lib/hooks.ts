import { useLiveQuery } from 'dexie-react-hooks';
import { db, live } from './db';

/** Live (auto-refreshing) local data. Tables are small enough per station to be loaded whole. */
export function useData() {
  const fuels = live(useLiveQuery(() => db.fuels.toArray(), []));
  const tanks = live(useLiveQuery(() => db.tanks.toArray(), []));
  const pumps = live(useLiveQuery(() => db.pumps.toArray(), []));
  const nozzles = live(useLiveQuery(() => db.nozzles.toArray(), []));
  const deliveries = live(useLiveQuery(() => db.deliveries.toArray(), []));
  const dips = live(useLiveQuery(() => db.dips.toArray(), []));
  const shifts = live(useLiveQuery(() => db.shifts.toArray(), []));
  const readings = live(useLiveQuery(() => db.readings.toArray(), []));
  const products = live(useLiveQuery(() => db.products.toArray(), []));
  const moves = live(useLiveQuery(() => db.stock_moves.toArray(), []));
  const profiles = useLiveQuery(() => db.profiles.toArray(), []) ?? [];
  return { fuels, tanks, pumps, nozzles, deliveries, dips, shifts, readings, products, moves, profiles };
}
