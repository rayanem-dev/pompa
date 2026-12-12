<?php
// Configuration de Pompa (version PHP / MySQL). Copiez ce fichier en config.php (ou laissez install.php le créer) puis adaptez-le.
return [
    // Base MySQL (créée au préalable chez votre hébergeur) : nom d'hôte, base, identifiants.
    'db' => ['dsn' => 'mysql:host=localhost;dbname=pompa;charset=utf8mb4', 'user' => 'utilisateur', 'pass' => 'mot_de_passe'],
    'prefix' => 'pompa_',                 // préfixe des tables (plusieurs installations dans une même base)
    'timezone' => 'Africa/Algiers',
    'mail_from' => 'no-reply@exemple.dz', // expéditeur des e-mails (accès créés, essais)
    // Équivalent des « propriétés de script » d'Apps Script.
    'props' => [
        'INSTALL_KEY' => 'REMPLACEZ-MOI',     // secret demandé au premier lancement du site (création du compte éditeur)
        'APP_SHELL_URL' => 'https://pompa.jawladev.com/', // adresse publique du site, avec le « / » final
        // 'OWNER_EMAILS' => 'vous@exemple.dz', // facultatif : e-mails autorisés pour la console de l'éditeur
    ],
    // Envoi des e-mails par la boîte de l'application (recommandé : bien mieux accepté que la fonction mail() de PHP). Variables d'environnement équivalentes : POMPA_SMTP_HOST, _PORT, _SECURE, _USER, _PASS.
    // 'smtp' => ['host' => 'mail.jawladev.com', 'port' => 465, 'secure' => 'ssl', 'user' => 'pompa@jawladev.com', 'pass' => 'mot de passe de la boîte'], // secure : ssl (465) ou tls (587)
    // API d'administration JawlaDev (lecture seule) : de préférence la variable d'environnement JAWLA_ADMIN_KEY de l'hébergement (32 caractères au moins, openssl rand -base64 48) ; à défaut, la clé ici, dans config.php sur le serveur seulement (jamais dans le dépôt).
    // 'jawla_admin_key' => '',
    // Sauvegardes chiffrées (console JawlaDev, chaque nuit) : adresse publique du site, dossier de données HORS du site (sinon « data » dans le dossier du site, fermé par .htaccess) et clé de chiffrement (32 caractères au moins, ou variable POMPA_BACKUP_KEY ; sans clé, une clé est générée dans le dossier de données : la conserver avec les sauvegardes).
    // 'base_url' => 'https://pompa.jawladev.com', 'data_dir' => '/home/utilisateur/pompa-data', 'backup_key' => '',
    'debug' => false,                     // true : affiche le détail des erreurs internes (jamais en production)
];
