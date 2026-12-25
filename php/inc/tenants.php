<?php
declare(strict_types=1);
/**
 * Plusieurs stations sur une même installation : l'annuaire (table clients, espace de l'éditeur) donne pour un code entreprise le statut et la fin de licence.
 * Version PHP : une station = les lignes dont « station » vaut son code (pas de classeur séparé). Mêmes règles et mêmes réponses que la version Apps Script.
 */
class Tenants {
    const STATUTS = ['essai', 'actif', 'suspendu'];
    public static function normCode($c): string { return preg_replace('/[^A-Z0-9_-]/', '', strtoupper((string)($c ?? ''))); }
    private static function validCode(string $c): bool { return (bool)preg_match('/^[A-Z0-9][A-Z0-9_-]{1,19}$/', $c) && $c !== Cfg::CODE_EDITEUR; }
    public static function list_(): array { return Store::withMaster(fn() => Store::readTable('Clients')); }
    private static function save(array $rows): void { Store::withMaster(function () use ($rows) { Store::writeTable('Clients', $rows); }); }
    public static function find(string $code): ?array { foreach (self::list_() as $c) if ($c['code'] === $code) return $c; return null; }
    public static function multi(): bool { return count(self::list_()) > 0; }
    private static function failedCode(): void {
        $n = (int)(Cache::get('CODE_FAILS') ?? 0); if ($n >= 60) throw httpErr_('Trop de codes incorrects, réessayez dans 10 minutes');
        Cache::put('CODE_FAILS', (string)($n + 1), 600); throw httpErr_('Code entreprise inconnu');
    }
    private static function checkLicense(array $c): void {
        if ($c['statut'] === 'suspendu') throw httpErr_('Accès suspendu : contactez l\'éditeur ou votre administrateur', 'SUSPENDU');
        if ($c['fin_licence'] !== '' && $c['fin_licence'] < Dates::today()) throw httpErr_('Licence expirée le ' . implode('/', array_reverse(explode('-', $c['fin_licence']))) . ' : contactez l\'éditeur', 'SUSPENDU');
    }
    /** Positionne la station courante (équivalent de Tenants.use). */
    public static function use_($code): array {
        $code = self::normCode($code); Store::setTenant('', '');
        if ($code === Cfg::CODE_EDITEUR) return ['code' => $code, 'nom' => 'Administration', 'master' => true];
        if (!self::multi()) return ['code' => '', 'nom' => '', 'master' => true];
        if ($code === '') throw httpErr_('Code entreprise requis');
        $c = self::find($code); if (!$c) self::failedCode();
        self::checkLicense($c); Store::setTenant($c['code'], $c['classeur_id']); return $c;
    }
    private static function ownerEmails(): array { return array_values(array_filter(preg_split('/[\s,;]+/', mb_strtolower((string)(Props::get('OWNER_EMAILS') ?? ''))))); }
    public static function isOwner(?array $user): bool {
        if (!$user || $user['role'] !== 'admin' || Store::tenantId() !== '') return false;
        $o = self::ownerEmails(); return !$o || in_array(mb_strtolower($user['email']), $o, true);
    }
    public static function requireOwner(?array $user): void { if (!self::isOwner($user)) throw httpErr_('Réservé à l\'éditeur', 'FORBIDDEN'); }
    public static function lien(string $code): string { return Cfg::shell() . '?c=' . $code; }
    private static function view(array $c): array {
        return ['code' => $c['code'], 'nom' => $c['nom'], 'statut' => $c['statut'], 'fin_licence' => $c['fin_licence'], 'contact' => $c['contact'], 'exec_url' => $c['exec_url'], 'note' => $c['note'], 'cree_le' => $c['cree_le'], 'principal' => $c['classeur_id'] === '',
            'vitrine' => $c['vitrine'] === '1', 'lien' => self::lien($c['code']), 'classeur' => ''];
    }
    public static function clients(?array $user): array { self::requireOwner($user); return ['clients' => array_map([self::class, 'view'], array_values(array_filter(self::list_(), fn($c) => $c['classeur_id'] !== ''))), 'base' => Cfg::shell()]; }
    private static function ensureMasterRow(array $rows): array {
        foreach ($rows as $c) if ($c['classeur_id'] === '') return $rows;
        $p = Store::withMaster(fn() => Params::get()); $code = mb_substr(self::normCode($p['prestataire_nom']), 0, 14);
        $dup = false; foreach ($rows as $c) if ($c['code'] === $code) $dup = true;
        if (!self::validCode($code) || $dup) $code = 'PRINCIPAL';
        array_unshift($rows, ['code' => $code, 'nom' => $p['prestataire_nom'] ?: 'Espace principal', 'classeur_id' => '', 'statut' => 'actif', 'fin_licence' => '', 'contact' => '', 'exec_url' => '', 'cree_le' => Dates::today(), 'note' => 'Espace principal (annuaire)', 'vitrine' => '']);
        return $rows;
    }
    public static function create(?array $user, array $o): array {
        self::requireOwner($user);
        $code = self::normCode($o['code'] ?? ''); $nom = trim((string)($o['nom'] ?? '')); $email = mb_strtolower(trim((string)($o['admin_email'] ?? '')));
        if (!self::validCode($code)) throw httpErr_('Code : 2 à 20 caractères (lettres, chiffres, - ou _)');
        if ($nom === '') throw httpErr_('Nom de la société obligatoire');
        if (!preg_match('/^\S+@\S+\.\S+$/', $email)) throw httpErr_("E-mail de l'administrateur invalide");
        if (!empty($o['fin_licence']) && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $o['fin_licence'])) throw httpErr_('Fin de licence : AAAA-MM-JJ');
        $rows = self::ensureMasterRow(self::list_());
        foreach ($rows as $c) if ($c['code'] === $code) throw httpErr_('Ce code existe déjà');
        $password = (string)($o['admin_password'] ?? '') !== '' ? (string)$o['admin_password'] : substr(str_replace('-', '', uuid_()), 0, 10);
        $keep = [Store::tenantCode(), Store::tenantId()]; Store::setTenant($code, $code);
        try {
            Agents::ensureAdmin($email, $password, trim((string)($o['admin_nom'] ?? '')) ?: 'Gestionnaire ' . $nom);
            Params::set(['prestataire_nom' => $nom]);
        } finally { Store::setTenant($keep[0], $keep[1]); }
        $row = ['code' => $code, 'nom' => $nom, 'classeur_id' => $code, 'statut' => ($o['statut'] ?? '') === 'essai' ? 'essai' : 'actif', 'fin_licence' => (string)($o['fin_licence'] ?? ''), 'contact' => trim((string)($o['contact'] ?? '')), 'exec_url' => '', 'cree_le' => Dates::today(), 'note' => '', 'vitrine' => ''];
        $rows[] = $row; self::save($rows); $url = self::lien($code);
        return ['client' => self::view($row), 'admin' => ['email' => $email, 'password' => $password],
            'message' => "Bonjour,\nVotre espace Pompa « $nom » est prêt.\nLien : $url\nCode entreprise : $code\nIdentifiant : $email\nMot de passe provisoire : $password\n(à changer à la première connexion)"];
    }
    public static function vitrine(): array {
        $l = array_values(array_filter(self::list_(), fn($c) => $c['vitrine'] === '1' && $c['classeur_id'] !== '' && $c['statut'] !== 'suspendu'));
        $l = array_map(fn($c) => ['code' => $c['code'], 'nom' => $c['nom']], $l); usort($l, fn($a, $b) => $a['nom'] < $b['nom'] ? -1 : 1); return $l;
    }
    public static function resolve($code): array {
        $code = self::normCode($code); if (!self::multi()) return ['nom' => '', 'exec_url' => '']; if ($code === '') throw httpErr_('Code entreprise requis');
        $c = self::find($code); if (!$c) self::failedCode(); self::checkLicense($c); return ['nom' => $c['nom'], 'exec_url' => $c['exec_url']];
    }
    public static function test(?array $user, $code): array {
        self::requireOwner($user); $c = self::find(self::normCode($code)); if (!$c) throw httpErr_('Client introuvable');
        $keep = [Store::tenantCode(), Store::tenantId()];
        try { Store::setTenant($c['code'], $c['classeur_id']); $ag = Store::readTable('Agents');
            return ['ok' => true, 'classeur' => 'Base MySQL', 'onglets' => count(Cfg::$tables), 'agents' => count(array_filter($ag, fn($a) => $a['role'] !== 'admin' && $a['role'] !== 'client')), 'administrateurs' => count(array_filter($ag, fn($a) => $a['role'] === 'admin')), 'adresse' => 'déploiement commun'];
        } finally { Store::setTenant($keep[0], $keep[1]); }
    }
    public static function update(?array $user, $code, ?array $patch): array {
        self::requireOwner($user); $patch = $patch ?? []; $rows = self::list_(); $i = null; $n = self::normCode($code);
        foreach ($rows as $k => $x) if ($x['code'] === $n) $i = $k; if ($i === null) throw httpErr_('Client introuvable'); $c = &$rows[$i];
        if (array_key_exists('statut', $patch)) {
            if (!in_array($patch['statut'], self::STATUTS, true)) throw httpErr_('Statut invalide');
            if ($c['classeur_id'] === '' && $patch['statut'] === 'suspendu') throw httpErr_('Le classeur principal (annuaire, éditeur) ne peut pas être suspendu');
            $c['statut'] = $patch['statut'];
        }
        if (array_key_exists('fin_licence', $patch)) { if ($patch['fin_licence'] && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $patch['fin_licence'])) throw httpErr_('Fin de licence : AAAA-MM-JJ'); $c['fin_licence'] = (string)$patch['fin_licence']; }
        if (!empty($patch['exec_url']) && !preg_match('#^https://script\.google\.com/(a/macros/[\w.-]+|macros)/s/[\w-]+/exec$#', trim((string)$patch['exec_url']))) throw httpErr_('Adresse dédiée : https://script.google.com/macros/s/…/exec');
        if (array_key_exists('vitrine', $patch)) $c['vitrine'] = ($patch['vitrine'] === true || $patch['vitrine'] === '1' || $patch['vitrine'] === 1) ? '1' : '0';
        foreach (['nom', 'contact', 'note', 'exec_url'] as $k) if (array_key_exists($k, $patch)) $c[$k] = trim((string)$patch[$k]);
        self::save($rows); return self::view($c);
    }
    private static function inClient(array $c, callable $fn) { $keep = [Store::tenantCode(), Store::tenantId()]; try { Store::setTenant($c['code'], $c['classeur_id']); return $fn(); } finally { Store::setTenant($keep[0], $keep[1]); } }
    private static function mustFind($code): array { $c = self::find(self::normCode($code)); if (!$c) throw httpErr_('Client introuvable'); return $c; }
    public static function activityAll(?array $user): array {
        self::requireOwner($user); $rows = self::list_(); $out = [];
        if (!$rows) $rows = [['code' => '', 'nom' => 'Espace principal', 'classeur_id' => '', 'statut' => 'actif', 'fin_licence' => '']];
        foreach ($rows as $c) {
            $item = ['code' => $c['classeur_id'] !== '' ? $c['code'] : '', 'nom' => $c['nom'] ?: $c['code'], 'statut' => $c['statut'] ?: 'actif', 'fin_licence' => $c['fin_licence'] ?: '', 'principal' => $c['classeur_id'] === '', 'gens' => [], 'erreur' => ''];
            try { $item['gens'] = self::inClient(['code' => $item['code'], 'classeur_id' => $c['classeur_id'] !== '' ? $c['classeur_id'] : ''], fn() => Auth::activity()); } catch (Throwable $e) { $item['erreur'] = $e->getMessage(); }
            $out[] = $item;
        }
        return $out;
    }
    public static function admins(?array $user, $code): array {
        self::requireOwner($user);
        return self::inClient(self::mustFind($code), fn() => array_values(array_map(fn($a) => ['id' => $a['id'], 'nom' => $a['nom'], 'email' => $a['email'], 'actif' => $a['actif']], array_filter(Store::readTable('Agents'), fn($a) => $a['role'] === 'admin'))));
    }
    public static function adminUpdate(?array $user, $code, ?array $o): array {
        self::requireOwner($user); $o = $o ?? [];
        return self::inClient(self::mustFind($code), function () use ($o) {
            $a = null; foreach (Store::readTable('Agents') as $x) if ($x['role'] === 'admin' && $x['id'] === ($o['id'] ?? '')) $a = $x; if (!$a) throw httpErr_('Administrateur introuvable');
            $pseudo = ['role' => 'admin', 'id' => '']; $data = [];
            if (array_key_exists('email', $o) && mb_strtolower(trim((string)$o['email'])) !== $a['email']) $data['email'] = $o['email'];
            if (array_key_exists('nom', $o) && trim((string)$o['nom']) !== '' && trim((string)$o['nom']) !== $a['nom']) $data['nom'] = $o['nom'];
            if ($data) Agents::update($pseudo, $a['id'], $data);
            $password = ''; if (!empty($o['reinit']) || (string)($o['password'] ?? '') !== '') { $password = (string)($o['password'] ?? '') !== '' ? (string)$o['password'] : substr(str_replace('-', '', uuid_()), 0, 10); Agents::setPassword($pseudo, $a['id'], $password); }
            $b = Agents::get($a['id']); return ['id' => $b['id'], 'nom' => $b['nom'], 'email' => $b['email'], 'password' => $password];
        });
    }
    // ---- Utilisateurs d'un client (tous : gérants, responsables, agents, comptes client) : Modifier / Mot de passe / Envoyer l'accès / Désactiver.
    private static function pseudoAdmin(array $user): array { return ['role' => 'admin', 'id' => '', 'nom' => $user['nom'], 'email' => $user['email']]; }
    private static function userView(array $a): array { return ['id' => $a['id'], 'nom' => $a['nom'], 'email' => $a['email'], 'role' => $a['role'], 'fonction' => $a['fonction'] ?? '', 'contrat' => $a['contrat'], 'actif' => $a['actif'], 'vehicule' => ($a['type'] ?? '') === 'vehicule']; }
    public static function usersAll(?array $user, $code): array {
        self::requireOwner($user); $ordre = ['admin' => 1, 'chef' => 2, 'agent' => 3, 'client' => 4];
        return self::inClient(self::mustFind($code), function () use ($ordre) {
            $l = array_map(fn($a) => self::userView($a), Store::readTable('Agents'));
            usort($l, fn($x, $y) => (($ordre[$x['role']] ?? 9) <=> ($ordre[$y['role']] ?? 9)) ?: strcasecmp((string)$x['nom'], (string)$y['nom'])); return $l;
        });
    }
    private static function mustUser($id): array {
        foreach (Store::readTable('Agents') as $a) if ($a['id'] === $id) return $a;
        throw httpErr_('Utilisateur introuvable');
    }
    public static function userUpdate(?array $user, $code, $id, $o): array {
        self::requireOwner($user); $o = $o ?? [];
        return self::inClient(self::mustFind($code), function () use ($user, $id, $o) {
            $a = self::mustUser($id); $data = [];
            foreach (['nom', 'email', 'fonction'] as $k) if (array_key_exists($k, $o)) $data[$k] = $o[$k];
            if (array_key_exists('actif', $o)) {
                $data['actif'] = !empty($o['actif']);
                if (!$data['actif'] && $a['role'] === 'admin' && count(array_filter(Store::readTable('Agents'), fn($x) => $x['role'] === 'admin' && $x['actif'] === '1' && $x['id'] !== $id)) === 0) throw httpErr_('Impossible de désactiver le dernier administrateur actif de ce client');
            }
            return self::userView(Agents::update(self::pseudoAdmin($user), $id, $data));
        });
    }
    public static function userPassword(?array $user, $code, $id, $password): array {
        self::requireOwner($user);
        return self::inClient(self::mustFind($code), function () use ($user, $id, $password) {
            $a = self::mustUser($id); $pw = (string)($password ?? '') !== '' ? (string)$password : substr(str_replace('-', '', uuid_()), 0, 10);
            Agents::setPassword(self::pseudoAdmin($user), $a['id'], $pw); return ['id' => $a['id'], 'email' => $a['email'], 'password' => $pw];
        });
    }
    public static function userSendAccess(?array $user, $code, $id): array {
        self::requireOwner($user);
        return self::inClient(self::mustFind($code), function () use ($user, $id) { self::mustUser($id); return Agents::sendAccess(self::pseudoAdmin($user), $id); });
    }
    public static function remove(?array $user, $code, $confirm): array {
        self::requireOwner($user); $c = self::mustFind($code);
        if ($c['classeur_id'] === '') throw httpErr_('Le classeur principal (annuaire, éditeur) ne peut pas être supprimé');
        if (self::normCode($confirm) !== $c['code']) throw httpErr_('Confirmation incorrecte : tapez le code du client (' . $c['code'] . ')');
        Store::removeStation($c['code']); self::save(array_values(array_filter(self::list_(), fn($x) => $x['code'] !== $c['code']))); return ['supprime' => $c['code']];
    }
    public static function access(?array $user, $code, $userId): array {
        self::requireOwner($user); $c = self::mustFind($code); self::checkLicense($c);
        $cible = self::inClient($c, function () use ($userId) {
            $actifs = array_values(array_filter(Store::readTable('Agents'), fn($a) => $a['actif'] === '1' && $a['type'] !== 'vehicule'));
            foreach ($actifs as $a) if ($userId ? $a['id'] === $userId : $a['role'] === 'admin') return $a; return null;
        });
        if (!$cible) throw httpErr_($userId ? 'Utilisateur introuvable' : 'Aucun administrateur actif dans ce classeur');
        Auth::journalSupport($c['code'], $user, $cible);
        return ['code' => $c['code'], 'societe' => $c['nom'], 'statut' => $c['statut']] + Auth::openSession($c['code'], $cible);
    }
    public static function users(?array $user, $code): array {
        self::requireOwner($user); $ordre = ['admin' => 1, 'chef' => 2, 'agent' => 3, 'client' => 4];
        return self::inClient(self::mustFind($code), function () use ($ordre) {
            $l = array_values(array_map(fn($a) => ['id' => $a['id'], 'nom' => $a['nom'], 'role' => $a['role'], 'contrat' => $a['contrat'], 'email' => $a['email']], array_filter(Store::readTable('Agents'), fn($a) => $a['actif'] === '1' && $a['type'] !== 'vehicule')));
            usort($l, fn($x, $y) => (($ordre[$x['role']] ?? 9) - ($ordre[$y['role']] ?? 9)) ?: lc_cmp($x['nom'], $y['nom'])); return $l;
        });
    }
    public static function contact(): array { return ['nom' => Props::get('EDITEUR_NOM') ?: Cfg::EDITEUR, 'email' => Props::get('EDITEUR_EMAIL') ?: '', 'tel' => Props::get('EDITEUR_TEL') ?: '']; }
    public static function setContact(?array $user, ?array $o): array {
        self::requireOwner($user); $o = $o ?? []; $email = trim((string)($o['email'] ?? '')); if ($email !== '' && !preg_match('/^\S+@\S+\.\S+$/', $email)) throw httpErr_('E-mail invalide');
        Props::set('EDITEUR_NOM', trim((string)($o['nom'] ?? ''))); Props::set('EDITEUR_EMAIL', $email); Props::set('EDITEUR_TEL', trim((string)($o['tel'] ?? ''))); return self::contact();
    }
    public static function apropos(array $user): array {
        $code = Store::tenantCode(); $c = $code !== '' ? self::find($code) : null; $lic = ['statut' => 'actif', 'fin' => '', 'jours' => null, 'illimitee' => true];
        if ($c) { $lic = ['statut' => $c['statut'], 'fin' => $c['fin_licence'], 'jours' => null, 'illimitee' => $c['fin_licence'] === '']; if ($c['fin_licence'] !== '') $lic['jours'] = Dates::diffDays($c['fin_licence'], Dates::today()); }
        return ['societe' => $c ? $c['nom'] : Params::get()['prestataire_nom'], 'code' => $code, 'licence' => $lic, 'editeur' => self::contact(), 'version' => Cfg::VERSION, 'copyright' => Cfg::COPYRIGHT];
    }
    public static function commentaire(array $user, ?array $o): array {
        $o = $o ?? []; $sujet = mb_substr(trim((string)($o['sujet'] ?? '')), 0, 120); $message = mb_substr(trim((string)($o['message'] ?? '')), 0, 4000);
        if (mb_strlen($message) < 5) throw httpErr_('Écrivez votre commentaire');
        $key = 'CMT_' . Store::tenantCode() . '_' . $user['id']; $n = (int)(Cache::get($key) ?? 0); if ($n >= 5) throw httpErr_('Trop de messages : réessayez dans une heure');
        $to = self::contact()['email'] ?: (self::ownerEmails()[0] ?? ''); if ($to === '') throw httpErr_("L'éditeur n'a pas encore indiqué son adresse e-mail : contactez-le directement");
        $c = Store::tenantCode() !== '' ? self::find(Store::tenantCode()) : null;
        Mail::send(['to' => $to, 'replyTo' => $user['email'], 'subject' => '[Pompa] ' . ($c ? $c['nom'] : 'Client') . ' — ' . ($sujet ?: 'Commentaire'), 'body' => $message . "\n\n— " . $user['nom'] . ' <' . $user['email'] . ">\nSociété : " . ($c ? $c['nom'] . ' (' . $c['code'] . ')' : Params::get()['prestataire_nom']) . "\nVersion : " . Cfg::VERSION]);
        Cache::put($key, (string)($n + 1), 3600); return ['envoye' => true];
    }
    public static function envoyerMessage(?array $user, $to, $message, $nom): array {
        self::requireOwner($user); $to = mb_strtolower(trim((string)($to ?? ''))); if (!preg_match('/^\S+@\S+\.\S+$/', $to)) throw httpErr_('Adresse e-mail invalide');
        $message = trim((string)($message ?? '')); if (mb_strlen($message) < 10 || mb_strlen($message) > 3000) throw httpErr_('Message vide ou trop long');
        Mail::send(['to' => $to, 'replyTo' => self::contact()['email'] ?: null, 'cta' => ['label' => 'Ouvrir Pompa', 'url' => Cfg::shell()], 'subject' => 'Votre espace Pompa' . ($nom ? ' — ' . mb_substr((string)$nom, 0, 80) : ''), 'body' => $message]);
        return ['envoye' => true, 'to' => $to];
    }
    public static function codeActuel(): string { $c = Store::tenantCode(); if ($c !== '' && $c !== Cfg::CODE_EDITEUR) return $c; foreach (self::list_() as $r) if ($r['classeur_id'] === '') return $r['code']; return ''; }
}

