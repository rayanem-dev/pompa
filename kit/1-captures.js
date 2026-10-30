// Kit commercial, étape 0 : démonstration simulée de bout en bout + captures d'écran propres (fr / en / ar) dans kit/captures/<langue>/.
// Données fictives réalistes (dev/seed.js), parcours joué dans Chromium sur un serveur jetable ; échoue si une page produit une erreur JavaScript.   Usage : node kit/1-captures.js [fr en ar]
'use strict';
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const { spawn } = require('node:child_process');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const langues = process.argv.slice(2).length ? process.argv.slice(2) : ['fr', 'en', 'ar'];
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
async function serveur(port) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pompa-kit-'));
  const p = spawn(process.execPath, [path.join(__dirname, '..', 'dev', 'server.js')], { env: Object.assign({}, process.env, { POMPA_PORT: String(port), POMPA_DATA: dossier }), stdio: 'ignore' });
  for (let i = 0; i < 80; i += 1) { try { if ((await fetch(`http://localhost:${port}/api?ping=1`)).ok) return p; } catch (e) { /* pas prêt */ } await attendre(250); }
  throw new Error('serveur non démarré');
}
async function api(base, token, fn, ...args) { const r = await (await fetch(base + '/api', { method: 'POST', body: JSON.stringify({ token, fn, args }) })).json(); if (!r.ok) throw new Error(fn + ' : ' + r.error); return r.data; }

