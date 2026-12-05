<?php
declare(strict_types=1);
/**
 * API d'administration de JawlaDev (lecture seule) : GET /jawla-admin/v1/clients et /jawla-admin/v1/ping.
 * Signée par une clé secrète (variable d'environnement JAWLA_ADMIN_KEY de l'hébergement, jamais dans le dépôt) : en-têtes X-JD-Time, X-JD-Nonce, X-JD-Sig.
 * N'écrit rien dans les données de Pompa (seulement un nonce à usage unique, un compteur d'appels et le journal des appels). Aucune donnée personnelle ni métier.
 */
class JawlaAdmin {
    const LIMITE_PAR_MINUTE = 30; const TOLERANCE = 120; const NONCE_SECONDES = 300; const MAX_CLIENTS = 2000;

    public static function cle(): string {
        $k = getenv('JAWLA_ADMIN_KEY'); if (!is_string($k) || $k === '') $k = (string)($_SERVER['JAWLA_ADMIN_KEY'] ?? $_SERVER['REDIRECT_JAWLA_ADMIN_KEY'] ?? '');
        if ($k === '') $k = (string)(Cfg::$conf['jawla_admin_key'] ?? '');
        return strlen($k) >= 32 ? $k : '';
    }
    public static function signature(string $cle, string $methode, string $chemin, $heure, string $nonce, string $corps): string {
        return hash_hmac('sha256', $methode . "\n" . $chemin . "\n" . $heure . "\n" . $nonce . "\n" . hash('sha256', $corps), $cle);
    }
    private static function journal(string $resultat): void {
        try {
            $l = json_decode(Props::get('JAWLA_ADMIN_LOG') ?? '[]', true); if (!is_array($l)) $l = [];
            $l[] = [gmdate('Y-m-d\TH:i:s\Z', (int)Clock::now()), $resultat]; Props::set('JAWLA_ADMIN_LOG', json_encode(array_slice($l, -100)));
        } catch (Throwable $e) { /* le journal ne doit jamais bloquer la réponse */ }
    }
    /** Traite une requête ; $r = methode, chemin, heure, nonce, sig, corps, https. Retourne [statut HTTP, corps JSON ou null]. */
    public static function repondre(array $r): array {
        $cle = self::cle(); if ($cle === '') return [503, null];
        $min = (int)(Clock::now() / 60); $kc = 'JA_RATE_' . $min; $n = (int)(Cache::get($kc) ?? 0);
        if ($n >= self::LIMITE_PAR_MINUTE) { self::journal('429'); return [429, null]; }
        Cache::put($kc, (string)($n + 1), 120);
        $chemin = rtrim((string)($r['chemin'] ?? ''), '/');
        $route = $chemin === '/jawla-admin/v1/clients' ? 'clients' : ($chemin === '/jawla-admin/v1/ping' ? 'ping' : '');
        $t = (string)($r['heure'] ?? ''); $nonce = (string)($r['nonce'] ?? ''); $sig = (string)($r['sig'] ?? '');
        if (empty($r['https']) || $route === '' || ($r['methode'] ?? '') !== 'GET' || !preg_match('/^\d{1,12}$/', $t) || abs((int)Clock::now() - (int)$t) > self::TOLERANCE || !preg_match('/^[a-f0-9]{16,64}$/', $nonce)
            || !hash_equals(self::signature($cle, (string)$r['methode'], (string)$r['chemin'], $t, $nonce, (string)($r['corps'] ?? '')), $sig)) { self::journal('401'); return [401, null]; }
        $kn = 'JA_NONCE_' . $nonce; if (Cache::get($kn) !== null) { self::journal('401 rejeu'); return [401, null]; }
        Cache::put($kn, '1', self::NONCE_SECONDES);
        $tete = ['api' => 1, 'app' => 'pompa', 'version' => Cfg::VERSION];
        if ($route === 'ping') { self::journal('200 ping'); return [200, $tete]; }
        $clients = self::clients(); self::journal('200 clients ' . count($clients));
        return [200, $tete + ['generated' => gmdate('Y-m-d\TH:i:s\Z', (int)Clock::now()), 'clients' => $clients]];
    }
    /** Statut RÉEL appliqué par Pompa (Tenants::checkLicense) : suspendu, expiré à la fin de licence, sinon essai ou actif. */
    public static function statut(array $c): string {
        if ($c['statut'] === 'suspendu') return 'suspendu';
        if ($c['fin_licence'] !== '' && $c['fin_licence'] < Dates::today()) return 'expire';
        return $c['statut'] === 'essai' ? 'essai' : 'actif';
    }
    private static function date($v): ?string { return preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)$v) ? (string)$v : null; }
    public static function clients(): array {
        $gard = [Store::tenantCode(), Store::tenantId()]; $out = [];
        try {
            $props = Props::all();
            foreach (Tenants::list_() as $c) {
                if ($c['classeur_id'] === '' || $c['code'] === Demo::CODE) continue; // ni l'annuaire de l'éditeur ni la station de démonstration
                if (count($out) >= self::MAX_CLIENTS) break;
                $n = null; $der = null;
                try {
                    Store::setTenant($c['code'], $c['classeur_id']); $n = 0; $k = 'LC_' . $c['code'] . '_';
                    foreach (Store::readTable('Agents') as $a) {
                        if ($a['actif'] !== '1' || $a['type'] === 'vehicule' || $a['role'] === 'client') continue;
                        $n++; $v = json_decode($props[$k . $a['id']] ?? '{}', true); $l = is_array($v) ? (string)($v['last'] ?? '') : '';
                        if ($l !== '' && ($der === null || $l > $der)) $der = $l;
                    }
                } catch (Throwable $e) { $n = null; }
                $mail = filter_var(trim((string)$c['contact']), FILTER_VALIDATE_EMAIL);
                $out[] = ['id' => $c['code'], 'nom' => $c['nom'] !== '' ? $c['nom'] : $c['code'], 'contact_email' => $mail ?: null,
                    'licence' => ['type' => $c['statut'] === 'essai' ? 'essai' : 'autre', 'debut' => null, 'fin' => self::date($c['fin_licence']), 'statut' => self::statut($c)],
                    'utilisateurs' => $n, 'limite_utilisateurs' => null, 'modules' => [], 'cree' => self::date($c['cree_le']), 'derniere_connexion' => $der];
            }
        } finally { Store::setTenant($gard[0], $gard[1]); }
        return $out;
    }
}
