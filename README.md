# Pompa

**Gestion de station-service** en application web installable (PWA) : postes des pompistes, cuves, livraisons de carburant, petit stock (huiles, filtres, consommables), rapports, et un **compte suprême** pour vendre l'application à plusieurs stations.

- ⏱️ **Postes des pompistes** : index de départ et de fin de chaque pistolet, argent remis (espèces, carte, bons) ; la **recette attendue** (litres × prix + ventes au comptoir du poste) et l'**écart de caisse** se calculent tout seuls. Un pistolet ne peut être dans deux postes à la fois ; une différence entre l'index enregistré et l'index relevé au départ est signalée au gérant.
- 🛢️ **Cuves** : stock théorique (dernier jaugeage + carburant reçu − litres vendus depuis), **jaugeage** réel avec écart et alerte, niveau bas.
- 🚚 **Livraisons de carburant** : bon de livraison, volume **facturé** comparé au volume **reçu**, prix d'achat, paiements et dettes fournisseurs.
- 📦 **Petit stock** : huiles, filtres, consommables ; entrées (coût moyen), ventes au comptoir rattachées au poste, usage interne, pertes, inventaire, alertes de stock bas.
- 📈 **Rapports** par période : par pompiste, par carburant, par jour, livraisons, pertes de cuve, marge carburant estimée, comptoir, dépenses, résultat ; export CSV et impression.
- 👥 **Profils** : gérant (tout), responsable (postes, cuves, livraisons, stock, chiffres), pompiste (son poste et la vente au comptoir).
- 🌍 **Français · العربية (de droite à gauche) · English**, thème clair / sombre, devise DA modifiable, **aide intégrée** par profil (bouton ❓) avec captures.
- 🏬 **Multi-stations (SaaS)** : le **compte suprême** (code `ADMIN`) crée les stations, fixe licence et statut (essai / actif / suspendu), reçoit les demandes d'essai, voit les connexions et peut entrer dans une station pour le support (journalisé).

Deux versions du serveur, **le même site** : **Google Apps Script + Google Sheets** (gratuit, sans hébergeur) ou **PHP + MySQL** (chez votre hébergeur). Les mêmes tests valident les deux et un test de parité vérifie qu'elles donnent les mêmes chiffres.

## Essayer en local (2 minutes)

```sh
npm start            # http://localhost:8787 — aucune dépendance à installer (Node 20+)
```

La première fois, une démonstration est créée (`dev/data/`, ignoré par git ; `POMPA_RESET=1 npm start` pour repartir de zéro) :

| Rôle | Code entreprise | E-mail | Mot de passe |
|---|---|---|---|
| Éditeur (compte suprême) | `ADMIN` | `admin@pompa.local` | `pompa1234` |
| Gérant — station standard | `ALAMAL` | `gerant@alamal.dz` | `demo1234` |
| Responsable / pompistes | `ALAMAL` | `responsable@alamal.dz`, `sofiane@alamal.dz`, `yacine@…`, `karim@…` | `demo1234` |
| Petite / grande station | `LEPHARE` / `SAHARA` | `gerant@lephare.dz` / `gerant@sahara.dz` | `demo1234` |

Le serveur local exécute **le même code** que Apps Script (`serveur/*.gs`) sur une simulation de Google Sheets.

## Mettre en production — version Google (Apps Script)

1. **Serveur.** Créez un projet Apps Script **lié à un classeur Google Sheets vide** (c'est l'annuaire de l'éditeur). `node dev/build.js` prépare `dist/appsscript/` : copiez-y les fichiers (ou `clasp push` depuis ce dossier).
2. **Propriétés de script** : `INSTALL_KEY` = un secret de votre choix ; `APP_SHELL_URL` = adresse du site (étape 4, avec le `/` final).
3. **Déployer** → Application web → exécuter en tant que *moi*, accès *tout le monde*. Notez l'adresse `…/exec`.
4. **Site.** Dans GitHub : *Settings → Pages → Source : GitHub Actions* et *Variables → `POMPA_API` = l'adresse `…/exec`*. Chaque envoi sur `main` teste, construit (`dist/site/`) et publie.
5. Ouvrez le site : écran **Première installation** → e-mail, mot de passe et `INSTALL_KEY` : c'est le compte suprême. Ensuite *Stations → Nouveau client* crée la station d'un client (classeur privé, compte gérant, message de bienvenue prêt à envoyer).

Après chaque modification du serveur : *Déployer → Gérer les déploiements → Nouvelle version*. La carte **Version** (Réglages) et la ligne de version du pied de page (✓ / ⚠) signalent un décalage entre site et serveur.

## Mettre en production — version PHP / MySQL

`node dev/build.js` prépare `dist/php/` : le site **et** l'API (`api.php`, `inc/`), prêts à téléverser (FTP, cPanel…).

1. Créez une **base MySQL vide** chez votre hébergeur (PHP 8.1+ avec `pdo_mysql`).
2. Téléversez le contenu de `dist/php/` dans le dossier du site, ouvrez `https://votre-site/install.php` : saisissez les accès MySQL. L'installateur crée les tables, écrit `config.php` et affiche la **clé d'installation**. (Sans installateur : importez `schema.sql`, copiez `config.sample.php` en `config.php` et renseignez-le.)
3. **Supprimez `install.php`** du serveur.

**Envoi automatique (FTPS)** : `.github/workflows/deploy-php.yml` construit `dist/php` et l'envoie par FTP (secrets `FTP_HOST`, `FTP_USER`, `FTP_PASSWORD`, `FTP_PUBLIC_DIR` ; variable `POMPA_PHP_AUTO=1` pour l'envoi à chaque mise à jour). Il ne touche jamais `config.php`. Première fois : lancer le workflow à la main avec « avec_install » coché, ouvrir `install.php`, puis le supprimer. Hébergement JawlaDev : `https://pompa.jawladev.com`, même base MySQL que les autres applications, préfixe de tables `pompa_`.
4. Ouvrez le site : écran **Première installation** (e-mail, mot de passe, clé). Le reste est identique à la version Google : *Stations → Nouveau client*, essais, licences, support.

