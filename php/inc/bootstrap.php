<?php
declare(strict_types=1);
/** Charge toutes les classes de Pompa et la configuration (config.php, créé par install.php à partir de config.sample.php). */
foreach (['core', 'auth', 'tenants', 'domain1', 'domain2', 'domain3', 'demo', 'sauvegardes-hote', 'jawlaadmin', 'main'] as $f) require_once __DIR__ . '/' . $f . '.php';
function pompa_conf(): array {
    $f = getenv('POMPA_CONFIG') ?: __DIR__ . '/../config.php';
    if (!is_file($f)) throw new PompaError('Pompa n\'est pas installé : ouvrez install.php');
    return require $f;
}
