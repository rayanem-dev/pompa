// Prépare les livrables dans dist/ :
//   dist/appsscript/  les fichiers à pousser dans Apps Script (clasp push) : serveur/*.gs + appsscript.json + Index.html (page en un seul fichier)
//   dist/site/        le site statique à publier (GitHub Pages) ; l'adresse de l'API vient de POMPA_API (adresse « /exec » du déploiement)
// Usage : node dev/build.js           (POMPA_API=https://script.google.com/macros/s/…/exec node dev/build.js pour le site)
'use strict';
const fs = require('node:fs'); const path = require('node:path');
const racine = path.join(__dirname, '..'); const web = path.join(racine, 'web'); const dist = path.join(racine, 'dist');
const lire = (f) => fs.readFileSync(f, 'utf8');
fs.rmSync(dist, { recursive: true, force: true });

// 1. Apps Script
const as = path.join(dist, 'appsscript'); fs.mkdirSync(as, { recursive: true });
fs.readdirSync(path.join(racine, 'serveur')).filter((f) => f.endsWith('.gs')).forEach((f) => fs.copyFileSync(path.join(racine, 'serveur', f), path.join(as, f)));
fs.copyFileSync(path.join(racine, 'appsscript.json'), path.join(as, 'appsscript.json'));
const logo = 'data:image/svg+xml;base64,' + Buffer.from(lire(path.join(web, 'logo.svg'))).toString('base64');
let html = lire(path.join(web, 'index.html'));
html = html.replace(/<link rel="(?:manifest|apple-touch-icon|icon)"[^>]*>\n?/g, '');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, f) => '<style>\n' + lire(path.join(web, f)) + '\n</style>');
html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, f) => {
  if (f === 'config.js') return '<script>window.POMPA = { api: "" };</script>';
  const code = lire(path.join(web, f)).replace(/'logo\.svg'/g, "'" + logo + "'");
  if (/<\/script/i.test(code)) throw new Error(f + ' contient </script>');
  return '<script>\n' + code + '\n</script>';
});
fs.writeFileSync(path.join(as, 'Index.html'), html);

// 2. Site statique
const site = path.join(dist, 'site');
(function copier(a, b) { fs.mkdirSync(b, { recursive: true }); fs.readdirSync(a).forEach((f) => { const s = path.join(a, f); const d = path.join(b, f); if (fs.statSync(s).isDirectory()) copier(s, d); else fs.copyFileSync(s, d); }); })(web, site);
const api = process.env.POMPA_API || '';
fs.writeFileSync(path.join(site, 'config.js'), `// Généré par dev/build.js : adresse de l'API (déploiement Apps Script « /exec »).\nwindow.POMPA = { api: ${JSON.stringify(api)} };\n`);
fs.writeFileSync(path.join(site, '.nojekyll'), '');
// 3. Version PHP / MySQL : le même site (avec l'API « api.php ») + le code serveur PHP, prêt à téléverser chez un hébergeur.
const phpDir = path.join(dist, 'php'); (function copier(a, b) { fs.mkdirSync(b, { recursive: true }); fs.readdirSync(a).forEach((f) => { const s2 = path.join(a, f); const d = path.join(b, f); if (fs.statSync(s2).isDirectory()) copier(s2, d); else fs.copyFileSync(s2, d); }); })(site, phpDir);
['api.php', 'jawla-admin.php', 'install.php', 'config.sample.php', 'schema.sql', '.htaccess'].forEach((f) => fs.copyFileSync(path.join(racine, 'php', f), path.join(phpDir, f)));
(function copier(a, b) { fs.mkdirSync(b, { recursive: true }); fs.readdirSync(a).forEach((f) => { const s2 = path.join(a, f); const d = path.join(b, f); if (fs.statSync(s2).isDirectory()) copier(s2, d); else fs.copyFileSync(s2, d); }); })(path.join(racine, 'php', 'inc'), path.join(phpDir, 'inc'));
fs.copyFileSync(path.join(racine, 'php', 'inc', '.htaccess'), path.join(phpDir, 'inc', '.htaccess'));
fs.writeFileSync(path.join(phpDir, 'config.js'), "// Généré par dev/build.js : version PHP, l'API est api.php (même dossier que le site).\nwindow.POMPA = { api: 'api.php' };\n");
// Notes de version publiques (lues par la vitrine) : générées à partir du journal des versions, à la racine du site.
const nouveautes = JSON.stringify(require('./gen-nouveautes').generer(), null, 1) + '\n';
fs.writeFileSync(path.join(phpDir, 'nouveautes.json'), nouveautes); fs.writeFileSync(path.join(dist, 'site', 'nouveautes.json'), nouveautes);
// Base de connaissances de l'assistant Naïm (jawladev.com) : générée à partir de l'aide intégrée, jamais écrite à la main.
const naimKb = JSON.stringify(require('./gen-naim-kb').generer(), null, 1) + '\n';
fs.writeFileSync(path.join(phpDir, 'naim-kb.json'), naimKb); fs.writeFileSync(path.join(dist, 'site', 'naim-kb.json'), naimKb);
// Contrat avec la vitrine jawladev.com : l'icône 512 à la racine du site publié (lue par https://jawladev.com).
fs.copyFileSync(path.join(racine, 'web', 'icons', 'icon-512.png'), path.join(phpDir, 'icon-512.png'));
// Appli Android (TWA) : liaison de l'adresse avec le paquet, seulement quand le propriétaire a fourni les empreintes publiques de sa clé (android/empreintes.txt).
require('./gen-assetlinks').ecrire(phpDir, racine);
console.log('dist/appsscript : ' + fs.readdirSync(as).length + ' fichiers · dist/php : ' + fs.readdirSync(phpDir).length + ' éléments · dist/site : API ' + (api || '(non définie : /api)'));
