<?php
declare(strict_types=1);
/** Utilisateurs d'une station : gérant (admin), responsable (chef), pompiste (agent). Mots de passe : empreinte salée (identique à la version Apps Script). */
class Agents {
    const TOURS = 60;
    public static function hash(string $password, string $salt): string { $h = $salt . '|' . $password; for ($i = 0; $i < self::TOURS; $i++) $h = hash('sha256', $h . $salt); return $h; }
    public static function publicAgent(array $a): array { return ['id' => $a['id'], 'nom' => $a['nom'], 'email' => $a['email'], 'role' => $a['role'], 'contrat' => $a['contrat'], 'tel' => $a['tel'], 'actif' => $a['actif']]; }
    public static function all(): array { return Store::readTable('Agents'); }
    public static function get(string $id): ?array { foreach (self::all() as $a) if ($a['id'] === $id) return $a; return null; }
    public static function byEmail($email): ?array { $email = email_($email); foreach (self::all() as $a) if ($a['email'] === $email) return $a; return null; }
    public static function genPassword(): string { return substr(str_replace('-', '', uuid_()), 0, 10); }
    private static function checkPassword($p): void { if (mb_strlen((string)($p ?? '')) < 8) throw httpErr_('Mot de passe : 8 caractères minimum'); }
    private static function nbAdminsActifs(): int { return count(array_filter(self::all(), fn($x) => $x['role'] === 'admin' && $x['actif'] === '1')); }
    public static function create(?array $user, array $o): array {
        $email = email_($o['email'] ?? ''); $nom = clip_($o['nom'] ?? '', 80); $role = $o['role'] ?? 'agent';
        if (mb_strlen($nom) < 2) throw httpErr_('Nom obligatoire');
        if (!validEmail_($email)) throw httpErr_('Email invalide');
        if (!in_array($role, Cfg::ROLES, true)) throw httpErr_('Profil invalide');
        if ($role === 'admin' && $user && $user['role'] !== 'admin') throw httpErr_('Seul un gérant peut créer un gérant', 'FORBIDDEN');
        if (self::byEmail($email)) throw httpErr_('Cet email est déjà utilisé');
        $password = (string)($o['password'] ?? '') !== '' ? (string)$o['password'] : self::genPassword(); self::checkPassword($password);
        $salt = str_replace('-', '', uuid_());
        $a = ['id' => newId_('A'), 'nom' => $nom, 'email' => $email, 'hash' => self::hash($password, $salt), 'salt' => $salt, 'role' => $role, 'actif' => '1', 'type' => 'personne', 'contrat' => clip_($o['contrat'] ?? '', 40), 'tel' => clip_($o['tel'] ?? '', 30), 'cree_le' => Dates::today()];
        Store::append('Agents', [$a]);
        return ['agent' => self::publicAgent($a), 'password' => $password];
    }
    public static function ensureAdmin(string $email, string $password, string $nom): array {
        $a = self::byEmail($email);
        if ($a) { $s = str_replace('-', '', uuid_()); $a['role'] = 'admin'; $a['actif'] = '1'; $a['salt'] = $s; $a['hash'] = self::hash($password, $s); if ($nom !== '') $a['nom'] = $nom; Store::upsert('Agents', $a); return $a; }
        return self::create(null, ['nom' => $nom !== '' ? $nom : 'Gérant', 'email' => $email, 'password' => $password, 'role' => 'admin'])['agent'];
    }
    public static function update(?array $user, string $id, array $data): array {
        $a = self::get($id); if (!$a) throw httpErr_('Utilisateur introuvable');
        if (array_key_exists('email', $data)) {
            $e = email_($data['email']); if (!validEmail_($e)) throw httpErr_('Email invalide');
            $other = self::byEmail($e); if ($other && $other['id'] !== $a['id']) throw httpErr_('Cet email est déjà utilisé'); $a['email'] = $e;
        }
        if (array_key_exists('nom', $data)) { $n = clip_($data['nom'], 80); if (mb_strlen($n) < 2) throw httpErr_('Nom obligatoire'); $a['nom'] = $n; }
        if (array_key_exists('role', $data)) {
            if (!in_array($data['role'], Cfg::ROLES, true)) throw httpErr_('Profil invalide');
            if ($a['role'] === 'admin' && $data['role'] !== 'admin' && self::nbAdminsActifs() < 2) throw httpErr_('Il doit rester au moins un gérant actif');
            $a['role'] = $data['role'];
        }
        if (array_key_exists('actif', $data)) {
            $on = bool_($data['actif']);
            if (!$on && $a['role'] === 'admin' && self::nbAdminsActifs() < 2) throw httpErr_('Il doit rester au moins un gérant actif');
            if (!$on && $user && ($user['id'] ?? '') === $a['id']) throw httpErr_('Vous ne pouvez pas désactiver votre propre compte');
            $a['actif'] = $on ? '1' : '0';
        }
        if (array_key_exists('contrat', $data)) $a['contrat'] = clip_($data['contrat'], 40);
        if (array_key_exists('tel', $data)) $a['tel'] = clip_($data['tel'], 30);
        Store::upsert('Agents', $a); return $a;
    }
    public static function setPassword(?array $user, string $id, $password): bool {
        $a = self::get($id); if (!$a) throw httpErr_('Utilisateur introuvable'); self::checkPassword($password);
        $a['salt'] = str_replace('-', '', uuid_()); $a['hash'] = self::hash((string)$password, $a['salt']); Store::upsert('Agents', $a); return true;
    }
    /** Envoyer l'accès (compte éditeur) : nouveau mot de passe provisoire (l'ancien ne fonctionne plus) envoyé par e-mail avec le lien et le code entreprise. */
    public static function sendAccess(?array $user, string $id): array {
        $a = self::get($id); if (!$a) throw httpErr_('Utilisateur introuvable');
        if ($a['actif'] !== '1') throw httpErr_('Utilisateur désactivé');
        $pw = self::genPassword(); $a['salt'] = str_replace('-', '', uuid_()); $a['hash'] = self::hash($pw, $a['salt']); Store::upsert('Agents', $a);
        $code = Store::tenantCode(); $url = Cfg::shell() . ($code ? '?c=' . $code : '');
        Mail::send(['to' => $a['email'], 'cta' => ['label' => 'Ouvrir Pompa', 'url' => $url], 'subject' => 'Votre accès à Pompa',
            'body' => 'Bonjour ' . $a['nom'] . ",\nVoici vos accès à Pompa.\nLien : " . $url . "\n" . ($code ? 'Code entreprise : ' . $code . "\n" : '') . 'Identifiant : ' . $a['email'] . "\nMot de passe provisoire : " . $pw . "\n(à changer à la première connexion)"]);
        return ['envoye' => true, 'to' => $a['email']];
    }
    public static function verify(?array $a, $password): bool { return $a !== null && $a['actif'] === '1' && hash_equals($a['hash'], self::hash((string)($password ?? ''), $a['salt'])); }
}

