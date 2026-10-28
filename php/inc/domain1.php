<?php
declare(strict_types=1);
/** Réglages de la station (table params : clé / valeur). */
class Params {
    const DEFAUTS = ['prestataire_nom' => '', 'devise' => 'DA', 'adresse' => '', 'tel' => '', 'email' => '', 'nif' => '', 'tolerance_caisse' => '100', 'tolerance_cuve' => '50', 'seuil_defaut' => '5', 'stock_negatif' => '0', 'modele' => '', 'emoji' => '⛽'];
    public static function get(): array { $p = self::DEFAUTS; foreach (Store::readTable('Params') as $r) if (array_key_exists($r['cle'], self::DEFAUTS)) $p[$r['cle']] = $r['valeur']; return $p; }
    public static function set(?array $patch): array {
        $patch = $patch ?? []; $rows = Store::readTable('Params'); $upd = [];
        foreach ($patch as $k => $v) {
            if (!array_key_exists($k, self::DEFAUTS)) continue; $v = clip_($v, 200); $found = null;
            foreach ($rows as $r) if ($r['cle'] === $k) $found = $r;
            if ($found) { $found['valeur'] = $v; $upd[] = $found; } else $upd[] = ['cle' => $k, 'valeur' => $v];
        }
        Store::upsertMany('Params', $upd); return self::get();
    }
    public static function save(?array $user, ?array $o): array {
        $o = $o ?? []; $out = [];
        foreach (['prestataire_nom', 'adresse', 'tel', 'email', 'nif', 'emoji', 'devise'] as $k) if (array_key_exists($k, $o)) $out[$k] = clip_($o[$k], 120);
        foreach (['tolerance_caisse', 'tolerance_cuve', 'seuil_defaut'] as $k) { if (!array_key_exists($k, $o)) continue; $n = num_($o[$k]); if ($n < 0 || $n > 1000000) throw httpErr_('Valeur invalide : ' . $k); $out[$k] = s_($n); }
        if (array_key_exists('stock_negatif', $o)) $out['stock_negatif'] = bool_($o['stock_negatif']) ? '1' : '0';
        if (isset($out['prestataire_nom']) && mb_strlen($out['prestataire_nom']) < 2) throw httpErr_('Nom de la station obligatoire');
        if (isset($out['devise']) && $out['devise'] === '') throw httpErr_('Devise obligatoire');
        return self::set($out);
    }
}

