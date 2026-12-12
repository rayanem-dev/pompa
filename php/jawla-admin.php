<?php
declare(strict_types=1);
/** Point d'entrée de l'API d'administration JawlaDev (lecture seule) ; l'adresse publique /jawla-admin/v1/… est réécrite vers ce fichier par .htaccess. Voir inc/jawlaadmin.php. */
header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff');
require __DIR__ . '/inc/bootstrap.php';
function fin(int $code, ?array $o = null): void {
    http_response_code($code);
    if ($o !== null) { header('Content-Type: application/json; charset=utf-8'); echo json_encode($o, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION); }
    exit;
}
try {
    $conf = pompa_conf(); Cfg::init($conf); Db::connect($conf['db']); Store::setTenant('', '');
    if (!empty($conf['testing'])) { $o = Props::get('TEST_OFFSET'); Clock::$offset = $o !== null ? (float)$o : 0.0; }
    $https = (($_SERVER['HTTPS'] ?? '') !== '' && $_SERVER['HTTPS'] !== 'off') || strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https' || !empty($conf['testing']);
    $chemin = (string)parse_url((string)($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_PATH);
    if (preg_match('#/jawla-admin/v1/telechargement/([a-f0-9]{32})/?$#', $chemin, $mt)) {   // lien à usage unique (5 minutes) donné par GET /sauvegardes/<id>/fichier : jamais public
        $f = $https ? JawlaAdmin::telechargement($mt[1]) : null; if (!$f) fin(404);
        http_response_code(200); header('Content-Type: application/octet-stream'); header('Content-Disposition: attachment; filename="' . $f['nom'] . '"'); header('Content-Length: ' . strlen($f['octets'])); header('X-Content-SHA256: ' . $f['sha256']);
        echo $f['octets']; exit;
    }
    [$statut, $corps] = JawlaAdmin::repondre(['methode' => (string)($_SERVER['REQUEST_METHOD'] ?? 'GET'), 'chemin' => (string)parse_url((string)($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_PATH),
        'heure' => $_SERVER['HTTP_X_JD_TIME'] ?? '', 'nonce' => $_SERVER['HTTP_X_JD_NONCE'] ?? '', 'sig' => $_SERVER['HTTP_X_JD_SIG'] ?? '', 'idem' => $_SERVER['HTTP_X_JD_IDEM'] ?? '', 'corps' => (string)file_get_contents('php://input'), 'https' => $https]);
    fin($statut, $corps);
} catch (Throwable $e) { error_log('pompa jawla-admin : ' . $e->getMessage()); fin(500); }
