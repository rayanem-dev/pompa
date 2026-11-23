<?php
declare(strict_types=1);
/**
 * Démonstration en un clic : la station « DEMO » (données fictives datées de la semaine écoulée), reconstruite chaque jour à la première connexion
 * (la remise à zéro de la nuit). Comptes : demo (gérant), demo-chef (responsable), demo-pompiste (pompiste), mot de passe « demo ».
 * Ces comptes n'ouvrent QUE la station DEMO ; leurs vrais mots de passe sont aléatoires. Aucune donnée réelle n'y est jamais mise.
 */
class Demo {
    const CODE = 'DEMO'; const JOURS = 7; const MOT_DE_PASSE = 'demo';
    const COMPTES = ['demo' => 'admin', 'demo-chef' => 'chef', 'demo-pompiste' => 'agent'];
    const EMAIL_GERANT = 'gerant@station-demo.dz'; const EMAIL_CHEF = 'responsable@station-demo.dz';
    const AGENTS = ['Yacine B.', 'Sofiane M.', 'Karim H.'];

    public static function compte($email, $password): bool { return isset(self::COMPTES[mb_strtolower(trim((string)($email ?? '')))]) && (string)($password ?? '') === self::MOT_DE_PASSE; }
    private static function pret(): bool { return Props::get('DEMO_JOUR') === Dates::today() && Tenants::find(self::CODE) !== null; }

    private static function ok_(?string $token, string $fn, ...$args) {
        $r = rpc($token, $fn, $args);
        if (!$r['ok']) throw new PompaError('Démonstration (' . $fn . ') : ' . $r['error']);
        return $r['data'];
    }
    private static function session_(string $email): string { Store::setTenant('', ''); Tenants::use_(self::CODE); return Auth::openSession(self::CODE, Agents::byEmail($email))['token']; }
    private static function proprietaire_(): array {
        $tous = Store::withMaster(fn() => Agents::all());
        foreach ($tous as $a) if ($a['actif'] === '1' && Tenants::isOwner($a)) return $a;
        throw httpErr_('La démonstration n\'est pas disponible');
    }

