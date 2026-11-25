// Parcours réels dans Chromium (Playwright) contre un serveur local jetable. Ignoré si Playwright ou Chromium est absent.
const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
let chromium = null; try { ({ chromium } = require('playwright')); } catch (e) { try { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); } catch (e2) { /* absent */ } }

const PHP = process.env.POMPA_BACKEND === 'php'; // même parcours contre la version PHP (base SQLite jetable, serveur « php -S »)
const PORT = PHP ? 8798 : 8799; const BASE = 'http://localhost:' + PORT;
let serveur; let nav; let dossier;
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
async function demarrer() {
  if (PHP) {
    const { execFileSync } = require('node:child_process'); const { creer } = require('./aide-php'); const { seed } = require('../dev/seed');
    execFileSync(process.execPath, [path.join(__dirname, '..', 'dev', 'build.js')], { stdio: 'ignore' });
    const app = creer(); seed(app);
    serveur = spawn('php', ['-S', '127.0.0.1:' + PORT, '-t', path.join(__dirname, '..', 'dist', 'php')], { env: Object.assign({}, process.env, { POMPA_CONFIG: app.conf, PHP_CLI_SERVER_WORKERS: '4' }), stdio: 'ignore' });
  } else {
    dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pompa-e2e-'));
    serveur = spawn(process.execPath, [path.join(__dirname, '..', 'dev', 'server.js')], { env: Object.assign({}, process.env, { POMPA_PORT: String(PORT), POMPA_DATA: dossier }), stdio: 'ignore' });
  }
  for (let i = 0; i < 120; i += 1) { try { const r = await fetch(BASE + (PHP ? '/api.php?ping=1' : '/api?ping=1')); if (r.ok) return; } catch (e) { /* pas prêt */ } await attendre(250); }
  throw new Error('serveur non démarré');
}
async function connexion(ctx, code, email, mdp, lang) {
  const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', (e) => erreurs.push(e.message)); page.__erreurs = erreurs;
  await page.goto(BASE + '/'); await page.evaluate((l) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('pompa-lang', l || 'fr'); }, lang); await page.reload();
  await page.waitForSelector('form input[type=password]'); const c = await page.$$('form input');
  await c[0].fill(code); await c[1].fill(email); await c[2].fill(mdp); await page.click('form button[type=submit]'); await page.waitForSelector('.app');
  return page;
}
const skip = !chromium;
test.before(async () => { if (skip) return; await demarrer(); nav = await chromium.launch(); });
test.after(async () => { if (nav) await nav.close(); if (serveur) serveur.kill(); });

test('pompiste : ouvre son poste, vend une huile au comptoir, clôture avec un manque de caisse', { skip }, async () => {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 800 } }); const page = await connexion(ctx, 'ALAMAL', 'sofiane@alamal.dz', 'demo1234');
  await page.getByRole('button', { name: /Ouvrir mon poste/ }).click(); await page.waitForSelector('.dialog .nozzle');
  assert.ok((await page.locator('.dialog .nozzle.off').count()) >= 1, 'les pistolets pris par un collègue sont grisés');
  await page.locator('.dialog .nozzle:not(.off) input[type=number]').first().fill('0'); // index différent : avertissement affiché
  await page.getByRole('button', { name: 'Ouvrir le poste' }).click(); await page.waitForSelector('.poste-on');
  await page.evaluate(() => { location.hash = '#/stock'; }); await page.waitForSelector('.item >> text=Huile moteur 5W30');
  await page.locator('.item', { hasText: 'Huile moteur 5W30' }).getByRole('button', { name: 'Vendre' }).click(); await page.waitForSelector('.dialog input[type=number]');
  await page.getByRole('button', { name: 'Valider' }).click(); await page.waitForSelector('.toast >> text=Vente enregistrée');
  await page.evaluate(() => { location.hash = '#/'; }); await page.getByRole('button', { name: /Clôturer mon poste/ }).click(); await page.waitForSelector('.dialog .nozzle input[type=number]');
  const ins = page.locator('.dialog .nozzle input[type=number]'); const n = await ins.count();
  for (let i = 0; i < n; i += 1) { const min = Number(await ins.nth(i).getAttribute('min')); await ins.nth(i).fill(String(min + 100)); }
  assert.match(await page.locator('.dialog').innerText(), /Recette attendue/);
  await page.locator('.dialog input[type=number]').nth(n).fill('1000'); // espèces : très inférieur à l'attendu
  await page.getByRole('button', { name: 'Clôturer le poste' }).click(); await page.waitForSelector('.dialog >> text=Écart'); await page.waitForFunction(() => /-\d/.test((document.querySelector('.dialog') || {}).innerText || ''), null, { timeout: 5000 }); // attend l'affichage du manque (évite une course)
  assert.deepStrictEqual(page.__erreurs, []); await ctx.close();
});

