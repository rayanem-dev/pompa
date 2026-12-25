<?php
declare(strict_types=1);
/**
 * Point d'entrée : sondes publiques (GET), API (POST {token, fn, args}) et table des fonctions HANDLERS avec leurs profils (roles) et l'indicateur d'écriture (write).
 * Même interface que le serveur Google Apps Script : le site (web/) fonctionne à l'identique avec l'un ou l'autre.
 */
const STAFF_ = ['admin', 'chef']; const TOUS_ = ['admin', 'chef', 'agent'];

$CHANGELOG = [['v' => '1.5.12', 'date' => '2026-12-25', 'titre' => 'Mise à jour', 'points' => ['Mise à jour des éléments communs de l’application (pied de page).', '§ compte éditeur : liste de tous les utilisateurs d’un client (modifier, mot de passe, envoyer l’accès par e-mail, désactiver) ; briques de lib resynchronisées.']],
['v' => '1.5.11', 'date' => '2026-12-24', 'titre' => 'Android', 'points' => ['Impression des bordereaux adaptée à Android (préparation de l’application Android).', '~ android/ : configuration TWA (Bubblewrap), assetlinks.json généré, workflow de compilation manuel.']],
['v' => '1.5.10', 'date' => '2026-12-24', 'titre' => 'Sauvegardes', 'points' => ['§ Diagnostic des sauvegardes pour le compte éditeur (dossier de données, chiffrement, clé de la console).']],
['v' => '1.5.9', 'date' => '2026-12-23', 'titre' => 'Assistant', 'points' => ['Le bouton de l’assistant Naïm devient une pastille ronde et propose d’essayer gratuitement.', '~ brique naim 1.3.0 de lib.']],
['v' => '1.5.8', 'date' => '2026-12-22', 'titre' => 'Assistant', 'points' => ['Un assistant, Naïm, répond à vos questions sur l’utilisation de Pompa : bouton en bas de l’écran.', '~ brique naim 1.0.0 de lib (lit naim-kb.json).']],
['v' => '1.5.7', 'date' => '2026-12-22', 'titre' => 'Assistant', 'points' => ['~ Pompa publie le contenu de son aide pour l’assistant Naïm de jawladev.com (fichier naim-kb.json généré à partir de l’aide intégrée).']],
['v' => '1.5.6', 'date' => '2026-12-22', 'titre' => 'Sécurité', 'points' => ['Les demandes d’essai passent uniquement par jawladev.com : l’application ne reçoit plus de demande publique.']],
['v' => '1.5.5', 'date' => '2026-12-22', 'titre' => 'Accueil', 'points' => ['Le lien « Essayer gratuitement » de l’accueil mène directement au formulaire d’essai.']],
['v' => '1.5.4', 'date' => '2026-12-22', 'titre' => 'Accueil', 'points' => ['L’accueil ne propose plus que la connexion ; l’essai gratuit se demande sur jawladev.com.']],
['v' => '1.5.3', 'date' => '2026-12-21', 'titre' => 'Installation', 'points' => ['La pastille « Installer » se place toute seule dans un coin libre de l’écran : elle ne recouvre plus ni le titre, ni la langue, ni le thème, ni le bouton d’aide.', '~ boutoninstaller 1.3.0 (options position, decalage, evite).']],
['v' => '1.5.2', 'date' => '2026-12-20', 'titre' => 'Décor de saison', 'points' => ['Le décor de saison s’enrichit sur les écrans de travail : une courte ligne de vœux et une neige ou des étoiles très légères, sans gêner la saisie.']],
['v' => '1.5.1', 'date' => '2026-12-20', 'titre' => 'Installation', 'points' => ['Sur téléphone, la pastille « Installer » ne recouvre plus la langue ni le thème : elle a sa propre ligne sous l’en-tête.']],
['v' => '1.5.0', 'date' => '2026-12-20', 'titre' => 'Décor de saison', 'points' => ['Un décor de saison discret accompagne les fêtes (guirlande en fin d’année, croissant et étoiles pour le Ramadan et l’Aïd, vœux en français, anglais et arabe) ; sur les écrans de travail, seule une fine guirlande reste visible.', '~ themedynamique 1.0.0 (interrupteur themedynamique.json facultatif à la racine, jamais écrasé par le déploiement) ; sauvegardes 3.0.3 (codes de station numériques).']],
['v' => '1.4.3', 'date' => '2026-12-19', 'titre' => 'Installation', 'points' => ['La pastille « Installer » affiche maintenant l’icône de l’application et s’installe en un clic ; la page d’accueil en arabe ne se décale plus sur le côté.', '~ boutoninstaller 1.2.0 (pastille) ; le champ anti-robot caché n’est plus placé à -9999px (il élargissait la page en écriture de droite à gauche).']],
['v' => '1.4.2', 'date' => '2026-12-18', 'titre' => 'Fiabilité', 'points' => ['~ Sauvegardes : une erreur inattendue de la liste renvoie le code « erreur_<type> » (au lieu d’un corps vide) pour faciliter le diagnostic depuis la console.']],
['v' => '1.4.1', 'date' => '2026-12-12', 'titre' => 'Fiabilité', 'points' => ['~ Sauvegardes : le code d’erreur « dossier » signale un dossier de données non créable (renseigner data_dir dans config.php) ; un lien de téléchargement inconnu répond toujours 404.']],
['v' => '1.4.0', 'date' => '2026-12-12', 'titre' => 'Sauvegardes', 'points' => ['Une copie chiffrée de chaque station est faite chaque nuit ; l’administrateur de la station peut en faire une à tout moment, la télécharger ou restaurer sa station à une date précise.', '~ API d’administration : routes signées de sauvegarde et de restauration (liste, sauvegarde, lien de téléchargement à usage unique, restauration d’une station), format commun JawlaDev ; une restauration ne peut jamais viser une autre station.']],
['v' => '1.3.4', 'date' => '2026-12-12', 'titre' => 'Installation', 'points' => ['Une bande « Installer » reste affichée en haut de l’écran tant que l’application n’est pas installée, avec la marche à suivre si le navigateur ne propose rien.']],
    ['v' => '1.3.3', 'date' => '2026-12-08', 'titre' => 'Nouveautés publiées', 'points' => ['Les nouveautés de Pompa sont désormais publiées automatiquement sur la page de présentation JawlaDev.']],
    ['v' => '1.3.2', 'date' => '2026-12-05', 'titre' => 'Envoi des e-mails', 'points' => ['~ Pompa peut envoyer ses e-mails par la boîte pompa@ de l’hébergeur (envoi authentifié), pour que les invitations arrivent bien.']],
    ['v' => '1.3.1', 'date' => '2026-12-05', 'titre' => 'E-mails', 'points' => ['~ Les e-mails de Pompa (invitations, accès créés) partent maintenant de l’adresse pompa@ du domaine, mieux acceptée par les messageries.']],
    ['v' => '1.3.0', 'date' => '2026-12-05', 'titre' => 'Actions JawlaDev', 'points' => ['~ JawlaDev peut aussi créer une station d’essai (avec invitation par e-mail pour choisir le mot de passe) et prolonger, suspendre, réactiver ou convertir une licence.']],
    ['v' => '1.2.0', 'date' => '2026-12-05', 'titre' => 'Administration JawlaDev', 'points' => ['~ Une route d’administration en lecture seule, protégée par une clé secrète, permet à JawlaDev de consulter la liste des stations clientes et de leurs licences.']],
    ['v' => '1.1.4', 'date' => '2026-11-26', 'titre' => 'Sécurité du serveur', 'points' => ['~ Le serveur envoie les en-têtes de protection (HTTPS obligatoire, politique de contenu, anti-intégration dans d’autres sites) et laisse la vitrine JawlaDev lire la version.']],
    ['v' => '1.1.3', 'date' => '2026-11-25', 'titre' => 'Parcours de test', 'points' => ['~ L’identifiant « demo » est accepté dans le formulaire de connexion ; l’icône de l’application est à la racine du site ; toutes les pages sont traduites en anglais et en arabe (connexions, nouveautés, licence).']],
    ['v' => '1.1.2', 'date' => '2026-11-25', 'titre' => 'Sécurité', 'points' => ['~ Le site fonctionne avec la politique de sécurité du serveur : les petits scripts de la page d’accueil sont dans des fichiers séparés.']],
    ['v' => '1.1.1', 'date' => '2026-11-23', 'titre' => 'GPL', 'points' => ['Le carburant « Essence super » est remplacé par le GPL (gaz de pétrole liquéfié) dans les modèles de station ; gasoil et essence sans plomb restent.']],
    ['v' => '1.1.0', 'date' => '2026-11-23', 'titre' => 'Démonstration', 'points' => ['Démonstration en un clic : le bouton « Essayer la démo » (ou l’identifiant demo, mot de passe demo) ouvre une station fictive aux données de la semaine, refaite chaque jour.']],
    ['v' => '1.0.5', 'date' => '2026-11-23', 'titre' => 'Bouton Installer', 'points' => ['Le bouton « Installer » s’affiche de nouveau : l’annonce du navigateur n’est plus manquée quand la page se charge vite.']],
    ['v' => '1.0.4', 'date' => '2026-11-23', 'titre' => 'Accueil et installation', 'points' => ['Le bouton « Installer » est aussi sur la page d’accueil, avant la connexion.', 'Page d’accueil réorganisée : accès directs sous le titre, connexion et essai gratuit côte à côte.']],
    ['v' => '1.0.3', 'date' => '2026-11-23', 'titre' => 'Lien JawlaDev', 'points' => ['Le lien « JawlaDev » du pied de page ouvre jawladev.com.']],
    ['v' => '1.0.2', 'date' => '2026-11-02', 'titre' => 'Rester connecté', 'points' => ['« Rester connecté » fonctionne de nouveau après la fermeture du navigateur.']],
 ['v' => '1.0.1', 'date' => '2026-10-30', 'titre' => 'Nouveau logo', 'points' => ['Nouveau logo « Goutte & Jauge » : goutte bleue et orange avec compteur lumineux, dans un anneau.']],
 ['v' => '1.0.0', 'date' => '2026-10-28', 'titre' => 'Première version', 'points' => [
    'Postes des pompistes : index de départ et de fin de chaque pistolet, argent remis (espèces, carte, bons) et écart de caisse calculé automatiquement.',
    'Cuves : stock théorique (reçu moins vendu), jaugeage réel et alerte en cas d’écart ou de niveau bas.',
    'Livraisons de carburant : bon de livraison, volume facturé comparé au volume réellement reçu, paiement du fournisseur.',
    'Petit stock : huiles, filtres et consommables, ventes au comptoir rattachées au poste, alertes de stock bas.',
    'Tableau de bord du gérant : litres vendus, recettes, écarts, niveau des cuves.',
    'Rapports par période : par pompiste, par carburant, livraisons, pertes de cuve, résultat ; export CSV.',
    'Aide intégrée par profil, français, arabe (de droite à gauche) et anglais ; thème clair et sombre ; installable sur le téléphone.',
    '# Réglages : carburants et prix, cuves, pompes et pistolets, tolérances d’écart, équipe et profils (gérant, responsable, pompiste).',
    '# Correction d’un poste clôturé et annulation d’un poste ouvert par erreur (tracées).',
    '§ Console de l’éditeur : stations clientes, licences, essais, prospects, connexions et accès support.']]];
