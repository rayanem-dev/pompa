import { useSyncExternalStore } from 'react';
import { db, getMeta, setMeta } from './db';
import { supabase, CLOUD } from './supabase';
import { SYNC_TABLES } from './types';
import type { Station, Profile } from './types';

interface SyncState { online: boolean; syncing: boolean; last: string | null; pending: number; error: string | null }
let state: SyncState = { online: navigator.onLine, syncing: false, last: null, pending: 0, error: null };
const listeners = new Set<() => void>();
const set = (p: Partial<SyncState>) => { state = { ...state, ...p }; listeners.forEach((l) => l()); };
export const useSync = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state);

export async function countPending() {
  let n = 0;
  for (const t of SYNC_TABLES) n += await db.table(t).where('dirty').equals(1).count();
  set({ pending: n });
  return n;
}

let running = false;
export async function syncNow(stationId: string | null) {
  if (!CLOUD || !supabase || !stationId || running || !navigator.onLine) return;
  running = true;
  set({ syncing: true, error: null });
  try {
    // station & team (read only)
    const st = await supabase.from('stations').select('*').eq('id', stationId).maybeSingle();
    if (st.data) await db.stations.put(st.data as Station);
    const pr = await supabase.from('profiles').select('*').eq('station_id', stationId);
    if (pr.data) await db.profiles.bulkPut(pr.data as Profile[]);

    for (const t of SYNC_TABLES) {
      const table = db.table(t);
      const dirty = await table.where('dirty').equals(1).toArray();
      if (dirty.length) {
        const payload = dirty.map(({ dirty: _d, ...r }) => r);
        const { error } = await supabase.from(t).upsert(payload, { onConflict: 'id' });
        if (error) throw new Error(`${t}: ${error.message}`);
        await db.transaction('rw', table, async () => {
          for (const r of dirty) {
            const cur = await table.get(r.id);
            if (cur && cur.updated_at === r.updated_at) await table.update(r.id, { dirty: 0 });
          }
        });
      }
      const since = (await getMeta(`cursor:${t}`)) ?? '1970-01-01T00:00:00Z';
      let cursor = since;
      for (;;) {
        const { data, error } = await supabase.from(t).select('*').gt('server_at', cursor).order('server_at').limit(500);
        if (error) throw new Error(`${t}: ${error.message}`);
        if (!data?.length) break;
        for (const r of data as any[]) {
          const { server_at, ...row } = r;
          const cur = await table.get(row.id);
          if (!cur || (cur.dirty !== 1 && cur.updated_at <= row.updated_at) || (cur.dirty === 1 && cur.updated_at < row.updated_at)) {
            await table.put({ ...row, dirty: 0 });
          }
          cursor = server_at;
        }
        if (data.length < 500) break;
      }
      if (cursor !== since) await setMeta(`cursor:${t}`, cursor);
    }
    set({ last: new Date().toISOString() });
  } catch (e) {
    set({ error: (e as Error).message });
  } finally {
    running = false;
    set({ syncing: false });
    countPending();
  }
}

export function startAutoSync(getStation: () => string | null) {
  let timer: number | undefined;
  const run = () => syncNow(getStation());
  const debounced = () => { countPending(); window.clearTimeout(timer); timer = window.setTimeout(run, 1500); };
  const onOnline = () => { set({ online: true }); run(); };
  const onOffline = () => set({ online: false });
  window.addEventListener('pompa:dirty', debounced);
  window.addEventListener('online', onOnline);
  window.addEventListener('offline', onOffline);
  const iv = window.setInterval(run, 30000);
  run();
  countPending();
  return () => {
    window.removeEventListener('pompa:dirty', debounced);
    window.removeEventListener('online', onOnline);
    window.removeEventListener('offline', onOffline);
    window.clearInterval(iv);
  };
}
