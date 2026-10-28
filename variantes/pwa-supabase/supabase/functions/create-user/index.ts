// Edge Function : crée un compte (gérant ou pompiste) avec la clé service_role.
// Autorisation : superadmin (tout) ou gérant (pompistes de sa station uniquement).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const url = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const caller = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });

  const { data: auth } = await caller.auth.getUser();
  if (!auth.user) return json({ error: 'Non authentifié' }, 401);
  const { data: me } = await admin.from('profiles').select('role, station_id, active').eq('id', auth.user.id).single();
  if (!me?.active) return json({ error: 'Compte inactif' }, 403);

  const { email, password, full_name, role, station_id } = await req.json();
  if (!email || !password || !full_name || !station_id) return json({ error: 'Champs manquants' }, 400);
  if (!['manager', 'attendant'].includes(role)) return json({ error: 'Rôle invalide' }, 400);
  const allowed = me.role === 'superadmin' || (me.role === 'manager' && role === 'attendant' && me.station_id === station_id);
  if (!allowed) return json({ error: 'Action non autorisée' }, 403);

  const { data: created, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) return json({ error: error.message }, 400);
  const { error: pe } = await admin.from('profiles').insert({ id: created.user.id, station_id, role, full_name, email });
  if (pe) { await admin.auth.admin.deleteUser(created.user.id); return json({ error: pe.message }, 400); }
  return json({ ok: true });
});
