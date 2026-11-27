# Pompa — notes pour Claude

Gestion de station-service : PWA + Google Apps Script, avec une version PHP/MySQL du même serveur. Voir `README.md`.

- **Langue** : répondre et écrire les commits en français.
- **Briques de la bibliothèque `lib`** (dépôt privé `rayanem-dev/lib`) : ne pas les recoder, les copier avec `sh dev/sync-lib.sh /chemin/vers/lib` (basdepage, boutoninstaller, blocversion, comptespreme). Ne pas retoucher `serveur/Tenants.gs`, `serveur/Prospects.gs`, `web/lib/*` à la main ; ne jamais retirer `requireOwner`. Le design de `basdepage` est validé : ne pas le modifier.
- **Serveur** (`serveur/*.gs`) : s'exécute à l'identique dans Apps Script et dans Node (`dev/mock.js`). Toute valeur écrite dans Sheets est un texte ; nombres via `num_()`. Toute fonction exposée est déclarée dans `HANDLERS` (`roles`, `write`). Un nouveau message d'erreur doit être traduit dans `web/i18n.js` (un test le vérifie).
- **Version PHP** (`php/`) : port ligne à ligne du serveur (mêmes noms de classes et de fonctions, mêmes messages d'erreur). **Toute modification de `serveur/*.gs` se reporte dans `php/inc/*.php`** (et inversement) ; `npm run test:php` rejoue les mêmes tests et compare les chiffres. Les colonnes viennent de `serveur/Config.gs` : après les avoir changées, `node dev/gen-php-schema.js` (un test vérifie que `php/inc/tables.php` et `php/schema.sql` sont à jour).
- **Site** (`web/`) : sans dépendance ni build. Tout texte affiché passe par `tr()` / `field()` / `modal()`… ; ajouter la traduction anglaise **et** arabe. Le DOM se construit avec `h()` (jamais `innerHTML`). Les guides de l'aide sont dans `web/aide.js` ; leurs captures se refont avec `node dev/aide-captures.js`.
- **Version** : `CFG.VERSION` (Config.gs) = `Cfg::VERSION` (php/inc/core.php) = `web/version.json` = `package.json` = première entrée de `CHANGELOG` (Changelog.gs et php/inc/main.php) ; l'incrémenter à chaque livraison.
- **Vérifier avant livraison** : `npm test` (et `npm run test:php` si le serveur change), `node dev/capture.js` pour contrôler clair / sombre / arabe, et refaire les captures du kit (`npm run kit`) si l'interface change.
- **Kit commercial** : `kit/` (voir `kit/README.md`). Quand le propriétaire dit « fais un kitcom », suivre la liste de la bibliothèque `lib` ; signature « JawlaDev » (règle de novembre 2026) : contact `pompa@jawladev.com` et `https://jawladev.com/#contact/pompa`, jamais de téléphone ni d'adresse personnelle.
- Noms de domaine : tables `Clients` / `Prospects` = annuaire de l'éditeur (comptespreme) ; une station = un espace (classeur Google, ou valeur de la colonne `station` en MySQL).
- `variantes/pwa-supabase/` est la première version (React + Supabase), conservée pour référence : ne pas la faire évoluer sans demande.

## Migration vers jawladev.com : phase commerciale (à faire dans cette session)

**Décisions du propriétaire (novembre 2026).** Tout le code reste sur GitHub, en dépôt **privé** (à la fin de la migration, le propriétaire passe lui-même chaque dépôt de public à privé : ne le fais pas). Plus aucun site n'est servi par GitHub Pages : tout est publié sur l'hébergement **jawladev.com** par FTPS depuis un workflow GitHub Actions, avec des secrets GitHub (Settings → Secrets and variables → Actions). La vitrine commerciale est `https://jawladev.com/` (dépôt `rayanem-dev/JawlaDev`, traité dans une autre session : ne pas y toucher d'ici). Adresse de chaque application : `https://<nom>.jawladev.com/` (un sous-domaine par application).

**Contrat avec la vitrine** (à respecter pour que la vitrine puisse afficher et ouvrir cette appli) :
1. Le site répond en HTTPS sur son adresse `https://<nom>.jawladev.com/`.
2. À la racine du site publié : `version.json` (`{"version":"…"}`, toujours égal à la version courante) et `icon-512.png`.
3. `.htaccess` à la racine : HTTPS obligatoire, `Cache-Control: no-cache` sur `index.html`, `sw.js`, `version.json` et `manifest.json`, et `Access-Control-Allow-Origin: https://jawladev.com` sur `version.json` (sinon la vitrine ne peut pas lire la version). Modèle : `rayanem-dev/lib` → `hebergement/`.
4. **Aucune adresse `github.io` ni `raw.githubusercontent.com`** dans l'application, les e-mails, le kit commercial (manuel, présentation, flyers, QR codes) ni les liens du pied de page (le mot « JawlaDev » du copyright mène à `https://jawladev.com/` : recopier la brique `basdepage` à jour depuis `rayanem-dev/lib`, elle est déjà corrigée).
5. Une **démonstration en un clic** comme Sijil (identifiant `demo`, mot de passe `demo`, données fictives relatives à la date du jour, remise à zéro chaque nuit) et une page publique « essai gratuit » ; aucune donnée réelle dans la démo.
6. Un **parcours de test complet** (tous les écrans de tous les profils, FR / AR / EN, clair / sombre, mobile, zéro erreur JavaScript, zéro appel refusé), à rejouer après chaque correction.
7. Quand tout est vérifié : annoncer au propriétaire « prête pour la vitrine » avec l'adresse, la version et les captures. La vitrine ne bascule une appli en ligne qu'après cette annonce et une vérification de l'adresse.

**Ensuite (affinage)** : traductions (FR / AR / EN complètes, relues), kit commercial à jour (manuel, présentation, e-mails, flyer, dépliant, avec les adresses définitives et le QR code vers l'adresse `.jawladev.com`), kit réseaux sociaux si le propriétaire le demande.

### Spécifique à Pompa
- Déjà en ligne sur `https://pompa.jawladev.com/` (version PHP / MySQL, workflow manuel `deploy-php.yml`) et ouverte depuis la vitrine. Vérifier d'abord que le site répond, que `version.json` et `icon-512.png` sont à la racine et que l'en-tête CORS de `version.json` est présent (la vitrine lit la version en direct).
- `.github/workflows/site.yml` publie sur GitHub Pages : **le supprimer** (plus de Pages) ; la vitrine ne dépend plus de `rayanem-dev.github.io/pompa`.
- Le bouton « Demander une démo » de la vitrine passe aujourd'hui par WhatsApp : fournir la démo en un clic (`demo` / `demo`, comme Sijil) et le dire au propriétaire pour que la vitrine ouvre la démo à la place.
- La copie de `basdepage.js` (`web/lib/`) contient un commentaire avec `github.io/JawlaDev` : se resynchroniser depuis `lib` quand elle sera corrigée (`sh dev/sync-lib.sh`).
- Parcours de test complet : `npm test`, `npm run test:php`, `node dev/capture.js` ; refaire les captures du kit (`npm run kit`).