function changelogView(string $mode): array {
    global $CHANGELOG; $out = [];
    foreach ($CHANGELOG as $v) {
        $pts = [];
        foreach ($v['points'] as $p) { if (strpos($p, '§ ') === 0) { if ($mode !== 'proprio') continue; } elseif (strpos($p, '# ') === 0) { if ($mode !== 'proprio' && $mode !== 'staff') continue; } $pts[] = preg_replace('/^[§#~] /u', '', $p); }
        if ($pts) $out[] = ['v' => $v['v'], 'date' => $v['date'], 'titre' => $v['titre'], 'points' => $pts];
    }
    return $out;
}
/** Exécute $f($codeStation) pour la station de la session ; les erreurs du cœur deviennent des messages traduits. Réservé aux stations clientes (ni démonstration, ni espace de l'éditeur : la console s'en charge). */
function sauvegardeStation_(callable $f) {
    $c = Store::tenantCode(); if ($c === '' || $c === Cfg::CODE_EDITEUR || $c === Demo::CODE) throw httpErr_('Les sauvegardes ne sont pas disponibles dans cet espace');
    try { Sauvegardes::hote(new SauvegardesHotePompa()); return $f($c); }
    catch (SauvegardesErreur $e) {
        $m = ['INTROUVABLE' => 'Sauvegarde introuvable', 'ESPACE' => 'Cette sauvegarde n\'appartient pas à cette station : restauration refusée', 'CONFIRMATION' => 'Confirmation incorrecte : retapez le nom de la station',
            'ALTEREE' => 'Sauvegarde altérée : restauration refusée', 'SCHEMA' => 'Sauvegarde faite par une version plus récente de l\'application : mettez-la à jour avant de la restaurer', 'FORBIDDEN' => 'Accès refusé : ce profil n\'a pas ce droit'][$e->errCode] ?? null;
        if ($m === null) error_log('pompa sauvegardes : ' . $e->getMessage());
        throw httpErr_($m ?? 'Sauvegarde impossible : réessayez dans un instant');
    }
}
/** Diagnostic des sauvegardes pour le compte éditeur : vérifie, sans rien exposer de secret, ce qui peut faire échouer la lecture par la console JawlaDev. */
function sauvegardeDiagnostic_(): array {
    $r = []; $ok = function (string $nom, bool $bon, string $detail = '') use (&$r) { $r[] = ['nom' => $nom, 'ok' => $bon, 'detail' => $detail]; };
    $ok('php', true, PHP_VERSION);
    $ok('openssl', function_exists('openssl_encrypt') && in_array('aes-256-gcm', openssl_get_cipher_methods(), true), 'aes-256-gcm');
    $h = new SauvegardesHotePompa(); $d = $h->dossierDonnees();
    $ok('data_dir', true, $d . (isset(Cfg::$conf['data_dir']) ? '' : ' (valeur par défaut : data_dir non renseigné)'));
    $ok('data_dir existe', is_dir($d), is_dir($d) ? '' : 'le dossier n’existe pas');
    $ok('data_dir écriture', is_dir($d) && is_writable($d), is_dir($d) ? (is_writable($d) ? '' : 'le site n’a pas le droit d’écrire dans ce dossier') : '');
    try { Sauvegardes::hote($h); $rac = Sauvegardes::racine(); $ok('dossier des sauvegardes', is_dir($rac) && is_writable($rac), $rac); }
    catch (Throwable $e) { $ok('dossier des sauvegardes', false, get_class($e) . ' : ' . $e->getMessage()); }
    try { $n = count(Sauvegardes::lister()); $ok('lecture de la liste', true, $n . ' sauvegarde(s)'); }
    catch (Throwable $e) { $ok('lecture de la liste', false, get_class($e) . ' : ' . $e->getMessage()); }
    try { $ok('espaces', true, count(Sauvegardes::espaces()) . ' espace(s)'); }
    catch (Throwable $e) { $ok('espaces', false, get_class($e) . ' : ' . $e->getMessage()); }
    $ok('base_url', true, $h->urlBase());
    $ok('backup_key', true, strlen($h->cleConfiguree()) >= 32 ? 'renseignée' : 'non renseignée (une clé est générée dans le dossier de données)');
    $k = getenv('JAWLA_ADMIN_KEY'); if (!is_string($k) || $k === '') $k = (string)($_SERVER['JAWLA_ADMIN_KEY'] ?? $_SERVER['REDIRECT_JAWLA_ADMIN_KEY'] ?? ''); if ($k === '') $k = (string)(Cfg::$conf['jawla_admin_key'] ?? '');
    $ok('clé de la console', strlen($k) >= 32, strlen($k) >= 32 ? 'renseignée' : 'absente ou trop courte (32 caractères minimum)');
    return $r;
}
function sauvegardeEtat_(string $code): array {
    $liste = array_map(fn($m) => ['id' => $m['id'], 'date' => $m['date'], 'taille' => $m['taille'], 'type' => $m['type'], 'garde' => $m['garde']], Sauvegardes::lister($code));
    $nom = Sauvegardes::espaces()[$code]['nom'] ?? $code; return ['liste' => $liste, 'station' => $nom];
}
function me_(array $u): array { $p = Params::get(); return ['user' => Agents::publicAgent($u), 'code' => Store::tenantCode(), 'owner' => Tenants::isOwner($u), 'canSetup' => $u['role'] === 'admin', 'version' => Cfg::VERSION, 'params' => ['prestataire' => $p['prestataire_nom']] + $p, 'config' => Station::configuration()]; }
function agentsView_(array $list): array { return array_map(fn($a) => ['id' => $a['id'], 'nom' => $a['nom'], 'email' => $a['email'], 'role' => $a['role'], 'contrat' => $a['contrat'], 'tel' => $a['tel'], 'actif' => $a['actif'] === '1', 'cree_le' => $a['cree_le']], $list); }