test('gérant : accueil, jaugeage avec alerte, livraison refusée si la cuve déborde', { skip }, async () => {
  const ctx = await nav.newContext({ viewport: { width: 1360, height: 860 } }); const page = await connexion(ctx, 'ALAMAL', 'gerant@alamal.dz', 'demo1234');
  await page.waitForSelector('.kpi'); assert.ok((await page.locator('.bar-h.tank').count()) >= 3);
  await page.evaluate(() => { location.hash = '#/cuves'; }); await page.waitForSelector('text=Faire un jaugeage');
  await page.getByRole('button', { name: /Faire un jaugeage/ }).first().click(); await page.waitForSelector('.dialog input[type=number]');
  await page.locator('.dialog input[type=number]').fill('1000'); assert.match(await page.locator('.dialog .msg.err, .dialog .msg.ok').innerText(), /Écart/);
  await page.getByRole('button', { name: 'Enregistrer' }).click(); await page.waitForSelector('.toast');
  await page.evaluate(() => { location.hash = '#/livraisons'; }); await page.getByRole('button', { name: /Livraison/ }).last().click(); await page.waitForSelector('.dialog select');
  const f = page.locator('.dialog'); await f.locator('input').nth(0).fill('BL-TEST'); await f.locator('input[type=number]').nth(0).fill('999999'); await f.getByRole('button', { name: 'Enregistrer' }).click();
  await page.waitForSelector('.dialog .msg.err'); assert.match(await page.locator('.dialog .msg.err').innerText(), /ne peut pas contenir/);
  assert.deepStrictEqual(page.__erreurs, []); await ctx.close();
});

test('arabe : interface de droite à gauche et aide intégrée avec recherche', { skip }, async () => {
  const ctx = await nav.newContext({ viewport: { width: 1360, height: 860 } }); const page = await connexion(ctx, 'ALAMAL', 'gerant@alamal.dz', 'demo1234', 'ar');
  assert.strictEqual(await page.evaluate(() => document.documentElement.dir), 'rtl'); assert.match(await page.locator('.side').innerText(), /المناوبات/);
  await page.evaluate(() => { location.hash = '#/aide'; }); await page.waitForSelector('.aide'); assert.ok((await page.locator('details.aide').count()) >= 8);
  await page.fill('input[type=search]', 'مسطرة'); await page.waitForTimeout(300); const n = await page.locator('details.aide').count(); assert.ok(n >= 1 && n < 14, 'la recherche filtre les guides');
  assert.deepStrictEqual(page.__erreurs, []); await ctx.close();
});

test('éditeur : la console liste les stations clientes', { skip }, async () => {
  const ctx = await nav.newContext({ viewport: { width: 1360, height: 860 } }); const page = await connexion(ctx, 'ADMIN', 'admin@pompa.local', 'pompa1234');
  await page.evaluate(() => { location.hash = '#/clients'; }); await page.waitForFunction(() => /Station du Sahara/.test(document.querySelector('main').innerText));
  assert.match(await page.locator('main').innerText(), /Station Al Amal/); assert.deepStrictEqual(page.__erreurs, []); await ctx.close();
});

test('téléphone : aucune page ne déborde horizontalement (français et arabe, gérant et pompiste)', { skip }, async () => {
  for (const [lang, email] of [['fr', 'gerant@alamal.dz'], ['ar', 'gerant@alamal.dz'], ['ar', 'sofiane@alamal.dz']]) {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 800 } }); const page = await connexion(ctx, 'ALAMAL', email, 'demo1234', lang);
    const routes = email.startsWith('gerant') ? ['/', '/postes', '/cuves', '/livraisons', '/stock', '/depenses', '/rapports', '/equipe', '/connexions', '/reglages', '/aide', '/apropos'] : ['/', '/postes', '/stock', '/aide'];
    for (const r of routes) {
      await page.evaluate((x) => { location.hash = '#' + x; }, r); await page.waitForTimeout(700);
      const [sw, w] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); assert.ok(sw <= w + 1, `${lang} ${email} ${r} : largeur ${sw} > ${w}`);
    }
    assert.deepStrictEqual(page.__erreurs, []); await ctx.close();
  }
});
