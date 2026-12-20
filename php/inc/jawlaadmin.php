<?php
declare(strict_types=1);
/**
 * API d'administration de JawlaDev : lecture (v1) et actions (v2, POST /evaluation et POST /licence, jamais de suppression) : GET /jawla-admin/v1/clients et /jawla-admin/v1/ping.
 * Signée par une clé secrète (variable d'environnement JAWLA_ADMIN_KEY de l'hébergement, jamais dans le dépôt) : en-têtes X-JD-Time, X-JD-Nonce, X-JD-Sig.
 * Lecture : n'écrit rien (un nonce à usage unique, un compteur d'appels, le journal). Actions : une seule station à la fois, idempotentes (X-JD-Idem), journalisées. Aucune donnée personnelle ni métier, jamais de mot de passe dans une réponse.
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
        if ($n >= (!empty(Cfg::$conf['testing']) && getenv('JAWLA_ADMIN_LIMITE') ? (int)getenv('JAWLA_ADMIN_LIMITE') : self::LIMITE_PAR_MINUTE)) { self::journal('429'); return [429, null]; }
        Cache::put($kc, (string)($n + 1), 120);
        $chemin = rtrim((string)($r['chemin'] ?? ''), '/'); $methode = (string)($r['methode'] ?? '');
        $routes = ['/jawla-admin/v1/clients' => ['clients', 'GET'], '/jawla-admin/v1/ping' => ['ping', 'GET'], '/jawla-admin/v1/evaluation' => ['evaluation', 'POST'], '/jawla-admin/v1/licence' => ['licence', 'POST'],
            '/jawla-admin/v1/sauvegardes' => ['sauvegardes', 'GET'], '/jawla-admin/v1/sauvegarde' => ['sauvegarde', 'POST'], '/jawla-admin/v1/restauration' => ['restauration', 'POST']];
        $idSauv = ''; if (preg_match('#^/jawla-admin/v1/sauvegardes/(S\d{14}[a-f0-9]{8})/fichier$#', $chemin, $mf)) { $idSauv = $mf[1]; $routes[$chemin] = ['fichier', 'GET']; }
        $route = $routes[$chemin][0] ?? ''; $t = (string)($r['heure'] ?? ''); $nonce = (string)($r['nonce'] ?? ''); $sig = (string)($r['sig'] ?? '');
        if (empty($r['https']) || $route === '' || $methode !== $routes[$chemin][1] || !preg_match('/^\d{1,12}$/', $t) || abs((int)Clock::now() - (int)$t) > self::TOLERANCE || !preg_match('/^[a-f0-9]{16,64}$/', $nonce)
            || !hash_equals(self::signature($cle, $methode, (string)$r['chemin'], $t, $nonce, (string)($r['corps'] ?? '')), $sig)) { self::journal('401'); return [401, null]; }
        $kn = 'JA_NONCE_' . $nonce; if (Cache::get($kn) !== null) { self::journal('401 rejeu'); return [401, null]; }
        Cache::put($kn, '1', self::NONCE_SECONDES);
        $tete = ['api' => 1, 'app' => 'pompa', 'version' => Cfg::VERSION];
        if ($route === 'ping') { self::journal('200 ping'); return [200, $tete]; }
        if ($route === 'clients') { $clients = self::clients(); self::journal('200 clients ' . count($clients)); return [200, $tete + ['generated' => gmdate('Y-m-d\TH:i:s\Z', (int)Clock::now()), 'clients' => $clients]]; }
        if ($route === 'sauvegardes') return self::sauvegardes($tete);
        if ($route === 'fichier') return self::fichierSauvegarde($idSauv);
        return self::action($route, (string)($r['idem'] ?? ''), (string)($r['corps'] ?? ''));
    }
    // ----- sauvegardes multisites (règle commune JawlaDev : cœur sauvegardes.php, adaptateur sauvegardes-hote.php) -----
    private static function hoteSauvegardes(): void { Sauvegardes::hote(new SauvegardesHotePompa()); }
    private static function sauvegardes(array $tete): array {
        try { self::hoteSauvegardes(); $rep = $tete + ['sauvegardes' => Sauvegardes::lister(), 'derniere_ok' => Sauvegardes::derniereOk(), 'prochaine' => Sauvegardes::prochaine()]; }
        catch (SauvegardesErreur $e) { error_log('jawla-admin sauvegardes : ' . $e->getMessage()); self::journal('500 sauvegardes'); return self::refus(500, strpos($e->getMessage(), 'Dossier de sauvegarde') === 0 ? 'dossier' : 'erreur'); }
        catch (Throwable $e) { error_log('jawla-admin sauvegardes : ' . $e->getMessage()); self::journal('500 sauvegardes'); return self::refus(500, 'erreur_' . strtolower(preg_replace('/[^A-Za-z0-9]/', '', get_class($e)))); }
        self::journal('200 sauvegardes'); return [200, $rep];
    }
    private static function fichierSauvegarde(string $id): array {
        try { self::hoteSauvegardes(); $rep = ['ok' => true] + Sauvegardes::lienFichier($id, (int)Clock::now()); }
        catch (SauvegardesErreur $e) { $h = $e->errCode === 'INTROUVABLE' ? 404 : 400; self::journal($h . ' fichier'); return self::refus($h, strtolower($e->errCode ?: 'erreur')); }
        catch (Throwable $e) { error_log('jawla-admin fichier : ' . $e->getMessage()); self::journal('500 fichier'); return [500, null]; }
        self::journal('200 fichier'); return [200, $rep];
    }
    /** Lien de téléchargement à usage unique (non signé : le jeton de 5 minutes fait foi) ; renvoie null si inconnu, expiré ou déjà utilisé. */
    public static function telechargement(string $jeton): ?array { try { self::hoteSauvegardes(); return Sauvegardes::fichierParJeton($jeton, (int)Clock::now()); } catch (Throwable $e) { error_log('jawla-admin telechargement : ' . $e->getMessage()); return null; } }
    /** POST /sauvegarde {espace|"tous", type?}. */
    private static function sauvegarde(array $b): array {
        $esp = trim((string)($b['espace'] ?? '')); $type = (string)($b['type'] ?? 'auto');
        if ($esp === '' || !in_array($type, ['auto', 'manuelle'], true)) throw new JawlaRefus('corps', 400);
        self::hoteSauvegardes(); $tous = strtolower($esp) === 'tous'; $cibles = $tous ? array_map('strval', array_keys(Sauvegardes::espaces())) : [strtoupper($esp)];
        if (!$tous && !isset(Sauvegardes::espaces()[$cibles[0]])) throw new JawlaRefus('espace', 404);
        $faites = []; $echecs = [];
        foreach ($cibles as $c) { try { $faites[] = Sauvegardes::creer($c, $type, 'console'); } catch (Throwable $e) { error_log('jawla-admin sauvegarde ' . $c . ' : ' . $e->getMessage()); $echecs[] = ['espace' => $c, 'err' => 'echec']; } }
        if (!$faites) throw new JawlaRefus('echec', 500);
        return ['sauvegarde', $tous ? 'tous' : $cibles[0], ['ok' => true, 'sauvegardes' => $faites, 'echecs' => $echecs]];
    }
    /** POST /restauration {id, espace, confirme} : un seul espace ; refus si le fichier n'appartient pas à l'espace cible. */
    private static function restauration(array $b): array {
        $id = (string)($b['id'] ?? ''); $esp = strtoupper(trim((string)($b['espace'] ?? ''))); $conf = (string)($b['confirme'] ?? '');
        if ($id === '' || $esp === '' || $esp === 'TOUS' || $conf === '') throw new JawlaRefus('corps', 400);
        self::hoteSauvegardes();
        try { $r = Sauvegardes::restaurer($id, $esp, $conf, 'console'); }
        catch (SauvegardesErreur $e) { throw new JawlaRefus(strtolower($e->errCode ?: 'erreur'), ['INTROUVABLE' => 404, 'ESPACE' => 409, 'ALTEREE' => 409, 'CONFIRMATION' => 400, 'SCHEMA' => 422][$e->errCode] ?? 400); }
        return ['restauration', $esp, ['ok' => true, 'restauration' => ['espace' => $esp, 'id' => $id] + $r]];
    }
    private static function refus(int $code, string $err): array { return [$code, ['ok' => false, 'err' => $err]]; }
    private static function journalAction(string $action, string $client, string $idem, string $resultat): void {
        try {
            $l = json_decode(Props::get('JAWLA_ADMIN_ACTIONS') ?? '[]', true); if (!is_array($l)) $l = [];
            $l[] = ['date' => gmdate('Y-m-d\TH:i:s\Z', (int)Clock::now()), 'action' => $action, 'client' => $client, 'idem' => $idem, 'resultat' => $resultat]; Props::set('JAWLA_ADMIN_ACTIONS', json_encode(array_slice($l, -200)));
        } catch (Throwable $e) { /* le journal ne doit jamais bloquer la réponse */ }
    }
    /** Actions v2 : X-JD-Idem obligatoire ; une action déjà réussie renvoie le même résultat sans rien refaire. */
    private static function action(string $route, string $idem, string $corps): array {
        if (!preg_match('/^[a-f0-9]{16,64}$/', $idem)) return self::refus(400, 'idem');
        $b = json_decode($corps, true); if (!is_array($b)) return self::refus(400, 'corps');
        $ki = 'JA_IDEM_' . $idem; $deja = Cache::get($ki); if ($deja !== null) { self::journalAction($route, (string)($b['id'] ?? ''), $idem, 'rejeu'); return [200, json_decode($deja, true)]; }
        $gard = [Store::tenantCode(), Store::tenantId()];
        try {
            Store::setTenant('', '');
            [$act, $client, $rep] = $route === 'evaluation' ? self::evaluation($b) : ($route === 'licence' ? self::licence($b) : ($route === 'sauvegarde' ? self::sauvegarde($b) : self::restauration($b)));
            Cache::put($ki, json_encode($rep, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION), 30 * 86400);
            self::journalAction($act, $client, $idem, '200'); return [200, $rep];
        } catch (JawlaRefus $e) { self::journalAction($route . (isset($b['action']) && is_string($b['action']) ? ':' . $b['action'] : ''), is_string($b['id'] ?? null) ? $b['id'] : '', $idem, (string)$e->getCode()); return self::refus($e->getCode(), $e->getMessage());
        } finally { Store::setTenant($gard[0], $gard[1]); }
    }
    private static function dateValide($d): bool { return is_string($d) && preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $d, $m) && checkdate((int)$m[2], (int)$m[3], (int)$m[1]); }
    private static function entier($v, int $min, int $max): ?int { return (is_int($v) || (is_string($v) && preg_match('/^\d{1,9}$/', $v))) && (int)$v >= $min && (int)$v <= $max ? (int)$v : null; }
    private static function lic(string $code): array { $v = json_decode(Props::get('JA_LIC_' . $code) ?? '{}', true); return is_array($v) ? $v : []; }
    private static function licSave(string $code, array $v): void { Props::set('JA_LIC_' . $code, json_encode($v)); }
    private static function fiche1(string $code): array { foreach (self::clients($code) as $f) return $f; throw new JawlaRefus('client', 404); }
    private static function ligne(string $id): array {
        $c = is_string($id) && $id !== '' ? Tenants::find(Tenants::normCode($id)) : null;
        if (!$c || $c['classeur_id'] === '' || $c['code'] === Demo::CODE) throw new JawlaRefus('client', 404); return $c;
    }
    private static function maj(array $c, array $patch): void {
        $rows = Tenants::list_(); foreach ($rows as $k => $x) if ($x['code'] === $c['code']) $rows[$k] = $patch + $x;
        Store::withMaster(function () use ($rows) { Store::writeTable('Clients', $rows); });
    }
    private static function proprietaire(): array {
        $tous = Store::withMaster(fn() => Agents::all()); foreach ($tous as $a) if ($a['actif'] === '1' && Tenants::isOwner($a)) return $a; throw new JawlaRefus('indisponible', 409);
    }
    private static function codeLibre(string $nom): string {
        $s = (string)@iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $nom); $s = substr(preg_replace('/[^A-Z0-9]/', '', strtoupper($s)), 0, 14); if (strlen($s) < 2) $s = 'ESSAI';
        for ($i = 0; $i < 50; $i++) { $c = $i === 0 ? $s : $s . $i; if ($c !== Cfg::CODE_EDITEUR && !Tenants::find($c)) return $c; } throw new JawlaRefus('code', 409);
    }
    /** POST /evaluation {nom, contact_email, jours} : crée la station d'essai et envoie l'invitation (lien pour choisir le mot de passe). */
    private static function evaluation(array $b): array {
        $nom = trim((string)($b['nom'] ?? '')); $mail = mb_strtolower(trim((string)($b['contact_email'] ?? ''))); $jours = self::entier($b['jours'] ?? null, 1, 60);
        if ($nom === '' || mb_strlen($nom) > 120 || !filter_var($mail, FILTER_VALIDATE_EMAIL) || $jours === null) throw new JawlaRefus('valeurs', 422);
        $code = self::codeLibre($nom); $fin = Dates::addDays(Dates::today(), $jours);
        Tenants::create(self::proprietaire(), ['code' => $code, 'nom' => $nom, 'admin_email' => $mail, 'admin_nom' => 'Responsable', 'admin_password' => Agents::genPassword() . 'Aa1', 'statut' => 'essai', 'fin_licence' => $fin, 'contact' => $mail]);
        self::licSave($code, ['type' => 'essai', 'debut' => Dates::today(), 'limite' => null]);
        $c = Tenants::find($code); Store::setTenant($code, $code); $ag = Agents::byEmail($mail); Store::setTenant('', '');
        $t = bin2hex(random_bytes(24)); Cache::put('INV_' . hash('sha256', $t), json_encode(['code' => $code, 'id' => $ag['id']]), 7 * 86400);
        $lien = Tenants::lien($code) . '&invitation=' . $t;
        Mail::send(['to' => $mail, 'replyTo' => null, 'cta' => ['label' => 'Choisir mon mot de passe', 'url' => $lien], 'subject' => 'Votre essai de Pompa — ' . mb_substr($nom, 0, 80),
            'body' => "Bonjour,\nVotre espace d'essai Pompa « $nom » est prêt : il est ouvert jusqu'au " . implode('/', array_reverse(explode('-', $fin))) . ".\nPour commencer, choisissez votre mot de passe avec le bouton ci-dessous ou ce lien (valable 7 jours, à usage unique) :\n$lien\nCode entreprise : $code\nIdentifiant : $mail"]);
        return ['evaluation', $code, ['ok' => true, 'client' => self::fiche1($code)]];
    }
    /** POST /licence {id, action} : prolonger, fin, suspendre, reactiver, convertir. Une seule station ; aucune suppression. */
    private static function licence(array $b): array {
        $act = $b['action'] ?? null; if (!is_string($act)) throw new JawlaRefus('action', 422);
        $c = self::ligne((string)($b['id'] ?? '')); $code = $c['code']; $L = self::lic($code); $aujourdhui = Dates::today();
        $type = self::type($c, $L);
        switch ($act) {
            case 'prolonger':
                $n = self::entier($b['jours'] ?? null, 1, 3650); if ($n === null) throw new JawlaRefus('valeurs', 422);
                if ($c['fin_licence'] === '') throw new JawlaRefus('sans_fin', 409);
                self::maj($c, ['fin_licence' => Dates::addDays(max($c['fin_licence'], $aujourdhui), $n)]); break;
            case 'fin':
                if (!self::dateValide($b['date'] ?? null)) throw new JawlaRefus('valeurs', 422);
                self::maj($c, ['fin_licence' => $b['date']]); break;
            case 'suspendre':
                if ($c['statut'] === 'suspendu') throw new JawlaRefus('deja_suspendu', 409);
                $L['type'] = $type; self::licSave($code, $L); self::maj($c, ['statut' => 'suspendu']); break;
            case 'reactiver':
                if ($c['statut'] !== 'suspendu') throw new JawlaRefus('pas_suspendu', 409);
                self::maj($c, ['statut' => ($L['type'] ?? 'autre') === 'essai' ? 'essai' : 'actif']); break;
            case 'convertir':
                if ($type !== 'essai') throw new JawlaRefus('deja_payant', 409);
                if ($c['statut'] === 'suspendu') throw new JawlaRefus('suspendu', 409);
                $t = $b['type'] ?? null; $lim = array_key_exists('limite_utilisateurs', $b) && $b['limite_utilisateurs'] !== null ? self::entier($b['limite_utilisateurs'], 1, 100000) : null;
                if (!in_array($t, ['mensuel', 'annuel'], true) || !self::dateValide($b['fin'] ?? null) || $b['fin'] < $aujourdhui || (array_key_exists('limite_utilisateurs', $b) && $b['limite_utilisateurs'] !== null && $lim === null)) throw new JawlaRefus('valeurs', 422);
                self::licSave($code, ['type' => $t, 'debut' => $aujourdhui, 'limite' => $lim ?? ($L['limite'] ?? null)]); self::maj($c, ['statut' => 'actif', 'fin_licence' => $b['fin']]); break;
            default: throw new JawlaRefus('action', 422);
        }
        return ['licence:' . $act, $code, ['ok' => true, 'client' => self::fiche1($code)]];
    }
    /** Invitation : sans mot de passe, décrit le lien (nom, e-mail) ; avec un mot de passe, le choisit (lien à usage unique) et ouvre la session. */
    public static function invitation($token, $password = null): array {
        $k = 'INV_' . hash('sha256', (string)$token); $v = json_decode(Cache::get($k) ?? 'null', true);
        if (!is_array($v)) throw httpErr_('Lien d\'invitation invalide ou expiré');
        Tenants::use_($v['code']); $a = Agents::get($v['id']); if (!$a || $a['actif'] !== '1') throw httpErr_('Lien d\'invitation invalide ou expiré');
        if ($password === null || $password === '') { $r = ['nom' => Params::get()['prestataire_nom'], 'email' => $a['email'], 'code' => $v['code']]; Store::setTenant('', ''); return $r; }
        if (mb_strlen((string)$password) < 8) throw httpErr_('Mot de passe : 8 caractères minimum');
        $s = str_replace('-', '', uuid_()); $a['salt'] = $s; $a['hash'] = Agents::hash((string)$password, $s); Store::upsert('Agents', $a); Cache::remove($k);
        $rep = Auth::openSession($v['code'], $a); Store::setTenant('', ''); $rep['code'] = $v['code']; return $rep;
    }
    /** Statut RÉEL appliqué par Pompa (Tenants::checkLicense) : suspendu, expiré à la fin de licence, sinon essai ou actif. */
    public static function statut(array $c): string {
        if ($c['statut'] === 'suspendu') return 'suspendu';
        if ($c['fin_licence'] !== '' && $c['fin_licence'] < Dates::today()) return 'expire';
        return $c['statut'] === 'essai' ? 'essai' : 'actif';
    }
    /** Type de licence : essai tant que le statut est « essai » ; sinon celui enregistré par une conversion (mensuel / annuel), ou « autre ». */
    public static function type(array $c, array $L): string {
        $t = (string)($L['type'] ?? ''); if ($c['statut'] === 'essai') return 'essai';
        if ($c['statut'] === 'suspendu' && $t === 'essai') return 'essai';
        return in_array($t, ['mensuel', 'annuel', 'gratuit'], true) ? $t : 'autre';
    }
    private static function date($v): ?string { return preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)$v) ? (string)$v : null; }
    public static function clients(?string $seul = null): array {
        $gard = [Store::tenantCode(), Store::tenantId()]; $out = [];
        try {
            $props = Props::all();
            foreach (Tenants::list_() as $c) {
                if ($c['classeur_id'] === '' || $c['code'] === Demo::CODE) continue; // ni l'annuaire de l'éditeur ni la station de démonstration
                if ($seul !== null && $c['code'] !== $seul) continue; if (count($out) >= self::MAX_CLIENTS) break;
                $n = null; $der = null; $L = json_decode($props['JA_LIC_' . $c['code']] ?? '{}', true); if (!is_array($L)) $L = [];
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
                    'licence' => ['type' => self::type($c, $L), 'debut' => self::date($L['debut'] ?? null), 'fin' => self::date($c['fin_licence']), 'statut' => self::statut($c)],
                    'utilisateurs' => $n, 'limite_utilisateurs' => isset($L['limite']) ? (int)$L['limite'] : null, 'modules' => [], 'cree' => self::date($c['cree_le']), 'derniere_connexion' => $der];
            }
        } finally { Store::setTenant($gard[0], $gard[1]); }
        return $out;
    }
}

/** Refus d'une action : le code est le statut HTTP (404, 409, 422), le message le code d'erreur de la réponse. */
class JawlaRefus extends Exception { public function __construct(string $err, int $http) { parent::__construct($err, $http); } }
