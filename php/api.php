<?php
declare(strict_types=1);
/** API de Pompa (version PHP / MySQL) : POST { token, fn, args } -> { ok, data } ; GET ?ping, ?resolve=CODE, ?entreprises, ?prospect=<base64>. */
header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); header('Access-Control-Allow-Origin: *'); header('Access-Control-Allow-Headers: Content-Type');
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') { http_response_code(204); exit; }
require __DIR__ . '/inc/bootstrap.php';
function sortie($o): void { echo json_encode($o, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION); exit; }
try {
    $conf = pompa_conf(); Cfg::init($conf); Db::connect($conf['db']);
    if (!empty($conf['testing'])) { $o = Props::get('TEST_OFFSET'); Clock::$offset = $o !== null ? (float)$o : 0.0; }
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
        $b = json_decode((string)file_get_contents('php://input'), true); if (!is_array($b)) sortie(['ok' => false, 'error' => 'Requête illisible']);
        sortie(rpc($b['token'] ?? null, (string)($b['fn'] ?? ''), $b['args'] ?? []));
    }
    sortie(probe($_GET));
} catch (PompaError $e) { sortie(['ok' => false, 'error' => $e->getMessage()]); }
catch (Throwable $e) { error_log('pompa : ' . $e); sortie(['ok' => false, 'error' => 'Erreur interne : voir le journal du serveur']); }
