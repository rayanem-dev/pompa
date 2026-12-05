<?php
// Routeur d'essai pour « php -S » : reproduit la réécriture de .htaccess (/jawla-admin/v1/… → jawla-admin.php).
$p = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (preg_match('#^/jawla-admin/v1/(clients|ping|evaluation|licence)/?$#', $p)) { require __DIR__ . '/../dist/php/jawla-admin.php'; return true; }
return false;
