// API d'administration JawlaDev (lecture seule, signée par JAWLA_ADMIN_KEY) : version PHP uniquement.
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const PHP = process.env.POMPA_BACKEND === 'php';
const PORT = 8797; const BASE = 'http://127.0.0.1:' + PORT; const CLE = 'k'.repeat(24) + 'ABCDEFGHIJ12345678';
let serveur; let app; let proprio;
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const hex = (n) => crypto.randomBytes(n).toString('hex');
function signer(chemin, o = {}) {
  const t = o.t !== undefined ? o.t : Math.floor(Date.now() / 1000); const n = o.nonce || hex(12);
  const sig = crypto.createHmac('sha256', o.cle || CLE).update(['GET', chemin, t, n, crypto.createHash('sha256').update('').digest('hex')].join('\n')).digest('hex');
  return { 'X-JD-Time': String(t), 'X-JD-Nonce': n, 'X-JD-Sig': o.sig || sig };
}
const post = (chemin, corps, o = {}) => {
  const t = Math.floor(Date.now() / 1000); const n = hex(12); const c = typeof corps === 'string' ? corps : JSON.stringify(corps);
  const sig = crypto.createHmac('sha256', CLE).update(['POST', chemin, t, n, crypto.createHash('sha256').update(c).digest('hex')].join('\n')).digest('hex');
  const h = { 'X-JD-Time': String(t), 'X-JD-Nonce': n, 'X-JD-Sig': sig, 'Content-Type': 'application/json' }; if (o.idem !== null) h['X-JD-Idem'] = o.idem || hex(12);
  return fetch(BASE + chemin, { method: 'POST', headers: h, body: c, redirect: 'manual', signal: AbortSignal.timeout(10000) });
};
const get = (chemin, o) => fetch(BASE + chemin, { headers: signer(chemin, o), redirect: 'manual', signal: AbortSignal.timeout(10000) });
async function demarrer(cle, limite) {
  if (serveur) serveur.kill(); const env = Object.assign({}, process.env, { POMPA_CONFIG: app.conf });
  if (limite) env.JAWLA_ADMIN_LIMITE = String(limite);
  if (cle) env.JAWLA_ADMIN_KEY = cle; else delete env.JAWLA_ADMIN_KEY;
  serveur = spawn('php', ['-S', '127.0.0.1:' + PORT, '-t', path.join(__dirname, '..', 'dist', 'php'), path.join(__dirname, 'routeur-php.php')], { env, stdio: 'ignore' });
  for (let i = 0; i < 60; i += 1) { try { await fetch(BASE + '/api.php?ping=1'); return; } catch (e) { await attendre(100); } }
  throw new Error('serveur non démarré');
}

test('installation d\'essai : deux stations clientes', { skip: !PHP && 'version PHP uniquement' }, () => {
  execFileSync(process.execPath, [path.join(__dirname, '..', 'dev', 'build.js')], { stdio: 'ignore' });
  const { creer } = require('./aide-php'); app = creer(); const { call, ok, env } = app;
  env.props.INSTALL_KEY = 'secret-123'; ok(call(null, 'install', 'ed@t.fr', 'editeurpw1', 'Éditeur', 'secret-123'));
  proprio = ok(call(null, 'login', 'ed@t.fr', 'editeurpw1', 'ADMIN')).token;
  ok(call(proprio, 'clientCreate', { code: 'ALPHA', nom: 'STATION ALPHA', admin_email: 'gerant@alpha.dz', admin_nom: 'Karim', fin_licence: '2099-12-31', contact: 'direction@alpha.dz' }));
  ok(call(proprio, 'clientCreate', { code: 'BETA', nom: 'STATION BETA', admin_email: 'gerant@beta.dz', statut: 'essai', contact: '0555 00 00 00' }));
  ok(call(proprio, 'clientCreate', { code: 'GAMMA', nom: 'STATION GAMMA', admin_email: 'gerant@gamma.dz', fin_licence: '2099-12-31' }));
  ok(call(proprio, 'clientUpdate', 'GAMMA', { statut: 'suspendu' }));

});

test('sans clé configurée : 503 ; clé trop courte : 503', { skip: !PHP && 'version PHP uniquement' }, async () => {
  await demarrer(null); assert.strictEqual((await get('/jawla-admin/v1/ping')).status, 503);
  await demarrer('trop-courte'); assert.strictEqual((await get('/jawla-admin/v1/ping')).status, 503);
});