function publicFns(): array {
    return [
        'appInfo' => function ($a) {
            $info = ['installe' => Setup::installed(), 'version' => Cfg::VERSION, 'shell' => Cfg::shell(), 'copyright' => Cfg::COPYRIGHT, 'nom' => Cfg::NOM, 'multi' => false, 'prestataire' => ''];
            if (!$info['installe']) return $info; $info['multi'] = Tenants::multi(); $code = $a[0] ?? '';
            if (!$info['multi'] || $code) { Tenants::use_($code); $info['prestataire'] = Params::get()['prestataire_nom']; }
            Store::setTenant('', ''); return $info;
        },
        'login' => fn($a) => Demo::compte($a[0] ?? '', $a[1] ?? '') ? Demo::connecter($a[0]) : Auth::login($a[0] ?? '', $a[1] ?? '', $a[2] ?? ''),
        'demo' => fn($a) => Demo::connecter($a[0] ?? 'demo'),
        'invitation' => fn($a) => JawlaAdmin::invitation($a[0] ?? '', $a[1] ?? null),
        'install' => function ($a) {
            $cle = (string)(Props::get('INSTALL_KEY') ?? ''); if ($cle === '') throw httpErr_('Définissez d\'abord la propriété de script INSTALL_KEY (Paramètres du projet Apps Script)');
            if (Setup::installed()) throw httpErr_('L\'application est déjà installée'); if ((string)($a[3] ?? '') !== $cle) throw httpErr_('Clé d\'installation incorrecte');
            if (!validEmail_($a[0] ?? '')) throw httpErr_('Email invalide'); if (mb_strlen((string)($a[1] ?? '')) < 8) throw httpErr_('Mot de passe : 8 caractères minimum');
            Setup::install(email_($a[0]), (string)$a[1], clip_($a[2] ?? '', 80)); Props::set('OWNER_EMAILS', email_($a[0])); return ['ok' => true];
        },
        'entreprises' => fn($a) => ['entreprises' => Tenants::vitrine()],
        'changelog' => fn($a) => ['version' => Cfg::VERSION, 'copyright' => Cfg::COPYRIGHT, 'versions' => changelogView('tous')],
        'charte' => fn($a) => ['editeur' => Tenants::contact()['nom'], 'sections' => [
            ['titre' => 'Qui est responsable ?', 'texte' => 'L\'éditeur de ' . Cfg::NOM . ' héberge le service ; chaque station reste responsable des données de sa propre activité (postes, ventes, stocks, personnel).'],
            ['titre' => 'Quelles données ?', 'texte' => 'Comptes des utilisateurs (nom, e-mail), configuration de la station, postes et index des pompes, livraisons et jaugeages des cuves, petit stock, dépenses.'],
            ['titre' => 'Pourquoi ?', 'texte' => 'Uniquement pour faire fonctionner la gestion de la station : contrôle des quantités reçues et vendues, recettes des pompistes, stock.'],
            ['titre' => 'Où sont-elles ?', 'texte' => 'Dans un classeur Google Sheets privé par station, sur le compte Google de l\'éditeur (ou, pour la version PHP, dans la base MySQL de l\'hébergeur). Aucune donnée n\'est vendue ni partagée.'],
            ['titre' => 'Qui y accède ?', 'texte' => 'Les utilisateurs de la station selon leur profil. L\'éditeur peut ouvrir un espace pour du support ; chaque accès est journalisé.'],
            ['titre' => 'Mots de passe', 'texte' => 'Les mots de passe ne sont jamais stockés en clair : seule une empreinte salée est conservée.'],
            ['titre' => 'Durée de conservation', 'texte' => 'Tant que la licence est active. À la fin du contrat, les données peuvent être exportées puis supprimées sur demande.'],
            ['titre' => 'Vos droits', 'texte' => 'Chaque personne peut demander l\'accès, la correction ou la suppression de ses données auprès de la station, ou de l\'éditeur.'],
            ['titre' => 'Cookies et stockage local', 'texte' => 'Le navigateur mémorise seulement la langue, le thème et la session en cours. Aucun suivi publicitaire.']]],
    ];
}