/** Configuration de la station : carburants et prix, cuves, pompes et pistolets (gérant). Un élément déjà utilisé est archivé plutôt que supprimé. */
class Station {
    public static function carburants(): array { $l = array_map(function ($c) { $c['prix'] = num_($c['prix']); $c['ordre'] = num_($c['ordre']); $c['actif'] = $c['actif'] === '1'; return $c; }, Store::readTable('Carburants')); usort($l, fn($a, $b) => $a['ordre'] <=> $b['ordre']); return $l; }
    public static function cuves(): array { return array_map(function ($c) { $c['capacite'] = num_($c['capacite']); $c['initial'] = num_($c['initial']); $c['seuil'] = num_($c['seuil']); $c['actif'] = $c['actif'] === '1'; return $c; }, Store::readTable('Cuves')); }
    public static function pompes(): array { return array_map(function ($c) { $c['actif'] = $c['actif'] === '1'; return $c; }, Store::readTable('Pompes')); }
    public static function pistolets(): array { return array_map(function ($c) { $c['indexe'] = num_($c['indexe']); $c['actif'] = $c['actif'] === '1'; return $c; }, Store::readTable('Pistolets')); }
    public static function configuration(): array { return ['carburants' => self::carburants(), 'cuves' => self::cuves(), 'pompes' => self::pompes(), 'pistolets' => self::pistolets()]; }
    private static function trouver(string $table, $id, string $msg): array { foreach (Store::readTable($table) as $r) if ($r['id'] === $id) return $r; throw httpErr_($msg); }
    private static function nomOk($v, string $msg): string { $n = clip_($v, 60); if (mb_strlen($n) < 1) throw httpErr_($msg); return $n; }
    private static function pick(array $l, string $id): ?array { foreach ($l as $x) if ($x['id'] === $id) return $x; return null; }
    public static function carburantSave(?array $u, ?array $o): array {
        $o = $o ?? []; $nom = self::nomOk($o['nom'] ?? '', 'Nom du carburant obligatoire'); $prix = round2_(num_($o['prix'] ?? 0)); if (!($prix > 0)) throw httpErr_('Prix invalide');
        $rows = Store::readTable('Carburants'); $c = !empty($o['id']) ? self::pick($rows, $o['id']) : null; if (!empty($o['id']) && !$c) throw httpErr_('Carburant introuvable');
        foreach ($rows as $x) if (mb_strtolower($x['nom']) === mb_strtolower($nom) && (!$c || $x['id'] !== $c['id']) && $x['actif'] === '1') throw httpErr_('Ce carburant existe déjà');
        $c = $c ?? ['id' => newId_('G'), 'ordre' => (string)(count($rows) + 1), 'actif' => '1', 'couleur' => ''];
        $c['nom'] = $nom; $c['prix'] = s_($prix); $c['couleur'] = preg_match('/^#[0-9a-fA-F]{6}$/', (string)($o['couleur'] ?? '')) ? $o['couleur'] : ($c['couleur'] ?: '#1E5AA8'); if (array_key_exists('actif', $o)) $c['actif'] = bool_($o['actif']) ? '1' : '0';
        Store::upsert('Carburants', $c); return self::pick(self::carburants(), $c['id']);
    }
    public static function carburantDelete(?array $u, $id): array {
        $c = self::trouver('Carburants', $id, 'Carburant introuvable'); $used = false;
        foreach (Store::readTable('Cuves') as $x) if ($x['carburant_id'] === $id) $used = true; foreach (Store::readTable('Pistolets') as $x) if ($x['carburant_id'] === $id) $used = true;
        if ($used) { $c['actif'] = '0'; Store::upsert('Carburants', $c); return ['archive' => $id]; } Store::remove('Carburants', $id); return ['supprime' => $id];
    }
    public static function cuveSave(?array $u, ?array $o): array {
        $o = $o ?? []; $nom = self::nomOk($o['nom'] ?? '', 'Nom de la cuve obligatoire'); self::trouver('Carburants', $o['carburant_id'] ?? '', 'Carburant introuvable');
        $cap = round2_(num_($o['capacite'] ?? 0)); if (!($cap > 0)) throw httpErr_('Capacité invalide'); $ini = round2_(num_($o['initial'] ?? 0)); if ($ini < 0 || $ini > $cap) throw httpErr_('Volume initial invalide (de 0 à la capacité)');
        $seuil = round2_(num_($o['seuil'] ?? 0)); if ($seuil < 0 || $seuil > $cap) throw httpErr_('Seuil invalide');
        $rows = Store::readTable('Cuves'); $c = !empty($o['id']) ? self::pick($rows, $o['id']) : null; if (!empty($o['id']) && !$c) throw httpErr_('Cuve introuvable');
        if ($c && $c['carburant_id'] !== $o['carburant_id']) foreach (Store::readTable('Pistolets') as $p) if ($p['cuve_id'] === $c['id'] && $p['actif'] === '1') throw httpErr_('Des pistolets sont reliés à cette cuve : changez-les d\'abord');
        $c = $c ?? ['id' => newId_('T'), 'actif' => '1', 'initial' => '0'];
        $c['nom'] = $nom; $c['carburant_id'] = $o['carburant_id']; $c['capacite'] = s_($cap); $c['seuil'] = s_($seuil); if (empty($o['id']) || array_key_exists('initial', $o)) $c['initial'] = s_($ini); if (array_key_exists('actif', $o)) $c['actif'] = bool_($o['actif']) ? '1' : '0';
        Store::upsert('Cuves', $c); return self::pick(self::cuves(), $c['id']);
    }
    public static function cuveDelete(?array $u, $id): array {
        $c = self::trouver('Cuves', $id, 'Cuve introuvable'); $used = false;
        foreach (Store::readTable('Pistolets') as $x) if ($x['cuve_id'] === $id) $used = true; foreach (Store::readTable('Livraisons') as $x) if ($x['cuve_id'] === $id) $used = true; foreach (Store::readTable('Jaugeages') as $x) if ($x['cuve_id'] === $id) $used = true;
        if ($used) { $c['actif'] = '0'; Store::upsert('Cuves', $c); return ['archive' => $id]; } Store::remove('Cuves', $id); return ['supprime' => $id];
    }
    public static function pompeSave(?array $u, ?array $o): array {
        $o = $o ?? []; $nom = self::nomOk($o['nom'] ?? '', 'Nom de la pompe obligatoire'); $rows = Store::readTable('Pompes'); $p = !empty($o['id']) ? self::pick($rows, $o['id']) : null; if (!empty($o['id']) && !$p) throw httpErr_('Pompe introuvable');
        $p = $p ?? ['id' => newId_('P'), 'actif' => '1']; $p['nom'] = $nom; if (array_key_exists('actif', $o)) $p['actif'] = bool_($o['actif']) ? '1' : '0'; Store::upsert('Pompes', $p); return self::pick(self::pompes(), $p['id']);
    }
    private static function usedNozzle(string $id): bool { foreach (Store::readTable('Releves') as $r) if ($r['pistolet_id'] === $id) return true; return false; }
    public static function pompeDelete(?array $u, $id): array {
        $p = self::trouver('Pompes', $id, 'Pompe introuvable'); $ps = array_values(array_filter(Store::readTable('Pistolets'), fn($x) => $x['pompe_id'] === $id)); $any = false; foreach ($ps as $x) if (self::usedNozzle($x['id'])) $any = true;
        if ($any) { $p['actif'] = '0'; Store::upsert('Pompes', $p); foreach ($ps as &$x) $x['actif'] = '0'; unset($x); Store::upsertMany('Pistolets', $ps); return ['archive' => $id]; }
        foreach ($ps as $x) Store::remove('Pistolets', $x['id']); Store::remove('Pompes', $id); return ['supprime' => $id];
    }
    public static function pistoletSave(?array $u, ?array $o): array {
        $o = $o ?? []; $nom = self::nomOk($o['nom'] ?? '', 'Nom du pistolet obligatoire'); self::trouver('Pompes', $o['pompe_id'] ?? '', 'Pompe introuvable'); $cu = self::trouver('Cuves', $o['cuve_id'] ?? '', 'Cuve introuvable');
        $f = self::trouver('Carburants', !empty($o['carburant_id']) ? $o['carburant_id'] : $cu['carburant_id'], 'Carburant introuvable'); if ($cu['carburant_id'] !== $f['id']) throw httpErr_('La cuve ne contient pas ce carburant');
        $rows = Store::readTable('Pistolets'); $p = !empty($o['id']) ? self::pick($rows, $o['id']) : null; if (!empty($o['id']) && !$p) throw httpErr_('Pistolet introuvable');
        if ($p && self::usedNozzle($p['id']) && $p['cuve_id'] !== $o['cuve_id']) throw httpErr_('Ce pistolet a déjà servi : créez-en un nouveau pour changer de cuve');
        $idx = round2_(num_($o['indexe'] ?? 0)); if ($idx < 0) throw httpErr_('Index invalide');
        if ($p && self::usedNozzle($p['id']) && array_key_exists('indexe', $o) && $idx !== num_($p['indexe']) && !($u && $u['role'] === 'admin')) throw httpErr_('Accès refusé', 'FORBIDDEN');
        $p = $p ?? ['id' => newId_('N'), 'actif' => '1', 'indexe' => '0']; $p['pompe_id'] = $o['pompe_id']; $p['nom'] = $nom; $p['carburant_id'] = $f['id']; $p['cuve_id'] = $cu['id']; if (array_key_exists('indexe', $o)) $p['indexe'] = s_($idx); if (array_key_exists('actif', $o)) $p['actif'] = bool_($o['actif']) ? '1' : '0';
        Store::upsert('Pistolets', $p); return self::pick(self::pistolets(), $p['id']);
    }
    public static function pistoletDelete(?array $u, $id): array {
        $p = self::trouver('Pistolets', $id, 'Pistolet introuvable'); if (self::usedNozzle($id)) { $p['actif'] = '0'; Store::upsert('Pistolets', $p); return ['archive' => $id]; } Store::remove('Pistolets', $id); return ['supprime' => $id];
    }
}

