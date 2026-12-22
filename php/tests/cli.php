<?php
// Appelle l'API sans serveur web (essais) : php cli.php <fonction> <jeton|-> <arguments JSON>   ou   php cli.php __get <JSON>   ou commandes d'essai « __… ».
require __DIR__ . '/../inc/bootstrap.php';
$conf = pompa_conf(); Cfg::init($conf); Db::connect($conf['db']); $o = Props::get('TEST_OFFSET'); Clock::$offset = $o !== null ? (float)$o : 0.0;
$fn = $argv[1] ?? ''; $out = null;
function jj($x) { return json_encode($x, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION); }
switch ($fn) {
    case '__get': Store::setTenant('', ''); try { $out = probe(json_decode($argv[2], true)); } catch (PompaError $e) { $out = ['ok' => false, 'error' => $e->getMessage()]; } break;
    case '__prop': Props::set($argv[2], $argv[3]); $out = true; break;
    case '__cachekeys': $out = array_map(fn($r) => $r['k'], Db::q('SELECT k FROM ' . Db::t('cache'))->fetchAll()); break;
    case '__cachedel': Cache::remove($argv[2]); $out = true; break;
    case '__mails': $out = Db::q('SELECT date, a AS `to`, sujet AS subject, corps AS body FROM ' . Db::t('mails') . ' ORDER BY id')->fetchAll(); break;
    case '__mailsclear': Db::q('DELETE FROM ' . Db::t('mails')); $out = true; break;
    case '__version': $out = Cfg::VERSION; break;
    case '__install': Setup::install($argv[2], $argv[3], $argv[4]); $out = true; break;
    case '__paramsset': $out = Params::set(json_decode($argv[2], true)); break;
    case '__prospectsoumettre': Store::setTenant('', ''); $out = Prospects::soumettre(json_decode($argv[2], true)); break;
    default: $out = rpc(($argv[2] ?? '-') === '-' ? null : $argv[2], $fn, json_decode($argv[3] ?? '[]', true));
}
echo jj($out);
