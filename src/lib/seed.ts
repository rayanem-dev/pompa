import { db, uid, nowIso } from './db';
import type { Fuel, Tank, Pump, Nozzle, Shift, Reading, Delivery, Product, StockMove, Station, Profile, Dip } from './types';
import { daysAgo } from './calc';

export const DEMO_STATION = 'demo-station';

let seeding: Promise<void> | null = null;
export const seedDemoIfEmpty = () => (seeding ??= doSeed());

async function doSeed() {
  if ((await db.stations.count()) > 0) return;
  const sid = DEMO_STATION;
  const ts = nowIso();
  const base = { station_id: sid, updated_at: ts, dirty: 0 as const };

  await db.stations.bulkPut([
    { id: sid, name: 'Station Al Amal', city: 'Alger', owner: 'M. Benali', phone: '0550 00 00 00', currency: 'DA', status: 'active', expires_at: daysAgo(-365), created_at: ts },
    { id: 'demo-station-2', name: 'Station Le Phare', city: 'Oran', owner: 'Mme Haddad', phone: '0661 00 00 00', currency: 'DA', status: 'suspended', expires_at: daysAgo(10), created_at: ts },
  ] as Station[]);
  const profiles: Profile[] = [
    { id: 'u-super', station_id: null, role: 'superadmin', full_name: 'Super Admin', email: 'admin@pompa.app', active: true },
    { id: 'u-manager', station_id: sid, role: 'manager', full_name: 'Karim (Gérant)', email: 'karim@alamal.dz', active: true },
    { id: 'u-yacine', station_id: sid, role: 'attendant', full_name: 'Yacine', email: 'yacine@alamal.dz', active: true },
    { id: 'u-sofiane', station_id: sid, role: 'attendant', full_name: 'Sofiane', email: 'sofiane@alamal.dz', active: true },
  ];
  await db.profiles.bulkPut(profiles);

  const fuels: Fuel[] = [
    { id: 'f-gasoil', name: 'Gasoil', price: 29.01, color: '#0ea5e9', ...base },
    { id: 'f-sp', name: 'Essence super', price: 45.62, color: '#f97316', ...base },
    { id: 'f-sans', name: 'Essence sans plomb', price: 41.97, color: '#22c55e', ...base },
  ];
  const tanks: Tank[] = [
    { id: 't1', name: 'Cuve 1 – Gasoil', fuel_id: 'f-gasoil', capacity: 30000, initial_volume: 18000, min_level: 4000, ...base },
    { id: 't2', name: 'Cuve 2 – Super', fuel_id: 'f-sp', capacity: 20000, initial_volume: 9000, min_level: 3000, ...base },
    { id: 't3', name: 'Cuve 3 – Sans plomb', fuel_id: 'f-sans', capacity: 20000, initial_volume: 12000, min_level: 3000, ...base },
  ];
  const pumps: Pump[] = [
    { id: 'p1', name: 'Pompe 1', ...base },
    { id: 'p2', name: 'Pompe 2', ...base },
  ];
  const nozzles: Nozzle[] = [
    { id: 'n1', pump_id: 'p1', name: 'P1 – Gasoil', fuel_id: 'f-gasoil', tank_id: 't1', last_index: 0, ...base },
    { id: 'n2', pump_id: 'p1', name: 'P1 – Super', fuel_id: 'f-sp', tank_id: 't2', last_index: 0, ...base },
    { id: 'n3', pump_id: 'p2', name: 'P2 – Gasoil', fuel_id: 'f-gasoil', tank_id: 't1', last_index: 0, ...base },
    { id: 'n4', pump_id: 'p2', name: 'P2 – Sans plomb', fuel_id: 'f-sans', tank_id: 't3', last_index: 0, ...base },
  ];

  // 7 days of closed shifts with plausible sales and small gaps
  const shifts: Shift[] = [];
  const readings: Reading[] = [];
  const attendants = [profiles[2], profiles[3]];
  for (let d = 7; d >= 1; d--) {
    for (let k = 0; k < 2; k++) {
      const a = attendants[k];
      const day = daysAgo(d);
      const id = uid();
      let expected = 0;
      for (const n of nozzles) {
        const f = fuels.find((x) => x.id === n.fuel_id)!;
        const sold = Math.round(250 + Math.random() * 450);
        const r: Reading = {
          id: uid(), shift_id: id, nozzle_id: n.id, nozzle_name: n.name, fuel_id: n.fuel_id, tank_id: n.tank_id,
          price: f.price, index_start: n.last_index, index_end: n.last_index + sold, ...base,
        };
        n.last_index += sold;
        expected += sold * f.price;
        readings.push(r);
      }
      const gap = Math.random() < 0.3 ? -Math.round(Math.random() * 600) : 0;
      const total = Math.round(expected + gap);
      const card = Math.round(total * 0.2);
      shifts.push({
        id, attendant_id: a.id, attendant_name: a.full_name,
        opened_at: `${day}T${k ? '14' : '06'}:00:00.000Z`, closed_at: `${day}T${k ? '22' : '14'}:00:00.000Z`,
        status: 'closed', cash: total - card - 1000, card, coupons: 1000, note: '', ...base,
      });
    }
  }
  const deliveries: Delivery[] = [
    { id: uid(), tank_id: 't1', date: daysAgo(5), supplier: 'Naftal', bl_number: 'BL-10452', volume_invoiced: 10000, volume_received: 9960, unit_cost: 25, ...base },
    { id: uid(), tank_id: 't2', date: daysAgo(3), supplier: 'Naftal', bl_number: 'BL-10488', volume_invoiced: 8000, volume_received: 8000, unit_cost: 40, ...base },
  ];
  const dips: Dip[] = [
    { id: uid(), tank_id: 't3', date: daysAgo(1), volume_measured: 8500, volume_theoretical: 8650, note: '', ...base },
  ];
  const products: Product[] = [
    { id: 'pr1', name: 'Huile moteur 5W30 (1 L)', category: 'huile', unit: 'bidon', qty: 24, min_qty: 10, buy_price: 900, sell_price: 1250, ...base },
    { id: 'pr2', name: 'Huile moteur 15W40 (5 L)', category: 'huile', unit: 'bidon', qty: 4, min_qty: 6, buy_price: 3200, sell_price: 4200, ...base },
    { id: 'pr3', name: 'Filtre à huile', category: 'filtre', unit: 'pièce', qty: 15, min_qty: 5, buy_price: 350, sell_price: 600, ...base },
    { id: 'pr4', name: 'Filtre à air', category: 'filtre', unit: 'pièce', qty: 3, min_qty: 5, buy_price: 500, sell_price: 850, ...base },
    { id: 'pr5', name: 'Liquide de refroidissement', category: 'consommable', unit: 'bidon', qty: 12, min_qty: 5, buy_price: 450, sell_price: 700, ...base },
  ];
  const moves: StockMove[] = [
    { id: uid(), product_id: 'pr1', type: 'out_sale', qty: 3, unit_price: 1250, date: daysAgo(1), note: '', ...base },
  ];
  await db.transaction('rw', db.tables, async () => {
    await db.fuels.bulkPut(fuels); await db.tanks.bulkPut(tanks); await db.pumps.bulkPut(pumps);
    await db.nozzles.bulkPut(nozzles); await db.shifts.bulkPut(shifts); await db.readings.bulkPut(readings);
    await db.deliveries.bulkPut(deliveries); await db.dips.bulkPut(dips); await db.products.bulkPut(products);
    await db.stock_moves.bulkPut(moves);
  });
}
