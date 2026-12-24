const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'); const path = require('node:path'); const vm = require('node:vm');
const { loadApp } = require('../dev/load');
const racine = path.join(__dirname, '..');

test('la version du site (version.json) est celle du serveur (CFG.VERSION) et du manifeste', () => {
  const v = JSON.parse(fs.readFileSync(path.join(racine, 'web', 'version.json'), 'utf8')).version;
  assert.strictEqual(v, loadApp().run('CFG.VERSION'));
  assert.strictEqual(v, JSON.parse(fs.readFileSync(path.join(racine, 'package.json'), 'utf8')).version);
  assert.strictEqual(loadApp().run('CHANGELOG[0].v'), v, 'la première entrée des nouveautés est la version courante');
  assert.strictEqual(/const VERSION = '([^']+)'/.exec(fs.readFileSync(path.join(racine, 'php', 'inc', 'core.php'), 'utf8'))[1], v, 'version du serveur PHP');
  assert.ok(fs.readFileSync(path.join(racine, 'php', 'inc', 'main.php'), 'utf8').includes("'v' => '" + v + "'"), 'nouveautés du serveur PHP');
});

test('tous les messages d\'erreur du serveur sont traduits en anglais et en arabe', () => {
  const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(racine, 'web', 'i18n.js'), 'utf8'), ctx);
  const dict = ctx.window.I18N; const manquants = [];
  ['Agents', 'Auth', 'Station', 'Stock', 'Postes', 'Cuves', 'Livraisons', 'Depenses', 'Rapports', 'Params', 'Main'].forEach((f) => {
    const src = fs.readFileSync(path.join(racine, 'serveur', f + '.gs'), 'utf8'); const re = /httpErr_\('((?:[^'\\]|\\.)*)'/g; let m;
    while ((m = re.exec(src))) { const t = m[1].replace(/\\'/g, "'"); ['en', 'ar'].forEach((l) => { if (!dict[l][t]) manquants.push(l + ' : ' + t); }); }
  });
  assert.deepStrictEqual(manquants, []);
});

test('l\'anglais et l\'arabe ont exactement les mêmes clés', () => {
  const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(racine, 'web', 'i18n.js'), 'utf8'), ctx);
  assert.deepStrictEqual(Object.keys(ctx.window.I18N.en).sort(), Object.keys(ctx.window.I18N.ar).sort());
  Object.keys(ctx.window.I18N.ar).forEach((k) => assert.ok(ctx.window.I18N.ar[k] && ctx.window.I18N.en[k], 'traduction vide : ' + k));
  const vars = (s) => (s.match(/\{\w+\}/g) || []).sort().join(',');
  Object.keys(ctx.window.I18N.en).forEach((k) => { assert.strictEqual(vars(ctx.window.I18N.en[k]), vars(k), 'variables différentes (en) : ' + k); assert.strictEqual(vars(ctx.window.I18N.ar[k]), vars(k), 'variables différentes (ar) : ' + k); });
});

test('les briques de lib sont recopiées telles quelles (seule la marque change)', { skip: !fs.existsSync('/home/user/lib') }, () => {
  const lib = '/home/user/lib'; const marque = (s) => s.replace(/Sijil/g, 'Pompa').replace(/classeur vierge/g, 'espace vierge');
  [['comptespreme/serveur/Tenants.gs', 'serveur/Tenants.gs'], ['comptespreme/serveur/Prospects.gs', 'serveur/Prospects.gs'], ['comptespreme/interface/comptespreme.js', 'web/lib/comptespreme.js']].forEach(([a, b]) => assert.strictEqual(fs.readFileSync(path.join(racine, b), 'utf8'), marque(fs.readFileSync(path.join(lib, a), 'utf8')), b));
  [['basdepage/basdepage.js', 'web/lib/basdepage.js'], ['boutoninstaller/boutoninstaller.js', 'web/lib/boutoninstaller.js'], ['boutoninstaller/sw.js', 'web/sw.js'], ['naim/naim.js', 'web/lib/naim.js'], ['themedynamique/themedynamique.js', 'web/lib/themedynamique.js'], ['themedynamique/themedynamique.css', 'web/lib/themedynamique.css'], ['sauvegardes/serveur/Sauvegardes.php', 'php/inc/sauvegardes.php'], ['blocversion/blocversion.js', 'web/lib/blocversion.js']].forEach(([a, b]) => assert.strictEqual(fs.readFileSync(path.join(racine, b), 'utf8'), fs.readFileSync(path.join(lib, a), 'utf8'), b));
  assert.match(fs.readFileSync(path.join(racine, 'serveur', 'Tenants.gs'), 'utf8'), /requireOwner\(user\)/);
});

test('le service worker ne met rien en cache (règle de boutoninstaller)', () => {
  assert.doesNotMatch(fs.readFileSync(path.join(racine, 'web', 'sw.js'), 'utf8'), /caches\./);
});

test('les fichiers du serveur se chargent dans n\'importe quel ordre (Apps Script les charge par ordre alphabétique)', () => {
  const { creerEnv } = require('../dev/mock'); const env = creerEnv(); const ctx = vm.createContext(Object.assign({ console }, env.globals));
  fs.readdirSync(path.join(racine, 'serveur')).filter((f) => f.endsWith('.gs')).sort().forEach((f) => vm.runInContext(fs.readFileSync(path.join(racine, 'serveur', f), 'utf8'), ctx, { filename: f }));
  assert.strictEqual(ctx.rpc(null, 'appInfo', []).ok, true);
  assert.strictEqual(vm.runInContext('typeof doGet + typeof doPost + typeof rpc', ctx), 'functionfunctionfunction');
});

