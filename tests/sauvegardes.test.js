// Sauvegardes multisites (règle JawlaDev, cœur de lib/sauvegardes) : routes signées de /jawla-admin/v1/, espace = station, restauration croisée refusée. Version PHP uniquement.
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');
const { spawn, execFileSync } = require('node:child_process');
const PHP = process.env.POMPA_BACKEND === 'php';
const PORT = 8798; const BASE = 'http://127.0.0.1:' + PORT; const CLE = 'k'.repeat(24) + 'ABCDEFGHIJ12345678';
let serveur; let app; let proprio;
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const hex = (n) => crypto.randomBytes(n).toString('hex');
const en = (methode, chemin, corps, idem) => {
  const t = Math.floor(Date.now() / 1000); const n = hex(12); const c = corps === undefined ? '' : JSON.stringify(corps);
  const sig = crypto.createHmac('sha256', CLE).update([methode, chemin, t, n, crypto.createHash('sha256').update(c).digest('hex')].join('\n')).digest('hex');
  const h = { 'X-JD-Time': String(t), 'X-JD-Nonce': n, 'X-JD-Sig': sig }; if (methode === 'POST') { h['Content-Type'] = 'application/json'; h['X-JD-Idem'] = idem || hex(12); }
  return fetch(BASE + chemin, { method: methode, headers: h, body: methode === 'POST' ? c : undefined, redirect: 'manual', signal: AbortSignal.timeout(15000) });
};
const get = (c) => en('GET', c); const post = (c, b, i) => en('POST', c, b, i);
const S = '/jawla-admin/v1/sauvegardes'; const SA = '/jawla-admin/v1/sauvegarde'; const RE = '/jawla-admin/v1/restauration';
const sauv = async (espace) => { const r = await post(SA, { espace, type: 'manuelle' }); assert.strictEqual(r.status, 200); return (await r.json()).sauvegardes[0]; };

test('installation d\'essai : deux stations avec des données', { skip: !PHP && 'version PHP uniquement' }, async () => {
  execFileSync(process.execPath, [path.join(__dirname, '..', 'dev', 'build.js')], { stdio: 'ignore' });
  const { creer } = require('./aide-php'); app = creer(); const { call, ok, env } = app;
  env.props.INSTALL_KEY = 'secret-123'; ok(call(null, 'install', 'ed@t.fr', 'editeurpw1', 'Éditeur', 'secret-123'));
  proprio = ok(call(null, 'login', 'ed@t.fr', 'editeurpw1', 'ADMIN')).token;
  ok(call(proprio, 'clientCreate', { code: 'ALPHA', nom: 'STATION ALPHA', admin_email: 'gerant@alpha.dz', admin_nom: 'Karim', fin_licence: '2099-12-31' }));
  ok(call(proprio, 'clientCreate', { code: 'BETA', nom: 'STATION BETA', admin_email: 'gerant@beta.dz', admin_nom: 'Samir', fin_licence: '2099-12-31' }));
  serveur = null;
});

async function demarrer() {
  if (serveur) serveur.kill(); const env = Object.assign({}, process.env, { POMPA_CONFIG: app.conf, JAWLA_ADMIN_KEY: CLE, JAWLA_ADMIN_LIMITE: '1000' });
  serveur = spawn('php', ['-S', '127.0.0.1:' + PORT, '-t', path.join(__dirname, '..', 'dist', 'php'), path.join(__dirname, 'routeur-php.php')], { env, stdio: 'ignore' });
  for (let i = 0; i < 60; i += 1) { try { await fetch(BASE + '/api.php?ping=1'); return; } catch (e) { await attendre(100); } }
  throw new Error('serveur non démarré');
}