test('signature correcte : ping et liste ; refus sans détail sinon', { skip: !PHP && 'version PHP uniquement' }, async () => {
  await demarrer(CLE);
  const p = await get('/jawla-admin/v1/ping'); assert.strictEqual(p.status, 200);
  assert.strictEqual(p.headers.get('cache-control'), 'no-store'); assert.strictEqual(p.headers.get('access-control-allow-origin'), null);
  const pj = await p.json(); assert.deepStrictEqual(Object.keys(pj), ['api', 'app', 'version']); assert.strictEqual(pj.api, 1); assert.strictEqual(pj.app, 'pompa');
  const r = await get('/jawla-admin/v1/clients'); assert.strictEqual(r.status, 200);
  const j = await r.json();
  assert.deepStrictEqual(Object.keys(j), ['api', 'app', 'version', 'generated', 'clients']); assert.match(j.generated, /^\d{4}-\d\d-\d\dT[\d:]+Z$/);
  assert.deepStrictEqual(j.clients.map((c) => c.id).sort(), ['ALPHA', 'BETA', 'GAMMA'], 'ni annuaire éditeur ni démonstration');
  const champs = ['id', 'nom', 'contact_email', 'licence', 'utilisateurs', 'limite_utilisateurs', 'modules', 'cree', 'derniere_connexion'];
  for (const c of j.clients) { assert.deepStrictEqual(Object.keys(c), champs); assert.deepStrictEqual(Object.keys(c.licence), ['type', 'debut', 'fin', 'statut']); }
  const par = Object.fromEntries(j.clients.map((c) => [c.id, c]));
  assert.strictEqual(par.ALPHA.contact_email, 'direction@alpha.dz'); assert.strictEqual(par.BETA.contact_email, null, 'un téléphone n\'est pas une adresse e-mail');
  assert.deepStrictEqual([par.ALPHA.licence.statut, par.BETA.licence.statut, par.GAMMA.licence.statut], ['actif', 'essai', 'suspendu']);
  assert.strictEqual(par.BETA.licence.type, 'essai'); assert.strictEqual(par.ALPHA.licence.fin, '2099-12-31');
  assert.strictEqual(par.ALPHA.utilisateurs, 1); assert.strictEqual(par.ALPHA.limite_utilisateurs, null); assert.deepStrictEqual(par.ALPHA.modules, []);
  assert.match(par.ALPHA.cree, /^\d{4}-\d\d-\d\d$/);
  assert.doesNotMatch(JSON.stringify(j), /password|hash|token|gerant@/i, 'aucun secret, aucun compte utilisateur');
  // refus : tous sans détail (corps vide)
  const refus = [await get('/jawla-admin/v1/clients', { sig: '0'.repeat(64) }), await get('/jawla-admin/v1/clients', { cle: 'z'.repeat(40) }), await get('/jawla-admin/v1/clients', { t: Math.floor(Date.now() / 1000) - 200 }),
    await get('/jawla-admin/v1/clients', { t: Math.floor(Date.now() / 1000) + 200 }), await get('/jawla-admin/v1/clients', { nonce: 'xyz' }), await fetch(BASE + '/jawla-admin/v1/clients')];
  for (const x of refus) { assert.strictEqual(x.status, 401); assert.strictEqual(await x.text(), ''); }
  // la signature du ping ne vaut pas pour les clients (chemin signé)
  const h = signer('/jawla-admin/v1/ping'); assert.strictEqual((await fetch(BASE + '/jawla-admin/v1/clients', { headers: h })).status, 401);
  // rejeu du même nonce
  const nonce = hex(10); assert.strictEqual((await get('/jawla-admin/v1/ping', { nonce })).status, 200); assert.strictEqual((await get('/jawla-admin/v1/ping', { nonce })).status, 401);
});