test('le schéma PHP / MySQL est généré depuis Config.gs (node dev/gen-php-schema.js)', () => {
  const g = require('../dev/gen-php-schema');
  assert.strictEqual(fs.readFileSync(path.join(racine, 'php', 'inc', 'tables.php'), 'utf8'), g.php, 'php/inc/tables.php périmé');
  assert.strictEqual(fs.readFileSync(path.join(racine, 'php', 'schema.sql'), 'utf8'), g.sql, 'php/schema.sql périmé');
});

test('les messages d\'erreur et les fonctions exposées de la version PHP sont ceux du serveur Apps Script', () => {
  const gs = JSON.parse(loadApp().run('JSON.stringify(Object.keys(HANDLERS))')).sort(); const php = fs.readFileSync(path.join(racine, 'php', 'inc', 'main.php'), 'utf8');
  const fns = [...php.matchAll(/'([a-zA-Z]+)' => \$H\(/g)].map((m) => m[1]).sort(); assert.deepStrictEqual(fns, gs.filter((x) => !['changelog'].includes(x)).concat(['sauvegardeCreer', 'sauvegardeRestaurer', 'sauvegardeTelecharger', 'sauvegardesDiagnostic', 'sauvegardesEtat']).sort());
  const erreurs = (src) => new Set([...src.matchAll(/httpErr_\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'")));
  const jsAll = new Set(); fs.readdirSync(path.join(racine, 'serveur')).filter((f) => f.endsWith('.gs')).forEach((f) => erreurs(fs.readFileSync(path.join(racine, 'serveur', f), 'utf8')).forEach((m) => jsAll.add(m)));
  const phpAll = new Set(); fs.readdirSync(path.join(racine, 'php', 'inc')).filter((f) => f.endsWith('.php')).forEach((f) => erreurs(fs.readFileSync(path.join(racine, 'php', 'inc', f), 'utf8')).forEach((m) => phpAll.add(m)));
  const i18n = fs.readFileSync(path.join(racine, 'web', 'i18n.js'), 'utf8'); // fonctions et messages propres à la version PHP (sauvegardes, API d'administration JawlaDev) : acceptés s'ils sont traduits ; messages propres à la version PHP (API d'administration JawlaDev) : acceptés s'ils sont traduits
  const hors = [...phpAll].filter((m) => !jsAll.has(m) && !i18n.includes("'" + m.replace(/'/g, "\\'") + "'")); assert.deepStrictEqual(hors, [], 'messages PHP absents du serveur Apps Script (donc non traduits)');
});

test('nouveautes.json (vitrine) : même version que version.json, trois langues, aucun détail technique', () => {
  const { generer } = require('../dev/gen-nouveautes'); const d = generer(); const v = JSON.parse(fs.readFileSync(path.join(racine, 'web', 'version.json'), 'utf8')).version;
  assert.strictEqual(d.versions[0].version, v); assert.ok(d.versions.length >= 1 && d.versions.length <= 20);
  d.versions.forEach((x) => { assert.match(x.date, /^\d{4}-\d\d-\d\d$/); assert.ok(x.fr.length && x.fr.length === x.en.length && x.fr.length === x.ar.length, x.version); assert.ok([...x.fr, ...x.en, ...x.ar].every((p) => p.length > 5)); });
  assert.doesNotMatch(JSON.stringify(d), /sécurité|security|administration|base de données|database|SMTP|\bAPI\b|serveur d.envoi|Apps Script|GitHub|éditeur|publisher|الناشر/i, 'aucun détail technique ni interne');
  assert.ok(fs.readFileSync(path.join(racine, 'php', '.htaccess'), 'utf8').includes('nouveautes\\.json'), 'nouveautes.json sans cache dans .htaccess');
});

test('naim-kb.json (assistant Naïm) : généré depuis l\'aide, même version, trois langues, rien d\'interne', () => {
  const { generer, INTERDIT } = require('../dev/gen-naim-kb'); const d = generer(); const v = JSON.parse(fs.readFileSync(path.join(racine, 'web', 'version.json'), 'utf8')).version;
  assert.strictEqual(d.schema, 1); assert.strictEqual(d.appli, 'pompa'); assert.strictEqual(d.version, v);
  assert.ok(d.passages.length > 0 && d.passages.length <= 600 && JSON.stringify(d).length < 400 * 1024);
  const ids = new Set(d.passages.map((p) => p.id));
  ids.forEach((id) => assert.deepStrictEqual(d.passages.filter((p) => p.id === id).map((p) => p.langue).sort(), ['ar', 'en', 'fr'], id));
  d.passages.forEach((p) => { assert.ok(p.titre.length >= 3 && p.titre.length <= 120 && p.texte.length >= 40 && p.texte.length <= 1200, p.id); assert.match(p.url, /^https:\/\/pompa\.jawladev\.com\//); assert.ok(['utilisateur', 'responsable'].includes(p.audience)); assert.doesNotMatch(p.titre + ' ' + p.texte, INTERDIT, p.id); });
  assert.ok(fs.readFileSync(path.join(racine, 'php', '.htaccess'), 'utf8').includes('naim-kb\\.json'), 'naim-kb.json sans cache dans .htaccess');
});