Une station = les lignes de la base dont la colonne `station` porte son code ; `config.php` et `inc/` sont protégés par `.htaccess` (Apache ; sous Nginx, interdisez l'accès à ces chemins). Prévoyez une sauvegarde MySQL régulière.

## Vendre l'application

- **Essai gratuit** : le formulaire de la page d'accueil alimente *Prospects* ; *Créer l'essai* prépare la station (durée au choix) et envoie les accès.
- **Licence** : date de fin et statut par station ; une licence expirée ou suspendue bloque aussitôt les connexions et les sessions ouvertes de cette station, sans toucher aux autres.
- **Kit commercial** (`kit/`) : démonstration de 10 minutes, manuel PDF, présentation PowerPoint, e-mails, flyer A5 et dépliant A4 — en français, anglais et arabe. Voir `kit/README.md`.

## Architecture

```
web/                     site (PWA) : index.html, core.js, app.js, pages-*.js, aide.js, i18n.js, sw.js, manifest.json, logos/ (3 logos au choix)
  lib/                   briques de la bibliothèque « lib » : basdepage, boutoninstaller, blocversion, comptespreme (console éditeur)
serveur/*.gs             Apps Script : Store · Params · Agents · Auth · Tenants/Prospects (comptespreme) · Station · Postes · Cuves · Livraisons · Stock · Depenses · Rapports · Setup · Main (doGet / doPost / rpc / HANDLERS)
php/                     même serveur en PHP / MySQL : api.php, inc/*.php, install.php, schema.sql (généré), config.sample.php
dev/                     mock.js (simulation de Google), load.js, server.js (local), seed.js (démo), build.js, icons.js, capture.js, aide-captures.js, gen-php-schema.js, sync-lib.sh
tests/                   node:test — serveur, multi-stations, cohérence (traductions, versions, briques, PHP), parcours Chromium, parité Apps Script / PHP
kit/                     kit commercial
variantes/pwa-supabase/  première version (React + Supabase, hors ligne), conservée pour référence
```

- **API** : `rpc(jeton, fonction, [arguments])` (`google.script.run` ou `POST /exec`, `POST api.php`) ; chaque fonction déclare ses profils (`roles`) et si elle écrit (`write` : exécution sous verrou).
- **Données** : un onglet (ou une table) par entité, valeurs en texte ; les journaux sont lus **par la fin** pour rester rapides.
- **Logo** : `node dev/choisir-logo.js goutte|pistolet|vague` (trois variantes dans `web/logos/`) recopie `web/logo.svg` et refait les icônes.

## Sécurité

- Mots de passe : empreinte salée (identique dans les deux serveurs), jamais en clair ; blocage après 8 échecs (10 min) ; essais de codes entreprise limités.
- Chaque station est isolée (classeur privé, ou lignes filtrées par code en MySQL) ; le gérant d'un client n'a **aucun accès** au classeur Google. Les actions de l'éditeur exigent `requireOwner`. L'installation initiale exige la clé secrète `INSTALL_KEY`. L'accès support est journalisé.
- Aucune donnée n'est injectée comme HTML (tout est du texte) ; le bordereau échappe son contenu.

## Limites connues

- Google Sheets convient à une station (quelques dizaines de postes par jour) ; au-delà, préférez la version PHP / MySQL. Quotas Apps Script : ~20 000 e-mails/jour (comptes Workspace), 6 min par exécution.
- Pas de mode hors-ligne (le service worker ne met rien en cache) : l'enregistrement demande une connexion.
- Le stock théorique d'une cuve suppose que chaque litre sorti passe par un poste ; faites le jaugeage entre deux postes. Pas de gestion des cartes de crédit carburant ni de facture légale.
- La version PHP a été validée sur SQLite (tests) et le schéma MySQL est généré ; elle n'a pas encore tourné sur un serveur MySQL réel.

## Tests

```sh
npm test            # serveur, multi-stations, cohérence, parcours Chromium (Playwright)
npm run test:php    # mêmes tests contre PHP (SQLite), parcours Chromium sur « php -S », parité Apps Script / PHP (≈ 3 min)
node dev/capture.js dossier fr|en|ar   # captures de toutes les pages (serveur local lancé)
```

© 2026 JawlaDev — Tous droits réservés.
