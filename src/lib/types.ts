export type Role = 'superadmin' | 'manager' | 'attendant';

export interface Base {
  id: string;
  station_id: string;
  updated_at: string;
  deleted?: boolean;
  dirty?: 0 | 1;
}

export interface Fuel extends Base { name: string; price: number; color: string }
export interface Tank extends Base { name: string; fuel_id: string; capacity: number; initial_volume: number; min_level: number }
export interface Pump extends Base { name: string }
export interface Nozzle extends Base { pump_id: string; name: string; fuel_id: string; tank_id: string; last_index: number }
export interface Delivery extends Base {
  tank_id: string; date: string; supplier: string; bl_number: string;
  volume_invoiced: number; volume_received: number; unit_cost: number;
}
export interface Dip extends Base { tank_id: string; date: string; volume_measured: number; volume_theoretical: number; note: string }
export interface Shift extends Base {
  attendant_id: string; attendant_name: string; opened_at: string; closed_at: string | null;
  status: 'open' | 'closed'; cash: number; card: number; coupons: number; note: string;
}
export interface Reading extends Base {
  shift_id: string; nozzle_id: string; nozzle_name: string; fuel_id: string; tank_id: string;
  price: number; index_start: number; index_end: number | null;
}
export interface Product extends Base {
  name: string; category: 'huile' | 'filtre' | 'consommable' | 'autre';
  unit: string; qty: number; min_qty: number; buy_price: number; sell_price: number;
}
export interface StockMove extends Base {
  product_id: string; type: 'in' | 'out_sale' | 'out_internal'; qty: number; unit_price: number; date: string; note: string;
}

export interface Station {
  id: string; name: string; city: string; owner: string; phone: string;
  currency: string; status: 'active' | 'suspended'; expires_at: string | null;
  created_at: string; updated_at?: string; dirty?: 0 | 1;
}

export interface Profile {
  id: string; station_id: string | null; role: Role; full_name: string; email: string; active: boolean;
  updated_at?: string;
}

export const SYNC_TABLES = [
  'fuels', 'tanks', 'pumps', 'nozzles', 'deliveries', 'dips', 'shifts', 'readings', 'products', 'stock_moves',
] as const;
export type TableName = (typeof SYNC_TABLES)[number];
