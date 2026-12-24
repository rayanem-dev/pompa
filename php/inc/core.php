<?php
/**
 * Pompa (version PHP / MySQL) — noyau : erreurs, nombres, dates, base de données, propriétés, cache, e-mail et stockage « onglets ».
 * Ce fichier et ses voisins reprennent, fonction par fonction, le serveur Google Apps Script (serveur/*.gs) : mêmes noms, mêmes règles.
 * Les « onglets » du classeur sont des tables ; la colonne « station » sépare l'espace de l'éditeur ('') et celui de chaque station cliente.
 */
declare(strict_types=1);

class PompaError extends Exception {
    public string $codeApp;
    public function __construct(string $message, string $code = 'ERREUR') { parent::__construct($message); $this->codeApp = $code; }
}
function httpErr_(string $message, string $code = 'ERREUR'): PompaError { return new PompaError($message, $code); }

/* ---------- Nombres, textes ---------- */
function num_($v): float {
    if (is_int($v) || is_float($v)) return is_finite((float)$v) ? (float)$v : 0.0;
    if ($v === null || $v === true || $v === false) return $v === true ? 1.0 : 0.0;
    $t = trim(str_replace(',', '.', (string)$v));
    return $t !== '' && is_numeric($t) ? (float)$t : 0.0;
}
function round2_($n): float { return round((float)$n + 1e-12, 2); }
function round3_($n): float { return round((float)$n + 1e-12, 3); }
/** Nombre écrit en texte (comme String(n) en JavaScript : « 100 », « 29.01 »). */
function s_($n): string { if (is_string($n)) return $n; $t = rtrim(rtrim(number_format((float)$n, 10, '.', ''), '0'), '.'); return $t === '' || $t === '-0' ? '0' : $t; }
function clip_($v, int $n): string { return mb_substr(trim(preg_replace('/[\x00-\x1f]+/u', ' ', (string)($v ?? ''))), 0, $n); }
function bool_($v): bool { return $v === true || $v === 1 || $v === '1' || $v === 'true'; }
function email_($v): string { return mb_strtolower(trim((string)($v ?? ''))); }
function validEmail_($v): bool { return (bool)preg_match('/^\S+@\S+\.\S+$/', (string)($v ?? '')); }
function uuid_(): string { $b = random_bytes(16); $b[6] = chr((ord($b[6]) & 0x0f) | 0x40); $b[8] = chr((ord($b[8]) & 0x3f) | 0x80); $h = bin2hex($b); return substr($h, 0, 8) . '-' . substr($h, 8, 4) . '-' . substr($h, 12, 4) . '-' . substr($h, 16, 4) . '-' . substr($h, 20); }
function newId_(string $prefix = ''): string { return ($prefix !== '' ? $prefix . '-' : '') . substr(base_convert((string)(int)(Clock::now() * 1000), 10, 36), -6) . substr(str_replace('-', '', uuid_()), 0, 5); }
function lc_cmp(string $a, string $b): int { return strcmp(mb_strtolower($a), mb_strtolower($b)); }

/* ---------- Horloge (décalable en test) ---------- */
class Clock {
    public static float $offset = 0.0;
    public static function now(): float { return microtime(true) + self::$offset; }
}
class Dates {
    public static function today(): string { return date('Y-m-d', (int)Clock::now()); }
    public static function now(): string { return date('Y-m-d H:i:s', (int)Clock::now()); }
    public static function addDays(string $iso, $n): string { return gmdate('Y-m-d', strtotime($iso . ' 12:00:00 UTC') + (int)$n * 86400); }
    public static function valid($s): bool { $s = (string)($s ?? ''); return (bool)preg_match('/^\d{4}-\d{2}-\d{2}$/', $s) && strtotime($s . ' 00:00:00 UTC') !== false && gmdate('Y-m-d', strtotime($s . ' 00:00:00 UTC')) === $s; }
    public static function diffDays(string $a, string $b): int { return (int)round((strtotime($a . ' 00:00:00 UTC') - strtotime($b . ' 00:00:00 UTC')) / 86400); }
}