/** Authentification : connexion, sessions (table cache), présence « en ligne », journal des connexions. */
class Auth {
    const ONLINE_SECONDS = 180;
    public static function login($email, $password, $code): array {
        Tenants::use_($code); $email = email_($email);
        $key = 'LF_' . (Store::tenantCode() ?: 'MAIN') . '_' . $email; $n = (int)(Cache::get($key) ?? 0);
        if ($n >= 8) throw httpErr_('Trop de tentatives : réessayez dans 10 minutes');
        $a = Agents::byEmail($email);
        if (!Agents::verify($a, $password)) { Cache::put($key, (string)($n + 1), 600); throw httpErr_('E-mail ou mot de passe incorrect'); }
        Cache::remove($key); self::noteLogin(Store::tenantCode(), $a);
        return self::openSession(Tenants::normCode($code), $a);
    }
    public static function resume($token): array {
        if (!$token) throw httpErr_('Session expirée : reconnectez-vous', 'AUTH');
        $v = Cache::get('S_' . $token); if ($v === null) throw httpErr_('Session expirée : reconnectez-vous', 'AUTH');
        $p = explode('|', $v); $code = $p[0];
        if ($code === '' && Tenants::multi()) $code = Cfg::CODE_EDITEUR;
        Tenants::use_($code); $a = Agents::get($p[1]);
        if (!$a || $a['actif'] !== '1') throw httpErr_('Compte désactivé', 'AUTH');
        self::touch(Store::tenantCode(), $a['id']); return $a;
    }
    public static function logout($token): bool { if ($token) Cache::remove('S_' . $token); return true; }
    private static function tkey(string $code): string { return $code !== '' ? $code : 'MAIN'; }
    private static function journalAdd(string $code, array $agent): void {
        $list = json_decode(Props::get('LOG_ALL') ?? '[]', true) ?: [];
        array_unshift($list, [gmdate('Y-m-d\TH:i:s') . '.000Z', $code, mb_substr((string)($agent['nom'] ?? ''), 0, 40), $agent['role'] ?? '']);
        $list = array_slice($list, 0, 60); $s = json_encode($list, JSON_UNESCAPED_UNICODE);
        while (strlen($s) > 8500 && count($list) > 5) { array_pop($list); $s = json_encode($list, JSON_UNESCAPED_UNICODE); }
        Props::set('LOG_ALL', $s);
    }
    public static function journalSupport(string $code, array $user, ?array $cible): void { try { self::journalAdd($code, ['nom' => 'Support → ' . ($cible['nom'] ?? $user['nom'] ?? 'éditeur'), 'role' => 'support']); } catch (Throwable $e) { /* facultatif */ } }
    public static function journal(): array { return json_decode(Props::get('LOG_ALL') ?? '[]', true) ?: []; }
    public static function noteLogin(string $code, array $agent): void {
        try {
            $k = 'LC_' . self::tkey($code) . '_' . $agent['id']; $v = json_decode(Props::get($k) ?? '{}', true) ?: []; $now = gmdate('Y-m-d\TH:i:s') . '.000Z';
            Props::set($k, json_encode(['last' => $now, 'prev' => $v['last'] ?? '', 'n' => ((int)($v['n'] ?? 0)) + 1]));
            self::touch($code, $agent['id'], true); self::journalAdd($code, $agent);
        } catch (Throwable $e) { /* connexion non notée */ }
    }
    public static function touch(string $code, string $agentId, bool $force = false): void {
        try {
            $k = 'PRES_' . self::tkey($code); $m = json_decode(Cache::get($k) ?? '{}', true) ?: []; $now = (int)(Clock::now() * 1000);
            if (!$force && isset($m[$agentId]) && $now - $m[$agentId] < 60000) return;
            $m[$agentId] = $now; foreach ($m as $id => $t) if ($now - $t > 3600000) unset($m[$id]);
            Cache::put($k, json_encode($m), 3600);
        } catch (Throwable $e) { /* présence facultative */ }
    }
    public static function activity(): array {
        $code = Store::tenantCode(); $all = Props::all(); $m = json_decode(Cache::get('PRES_' . self::tkey($code)) ?? '{}', true) ?: []; $now = (int)(Clock::now() * 1000); $out = [];
        foreach (Store::readTable('Agents') as $a) {
            if ($a['actif'] !== '1' || $a['type'] === 'vehicule') continue;
            $v = json_decode($all['LC_' . self::tkey($code) . '_' . $a['id']] ?? '{}', true) ?: []; $seen = $m[$a['id']] ?? 0;
            $out[] = ['id' => $a['id'], 'nom' => $a['nom'], 'role' => $a['role'], 'contrat' => $a['contrat'], 'email' => $a['email'], 'en_ligne' => $seen && $now - $seen < self::ONLINE_SECONDS * 1000,
                'vu' => $seen ? gmdate('Y-m-d\TH:i:s', intdiv($seen, 1000)) . '.000Z' : '', 'derniere' => $v['last'] ?? '', 'precedente' => $v['prev'] ?? '', 'n' => (int)($v['n'] ?? 0)];
        }
        usort($out, function ($x, $y) { $d = ((int)$y['en_ligne']) - ((int)$x['en_ligne']); if ($d) return $d; if ($x['derniere'] !== $y['derniere']) return $x['derniere'] < $y['derniere'] ? 1 : -1; return lc_cmp($x['nom'], $y['nom']); });
        return $out;
    }
    public static function openSession(string $code, array $agent): array {
        $token = uuid_() . str_replace('-', '', uuid_()); Cache::put('S_' . $token, $code . '|' . $agent['id'], Cfg::SESSION_SECONDS);
        return ['token' => $token, 'user' => Agents::publicAgent($agent)];
    }
}