/** Petit stock de la station : huiles, filtres et consommables (catalogue, mouvements, alertes). */
class Stock {
    const ENTIERES = ['pce', 'boite', 'pack'];
    private static function staff(?array $u): bool { return $u && ($u['role'] === 'admin' || $u['role'] === 'chef'); }
    public static function typed(array $p, ?array $u): array {
        $o = $p; foreach (['prix_achat', 'prix_vente', 'stock', 'seuil'] as $k) $o[$k] = num_($p[$k]); if ($p['seuil'] === '') $o['seuil'] = num_(Params::get()['seuil_defaut']); $o['actif'] = $p['actif'] === '1';
        $o['bas'] = $o['stock'] <= $o['seuil']; $o['rupture'] = $o['stock'] <= 0; if (!self::staff($u)) unset($o['prix_achat']); return $o;
    }
    public static function liste(?array $u, ?array $o): array {
        $o = $o ?? []; $rows = Store::readTable('Produits'); if (empty($o['tous'])) $rows = array_values(array_filter($rows, fn($p) => $p['actif'] === '1'));
        $l = array_map(fn($p) => self::typed($p, $u), $rows); usort($l, fn($a, $b) => lc_cmp($a['nom'], $b['nom'])); return $l;
    }
    public static function produitSave(?array $u, ?array $o): array {
        $o = $o ?? []; $nom = clip_($o['nom'] ?? '', 80); if (mb_strlen($nom) < 2) throw httpErr_('Nom du produit obligatoire');
        $cat = in_array($o['categorie'] ?? '', Cfg::CATEGORIES, true) ? $o['categorie'] : 'autre'; $unite = in_array($o['unite'] ?? '', Cfg::UNITES, true) ? $o['unite'] : 'pce';
        $pa = round2_(num_($o['prix_achat'] ?? 0)); $pv = round2_(num_($o['prix_vente'] ?? 0)); if ($pa < 0 || $pv < 0) throw httpErr_('Prix invalide');
        $seuil = (!array_key_exists('seuil', $o) || $o['seuil'] === '' || $o['seuil'] === null) ? '' : s_(round2_(num_($o['seuil']))); if ($seuil !== '' && num_($seuil) < 0) throw httpErr_('Seuil invalide');
        $rows = Store::readTable('Produits'); $p = null; if (!empty($o['id'])) foreach ($rows as $x) if ($x['id'] === $o['id']) $p = $x; if (!empty($o['id']) && !$p) throw httpErr_('Produit introuvable');
        foreach ($rows as $x) if (mb_strtolower($x['nom']) === mb_strtolower($nom) && (!$p || $x['id'] !== $p['id']) && $x['actif'] === '1') throw httpErr_('Ce produit existe déjà');
        $neuf = !$p; $p = $p ?? ['id' => newId_('Q'), 'stock' => '0', 'actif' => '1', 'cree_le' => Dates::today()];
        $p['nom'] = $nom; $p['categorie'] = $cat; $p['unite'] = $unite; $p['prix_achat'] = s_($pa); $p['prix_vente'] = s_($pv); $p['seuil'] = $seuil; $p['note'] = clip_($o['note'] ?? '', 200);
        Store::upsert('Produits', $p); $q = round3_(num_($o['stock'] ?? 0)); if ($neuf && $q > 0) { $r = self::appliquer($u, [['produit' => $p, 'delta' => $q, 'type' => 'entree', 'pu' => $pa, 'note' => 'Stock initial']]); $p = $r[$p['id']]; }
        return self::typed($p, $u);
    }
    public static function archiver(?array $u, $id, $actif): array {
        $p = null; foreach (Store::readTable('Produits') as $x) if ($x['id'] === $id) $p = $x; if (!$p) throw httpErr_('Produit introuvable'); $p['actif'] = bool_($actif) ? '1' : '0'; Store::upsert('Produits', $p); return self::typed($p, $u);
    }
    /** Applique des variations de stock ; renvoie les produits mis à jour (par id). */
    public static function appliquer(?array $u, array $items): array {
        if (!$items) return []; $now = Dates::now(); $jour = Dates::today(); $agent = $u ? $u['nom'] : 'système'; $mouvs = []; $prods = [];
        foreach ($items as $it) {
            $p = $prods[$it['produit']['id']] ?? $it['produit']; $p['stock'] = s_(round3_(num_($p['stock']) + $it['delta'])); $prods[$p['id']] = $p;
            $mouvs[] = ['id' => newId_('M'), 'date' => $now, 'jour' => $jour, 'produit_id' => $p['id'], 'nom' => $p['nom'], 'type' => $it['type'], 'qte' => s_(round3_($it['delta'])), 'pu' => s_(round2_(num_($it['pu'] ?? 0))), 'ref' => $it['ref'] ?? '', 'agent_nom' => $agent, 'note' => clip_($it['note'] ?? '', 200)];
        }
        Store::upsertMany('Produits', array_values($prods)); Store::append('Mouvements', $mouvs); return $prods;
    }
    public static function mouvement(?array $u, ?array $o): array {
        $o = $o ?? []; $p = null; foreach (Store::readTable('Produits') as $x) if ($x['id'] === ($o['produit_id'] ?? '')) $p = $x; if (!$p || $p['actif'] !== '1') throw httpErr_('Produit introuvable ou archivé');
        $type = $o['type'] ?? ''; $q = round3_(num_($o['qte'] ?? 0)); $prm = Params::get();
        if (!in_array($type, ['entree', 'vente', 'interne', 'perte', 'inventaire', 'ajustement'], true)) throw httpErr_('Opération inconnue');
        if ($type !== 'vente' && !self::staff($u)) throw httpErr_('Accès refusé : ce profil n\'a pas ce droit', 'FORBIDDEN');
        $pu = 0.0; $ref = '';
        if ($type === 'inventaire') { if (($o['qte'] ?? '') === '' || !array_key_exists('qte', $o) || $q < 0) throw httpErr_('Quantité invalide'); $delta = $q - num_($p['stock']); }
        elseif ($type === 'ajustement') $delta = $q;
        else { if (!($q > 0)) throw httpErr_('Quantité invalide'); $delta = $type === 'entree' ? $q : -$q; }
        if (in_array($p['unite'], self::ENTIERES, true) && fmod(abs(round3_($delta)), 1.0) != 0.0) throw httpErr_('Quantité entière requise : ' . $p['nom']);
        if ($delta == 0.0) return self::typed($p, $u);
        if (num_($p['stock']) + $delta < 0 && !($type === 'vente' && $prm['stock_negatif'] === '1') && $type !== 'entree') throw httpErr_('Stock insuffisant : ' . $p['nom'] . ' (disponible : ' . s_(num_($p['stock'])) . ' ' . $p['unite'] . ')');
        if ($type === 'vente') {
            $pu = (self::staff($u) && isset($o['pu']) && $o['pu'] !== '') ? round2_(num_($o['pu'])) : num_($p['prix_vente']); if ($pu < 0) throw httpErr_('Prix invalide');
            foreach (Postes::ouverts() as $x) if ($x['agent_id'] === $u['id']) { $ref = $x['num']; break; }
        }
        if ($type === 'entree') {
            $pu = round2_(num_((!isset($o['pu']) || $o['pu'] === '') ? $p['prix_achat'] : $o['pu'])); if ($pu < 0) throw httpErr_('Prix d\'achat invalide');
            $avant = max(0.0, num_($p['stock'])); $p['prix_achat'] = s_($avant + $q > 0 ? round2_(($avant * num_($p['prix_achat']) + $q * $pu) / ($avant + $q)) : $pu);
        }
        $r = self::appliquer($u, [['produit' => $p, 'delta' => $delta, 'type' => $type, 'pu' => $pu, 'ref' => $ref, 'note' => $o['note'] ?? '']]);
        return self::typed($r[$p['id']], $u);
    }
    public static function mouvements(?array $u, ?array $o): array {
        $o = $o ?? []; $du = Dates::valid($o['du'] ?? null) ? $o['du'] : Dates::addDays(Dates::today(), -30);
        $rows = Store::readWhile('Mouvements', fn($m) => $m['jour'] >= $du);
        if (!empty($o['produit_id'])) $rows = array_values(array_filter($rows, fn($m) => $m['produit_id'] === $o['produit_id']));
        if (!self::staff($u)) $rows = array_values(array_filter($rows, fn($m) => $m['agent_nom'] === $u['nom']));
        $rows = array_reverse($rows); $rows = array_slice($rows, 0, min(500, (int)($o['limite'] ?? 200) ?: 200));
        return array_map(function ($m) { $m['qte'] = num_($m['qte']); $m['pu'] = num_($m['pu']); return $m; }, $rows);
    }
    public static function alertes(): array {
        $def = num_(Params::get()['seuil_defaut']); $bas = []; $rupture = [];
        foreach (Store::readTable('Produits') as $x) {
            if ($x['actif'] !== '1') continue; $s = num_($x['stock']); $seuil = $x['seuil'] === '' ? $def : num_($x['seuil']); $b = ['id' => $x['id'], 'nom' => $x['nom'], 'stock' => $s, 'unite' => $x['unite'], 'seuil' => $seuil];
            if ($s <= 0) $rupture[] = $b; elseif ($s <= $seuil) $bas[] = $b;
        }
        return ['rupture' => $rupture, 'bas' => $bas];
    }
}

