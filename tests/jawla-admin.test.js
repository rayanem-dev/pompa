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
const get = (chemin, o) => fetch(BASE + chemin, { headers: signer(chemin, o), redirect: 'manual' });
async function demarrer(cle) {
  if (serveur) serveur.kill(); const env = Object.assign({}, process.env, { POMPA_CONFIG: app.conf });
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

test('lecture seule : méthode POST refusée ; limite de 30 appels par minute', { skip: !PHP && 'version PHP uniquement' }, async () => {
  const chemin = '/jawla-admin/v1/clients'; const h = signer(chemin);
  assert.strictEqual((await fetch(BASE + chemin, { method: 'POST', headers: h })).status, 401);
  let dernier = 200; for (let i = 0; i < 32 && dernier !== 429; i += 1) dernier = (await get('/jawla-admin/v1/ping')).status;
  assert.strictEqual(dernier, 429);
  serveur.kill();
});

test('le compte suprême fonctionne comme avant', { skip: !PHP && 'version PHP uniquement' }, () => {
  const { call, ok } = app; assert.strictEqual(ok(call(proprio, 'me')).owner, true);
  assert.strictEqual(ok(call(proprio, 'clients')).clients.length, 3);
});
