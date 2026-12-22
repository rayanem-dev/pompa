// Même interface que tests/aide.js, mais contre la version PHP (base SQLite jetable, appels en ligne de commande) : les mêmes tests valident les deux serveurs.
const assert = require('node:assert');
const { spawnSync } = require('node:child_process'); const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const PHP = path.join(__dirname, '..', 'php');
function creer() {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pompa-php-')); const conf = path.join(dossier, 'config.php');
  // POMPA_TEST_MYSQL='dsn|utilisateur|mot de passe' : mêmes tests contre MySQL / MariaDB (préfixe unique par banc) au lieu de SQLite.
  const my = process.env.POMPA_TEST_MYSQL ? process.env.POMPA_TEST_MYSQL.split('|') : null;
  const db = my ? { dsn: my[0], user: my[1], pass: my[2] } : { dsn: 'sqlite:' + path.join(dossier, 'pompa.sqlite') };
  const prefixe = my ? 'p' + Math.random().toString(36).slice(2, 8) + '_' : 'pompa_';
  fs.writeFileSync(conf, `<?php return ['db' => ${JSON.stringify(db).replace(/^\{/, '[').replace(/\}$/, ']').replace(/"([a-z]+)":/g, "'$1' => ").replace(/"/g, "'")}, 'prefix' => '${prefixe}', 'testing' => true, 'debug' => true, 'timezone' => 'Africa/Algiers', 'props' => [], 'data_dir' => ${JSON.stringify(path.join(dossier, 'data'))}, 'base_url' => 'https://pompa.jawladev.com'];\n`);
  const env = Object.assign({}, process.env, { POMPA_CONFIG: conf });
  const php = (...args) => { const r = spawnSync('php', [path.join(PHP, 'tests', 'cli.php'), ...args.map(String)], { env, encoding: 'utf8' }); if (r.status !== 0 && !r.stdout) throw new Error('php : ' + r.stderr); try { return JSON.parse(r.stdout); } catch (e) { throw new Error('Réponse PHP illisible : ' + r.stdout + r.stderr); } };
  const init = spawnSync('php', [path.join(PHP, 'tests', 'init.php')], { env, encoding: 'utf8' }); if (init.status !== 0) throw new Error(init.stderr || init.stdout);
  const call = (token, fn, ...args) => php(fn, token || '-', JSON.stringify(args));
  const ok = (r) => { assert.strictEqual(r.ok, true, JSON.stringify(r)); return r.data; };
  const fail = (r, msg) => { assert.strictEqual(r.ok, false, 'devait échouer : ' + JSON.stringify(r).slice(0, 200)); if (msg) assert.match(r.error, msg); return r; };
  const b64 = (o) => Buffer.from(JSON.stringify(o), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const get = (parameter) => php('__get', JSON.stringify(parameter));
  // Quelques instructions Apps Script utilisées par les tests, traduites en commandes d'essai PHP.
  const run = (code) => {
    let m;
    if ((m = /^Setup\.install\('([^']*)', '([^']*)', '([^']*)'\)$/.exec(code))) return php('__install', m[1], m[2], m[3]);
    if ((m = /^Params\.set\((\{.*\})\)$/.exec(code))) return php('__paramsset', JSON.stringify(Function('return ' + m[1])()));
    if ((m = /^Prospects\.soumettre\((\{.*\})\)$/.exec(code))) return php('__prospectsoumettre', JSON.stringify(Function('return ' + m[1])()));
    if (code === 'CFG.VERSION') return php('__version');
    throw new Error('instruction non prise en charge par le banc PHP : ' + code);
  };
  let decalage = 0;
  const e = {
    props: new Proxy({}, { set: (t, k, v) => { php('__prop', k, v); return true; } }),
    cache: new Proxy({}, { ownKeys: () => php('__cachekeys'), getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }), deleteProperty: (t, k) => { php('__cachedel', k); return true; } }),
    get mails() { const l = php('__mails'); l.length = 0; return new Proxy(php('__mails'), { set: (t, k, v) => { if (k === 'length' && v === 0) php('__mailsclear'); t[k] = v; return true; } }); },
    get decalage() { return decalage; }, set decalage(v) { decalage = v; call(null, '__decalage', v / 1000); },
  };
  return { call, ok, fail, get, b64, run, env: e, ctx: null, conf };
}
module.exports = { creer };