/** Dépenses de la station : elles entrent dans le résultat. */
class Depenses {
    public static function liste(?array $u, ?array $o): array {
        $o = $o ?? []; $du = Dates::valid($o['du'] ?? null) ? $o['du'] : Dates::addDays(Dates::today(), -30); $au = Dates::valid($o['au'] ?? null) ? $o['au'] : Dates::today();
        $rows = array_filter(Store::readWhile('Depenses', fn($d) => $d['jour'] >= $du), fn($d) => $d['jour'] <= $au);
        return array_values(array_map(function ($d) { $d['montant'] = num_($d['montant']); return $d; }, array_reverse(array_values($rows))));
    }
    public static function save(?array $u, ?array $o): array {
        $o = $o ?? []; $m = round2_(num_($o['montant'] ?? 0)); if (!($m > 0)) throw httpErr_('Montant invalide');
        $lib = clip_($o['libelle'] ?? '', 120); if (mb_strlen($lib) < 2) throw httpErr_('Libellé obligatoire');
        $jour = Dates::valid($o['jour'] ?? null) ? $o['jour'] : Dates::today(); if ($jour > Dates::today()) throw httpErr_('Date dans le futur');
        $d = ['id' => newId_('D'), 'date' => Dates::now(), 'jour' => $jour, 'categorie' => clip_($o['categorie'] ?? '', 40) ?: 'Divers', 'libelle' => $lib, 'montant' => s_($m), 'agent_nom' => $u['nom']];
        Store::append('Depenses', [$d]); $d['montant'] = $m; return $d;
    }
    public static function supprimer(?array $u, $id): array { Store::remove('Depenses', (string)$id); return ['supprime' => $id]; }
}
