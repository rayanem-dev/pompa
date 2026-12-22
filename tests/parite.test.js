// Parité : la même démonstration (dev/seed.js) jouée sur le serveur Apps Script (Node) et sur le serveur PHP (SQLite) donne exactement les mêmes chiffres.
const test = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const { loadApp } = require('../dev/load'); const { seed } = require('../dev/seed'); const { creer } = require('./aide-php');
const skip = spawnSync('php', ['-v']).status !== 0;

test('démonstration identique sur Apps Script et sur PHP', { skip, timeout: 600000 }, () => {
  const js = loadApp(); seed(js); const ph = creer(); seed(ph);
  const lire = (app, call, code, email) => {
    const t = call(null, 'login', email, 'demo1234', code).data.token; const r = (fn, ...a) => call(t, fn, ...a).data;
    const cu = r('cuves').map((c) => [c.nom, c.theorique, c.niveau, c.bas, c.dernier && c.dernier.ecart]);
    const j = (n) => new Date(Date.now() - n * 86400000).toLocaleDateString('sv-SE', { timeZone: 'Africa/Algiers' }); const rap = r('rapport', { du: j(60), au: j(-1) }); const d = r('dashboard'); const p = r('postes', { du: new Date(Date.now() - 60 * 86400000).toISOString().slice(0, 10) }).map((x) => [x.agent_nom, x.litres, x.attendu, x.ecart, x.statut]);
    return { cu, total: rap.total, carb: rap.par_carburant.map((c) => [c.nom, c.litres, c.montant, c.marge]), agents: rap.agents, liv: rap.livraisons, jaug: rap.jaugeages, comptoir: rap.comptoir, resultat: rap.resultat, mois: d.mois, alertes: d.alertes, p, prod: r('produits').map((x) => [x.nom, x.stock, x.prix_achat]) };
  };
  ['ALAMAL:gerant@alamal.dz', 'LEPHARE:gerant@lephare.dz', 'SAHARA:gerant@sahara.dz'].forEach((s) => {
    const [code, email] = s.split(':'); assert.deepStrictEqual(lire(ph, ph.call, code, email), lire(js, js.call, code, email), 'station ' + code);
  });
});