/* ---------- Configuration et base de données ---------- */
class Cfg {
    const VERSION = '1.5.10';
    const NOM = 'Pompa';
    const EDITEUR = 'Pompa';
    const COPYRIGHT = '© 2026 JawlaDev — Tous droits réservés';
    const CODE_EDITEUR = 'ADMIN';
    const SESSION_SECONDS = 21600;
    const ROLES = ['admin', 'chef', 'agent'];
    const CATEGORIES = ['huile', 'filtre', 'consommable', 'autre'];
    const UNITES = ['pce', 'l', 'kg', 'boite', 'pack'];
    public static array $conf = [];
    public static array $tables = [];
    public static array $principal = [];
    public static array $longs = [];
    public static array $courts = [];
    public static function init(array $conf): void {
        self::$conf = $conf; date_default_timezone_set($conf['timezone'] ?? 'Africa/Algiers');
        $t = require __DIR__ . '/tables.php'; self::$tables = $t['tables']; self::$principal = $t['principal']; self::$longs = $t['longs']; self::$courts = $t['courts'];
        mb_internal_encoding('UTF-8');
    }
    public static function shell(): string { $u = (string)Props::get('APP_SHELL_URL'); return $u !== '' && substr($u, -1) !== '/' ? $u . '/' : $u; }
}

