<?php
// Crée les tables d'une base de test (SQLite) : php php/tests/init.php   (POMPA_CONFIG = fichier de configuration d'essai)
require __DIR__ . '/../inc/bootstrap.php';
$conf = pompa_conf(); Cfg::init($conf); Db::connect($conf['db']); Db::install(); echo "ok\n";
