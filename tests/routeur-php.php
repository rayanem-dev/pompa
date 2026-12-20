<?php
// Routeur d'essai pour « php -S » : reproduit la réécriture de .htaccess (/jawla-admin/v1/… → jawla-admin.php).
$p = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (preg_match('#^/jawla-admin/v1/(clients|ping|evaluation|licence|sauvegardes|sauvegarde|restauration)/?$#', $p) || preg_match('#^/jawla-admin/v1/(sauvegardes/S\d{14}[a-f0-9]{8}/fichier|telechargement/[a-f0-9]{32})/?$#', $p)) { require __DIR__ . '/../dist/php/jawla-admin.php'; return true; }
if ($p === '/themedynamique.json' && !is_file(__DIR__ . '/../dist/php/themedynamique.json')) { header('Content-Type: application/json'); readfile(__DIR__ . '/../dist/php/themedynamique-defaut.json'); return true; }   // règle .htaccess
return false;