function handlers(): array {
    $H = fn(array $roles, callable $fn, bool $write = false) => ['roles' => $roles, 'fn' => $fn, 'write' => $write];
    return [
        'me' => $H(TOUS_, fn($u, $a) => me_($u)), 'logout' => $H(TOUS_, fn($u, $a) => true), 'badges' => $H(TOUS_, fn($u, $a) => Rapports::badges($u)),
        'monMotDePasse' => $H(TOUS_, function ($u, $a) { $o = $a[0] ?? []; if (!Agents::verify(Agents::get($u['id']), $o['actuel'] ?? '')) throw httpErr_('Mot de passe actuel incorrect'); Agents::setPassword($u, $u['id'], $o['nouveau'] ?? ''); return true; }, true),
        'dashboard' => $H(TOUS_, fn($u, $a) => Rapports::dashboard($u)), 'rapport' => $H(STAFF_, fn($u, $a) => Rapports::rapport($u, $a[0] ?? null)),
        'configuration' => $H(TOUS_, fn($u, $a) => Station::configuration()),
        'carburantSave' => $H(['admin'], fn($u, $a) => Station::carburantSave($u, $a[0] ?? null), true), 'carburantDelete' => $H(['admin'], fn($u, $a) => Station::carburantDelete($u, $a[0] ?? ''), true),
        'cuveSave' => $H(['admin'], fn($u, $a) => Station::cuveSave($u, $a[0] ?? null), true), 'cuveDelete' => $H(['admin'], fn($u, $a) => Station::cuveDelete($u, $a[0] ?? ''), true),
        'pompeSave' => $H(['admin'], fn($u, $a) => Station::pompeSave($u, $a[0] ?? null), true), 'pompeDelete' => $H(['admin'], fn($u, $a) => Station::pompeDelete($u, $a[0] ?? ''), true),
        'pistoletSave' => $H(['admin'], fn($u, $a) => Station::pistoletSave($u, $a[0] ?? null), true), 'pistoletDelete' => $H(['admin'], fn($u, $a) => Station::pistoletDelete($u, $a[0] ?? ''), true),
        'posteCourant' => $H(TOUS_, fn($u, $a) => Postes::courant($u)), 'pistoletsLibres' => $H(TOUS_, fn($u, $a) => Postes::libres()),
        'posteOuvrir' => $H(TOUS_, fn($u, $a) => Postes::ouvrir($u, $a[0] ?? null), true), 'posteCloturer' => $H(TOUS_, fn($u, $a) => Postes::cloturer($u, $a[0] ?? null), true),
        'posteCorriger' => $H(STAFF_, fn($u, $a) => Postes::corriger($u, $a[0] ?? '', $a[1] ?? null), true), 'posteAnnuler' => $H(STAFF_, fn($u, $a) => Postes::annuler($u, $a[0] ?? '', $a[1] ?? ''), true),
        'postes' => $H(TOUS_, fn($u, $a) => Postes::liste($u, $a[0] ?? null)), 'poste' => $H(TOUS_, fn($u, $a) => Postes::get($u, $a[0] ?? '')),
        'cuves' => $H(STAFF_, fn($u, $a) => Cuves::liste($u)), 'jaugeageCreer' => $H(STAFF_, fn($u, $a) => Cuves::jaugeageCreer($u, $a[0] ?? null), true), 'jaugeages' => $H(STAFF_, fn($u, $a) => Cuves::jaugeages($u, $a[0] ?? null)),
        'livraisons' => $H(STAFF_, fn($u, $a) => Livraisons::liste($u, $a[0] ?? null)), 'livraisonCreer' => $H(STAFF_, fn($u, $a) => Livraisons::creer($u, $a[0] ?? null), true),
        'livraisonPayer' => $H(STAFF_, fn($u, $a) => Livraisons::payer($u, $a[0] ?? '', $a[1] ?? 0), true), 'livraisonSupprimer' => $H(['admin'], fn($u, $a) => Livraisons::supprimer($u, $a[0] ?? ''), true),
        'fournisseurs' => $H(STAFF_, fn($u, $a) => Livraisons::fournisseurs()), 'fournisseurSave' => $H(STAFF_, fn($u, $a) => Livraisons::fournisseurSave($u, $a[0] ?? null), true), 'fournisseurDelete' => $H(STAFF_, fn($u, $a) => Livraisons::fournisseurDelete($u, $a[0] ?? ''), true),
        'produits' => $H(TOUS_, fn($u, $a) => Stock::liste($u, $a[0] ?? null)), 'produitSave' => $H(STAFF_, fn($u, $a) => Stock::produitSave($u, $a[0] ?? null), true), 'produitArchiver' => $H(STAFF_, fn($u, $a) => Stock::archiver($u, $a[0] ?? '', $a[1] ?? false), true),
        'stockMouvement' => $H(TOUS_, fn($u, $a) => Stock::mouvement($u, $a[0] ?? null), true), 'mouvements' => $H(TOUS_, fn($u, $a) => Stock::mouvements($u, $a[0] ?? null)), 'alertes' => $H(STAFF_, fn($u, $a) => Stock::alertes()),
        'depenses' => $H(STAFF_, fn($u, $a) => Depenses::liste($u, $a[0] ?? null)), 'depenseSave' => $H(STAFF_, fn($u, $a) => Depenses::save($u, $a[0] ?? null), true), 'depenseDelete' => $H(STAFF_, fn($u, $a) => Depenses::supprimer($u, $a[0] ?? ''), true),
        'agentsManage' => $H(['admin'], fn($u, $a) => agentsView_(Agents::all())), 'agentCreate' => $H(['admin'], fn($u, $a) => Agents::create($u, $a[0] ?? []), true),
        'agentUpdate' => $H(['admin'], fn($u, $a) => agentsView_([Agents::update($u, $a[0] ?? '', $a[1] ?? [])])[0], true),
        'agentPassword' => $H(['admin'], function ($u, $a) { $p = (string)($a[1] ?? '') !== '' ? (string)$a[1] : Agents::genPassword(); Agents::setPassword($u, $a[0] ?? '', $p); return ['password' => $p]; }, true),
        'paramsSave' => $H(['admin'], fn($u, $a) => Params::save($u, $a[0] ?? null), true), 'modeles' => $H(['admin'], fn($u, $a) => Setup::modeles()), 'modeleAppliquer' => $H(['admin'], fn($u, $a) => Setup::appliquerModele($u, $a[0] ?? '', bool_($a[1] ?? false)), true),
        'changelogMoi' => $H(['agent', 'chef', 'admin', 'client'], fn($u, $a) => ['version' => Cfg::VERSION, 'copyright' => Cfg::COPYRIGHT, 'versions' => changelogView(Tenants::isOwner($u) ? 'proprio' : (($u['role'] === 'admin' || $u['role'] === 'chef') ? 'staff' : 'tous'))]),
        'connexions' => $H(['admin'], function ($u, $a) { $out = ['maintenant' => gmdate('Y-m-d\TH:i:s') . '.000Z']; if (Tenants::isOwner($u)) { $out['entreprises'] = Tenants::activityAll($u); $out['journal'] = Auth::journal(); } else $out['gens'] = Auth::activity(); return $out; }),
        // Sauvegardes de SA station (règle commune JawlaDev : cœur sauvegardes.php) ; la console JawlaDev programme les sauvegardes de chaque nuit, ici : aperçu, sauvegarde manuelle, téléchargement, restauration.
        'sauvegardesDiagnostic' => $H(['admin'], function ($u, $a) { Tenants::requireOwner($u); return sauvegardeDiagnostic_(); }), 'sauvegardesEtat' => $H(['admin'], fn($u, $a) => sauvegardeStation_(fn($c) => sauvegardeEtat_($c))), 'sauvegardeCreer' => $H(['admin'], fn($u, $a) => sauvegardeStation_(function ($c) use ($u) { Sauvegardes::creer($c, 'manuelle', (string)$u['nom']); return sauvegardeEtat_($c); })),
        'sauvegardeTelecharger' => $H(['admin'], fn($u, $a) => sauvegardeStation_(fn($c) => Sauvegardes::fichier((string)($a[0] ?? ''), $c))),
        'sauvegardeRestaurer' => $H(['admin'], fn($u, $a) => sauvegardeStation_(fn($c) => Sauvegardes::restaurer((string)($a[0] ?? ''), $c, (string)($a[1] ?? ''), (string)$u['nom']))),
        'clients' => $H(['admin'], fn($u, $a) => Tenants::clients($u)), 'clientCreate' => $H(['admin'], fn($u, $a) => Tenants::create($u, $a[0] ?? []), true),
        'prospects' => $H(['admin'], fn($u, $a) => Prospects::list_($u)), 'prospectUpdate' => $H(['admin'], fn($u, $a) => Prospects::update($u, $a[0] ?? '', $a[1] ?? []), true), 'prospectConvertir' => $H(['admin'], fn($u, $a) => Prospects::convertir($u, $a[0] ?? '', $a[1] ?? []), true),
        'clientAcces' => $H(['admin'], fn($u, $a) => Tenants::access($u, $a[0] ?? '', $a[1] ?? null)), 'clientUtilisateurs' => $H(['admin'], fn($u, $a) => Tenants::users($u, $a[0] ?? '')), 'clientAdmins' => $H(['admin'], fn($u, $a) => Tenants::admins($u, $a[0] ?? '')),
        'clientUsersAll' => $H(['admin'], fn($u, $a) => Tenants::usersAll($u, $a[0] ?? '')), 'clientUserUpdate' => $H(['admin'], fn($u, $a) => Tenants::userUpdate($u, $a[0] ?? '', $a[1] ?? '', $a[2] ?? []), true), 'clientUserPassword' => $H(['admin'], fn($u, $a) => Tenants::userPassword($u, $a[0] ?? '', $a[1] ?? '', $a[2] ?? null), true), 'clientUserEnvoyerAcces' => $H(['admin'], fn($u, $a) => Tenants::userSendAccess($u, $a[0] ?? '', $a[1] ?? ''), true),
        'clientAdminUpdate' => $H(['admin'], fn($u, $a) => Tenants::adminUpdate($u, $a[0] ?? '', $a[1] ?? null), true), 'clientDelete' => $H(['admin'], fn($u, $a) => Tenants::remove($u, $a[0] ?? '', $a[1] ?? ''), true),
        'editeurContact' => $H(['admin'], function ($u, $a) { Tenants::requireOwner($u); return Tenants::contact(); }), 'editeurContactSave' => $H(['admin'], fn($u, $a) => Tenants::setContact($u, $a[0] ?? []), true),
        'apropos' => $H(['admin'], fn($u, $a) => Tenants::apropos($u)), 'commentaire' => $H(['admin'], fn($u, $a) => Tenants::commentaire($u, $a[0] ?? []), true),
        'clientEnvoyer' => $H(['admin'], fn($u, $a) => Tenants::envoyerMessage($u, $a[0] ?? '', $a[1] ?? '', $a[2] ?? '')), 'clientTest' => $H(['admin'], fn($u, $a) => Tenants::test($u, $a[0] ?? '')), 'clientUpdate' => $H(['admin'], fn($u, $a) => Tenants::update($u, $a[0] ?? '', $a[1] ?? []), true),
    ];
}

