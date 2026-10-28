# Pompa — notes pour Claude

Gestion de station-service : PWA + Google Apps Script, avec une version PHP/MySQL du même serveur. Voir `README.md`.

- **Langue** : répondre et écrire les commits en français.
- **Briques de la bibliothèque `lib`** (dépôt privé `rayanem-dev/lib`) : ne pas les recoder, les copier avec `sh dev/sync-lib.sh /chemin/vers/lib` (basdepage, boutoninstaller, blocversion, comptespreme). Ne pas retoucher `serveur/Tenants.gs`, `serveur/Prospects.gs`, `web/lib/*` à la main ; ne jamais retirer `requireOwner`. Le design de `basdepage` est validé : ne pas le modifier.
- **Serveur** (`serveur/*.gs`) : s'exécute à l'identique dans Apps Script et dans Node (`dev/mock.js`). Toute valeur écrite dans Sheets est un texte ; nombres via `num_()`. Toute fonction exposée est déclarée dans `HANDLERS` (`roles`, `write`). Un nouveau message d'erreur doit être traduit dans `web/i18n.js` (un test le vérifie).
- **Version PHP** (`php/`) : port ligne à ligne du serveur (mêmes noms de classes et de fonctions, mêmes messages d'erreur). **Toute modification de `serveur/*.gs` se reporte dans `php/inc/*.php`** (et inversement) ; `npm run test:php` rejoue les mêmes tests et compare les chiffres. Les colonnes viennent de `serveur/Config.gs` : après les avoir changées, `node dev/gen-php-schema.js` (un test vérifie que `php/inc/tables.php` et `php/schema.sql` sont à jour).
- **Site** (`web/`) : sans dépendance ni build. Tout texte affiché passe par `tr()` / `field()` / `modal()`… ; ajouter la traduction anglaise **et** arabe. Le DOM se construit avec `h()` (jamais `innerHTML`). Les guides de l'aide sont dans `web/aide.js` ; leurs captures se refont avec `node dev/aide-captures.js`.
- **Version** : `CFG.VERSION` (Config.gs) = `Cfg::VERSION` (php/inc/core.php) = `web/version.json` = `package.json` = première entrée de `CHANGELOG` (Changelog.gs et php/inc/main.php) ; l'incrémenter à chaque livraison.
- **Vérifier avant livraison** : `npm test` (et `npm run test:php` si le serveur change), `node dev/capture.js` pour contrôler clair / sombre / arabe, et refaire les captures du kit (`npm run kit`) si l'interface change.
- **Kit commercial** : `kit/` (voir `kit/README.md`). Quand le propriétaire dit « fais un kitcom », suivre la liste de la bibliothèque `lib` ; signature : Rayane Redha Madani — Rayane M. — 0670779792 — rayanem@gmail.com.
- Noms de domaine : tables `Clients` / `Prospects` = annuaire de l'éditeur (comptespreme) ; une station = un espace (classeur Google, ou valeur de la colonne `station` en MySQL).
- `variantes/pwa-supabase/` est la première version (React + Supabase), conservée pour référence : ne pas la faire évoluer sans demande.