/** Prospects : demandes d'essai déposées depuis la page d'accueil, suivies dans la console de l'éditeur et transformées en client en essai. */
class Prospects {
    const MAX_PAR_HEURE = 30;
    private static function all(): array { return Store::withMaster(fn() => Store::readTable('Prospects')); }
    private static function save(array $rows): void { Store::withMaster(function () use ($rows) { Store::writeTable('Prospects', $rows); }); }
    public static function soumettre($raw): array {
        $raw = is_array($raw) ? $raw : [];
        if (clip_($raw['site'] ?? '', 50) !== '') return ['ok' => true];
        $societe = clip_($raw['societe'] ?? '', 80); $email = mb_strtolower(clip_($raw['email'] ?? '', 120));
        if (mb_strlen($societe) < 2) throw httpErr_('Indiquez le nom de votre société');
        if (!preg_match('/^\S+@\S+\.\S+$/', $email)) throw httpErr_('Adresse e-mail invalide');
        $n = (int)(Cache::get('PROSP_RL') ?? 0); if ($n >= self::MAX_PAR_HEURE) throw httpErr_('Trop de demandes pour le moment, réessayez plus tard'); Cache::put('PROSP_RL', (string)($n + 1), 3600);
        $rows = self::all(); $open = null; foreach ($rows as $k => $p) if ($p['email'] === $email && in_array($p['statut'], ['nouveau', 'contacté'], true)) $open = $k;
        $data = ['societe' => $societe, 'nom' => clip_($raw['nom'] ?? '', 80), 'tel' => clip_($raw['tel'] ?? '', 30), 'message' => clip_($raw['message'] ?? '', 1000)]; $isNew = $open === null; $date = gmdate('Y-m-d H:i');
        if (!$isNew) { foreach ($data as $k => $v) if ($v !== '') $rows[$open][$k] = $v; $rows[$open]['date'] = $date; }
        else $rows[] = ['id' => newId_('P'), 'date' => $date, 'societe' => $societe, 'nom' => $data['nom'], 'email' => $email, 'tel' => $data['tel'], 'message' => $data['message'], 'statut' => 'nouveau', 'note' => '', 'client' => ''];
        self::save($rows);
        if ($isNew) { try { $to = Store::withMaster(fn() => Tenants::contact()['email']); if ($to) Mail::send(['to' => $to, 'replyTo' => $email, 'subject' => "[Pompa] Demande d'essai — $societe", 'body' => "Nouvelle demande d'essai\n\nSociété : $societe\nContact : {$data['nom']} <$email>\nTéléphone : {$data['tel']}\n\n{$data['message']}\n\n(Console → Prospects pour créer l'essai.)"]); } catch (Throwable $e) { /* non notifié */ } }
        return ['ok' => true];
    }
    public static function list_(?array $user): array { Tenants::requireOwner($user); $l = self::all(); usort($l, fn($a, $b) => $a['date'] < $b['date'] ? 1 : -1); return $l; }
    public static function update(?array $user, $id, ?array $patch): array {
        Tenants::requireOwner($user); $patch = $patch ?? []; $rows = self::all(); $i = null; foreach ($rows as $k => $x) if ($x['id'] === $id) $i = $k; if ($i === null) throw httpErr_('Demande introuvable');
        if (array_key_exists('statut', $patch)) { if (!in_array($patch['statut'], ['nouveau', 'contacté', 'converti', 'rejeté'], true)) throw httpErr_('Statut invalide'); $rows[$i]['statut'] = $patch['statut']; }
        if (array_key_exists('note', $patch)) $rows[$i]['note'] = clip_($patch['note'], 500);
        self::save($rows); return $rows[$i];
    }
    public static function convertir(?array $user, $id, ?array $o): array {
        Tenants::requireOwner($user); $o = $o ?? []; $p = null; foreach (self::all() as $x) if ($x['id'] === $id) $p = $x; if (!$p) throw httpErr_('Demande introuvable');
        if ($p['statut'] === 'converti') throw httpErr_('Cette demande est déjà transformée en client (' . $p['client'] . ')');
        $jours = max(1, min(365, (int)num_($o['jours'] ?? 30) ?: 30));
        $res = Tenants::create($user, ['code' => $o['code'] ?? '', 'nom' => $p['societe'], 'admin_email' => $p['email'], 'admin_nom' => $p['nom'], 'contact' => $p['tel'], 'statut' => 'essai', 'fin_licence' => Dates::addDays(Dates::today(), $jours)]);
        $rows = self::all(); foreach ($rows as $k => $x) if ($x['id'] === $id) { $rows[$k]['statut'] = 'converti'; $rows[$k]['client'] = $res['client']['code']; } self::save($rows);
        $envoye = false;
        if (!empty($o['envoyer'])) { Mail::send(['to' => $p['email'], 'replyTo' => Tenants::contact()['email'] ?: null, 'cta' => ['label' => 'Ouvrir Pompa', 'url' => Cfg::shell()], 'subject' => 'Votre essai Pompa — ' . $p['societe'], 'body' => $res['message'] . "\n\nEssai gratuit jusqu'au " . implode('/', array_reverse(explode('-', $res['client']['fin_licence']))) . '.']); $envoye = true; }
        return ['client' => $res['client'], 'admin' => $res['admin'], 'message' => $res['message'], 'envoye' => $envoye];
    }
}