async function pour(langue, port, b) {
  const base = `http://localhost:${port}`; const sortie = path.join(__dirname, 'captures', langue); fs.rmSync(sortie, { recursive: true, force: true }); fs.mkdirSync(sortie, { recursive: true }); const erreurs = [];
  // Une station neuve (pour montrer l'assistant de démarrage) et une journée déjà active dans la station de démonstration.
  const ed = (await api(base, null, 'login', 'admin@pompa.local', 'pompa1234', 'ADMIN')).token;
  await api(base, ed, 'clientCreate', { code: 'NEUVE', nom: 'Station Les Oliviers', admin_email: 'gerant@neuve.dz', admin_password: 'demo1234', statut: 'essai', fin_licence: '2030-12-31' });
  const kt = (await api(base, null, 'login', 'karim@alamal.dz', 'demo1234', 'ALAMAL')).token; const lib = await api(base, kt, 'pistoletsLibres');
  const op = await api(base, kt, 'posteOuvrir', { pistolets: lib.filter((n) => !n.pris_par).map((n) => n.id) });
  await api(base, kt, 'stockMouvement', { produit_id: (await api(base, kt, 'produits')).find((p) => /5W30/.test(p.nom)).id, type: 'vente', qte: 2 });
  const attK = op.releves.reduce((t, r, i) => t + (210 + i * 40) * r.prix, 0) + 2 * 1250; const carK = Math.round(attK * 0.2); const bonK = Math.round(attK * 0.05);
  await api(base, kt, 'posteCloturer', { poste_id: op.poste.id, releves: op.releves.map((r, i) => ({ id: r.id, fin: r.debut + 210 + i * 40 })), especes: Math.round(attK) - carK - bonK - 40, carte: carK, bons: bonK, note: '' });
  const nouveau = async (vp) => { const ctx = await b.newContext({ viewport: vp, locale: langue === 'ar' ? 'ar-DZ' : langue === 'en' ? 'en-GB' : 'fr-FR' }); const page = await ctx.newPage(); page.on('pageerror', (e) => erreurs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') erreurs.push('console : ' + m.text()); }); return { ctx, page }; };
  const connecter = async (page, code, email, mdp) => {
    await page.goto(base + '/'); await page.evaluate((l) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('pompa-lang', l); }, langue); await page.reload(); await page.waitForSelector('.hero');
    await page.waitForTimeout(500); const c = await page.$$('form input'); await c[0].fill(code); await c[1].fill(email); await c[2].fill(mdp || 'demo1234'); await page.click('form button[type=submit]'); await page.waitForSelector('.app'); await page.waitForTimeout(500);
  };
  const aller = async (page, h) => { await page.evaluate((x) => { location.hash = '#' + x; }, h); await page.waitForTimeout(1000); };
  const photo = async (page, nom, sel) => { // les fenêtres sont en position fixe : capture par rectangle (plus fiable que la capture d'élément en arabe)
    if (!sel) return page.screenshot({ path: path.join(sortie, nom + '.png') });
    await page.evaluate(() => window.scrollTo(0, 0)); const r = await page.locator(sel).first().boundingBox(); const [sx, sy] = [0, 0]; return page.screenshot({ path: path.join(sortie, nom + '.png'), clip: { x: Math.max(0, r.x + sx), y: Math.max(0, r.y + sy), width: Math.min(r.width, page.viewportSize().width), height: Math.min(r.height, page.viewportSize().height - Math.max(0, r.y)) } });
  };
  // 1. Page d'accueil publique
  let s = await nouveau({ width: 1280, height: 900 }); await s.page.goto(base + '/'); await s.page.evaluate((l) => { localStorage.clear(); localStorage.setItem('pompa-lang', l); }, langue); await s.page.reload(); await s.page.waitForSelector('.hero'); await s.page.waitForTimeout(700);
  await photo(s.page, '01-accueil-public'); await s.ctx.close();
  // 2. Gérant (ordinateur)
  s = await nouveau({ width: 1280, height: 800 }); let p = s.page; await connecter(p, 'ALAMAL', 'gerant@alamal.dz');
  await photo(p, '02-tableau-de-bord');
  await aller(p, '/postes'); await photo(p, '03-postes'); await p.waitForSelector('.item.click'); await p.waitForTimeout(500); for (const i of [1, 2, 3, 0]) { await p.locator('.item.click').nth(i).click(); try { await p.waitForSelector('.dialog table', { timeout: 6000 }); break; } catch (e) { await p.keyboard.press('Escape'); } } await p.waitForTimeout(800); await photo(p, '04-detail-poste', '.dialog'); await p.keyboard.press('Escape');
  await aller(p, '/cuves'); await photo(p, '05-cuves'); await p.locator('button.primary').first().click(); await p.waitForSelector('.dialog input[type=number]'); await p.locator('.dialog input[type=number]').fill('18000'); await p.waitForTimeout(800); await photo(p, '06-jaugeage', '.dialog'); await p.keyboard.press('Escape');
  await aller(p, '/livraisons'); await photo(p, '07-livraisons'); await p.locator('button.primary').first().click(); await p.waitForSelector('.dialog select'); await p.waitForTimeout(800); await photo(p, '08-livraison-nouvelle', '.dialog'); await p.keyboard.press('Escape');
  for (const [h, n] of [['/stock', '09-stock'], ['/rapports', '10-rapports'], ['/reglages', '11-reglages'], ['/equipe', '12-equipe'], ['/aide', '13-aide']]) { await aller(p, h); await photo(p, n); }
  await s.ctx.close();
  // 3. Pompiste (téléphone)
  s = await nouveau({ width: 400, height: 820 }); p = s.page; await connecter(p, 'ALAMAL', 'sofiane@alamal.dz'); await photo(p, 'm1-accueil-pompiste');
  await p.locator('button.big').first().click(); await p.waitForSelector('.dialog .nozzle'); await p.waitForTimeout(800); await photo(p, 'm2-ouvrir-poste', '.dialog'); await p.locator('.dialog form button[type=submit]').click(); await p.waitForSelector('.poste-on'); await p.waitForTimeout(3600); await photo(p, 'm3-poste-ouvert');
  await aller(p, '/stock'); await p.locator('.item', { hasText: /5W30/ }).locator('button.primary').click(); await p.waitForSelector('.dialog input[type=number]'); await p.waitForTimeout(800); await photo(p, 'm4-vente-comptoir', '.dialog'); await p.locator('.dialog form button[type=submit]').click(); await p.waitForTimeout(3800);
  await aller(p, '/'); await p.locator('.poste-on button.primary').click(); await p.waitForSelector('.dialog .nozzle input[type=number]'); const ins = p.locator('.dialog .nozzle input[type=number]'); const n = await ins.count();
  for (let i = 0; i < n; i += 1) { const min = Number(await ins.nth(i).getAttribute('min')); await ins.nth(i).fill(String(min + 135 + i * 40)); }
  const so = (await api(base, null, 'login', 'sofiane@alamal.dz', 'demo1234', 'ALAMAL')).token; const cur = await api(base, so, 'posteCourant'); const attS = cur.releves.reduce((t, r, i) => t + (135 + i * 40) * r.prix, 0) + 1250; const carS = Math.round(attS * 0.2);
  await p.locator('.dialog input[type=number]').nth(n).fill(String(Math.round(attS) - carS - 650)); await p.locator('.dialog input[type=number]').nth(n + 1).fill(String(carS)); await p.waitForTimeout(800); await photo(p, 'm5-cloturer-poste', '.dialog'); await p.locator('.dialog form button[type=submit]').click(); try { await p.waitForSelector('.dialog table', { timeout: 10000 }); } catch (e) { await p.screenshot({ path: path.join(os.tmpdir(), 'kit-echec-' + langue + '.png') }); throw e; } await p.waitForTimeout(500); await photo(p, 'm6-poste-cloture', '.dialog'); await s.ctx.close();
  // 4. Station neuve : assistant de démarrage ; console de l'éditeur
  s = await nouveau({ width: 1280, height: 800 }); p = s.page; await connecter(p, 'NEUVE', 'gerant@neuve.dz'); await p.waitForSelector('.types'); await p.waitForTimeout(500); await photo(p, '14-assistant-demarrage'); await s.ctx.close();
  s = await nouveau({ width: 1280, height: 800 }); p = s.page; await connecter(p, 'ADMIN', 'admin@pompa.local', 'pompa1234'); await aller(p, '/clients'); await p.waitForTimeout(500); await photo(p, '15-console-editeur'); await s.ctx.close();
  if (erreurs.length) throw new Error('Erreurs JavaScript pendant la démonstration (' + langue + ') :\n' + erreurs.join('\n'));
}
(async () => {
  const b = await chromium.launch(); let port = 8830;
  for (const l of langues) {
    for (let essai = 1; ; essai += 1) { // un parcours dans un vrai navigateur peut rarement échouer sur un délai : on le rejoue sur un serveur neuf (3 essais)
      const sv = await serveur(port); port += 1;
      try { await pour(l, port - 1, b); console.log('Démonstration jouée sans erreur : ' + l + (essai > 1 ? ' (essai ' + essai + ')' : '')); break; } catch (e) { if (essai >= 3) throw e; console.log('Essai ' + essai + ' échoué (' + String(e.message).split('\n')[0] + ') : on recommence.'); } finally { sv.kill(); }
    }
  }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
