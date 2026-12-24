// Génère /.well-known/assetlinks.json (liaison de l'adresse https://pompa.jawladev.com/ avec l'appli Android) à partir de android/empreintes.txt (empreintes SHA-256 publiques).
const fs = require('fs'); const path = require('path');
const PAQUET = 'com.jawladev.pompa';
function empreintes(texte) { return texte.split('\n').map((l) => l.trim().toUpperCase()).filter((l) => l && l[0] !== '#'); }
function valide(e) { return /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(e); }
function generer(texte) {
  const liste = empreintes(texte); const mauvaises = liste.filter((e) => !valide(e));
  if (mauvaises.length) throw new Error('Empreinte SHA-256 invalide dans android/empreintes.txt : ' + mauvaises[0]);
  if (!liste.length) return null;
  return [{ relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: PAQUET, sha256_cert_fingerprints: liste } }];
}
function ecrire(dossier, racine) {
  const f = path.join(racine, 'android', 'empreintes.txt'); const r = generer(fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
  if (!r) return false;
  fs.mkdirSync(path.join(dossier, '.well-known'), { recursive: true }); fs.writeFileSync(path.join(dossier, '.well-known', 'assetlinks.json'), JSON.stringify(r, null, 2) + '\n'); return true;
}
module.exports = { generer, ecrire, PAQUET };