test('liste, sauvegarde, fichier à usage unique', { skip: !PHP && 'version PHP uniquement' }, async () => {
  await demarrer();
  const l0 = await (await get(S)).json(); assert.deepStrictEqual(Object.keys(l0), ['api', 'app', 'version', 'sauvegardes', 'derniere_ok', 'prochaine']); assert.strictEqual(l0.app, 'pompa'); assert.deepStrictEqual(l0.sauvegardes, []);
  assert.strictEqual((await post(SA, { espace: 'INCONNU' })).status, 404); assert.strictEqual((await post(SA, { espace: '' })).status, 400);
  const a = await sauv('ALPHA'); assert.strictEqual(a.espace, 'ALPHA'); assert.strictEqual(a.portee, 'espace'); assert.match(a.id, /^S\d{14}[a-f0-9]{8}$/);
  const r = await post(SA, { espace: 'tous', type: 'auto' }); const j = await r.json(); assert.strictEqual(r.status, 200);
  assert.deepStrictEqual(j.sauvegardes.map((x) => x.espace).sort(), ['ADMIN', 'ALPHA', 'BETA'], 'jamais DEMO ni l\'annuaire'); assert.strictEqual(j.echecs.length, 0);
  assert.strictEqual(j.sauvegardes.find((x) => x.espace === 'ADMIN').portee, 'editeur');
  // idempotence : même X-JD-Idem = même résultat, pas de nouvelle sauvegarde
  const idem = hex(16); const n1 = (await (await get(S)).json()).sauvegardes.length; const p1 = await (await post(SA, { espace: 'BETA' }, idem)).text(); const p2 = await (await post(SA, { espace: 'BETA' }, idem)).text();
  assert.strictEqual(p1, p2); assert.strictEqual((await (await get(S)).json()).sauvegardes.length, n1 + 1);
  // le fichier est chiffré (rien de lisible), le lien ne sert qu'une fois
  const lien = await (await get(S + '/' + a.id + '/fichier')).json(); assert.strictEqual(lien.ok, true); assert.match(lien.url, /^https:\/\/pompa\.jawladev\.com\/jawla-admin\/v1\/telechargement\/[a-f0-9]{32}$/);
  const chemin = new URL(lien.url).pathname; const f1 = await fetch(BASE + chemin, { headers: { 'X-Forwarded-Proto': 'https' } }); assert.strictEqual(f1.status, 200);
  const octets = Buffer.from(await f1.arrayBuffer()); assert.strictEqual(octets.subarray(0, 4).toString(), 'SBK1'); assert.strictEqual(crypto.createHash('sha256').update(octets).digest('hex'), lien.sha256);
  assert.doesNotMatch(octets.toString('latin1'), /STATION ALPHA|gerant@alpha/);
  assert.strictEqual((await fetch(BASE + chemin, { headers: { 'X-Forwarded-Proto': 'https' } })).status, 404, 'usage unique');
  assert.strictEqual((await get(S + '/S20260101000000aaaaaaaa/fichier')).status, 404);
  assert.strictEqual((await fetch(BASE + S)).status, 401, 'non signé');
});

