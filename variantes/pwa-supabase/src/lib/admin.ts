import { db, uid, nowIso } from './db';
import { supabase, CLOUD } from './supabase';
import type { Station, Profile, Role } from './types';

export interface NewStation {
  name: string; city: string; owner: string; phone: string; currency: string; expires_at: string | null;
  manager_name: string; manager_email: string; manager_password: string;
}
export interface NewUser { email: string; full_name: string; password: string; role: Role; station_id: string }

export async function listStations(): Promise<Station[]> {
  if (!CLOUD) return db.stations.toArray();
  const { data, error } = await supabase!.from('stations').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data as Station[];
}

export async function updateStation(id: string, patch: Partial<Station>) {
  const next = { ...patch, updated_at: nowIso() };
  if (!CLOUD) { await db.stations.update(id, next); return; }
  const { error } = await supabase!.from('stations').update(next).eq('id', id);
  if (error) throw error;
}

export async function createUser(u: NewUser) {
  if (!CLOUD) {
    await db.profiles.put({ id: uid(), station_id: u.station_id, role: u.role, full_name: u.full_name, email: u.email, active: true });
    return;
  }
  const { data, error } = await supabase!.functions.invoke('create-user', { body: u });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
}

export async function createStation(n: NewStation) {
  const id = uid();
  const station: Station = {
    id, name: n.name, city: n.city, owner: n.owner, phone: n.phone, currency: n.currency,
    status: 'active', expires_at: n.expires_at, created_at: nowIso(),
  };
  if (!CLOUD) await db.stations.put(station);
  else {
    const { error } = await supabase!.from('stations').insert(station);
    if (error) throw error;
  }
  await createUser({ email: n.manager_email, full_name: n.manager_name, password: n.manager_password, role: 'manager', station_id: id });
  return id;
}

export async function setUserActive(id: string, active: boolean) {
  if (!CLOUD) { await db.profiles.update(id, { active }); return; }
  const { error } = await supabase!.from('profiles').update({ active }).eq('id', id);
  if (error) throw error;
  await db.profiles.update(id, { active });
}

export async function listStationUsers(stationId: string): Promise<Profile[]> {
  if (!CLOUD) return db.profiles.where('station_id').equals(stationId).toArray();
  const { data, error } = await supabase!.from('profiles').select('*').eq('station_id', stationId);
  if (error) throw error;
  return data as Profile[];
}