test('actions v2 : évaluation, licence, idempotence, codes d\'erreur', { skip: !PHP && 'version PHP uniquement' }, async () => {
  await demarrer(CLE, 1000); const { call, ok, fail } = app; const clients = async () => Object.fromEntries((await (await get('/jawla-admin/v1/clients')).json()).clients.map((c) => [c.id, c]));
  const E = '/jawla-admin/v1/evaluation'; const Li = '/jawla-admin/v1/licence'; const avant = Object.keys(await clients()).length;
  // codes d'erreur
  assert.strictEqual((await post(E, '{pas du json')).status, 400); assert.strictEqual((await post(E, [1, 2])).status, 422, 'un tableau n\'est pas un client valide');
  assert.strictEqual((await post(E, { nom: 'X', contact_email: 'a@b.fr', jours: 1 }, { idem: null })).status, 400, 'X-JD-Idem obligatoire');
  for (const mauvais of [{ nom: '', contact_email: 'a@b.fr', jours: 7 }, { nom: 'Z', contact_email: 'pas-un-mail', jours: 7 }, { nom: 'Z', contact_email: 'a@b.fr', jours: 0 }, { nom: 'Z', contact_email: 'a@b.fr', jours: 61 }]) {
    const r = await post(E, mauvais); assert.strictEqual(r.status, 422); assert.deepStrictEqual(await r.json(), { ok: false, err: 'valeurs' });
  }
  assert.strictEqual((await post(Li, { id: 'INCONNU', action: 'suspendre' })).status, 404);
  assert.strictEqual((await post(Li, { id: 'DEMO', action: 'suspendre' })).status, 404, 'la démonstration n\'est pas pilotable');
  assert.strictEqual((await post(Li, { id: 'ALPHA', action: 'supprimer' })).status, 422, 'aucune suppression');
  assert.strictEqual((await clients()).ALPHA.licence.statut, 'actif');
  // évaluation : espace créé, invitation envoyée, aucun mot de passe dans la réponse
  const idem = hex(16); const r = await post(E, { nom: 'École Étoile', contact_email: 'Directeur@Etoile.dz', jours: 14 }, { idem });
  assert.strictEqual(r.status, 200); const txt = await r.text(); const j = JSON.parse(txt); assert.strictEqual(j.ok, true);
  assert.doesNotMatch(txt, /password|mot de passe|invitation|token/i); assert.strictEqual(j.client.licence.type, 'essai'); assert.strictEqual(j.client.licence.statut, 'essai'); assert.strictEqual(j.client.contact_email, 'directeur@etoile.dz');
  assert.match(j.client.id, /^[A-Z0-9]{2,20}$/); assert.strictEqual(j.client.utilisateurs, 1); assert.match(j.client.licence.fin, /^\d{4}-\d\d-\d\d$/);
  const id = j.client.id; assert.strictEqual((await clients())[id].licence.type, 'essai'); assert.strictEqual(Object.keys(await clients()).length, avant + 1);
  const mails = app.env.mails; const m = mails.filter((x) => x.to === 'directeur@etoile.dz'); assert.strictEqual(m.length, 1); assert.match(m[0].body, /choisissez votre mot de passe/); assert.doesNotMatch(m[0].body, /Mot de passe provisoire/);
  // rejeu de la même action : même résultat, rien de refait (ni deuxième station, ni deuxième e-mail)
  const r2 = await post(E, { nom: 'École Étoile', contact_email: 'Directeur@Etoile.dz', jours: 14 }, { idem }); assert.strictEqual(r2.status, 200); assert.deepStrictEqual(JSON.parse(await r2.text()), j);
  assert.strictEqual(Object.keys(await clients()).length, avant + 1); assert.strictEqual(app.env.mails.filter((x) => x.to === 'directeur@etoile.dz').length, 1);
  // le lien d'invitation : choisir le mot de passe (une seule fois), puis se connecter
  const lien = /invitation=([a-f0-9]{48})/.exec(m[0].body)[1];
  // licence : prolonger, fin, suspendre, réactiver, convertir
  const act = async (o) => { const x = await post(Li, Object.assign({ id }, o)); return [x.status, await x.json()]; };
  const fin0 = (await clients())[id].licence.fin; let [s, b] = await act({ action: 'prolonger', jours: 10 }); assert.strictEqual(s, 200);
  assert.strictEqual(b.client.licence.fin, new Date(Date.parse(fin0 + 'T12:00:00Z') + 10 * 864e5).toISOString().slice(0, 10));
  assert.strictEqual((await act({ action: 'prolonger', jours: 0 }))[0], 422); assert.strictEqual((await act({ action: 'fin', date: '2026-02-30' }))[0], 422);
  [s, b] = await act({ action: 'fin', date: '2031-06-30' }); assert.strictEqual(b.client.licence.fin, '2031-06-30');
  [s, b] = await act({ action: 'suspendre' }); assert.strictEqual(b.client.licence.statut, 'suspendu'); assert.strictEqual(b.client.licence.type, 'essai'); assert.strictEqual((await act({ action: 'suspendre' }))[0], 409);
  fail(call(null, 'login', 'directeur@etoile.dz', 'x', id), /Accès suspendu/); assert.strictEqual((await act({ action: 'convertir', type: 'annuel', fin: '2031-06-30' }))[0], 409);
  [s, b] = await act({ action: 'reactiver' }); assert.strictEqual(b.client.licence.statut, 'essai'); assert.strictEqual((await act({ action: 'reactiver' }))[0], 409);
  for (const mauvais of [{ type: 'trimestriel', fin: '2031-06-30' }, { type: 'annuel', fin: 'bientot' }, { type: 'annuel', fin: '2020-01-01' }, { type: 'annuel', fin: '2031-06-30', limite_utilisateurs: 0 }]) assert.strictEqual((await act(Object.assign({ action: 'convertir' }, mauvais)))[0], 422);
  [s, b] = await act({ action: 'convertir', type: 'annuel', fin: '2031-06-30', limite_utilisateurs: 25 });
  assert.strictEqual(s, 200); assert.deepStrictEqual([b.client.licence.type, b.client.licence.statut, b.client.licence.fin, b.client.limite_utilisateurs], ['annuel', 'actif', '2031-06-30', 25]); assert.strictEqual(b.client.licence.debut, new Date().toLocaleDateString('sv-SE', { timeZone: 'Africa/Algiers' }));
  assert.strictEqual((await act({ action: 'convertir', type: 'mensuel', fin: '2031-06-30' }))[0], 409, 'déjà payant');
  [s, b] = await act({ action: 'suspendre' }); [s, b] = await act({ action: 'reactiver' }); assert.deepStrictEqual([b.client.licence.type, b.client.licence.statut], ['annuel', 'actif']);
  // une action ne touche qu'un client ; l'ancien super admin reste intact
  const apres = await clients(); assert.strictEqual(apres.ALPHA.licence.statut, 'actif'); assert.strictEqual(apres.BETA.licence.statut, 'essai'); assert.strictEqual(apres.GAMMA.licence.statut, 'suspendu');
  const owner = ok(call(null, 'login', 'ed@t.fr', 'editeurpw1', 'ADMIN')); assert.strictEqual(ok(call(owner.token, 'me')).owner, true);
  // le lien d'invitation choisit le mot de passe, une seule fois
  assert.deepStrictEqual(ok(call(null, 'invitation', lien)), { nom: 'École Étoile', email: 'directeur@etoile.dz', code: id });
  fail(call(null, 'invitation', lien, 'court'), /8 caractères/); const ses = ok(call(null, 'invitation', lien, 'MotDePasse2026')); assert.strictEqual(ses.code, id); assert.strictEqual(ok(call(ses.token, 'me')).user.role, 'admin');
  fail(call(null, 'invitation', lien, 'AutreMotDePasse1'), /invalide ou expiré/); fail(call(null, 'invitation', 'faux'), /invalide ou expiré/);
  ok(call(null, 'login', 'directeur@etoile.dz', 'MotDePasse2026', id));
});

test('lecture seule : méthode POST refusée ; limite de 30 appels par minute', { skip: !PHP && 'version PHP uniquement' }, async () => {
  Object.keys(app.env.cache).filter((k) => k.startsWith('JA_RATE_')).forEach((k) => delete app.env.cache[k]);
  await demarrer(CLE);
  const chemin = '/jawla-admin/v1/clients'; const h = signer(chemin);
  assert.strictEqual((await fetch(BASE + chemin, { method: 'POST', headers: h })).status, 401, 'clients ne répond qu\'en GET');
  let dernier = 200; for (let i = 0; i < 32 && dernier !== 429; i += 1) dernier = (await get('/jawla-admin/v1/ping')).status;
  assert.strictEqual(dernier, 429);
  serveur.kill();
});

test('le compte suprême fonctionne comme avant', { skip: !PHP && 'version PHP uniquement' }, () => {
  const { call, ok } = app; assert.strictEqual(ok(call(proprio, 'me')).owner, true);
  assert.strictEqual(ok(call(proprio, 'clients')).clients.length, 4, 'les trois stations + celle créée par l\'évaluation');
});