class Db {
    public static ?PDO $pdo = null;
    public static string $driver = 'mysql';
    public static function connect(array $conf): void {
        $dsn = $conf['dsn'];
        self::$pdo = new PDO($dsn, $conf['user'] ?? null, $conf['pass'] ?? null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
        self::$driver = self::$pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
        if (self::$driver === 'mysql') self::$pdo->exec("SET NAMES utf8mb4");
        if (self::$driver === 'sqlite') { self::$pdo->exec('PRAGMA journal_mode=WAL'); self::$pdo->exec('PRAGMA busy_timeout=20000'); }
    }
    public static function t(string $name): string { return (Cfg::$conf['prefix'] ?? 'pompa_') . strtolower($name); }
    public static function q(string $sql, array $args = []): PDOStatement { $st = self::$pdo->prepare($sql); $st->execute($args); return $st; }
    /** Crée les tables (MySQL : schema.sql ; SQLite, pour les essais : généré depuis tables.php). */
    public static function install(): void {
        if (self::$driver === 'sqlite') {
            $p = Cfg::$conf['prefix'] ?? 'pompa_';
            self::$pdo->exec("CREATE TABLE IF NOT EXISTS {$p}props (k TEXT PRIMARY KEY, v TEXT NOT NULL)");
            self::$pdo->exec("CREATE TABLE IF NOT EXISTS {$p}cache (k TEXT PRIMARY KEY, v TEXT NOT NULL, exp INTEGER NOT NULL)");
            self::$pdo->exec("CREATE TABLE IF NOT EXISTS {$p}mails (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, a TEXT NOT NULL, sujet TEXT NOT NULL, corps TEXT NOT NULL)");
            foreach (Cfg::$tables as $n => $cols) {
                $c = implode(', ', array_map(fn($x, $i) => "`$x` TEXT NOT NULL" . ($i === 0 ? '' : " DEFAULT ''"), $cols, array_keys($cols)));
                self::$pdo->exec("CREATE TABLE IF NOT EXISTS " . self::t($n) . " (seq INTEGER PRIMARY KEY AUTOINCREMENT, station TEXT NOT NULL DEFAULT '', $c, UNIQUE(station, `{$cols[0]}`))");
            }
            return;
        }
        $sql = file_get_contents(__DIR__ . '/../schema.sql'); $sql = str_replace('pompa_', Cfg::$conf['prefix'] ?? 'pompa_', $sql);
        foreach (array_filter(array_map('trim', explode(";\n", $sql))) as $stmt) { $stmt = trim(preg_replace('/^--.*$/m', '', $stmt)); if ($stmt !== '') self::$pdo->exec($stmt); }
    }
}

/** Propriétés du script (INSTALL_KEY, APP_SHELL_URL, OWNER_EMAILS, EDITEUR_*, journaux…) : config.php d'abord, puis la table props. */
class Props {
    public static function get(string $k): ?string {
        $c = Cfg::$conf['props'] ?? []; if (array_key_exists($k, $c) && $c[$k] !== '') return (string)$c[$k];
        $r = Db::q('SELECT v FROM ' . Db::t('props') . ' WHERE k = ?', [$k])->fetch(); return $r ? $r['v'] : null;
    }
    public static function set(string $k, string $v): void {
        $t = Db::t('props'); $u = Db::q("UPDATE $t SET v = ? WHERE k = ?", [$v, $k]);
        if ($u->rowCount() === 0) { try { Db::q("INSERT INTO $t (k, v) VALUES (?, ?)", [$k, $v]); } catch (PDOException $e) { Db::q("UPDATE $t SET v = ? WHERE k = ?", [$v, $k]); } }
    }
    public static function all(): array { $o = []; foreach (Db::q('SELECT k, v FROM ' . Db::t('props'))->fetchAll() as $r) $o[$r['k']] = $r['v']; return $o + (Cfg::$conf['props'] ?? []); }
}
/** Cache (sessions, limites d'essais, présence) : table cache avec expiration. */
class Cache {
    public static function get(string $k): ?string {
        $r = Db::q('SELECT v, exp FROM ' . Db::t('cache') . ' WHERE k = ?', [$k])->fetch(); if (!$r) return null;
        if ((int)$r['exp'] < (int)Clock::now()) { self::remove($k); return null; } return $r['v'];
    }
    public static function put(string $k, string $v, int $ttl = 600): void {
        $t = Db::t('cache'); $exp = (int)Clock::now() + $ttl; $u = Db::q("UPDATE $t SET v = ?, exp = ? WHERE k = ?", [$v, $exp, $k]);
        if ($u->rowCount() === 0) { try { Db::q("INSERT INTO $t (k, v, exp) VALUES (?, ?, ?)", [$k, $v, $exp]); } catch (PDOException $e) { Db::q("UPDATE $t SET v = ?, exp = ? WHERE k = ?", [$v, $exp, $k]); } }
    }
    public static function remove(string $k): void { Db::q('DELETE FROM ' . Db::t('cache') . ' WHERE k = ?', [$k]); }
    /** Nettoyage des entrées expirées : une requête sur 25 suffit (évite les blocages entre requêtes simultanées). */
    public static function purge(): void { if (!empty(Cfg::$conf['testing']) || mt_rand(1, 25) === 1) Db::q('DELETE FROM ' . Db::t('cache') . ' WHERE exp < ?', [(int)Clock::now()]); }
}

/** E-mail : texte + HTML mis en page. En mode test, les messages sont mémorisés (table mails) au lieu d'être envoyés. */
class Mail {
    private static function esc(string $s): string { return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
    public static function send(array $o): void {
        $body = (string)$o['body']; $html = '<div style="font:15px/1.55 system-ui,sans-serif;color:#1d2733;max-width:560px;margin:auto;padding:16px"><div style="font-weight:700;font-size:18px;color:#1E5AA8;margin-bottom:12px">' . self::esc(Cfg::NOM) . '</div><div style="white-space:pre-wrap">' . self::esc($body) . '</div>'
            . (!empty($o['cta']) ? '<p style="margin:20px 0"><a href="' . self::esc($o['cta']['url']) . '" style="background:#1E5AA8;color:#fff;text-decoration:none;padding:11px 20px;border-radius:10px;font-weight:600">' . self::esc($o['cta']['label']) . '</a></p>' : '')
            . '<div style="color:#6b7785;font-size:12px;margin-top:24px">' . self::esc(Cfg::COPYRIGHT) . '</div></div>';
        if (!empty(Cfg::$conf['testing'])) { Db::q('INSERT INTO ' . Db::t('mails') . ' (date, a, sujet, corps) VALUES (?, ?, ?, ?)', [Dates::now(), (string)$o['to'], (string)$o['subject'], $body]); return; }
        // Expéditeur : celui du config.php, sauf l'exemple du modèle ou l'adresse no-reply@ générée à l'installation (boîte inexistante : souvent refusé ou classé indésirable) ; à défaut, pompa@ du domaine du site (SPF / DKIM de l'hébergeur).
        $from = (string)(Cfg::$conf['mail_from'] ?? ''); $hote = preg_replace('/^www\./', '', strtolower((string)preg_replace('/:\d+$/', '', (string)($_SERVER['HTTP_HOST'] ?? 'localhost'))));
        if ($from === '' || preg_match('/^no-reply@|@exemple\.\w+$/i', $from) || !filter_var($from, FILTER_VALIDATE_EMAIL)) $from = 'pompa@' . preg_replace('/^[a-z0-9-]+\.(?=[a-z0-9-]+\.[a-z]+$)/', '', $hote);
        $h = "MIME-Version: 1.0\r\nContent-Type: text/html; charset=UTF-8\r\nFrom: " . Cfg::NOM . " <$from>\r\n" . (!empty($o['replyTo']) ? 'Reply-To: ' . $o['replyTo'] . "\r\n" : '');
        $sujet = '=?UTF-8?B?' . base64_encode((string)$o['subject']) . '?=';
        $smtp = self::smtpConf();
        if ($smtp) { // envoi authentifié par la boîte de l'application (recommandé : bien mieux accepté que mail())
            if (filter_var($smtp['user'], FILTER_VALIDATE_EMAIL)) $from = $smtp['user']; // l'expéditeur est la boîte authentifiée
            $h = "MIME-Version: 1.0\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\nFrom: " . Cfg::NOM . " <$from>\r\nTo: " . $o['to'] . "\r\nSubject: $sujet\r\nDate: " . gmdate('r') . "\r\nMessage-ID: <" . bin2hex(random_bytes(12)) . '@' . substr($from, strrpos($from, '@') + 1) . ">\r\n" . (!empty($o['replyTo']) ? 'Reply-To: ' . $o['replyTo'] . "\r\n" : '');
            if (self::smtpSend($smtp, $from, (string)$o['to'], $h . "\r\n" . chunk_split(base64_encode($html)))) return;
            error_log('pompa : envoi SMTP refusé, essai avec mail() (' . $o['to'] . ')');
        }
        $envoye = @mail((string)$o['to'], $sujet, $html, $h, '-f' . $from); if (!$envoye) $envoye = @mail((string)$o['to'], $sujet, $html, $h);
        if (!$envoye) error_log('pompa : e-mail non accepté par le serveur d\'envoi (' . $o['to'] . ')');
    }

    /** Réglages SMTP : config.php (« smtp » => [host, port, secure, user, pass]) ou variables d'environnement POMPA_SMTP_HOST / _PORT / _SECURE / _USER / _PASS. Jamais dans le dépôt. */
    private static function smtpConf(): ?array {
        $c = Cfg::$conf['smtp'] ?? []; $e = fn($k) => (string)(getenv('POMPA_SMTP_' . $k) ?: '');
        $host = (string)($c['host'] ?? '') ?: $e('HOST'); if ($host === '') return null;
        $port = (int)($c['port'] ?? 0) ?: (int)$e('PORT') ?: 587; $secure = strtolower((string)($c['secure'] ?? '') ?: $e('SECURE') ?: ($port === 465 ? 'ssl' : 'tls'));
        return ['host' => $host, 'port' => $port, 'secure' => $secure, 'user' => (string)($c['user'] ?? '') ?: $e('USER'), 'pass' => (string)($c['pass'] ?? '') ?: $e('PASS')];
    }
    private static function smtpLire($f): array { $rep = ''; while (($l = fgets($f, 1024)) !== false) { $rep .= $l; if (strlen($l) < 4 || $l[3] !== '-') break; } return [(int)substr($rep, 0, 3), $rep]; }
    private static function smtpCmd($f, string $cmd, array $ok): bool { fwrite($f, $cmd . "\r\n"); [$code, $rep] = self::smtpLire($f); if (!in_array($code, $ok, true)) { error_log('pompa SMTP : ' . (preg_match('/^(EHLO|STARTTLS|MAIL|RCPT|DATA|QUIT)\b/', $cmd) ? trim($cmd) : '(identifiants)') . ' → ' . trim($rep)); return false; } return true; }
    /** Client SMTP minimal : SSL (465) ou STARTTLS (587), AUTH LOGIN, un destinataire. Retourne false au moindre refus (l'erreur est journalisée, sans mot de passe). */
    private static function smtpSend(array $c, string $from, string $to, string $donnees): bool {
        $f = @stream_socket_client(($c['secure'] === 'ssl' ? 'ssl://' : 'tcp://') . $c['host'] . ':' . $c['port'], $en, $es, 15); if (!$f) { error_log('pompa SMTP : connexion impossible à ' . $c['host'] . ':' . $c['port'] . " ($es)"); return false; }
        stream_set_timeout($f, 20);
        try {
            [$code] = self::smtpLire($f); if ($code !== 220) return false;
            $nom = substr($from, strrpos($from, '@') + 1) ?: 'localhost';
            if (!self::smtpCmd($f, 'EHLO ' . $nom, [250])) return false;
            if ($c['secure'] === 'tls') { if (!self::smtpCmd($f, 'STARTTLS', [220]) || !@stream_socket_enable_crypto($f, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) { error_log('pompa SMTP : STARTTLS refusé'); return false; } if (!self::smtpCmd($f, 'EHLO ' . $nom, [250])) return false; }
            if ($c['user'] !== '' && (!self::smtpCmd($f, 'AUTH LOGIN', [334]) || !self::smtpCmd($f, base64_encode($c['user']), [334]) || !self::smtpCmd($f, base64_encode($c['pass']), [235]))) return false;
            if (!self::smtpCmd($f, 'MAIL FROM:<' . $from . '>', [250]) || !self::smtpCmd($f, 'RCPT TO:<' . $to . '>', [250, 251]) || !self::smtpCmd($f, 'DATA', [354])) return false;
            $corps = preg_replace('/^\./m', '..', str_replace(["\r\n", "\r", "\n"], "\n", $donnees)); $corps = str_replace("\n", "\r\n", $corps);
            if (!self::smtpCmd($f, rtrim($corps, "\r\n") . "\r\n.", [250])) return false;
            self::smtpCmd($f, 'QUIT', [221]); return true;
        } finally { fclose($f); }
    }
}

/**
 * Stockage « onglets » : une table par onglet, filtrée par la station courante.
 * Toutes les valeurs sont des textes ; la première colonne est la clé ; l'ordre d'insertion (seq) est l'ordre chronologique.
 */
class Store {
    private static string $code = ''; private static string $id = '';
    public static function setTenant(string $code, string $id): void { self::$code = $code; self::$id = $id; }
    public static function tenantCode(): string { return self::$code; }
    public static function tenantId(): string { return self::$id; }
    public static function reset(): void { }
    public static function withMaster(callable $fn) { $keep = [self::$code, self::$id]; self::$code = ''; self::$id = ''; try { return $fn(); } finally { [self::$code, self::$id] = $keep; } }
    public static function cols(string $name): array { if (!isset(Cfg::$tables[$name])) throw new Exception('Onglet inconnu : ' . $name); return Cfg::$tables[$name]; }
    private static function sel(string $name): string { return implode(', ', array_map(fn($c) => "`$c`", self::cols($name))); }
    private static function str(array $row): array { foreach ($row as $k => $v) $row[$k] = $v === null ? '' : (string)$v; return $row; }
    public static function readTable(string $name): array {
        return array_map([self::class, 'str'], Db::q('SELECT ' . self::sel($name) . ' FROM ' . Db::t($name) . ' WHERE station = ? ORDER BY seq', [self::$id])->fetchAll());
    }
    public static function tail(string $name, int $n): array {
        $rows = Db::q('SELECT ' . self::sel($name) . ' FROM ' . Db::t($name) . ' WHERE station = ? ORDER BY seq DESC LIMIT ' . (int)$n, [self::$id])->fetchAll();
        return array_map([self::class, 'str'], array_reverse($rows));
    }
    /** Remonte du plus récent au plus ancien par blocs tant que keep(ligne) est vrai ; renvoie dans l'ordre chronologique. */
    public static function readWhile(string $name, callable $keep): array {
        $out = []; $off = 0; $bloc = 400;
        while (true) {
            $rows = Db::q('SELECT ' . self::sel($name) . ' FROM ' . Db::t($name) . ' WHERE station = ? ORDER BY seq DESC LIMIT ' . $bloc . ' OFFSET ' . $off, [self::$id])->fetchAll();
            if (!$rows) break; $stop = false;
            foreach ($rows as $r) { $r = self::str($r); if ($keep($r)) $out[] = $r; else { $stop = true; break; } }
            if ($stop || count($rows) < $bloc) break; $off += $bloc;
        }
        return array_reverse($out);
    }
    public static function writeTable(string $name, array $rows): void {
        Db::q('DELETE FROM ' . Db::t($name) . ' WHERE station = ?', [self::$id]); self::append($name, $rows);
    }
    public static function append(string $name, $rows): void {
        if ($rows && !isset($rows[0])) $rows = [$rows]; if (!$rows) return; $cols = self::cols($name);
        $sql = 'INSERT INTO ' . Db::t($name) . ' (station, ' . self::sel($name) . ') VALUES (?' . str_repeat(', ?', count($cols)) . ')'; $st = Db::$pdo->prepare($sql);
        foreach ($rows as $r) { $args = [self::$id]; foreach ($cols as $c) $args[] = (string)($r[$c] ?? ''); $st->execute($args); }
    }
    public static function upsertMany(string $name, array $objs): void {
        if (!$objs) return; $cols = self::cols($name); $key = $cols[0]; $t = Db::t($name);
        $set = implode(', ', array_map(fn($c) => "`$c` = ?", array_slice($cols, 1)));
        foreach ($objs as $o) {
            $args = []; foreach (array_slice($cols, 1) as $c) $args[] = (string)($o[$c] ?? '');
            $u = $set === '' ? null : Db::q("UPDATE $t SET $set WHERE station = ? AND `$key` = ?", array_merge($args, [self::$id, (string)$o[$key]]));
            $exists = Db::q("SELECT 1 FROM $t WHERE station = ? AND `$key` = ?", [self::$id, (string)$o[$key]])->fetch();
            if (!$exists) self::append($name, [$o]);
            unset($u);
        }
    }
    public static function upsert(string $name, array $obj): void { self::upsertMany($name, [$obj]); }
    public static function remove(string $name, string $id): void { Db::q('DELETE FROM ' . Db::t($name) . ' WHERE station = ? AND `' . self::cols($name)[0] . '` = ?', [self::$id, $id]); }
    public static function removeStation(string $code): void { foreach (array_keys(Cfg::$tables) as $n) Db::q('DELETE FROM ' . Db::t($n) . ' WHERE station = ?', [$code]); }
}