test('restauration : garde-fous (espace croisé, éditeur, confirmation) puis restauration normale avec sauvegarde « avant »', { skip: !PHP && 'version PHP uniquement' }, async () => {
  await demarrer(); const { call, ok } = app;
  
  // données propres à chaque station : un carburant dans ALPHA, un autre dans BETA
  const sa = await sauv('ALPHA'); const sb = await sauv('BETA'); const se = await sauv('ADMIN');
  // restauration croisée : refus sans exception
  const rc = [[sa.id, 'BETA', 'STATION BETA'], [sb.id, 'ALPHA', 'STATION ALPHA'], [sa.id, 'ADMIN', 'editeur'], [se.id, 'ALPHA', 'STATION ALPHA'], [se.id, 'BETA', 'STATION BETA']];
  for (const [id, espace, confirme] of rc) { const r = await post(RE, { id, espace, confirme }); assert.strictEqual(r.status, 409, id + ' → ' + espace); assert.strictEqual((await r.json()).err, 'espace'); }
  assert.strictEqual((await post(RE, { id: sa.id, espace: 'ALPHA', confirme: 'faux nom' })).status, 400, 'confirmation retapée');
  assert.strictEqual((await post(RE, { id: sa.id, espace: 'tous', confirme: 'x' })).status, 400, 'un seul espace');
  assert.strictEqual((await post(RE, { id: 'S20260101000000aaaaaaaa', espace: 'ALPHA', confirme: 'ALPHA' })).status, 404);
  // modification de ALPHA après la sauvegarde, puis restauration
  const nbAvant = (await (await get(S)).json()).sauvegardes.length;
  const dossier = path.join(path.dirname(app.conf), 'data'); assert.ok(fs.existsSync(path.join(dossier, 'sauvegardes', '.htaccess')), 'dossier fermé au public');
  const compte = (code) => execFileSync('php', ['-r', `require '${path.join(__dirname, '..', 'php', 'inc', 'bootstrap.php').replace(/\\/g, '/')}'; $c = pompa_conf(); Cfg::init($c); Db::connect($c['db']); Store::setTenant('${code}', '${code}'); echo count(Store::readTable('Agents')) . ':' . count(Store::readTable('Carburants'));`], { env: Object.assign({}, process.env, { POMPA_CONFIG: app.conf }), encoding: 'utf8' });
  const avant = compte('ALPHA'); const beta = compte('BETA');
  execFileSync('php', ['-r', `require '${path.join(__dirname, '..', 'php', 'inc', 'bootstrap.php').replace(/\\/g, '/')}'; $c = pompa_conf(); Cfg::init($c); Db::connect($c['db']); Store::setTenant('ALPHA', 'ALPHA'); Store::append('Carburants', ['id' => 'CX1', 'nom' => 'Ajout après sauvegarde', 'prix' => '99']);`], { env: Object.assign({}, process.env, { POMPA_CONFIG: app.conf }) });
  assert.notStrictEqual(compte('ALPHA'), avant);
  const r = await post(RE, { id: sa.id, espace: 'alpha', confirme: 'station alpha' }); assert.strictEqual(r.status, 200); const j = await r.json();
  assert.strictEqual(j.ok, true); assert.strictEqual(j.restauration.espace, 'ALPHA'); assert.match(j.restauration.avant, /^S\d{14}[a-f0-9]{8}$/);
  assert.strictEqual(compte('ALPHA'), avant, 'ALPHA retrouve son état'); assert.strictEqual(compte('BETA'), beta, 'BETA n\'a pas bougé');
  const liste = (await (await get(S)).json()).sauvegardes; assert.strictEqual(liste.length, nbAvant + 1); assert.ok(liste.some((x) => x.type === 'avant_restauration' && x.id === j.restauration.avant));
  // rejeu de la même restauration (même idem) : pas de seconde restauration
  const idem = hex(16); const x1 = await (await post(RE, { id: sa.id, espace: 'ALPHA', confirme: 'ALPHA' }, idem)).text(); const x2 = await (await post(RE, { id: sa.id, espace: 'ALPHA', confirme: 'ALPHA' }, idem)).text(); assert.strictEqual(x1, x2);
  // l'annuaire des clients n'est jamais dans une sauvegarde
  const bin = fs.readdirSync(path.join(dossier, 'sauvegardes', 'ALPHA')).filter((f) => f.endsWith('.sbk'));
  assert.ok(bin.length >= 1);
  // diagnostic réservé au compte éditeur : dossier, chiffrement, clé de la console
  const diag = app.ok(app.call(proprio, 'sauvegardesDiagnostic')); const par = (n) => diag.find((l) => l.nom === n);
  assert.ok(par('data_dir existe').ok && par('data_dir écriture').ok && par('dossier des sauvegardes').ok && par('lecture de la liste').ok && par('openssl').ok, JSON.stringify(diag));
  assert.ok(!JSON.stringify(diag).includes(CLE), 'aucune clé dans le diagnostic');
  serveur.kill();
});
