// Prend les captures d'écran de l'aide intégrée (web/aide/<langue>/*.png) sur un serveur de démonstration jetable.   Usage : node dev/aide-captures.js [fr en ar]
'use strict';
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const { spawn } = require('node:child_process');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const langues = process.argv.slice(2).length ? process.argv.slice(2) : ['fr', 'en', 'ar'];
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

async function serveur(port) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pompa-aide-'));
  const p = spawn(process.execPath, [path.join(__dirname, 'server.js')], { env: Object.assign({}, process.env, { POMPA_PORT: String(port), POMPA_DATA: dossier }), stdio: 'ignore' });
  for (let i = 0; i < 80; i += 1) { try { if ((await fetch(`http://localhost:${port}/api?ping=1`)).ok) return p; } catch (e) { /* pas prêt */ } await attendre(250); }
  throw new Error('serveur non démarré');
}
async function api(base, token, fn, ...args) { const r = await (await fetch(base + '/api', { method: 'POST', body: JSON.stringify({ token, fn, args }) })).json(); if (!r.ok) throw new Error(fn + ' : ' + r.error); return r.data; }

async function pour(langue, port, b) {
  const base = `http://localhost:${port}`; const sortie = path.join(__dirname, '..', 'web', 'aide', langue); fs.mkdirSync(sortie, { recursive: true });
  const ed = (await api(base, null, 'login', 'admin@pompa.local', 'pompa1234', 'ADMIN')).token;
  await api(base, ed, 'clientCreate', { code: 'NEUVE', nom: 'Station Les Oliviers', admin_email: 'gerant@neuve.dz', admin_password: 'demo1234', statut: 'actif', fin_licence: '2030-12-31' });
  const ouvrir = async (vp, code, email) => {
    const ctx = await b.newContext({ viewport: vp, locale: langue === 'ar' ? 'ar-DZ' : langue === 'en' ? 'en-GB' : 'fr-FR' }); const page = await ctx.newPage();
    await page.goto(base + '/'); await page.evaluate((l) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('pompa-lang', l); }, langue); await page.reload();
    await page.waitForSelector('form input[type=password]'); const c = await page.$$('form input'); await c[0].fill(code); await c[1].fill(email); await c[2].fill('demo1234'); await page.click('form button[type=submit]'); await page.waitForSelector('.app');
    return { ctx, page };
  };
  const aller = async (page, hash) => { await page.evaluate((x) => { location.hash = '#' + x; }, hash); await page.waitForTimeout(900); };
  const photo = async (page, nom, sel) => { // les fenêtres sont en position fixe : capture par rectangle (plus fiable que la capture d'élément en arabe)
    if (!sel) return page.screenshot({ path: path.join(sortie, nom + '.png') });
    await page.evaluate(() => window.scrollTo(0, 0)); const r = await page.locator(sel).first().boundingBox(); const [sx, sy] = [0, 0]; return page.screenshot({ path: path.join(sortie, nom + '.png'), clip: { x: Math.max(0, r.x + sx), y: Math.max(0, r.y + sy), width: Math.min(r.width, page.viewportSize().width), height: Math.min(r.height, page.viewportSize().height - Math.max(0, r.y)) } });
  };
  // pompiste (mobile)
  let s = await ouvrir({ width: 400, height: 820 }, 'ALAMAL', 'sofiane@alamal.dz'); let page = s.page; await page.waitForTimeout(600);
  await page.locator('button.big').first().click(); await page.waitForSelector('.dialog .nozzle'); await page.waitForTimeout(800); await photo(page, 'poste-ouvrir', '.dialog');
  await page.locator('.dialog form button[type=submit]').click(); await page.waitForSelector('.poste-on'); await aller(page, '/stock'); await page.locator('.item', { hasText: /5W30/ }).locator('button.primary').click(); await page.waitForSelector('.dialog input[type=number]'); await page.waitForTimeout(800); await photo(page, 'stock-vendre', '.dialog');
  await page.locator('.dialog form button[type=submit]').click(); await page.waitForTimeout(3800); await aller(page, '/'); await page.locator('.poste-on button.primary').click(); await page.waitForSelector('.dialog .nozzle input[type=number]');
  const ins = page.locator('.dialog .nozzle input[type=number]'); const n = await ins.count(); for (let i = 0; i < n; i += 1) { const min = Number(await ins.nth(i).getAttribute('min')); await ins.nth(i).fill(String(min + 120 + i * 35)); }
  await page.locator('.dialog input[type=number]').nth(n).fill('9000'); await page.locator('.dialog input[type=number]').nth(n + 1).fill('1500'); await page.waitForTimeout(800); await photo(page, 'poste-cloturer', '.dialog'); await s.ctx.close();
  // gérant (ordinateur)
  s = await ouvrir({ width: 1200, height: 760 }, 'ALAMAL', 'gerant@alamal.dz'); page = s.page;
  for (const [h, nom] of [['/postes', 'postes-liste'], ['/cuves', 'cuves'], ['/stock', 'stock'], ['/rapports', 'rapports'], ['/equipe', 'equipe'], ['/reglages', 'reglages']]) { await aller(page, h); await photo(page, nom); }
  await aller(page, '/livraisons'); await page.locator('button.primary').first().click(); await page.waitForSelector('.dialog select'); await page.waitForTimeout(800); await photo(page, 'livraison-nouvelle', '.dialog'); await s.ctx.close();
  s = await ouvrir({ width: 1200, height: 760 }, 'NEUVE', 'gerant@neuve.dz'); page = s.page; await page.waitForSelector('.types'); await page.waitForTimeout(500); await photo(page, 'accueil-modele'); await s.ctx.close();
}
(async () => {
  const b = await chromium.launch(); let port = 8810;
  for (const l of langues) { const sv = await serveur(port); try { await pour(l, port, b); console.log('Captures : ' + l); } finally { sv.kill(); } port += 1; }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