    private static function construire_(): void {
        $owner = self::proprietaire_();
        if (Tenants::find(self::CODE)) Tenants::remove($owner, self::CODE, self::CODE);
        $mdp = fn() => substr(str_replace('-', '', uuid_()) . str_replace('-', '', uuid_()), 0, 14);
        Tenants::create($owner, ['code' => self::CODE, 'nom' => 'Station Démo', 'admin_email' => self::EMAIL_GERANT, 'admin_nom' => 'Gérant (démo)', 'admin_password' => $mdp(), 'statut' => 'actif', 'fin_licence' => '', 'vitrine' => false]);
        $g = self::session_(self::EMAIL_GERANT);
        $alea = 7; $rnd = function () use (&$alea) { $alea = ($alea * 16807) % 2147483647; return $alea / 2147483647; };
        $jourDe = fn($d) => Dates::addDays(Dates::today(), -$d);
        self::ok_($g, 'paramsSave', ['adresse' => 'Route nationale, Alger', 'tel' => '0555 12 34 56', 'nif' => '000112345678']);
        self::ok_($g, 'modeleAppliquer', 'standard', true);
        self::ok_($g, 'agentCreate', ['nom' => 'Nadia (responsable)', 'email' => self::EMAIL_CHEF, 'password' => $mdp(), 'role' => 'chef']);
        foreach (self::AGENTS as $i => $nom) self::ok_($g, 'agentCreate', ['nom' => $nom, 'email' => 'pompiste' . ($i + 1) . '@station-demo.dz', 'password' => $mdp(), 'role' => 'agent', 'tel' => '0661 00 1' . $i . ' 22']);
        $naftal = self::ok_($g, 'fournisseurSave', ['nom' => 'Naftal', 'tel' => '0770 00 00 00']);
        $cfg = self::ok_($g, 'configuration'); $prods = self::ok_($g, 'produits');
        $agents = array_values(array_filter(self::ok_($g, 'agentsManage'), fn($a) => $a['role'] === 'agent'));
        $cherche = function (array $liste, $id) { foreach ($liste as $x) if ($x['id'] === $id) return $x; return null; };
        $livrer = function (array $cuve, $volume, $taux) use ($g, $cfg, $naftal, $rnd, $cherche) {
            $f = $cherche($cfg['carburants'], $cuve['carburant_id']); $recu = (int)round($volume * (1 - $taux));
            $o = ['cuve_id' => $cuve['id'], 'bl' => 'BL-' . (int)floor(10000 + $rnd() * 89999), 'fournisseur_id' => $naftal['id'], 'facture' => $volume, 'recu' => $recu, 'cout' => round($f['prix'] * 0.78 * 100) / 100];
            if ($rnd() >= 0.7) $o['paye'] = 0;
            self::ok_($g, 'livraisonCreer', $o);
        };
        $garde = Clock::$offset;
        try {
            for ($d = self::JOURS; $d >= 0; $d--) {
                $base = -$d * 86400;
                Clock::$offset = $base + ($d === 0 ? 0 : 5 * 3600);
                if ($d === self::JOURS) foreach ($cfg['cuves'] as $c) $livrer($c, (int)round($c['capacite'] * 0.8), 0);
                else foreach (self::ok_($g, 'cuves') as $c) if ($c['niveau'] < 38) $livrer($cherche($cfg['cuves'], $c['id']), (int)(round(($c['capacite'] * 0.88 - $c['theorique']) / 100) * 100), $rnd() < 0.5 ? 0.002 : 0);
                if ($d === 0) continue;
                foreach ([[6, 14], [14, 22]] as $k => $h) {
                    $ag = $agents[($d + $k) % count($agents)]; $gt = self::session_($ag['email']);
                    Clock::$offset = $base + $h[0] * 3600 + 600;
                    $op = self::ok_($gt, 'posteOuvrir', []);
                    $fins = array_map(fn($r) => ['id' => $r['id'], 'fin' => round(($r['debut'] + round((60 + $rnd() * 340) * 10) / 10) * 100) / 100], $op['releves']);
                    if ($rnd() < 0.7) self::ok_($gt, 'stockMouvement', ['produit_id' => $prods[(int)floor($rnd() * count($prods))]['id'], 'type' => 'vente', 'qte' => 1 + (int)floor($rnd() * 2)]);
                    Clock::$offset = $base + $h[1] * 3600 - 300; $gt = self::session_($ag['email']); // la session de 6 h a expiré : le poste dure 8 h
                    $comptoir = 0; foreach (self::ok_($gt, 'mouvements', ['du' => $jourDe($d)]) as $m) if ($m['type'] === 'vente' && $m['ref'] === $op['poste']['num']) $comptoir -= $m['qte'] * $m['pu'];
                    $carburant = 0; foreach ($fins as $i => $f) $carburant += ($f['fin'] - $op['releves'][$i]['debut']) * $op['releves'][$i]['prix'];
                    $manque = $rnd() < 0.22 ? -(int)round(50 + $rnd() * 700) : 0; $total = (int)round($carburant + $comptoir) + $manque;
                    $carte = (int)round($total * 0.18); $bons = (int)round($total * 0.07);
                    self::ok_($gt, 'posteCloturer', ['poste_id' => $op['poste']['id'], 'releves' => $fins, 'especes' => $total - $carte - $bons, 'carte' => $carte, 'bons' => $bons, 'note' => $manque ? 'Manque constaté à la remise' : '']);
                }
                if ($d % 3 === 0) {
                    Clock::$offset = $base + 22.5 * 3600;
                    foreach (self::ok_($g, 'cuves') as $i => $c) { $perte = ($d === 6 && $i === 0) ? -(int)round($c['capacite'] * 0.012) : -(int)round($rnd() * 25); self::ok_($g, 'jaugeageCreer', ['cuve_id' => $c['id'], 'mesure' => $c['theorique'] + $perte, 'note' => $d === 6 && $i === 0 ? 'Écart anormal à vérifier' : '']); }
                }
                if ($d === 5) { Clock::$offset = $base + 9 * 3600; self::ok_($g, 'depenseSave', ['categorie' => 'Salaires', 'libelle' => 'Salaires du mois', 'montant' => 180000]); self::ok_($g, 'depenseSave', ['categorie' => 'Électricité', 'libelle' => 'Facture d\'électricité', 'montant' => 24500]); }
                if ($d === 4) { Clock::$offset = $base + 9 * 3600; foreach (array_slice($prods, 0, 2) as $p) self::ok_($g, 'stockMouvement', ['produit_id' => $p['id'], 'type' => 'entree', 'qte' => 12, 'pu' => $p['prix_achat']]); }
            }
            // Aujourd'hui : un poste ouvert (en cours) et un produit sous le seuil.
            Clock::$offset = $garde;
            $gt0 = self::session_($agents[0]['email']); $lib = self::ok_($gt0, 'pistoletsLibres');
            self::ok_($gt0, 'posteOuvrir', ['pistolets' => array_map(fn($n) => $n['id'], array_slice($lib, 0, (int)ceil(count($lib) / 2)))]);
            $bas = $prods[1]; $st = $cherche(self::ok_($g, 'produits'), $bas['id']);
            if ($st['stock'] > 3) self::ok_($g, 'stockMouvement', ['produit_id' => $bas['id'], 'type' => 'inventaire', 'qte' => 3, 'note' => 'Inventaire']);
        } finally { Clock::$offset = $garde; Store::reset(); Store::setTenant('', ''); }
    }

    /** Prépare la station du jour si besoin (un seul constructeur à la fois), puis ouvre la session du compte demandé. */
    public static function connecter($email): array {
        $email = mb_strtolower(trim((string)($email ?? ''))); $role = self::COMPTES[$email] ?? null;
        if (!$role) throw httpErr_('E-mail ou mot de passe incorrect');
        if (!self::pret()) {
            $v = (int)(Props::get('DEMO_VERROU') ?? 0);
            if (time() * 1000 - $v < 180000) throw httpErr_('La démonstration se prépare : réessayez dans une minute');
            Props::set('DEMO_VERROU', (string)(time() * 1000));
            @set_time_limit(300);
            try { self::construire_(); Props::set('DEMO_JOUR', Dates::today()); } finally { Props::set('DEMO_VERROU', '0'); }
        }
        Store::setTenant('', ''); Tenants::use_(self::CODE);
        $agent = null; foreach (Store::readTable('Agents') as $a) if ($a['actif'] === '1' && $a['role'] === $role) { $agent = $a; break; }
        $rep = Auth::openSession(self::CODE, $agent); Store::setTenant('', ''); $rep['code'] = self::CODE; return $rep;
    }
}
