// Génère nouveautes.json (notes de version publiques lues par la vitrine jawladev.com) à partir du journal des versions (serveur/Changelog.gs).
// Public = points sans marqueur : « # » (gérants), « § » (éditeur) et « ~ » (technique) ne sont jamais publiés. Une version sans point public n'est pas publiée, sauf la plus récente (qui reçoit une phrase générale : elle doit toujours être celle de version.json).
// La version la plus récente est celle de version.json (un test le vérifie). 20 versions au maximum.
'use strict';
const fs = require('node:fs'); const path = require('node:path'); const vm = require('node:vm');
const racine = path.join(__dirname, '..');
const GENERAL = ['Améliorations de fonctionnement et de fiabilité.', 'Operating and reliability improvements.', 'تحسينات في الأداء والموثوقية.'];

function generer() {
  const { loadApp } = require('./load');
  const journal = JSON.parse(loadApp().run('JSON.stringify(CHANGELOG)'));
  const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(racine, 'web', 'i18n.js'), 'utf8'), ctx);
  const { en, ar } = ctx.window.I18N; const manque = [];
  const tr = (fr) => { if (fr === GENERAL[0]) return [GENERAL[1], GENERAL[2]]; if (!en[fr] || !ar[fr]) manque.push(fr); return [en[fr] || fr, ar[fr] || fr]; };
  const versions = journal.filter((v, i) => i === 0 || v.points.some((p) => !/^[§#~] /.test(p))).slice(0, 20).map((v) => {
    const fr = v.points.filter((p) => !/^[§#~] /.test(p)); const pts = fr.length ? fr : [GENERAL[0]];
    return { version: v.v, date: v.date, fr: pts, en: pts.map((p) => tr(p)[0]), ar: pts.map((p) => tr(p)[1]) };
  });
  if (manque.length) throw new Error('Traductions manquantes pour nouveautes.json :\n' + manque.join('\n'));
  return { versions };
}
module.exports = { generer, GENERAL };
if (require.main === module) { const sortie = process.argv[2] || path.join(racine, 'dist', 'nouveautes.json'); fs.mkdirSync(path.dirname(sortie), { recursive: true }); fs.writeFileSync(sortie, JSON.stringify(generer(), null, 1) + '\n'); console.log('nouveautes.json : ' + sortie); }
