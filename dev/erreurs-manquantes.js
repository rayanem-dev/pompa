// Liste les messages d'erreur du serveur (httpErr_) qui n'ont pas encore de traduction dans web/i18n.js.   Usage : node dev/erreurs-manquantes.js
'use strict';
const fs = require('node:fs'); const path = require('node:path'); const vm = require('node:vm');
const racine = path.join(__dirname, '..'); const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(racine, 'web', 'i18n.js'), 'utf8'), ctx); const d = ctx.window.I18N; const out = new Set();
fs.readdirSync(path.join(racine, 'serveur')).filter((f) => f.endsWith('.gs') && !/^(Tenants|Prospects)/.test(f)).forEach((f) => {
  const src = fs.readFileSync(path.join(racine, 'serveur', f), 'utf8'); const re = /httpErr_\('((?:[^'\\]|\\.)*)'/g; let m;
  while ((m = re.exec(src))) { const t = m[1].replace(/\\'/g, "'"); if (!d.en[t]) out.add(t); }
});
console.log([...out].join('\n')); console.error(out.size + ' message(s) sans traduction');