/** Exécute une fonction de l'API : { ok, data } ou { ok:false, error, code }. Les écritures sont sérialisées (verrou MySQL ou transaction). */
function rpc($token, string $fn, $args): array {
    try {
        // Blocage entre deux requêtes simultanées (MySQL : interblocage ou attente trop longue) : la transaction est annulée, on la rejoue.
        for ($essai = 1; ; $essai++) {
            try { return ['ok' => true, 'data' => dispatch_($token, $fn, is_array($args) ? array_values($args) : [])]; }
            catch (PDOException $e) { $bloque = in_array((string)$e->getCode(), ['40001', 'HY000'], true) && preg_match('/deadlock|lock wait timeout/i', $e->getMessage()); if (!$bloque || $essai >= 4) throw $e; usleep(80000 * $essai); }
        }
    }
    catch (PompaError $e) { return ['ok' => false, 'error' => $e->getMessage(), 'code' => $e->codeApp]; }
    catch (Throwable $e) { error_log('pompa rpc ' . $fn . ' : ' . $e); return ['ok' => false, 'error' => 'Erreur interne : ' . (empty(Cfg::$conf['debug']) ? 'voir le journal du serveur' : $e->getMessage()), 'code' => 'ERREUR']; }
}
function dispatch_($token, string $fn, array $a) {
    Store::setTenant('', ''); Cache::purge(); $pub = publicFns();
    if (isset($pub[$fn])) return $pub[$fn]($a);
    if (!empty(Cfg::$conf['testing']) && $fn === '__decalage') { Clock::$offset = (float)($a[0] ?? 0); Props::set('TEST_OFFSET', (string)Clock::$offset); return true; }
    $H = handlers(); if (!isset($H[$fn])) throw httpErr_('Fonction inconnue : ' . $fn); $h = $H[$fn];
    $exec = function () use ($token, $h, $a) { $u = Auth::resume($token); if (!in_array($u['role'], $h['roles'], true)) throw httpErr_('Accès refusé : ce profil n\'a pas ce droit', 'FORBIDDEN'); return $h['fn']($u, $a); };
    if (!$h['write']) return $exec();
    $mysql = Db::$driver === 'mysql'; if ($mysql) Db::q("SELECT GET_LOCK('pompa_write', 20)"); Db::$pdo->beginTransaction();
    try { $r = $exec(); Db::$pdo->commit(); return $r; } catch (Throwable $e) { if (Db::$pdo->inTransaction()) Db::$pdo->rollBack(); throw $e; } finally { if ($mysql) Db::q("SELECT RELEASE_LOCK('pompa_write')"); }
}

/** Sondes publiques (GET) : ping, resolve, entreprises. */
function probe(array $q): array {
    Store::setTenant('', '');
    if (isset($q['ping'])) return ['ok' => true, 'version' => Cfg::VERSION];
    if (isset($q['resolve'])) { $r = Tenants::resolve($q['resolve']); return ['ok' => true, 'nom' => $r['nom'], 'exec_url' => $r['exec_url']]; }
    if (isset($q['entreprises'])) return ['ok' => true, 'entreprises' => Tenants::vitrine()];
    return ['ok' => true, 'nom' => Cfg::NOM, 'version' => Cfg::VERSION];
}
