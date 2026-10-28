import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { db, wipeLocal } from './db';
import { supabase, CLOUD } from './supabase';
import { seedDemoIfEmpty } from './seed';
import { startAutoSync, syncNow, countPending } from './sync';
import type { Profile, Station } from './types';
import { setFormat } from './format';
import i18n from './i18n';

interface AuthCtx {
  user: Profile | null;
  station: Station | null;
  loading: boolean;
  blocked: 'suspended' | 'expired' | null;
  signInDemo: (id: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}
const Ctx = createContext<AuthCtx>(null!);
export const useAuth = () => useContext(Ctx);

const PROFILE_KEY = 'pompa_profile';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [station, setStation] = useState<Station | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = async (p: Profile | null) => {
    setUser(p);
    if (p) localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); else localStorage.removeItem(PROFILE_KEY);
    setLoading(false);
  };

  useEffect(() => {
    (async () => {
      if (!CLOUD) {
        await seedDemoIfEmpty();
        const id = localStorage.getItem('pompa_demo_user');
        await loadProfile(id ? (await db.profiles.get(id)) ?? null : null);
        return;
      }
      const { data } = await supabase!.auth.getSession();
      if (!data.session) return loadProfile(null);
      if (navigator.onLine) {
        const { data: p } = await supabase!.from('profiles').select('*').eq('id', data.session.user.id).maybeSingle();
        if (p) return loadProfile(p as Profile);
      }
      const cached = localStorage.getItem(PROFILE_KEY);
      loadProfile(cached ? JSON.parse(cached) : null);
    })();
  }, []);

  // keep station row live from local DB
  useEffect(() => {
    if (!user?.station_id) { setStation(null); return; }
    let stop = false;
    const refresh = async () => { const s = await db.stations.get(user.station_id!); if (!stop) setStation(s ?? null); };
    refresh();
    const iv = setInterval(refresh, 4000);
    return () => { stop = true; clearInterval(iv); };
  }, [user]);

  useEffect(() => {
    if (!user?.station_id) return;
    return startAutoSync(() => user.station_id);
  }, [user]);

  useEffect(() => { if (station) setFormat(station.currency, i18n.language); }, [station]);

  const blocked: AuthCtx['blocked'] =
    user?.role === 'superadmin' || !station ? null
      : station.status === 'suspended' ? 'suspended'
      : station.expires_at && station.expires_at < new Date().toISOString().slice(0, 10) ? 'expired' : null;

  const value: AuthCtx = {
    user, station, loading, blocked,
    signInDemo: async (id) => { localStorage.setItem('pompa_demo_user', id); await loadProfile((await db.profiles.get(id)) ?? null); },
    signIn: async (email, password) => {
      const { data, error } = await supabase!.auth.signInWithPassword({ email, password });
      if (error) return error.message;
      const { data: p } = await supabase!.from('profiles').select('*').eq('id', data.user.id).maybeSingle();
      if (!p || !(p as Profile).active) { await supabase!.auth.signOut(); return 'Compte désactivé ou introuvable.'; }
      await loadProfile(p as Profile);
      return null;
    },
    signOut: async () => {
      if (CLOUD) {
        // push what is pending, then clear local data so another station never sees it
        await syncNow(user?.station_id ?? null);
        if ((await countPending()) === 0) { await wipeLocal(); localStorage.removeItem(PROFILE_KEY); }
        await supabase!.auth.signOut();
      } else localStorage.removeItem('pompa_demo_user');
      await loadProfile(null);
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
