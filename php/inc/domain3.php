<?php
declare(strict_types=1);
/** Tableau de bord et rapports : litres, recettes attendues et remises, écarts de caisse et de cuve, livraisons, comptoir, dépenses. Seuls les postes clôturés comptent. */
class Rapports {
    private static function staff(?array $u): bool { return $u && ($u['role'] === 'admin' || $u['role'] === 'chef'); }
    private static function clos(array $p): bool { return $p['statut'] === 'clos'; }
    public static function agreger(array $postes): array {
        $r = ['postes' => 0, 'litres' => 0.0, 'attendu' => 0.0, 'recu' => 0.0, 'ecart' => 0.0, 'comptoir' => 0.0, 'carburant' => 0.0];
        foreach ($postes as $p) { if (!self::clos($p)) continue; $r['postes']++; $r['litres'] += num_($p['litres']); $r['attendu'] += num_($p['attendu']); $r['recu'] += num_($p['especes']) + num_($p['carte']) + num_($p['bons']); $r['ecart'] += num_($p['ecart']); $r['comptoir'] += num_($p['comptoir']); }
        foreach (['litres', 'attendu', 'recu', 'ecart', 'comptoir'] as $k) $r[$k] = round2_($r[$k]); $r['carburant'] = round2_($r['attendu'] - $r['comptoir']); return $r;
    }
    private static function parCarburant(array $rels, array $carbs): array {
        $m = []; foreach ($rels as $r) { if ($r['fin'] === '') continue; $m[$r['carburant_id']]['litres'] = ($m[$r['carburant_id']]['litres'] ?? 0) + num_($r['litres']); $m[$r['carburant_id']]['montant'] = ($m[$r['carburant_id']]['montant'] ?? 0) + num_($r['montant']); }
        $out = []; foreach ($m as $id => $v) { $c = null; foreach ($carbs as $x) if ($x['id'] === $id) $c = $x; $out[] = ['id' => $id, 'nom' => $c ? $c['nom'] : '?', 'couleur' => $c ? $c['couleur'] : '#888888', 'litres' => round2_($v['litres']), 'montant' => round2_($v['montant'])]; }
        usort($out, fn($a, $b) => $b['litres'] <=> $a['litres']); return $out;
    }
    public static function dashboard(array $u): array {
        $today = Dates::today(); $debutMois = substr($today, 0, 8) . '01'; $depuis = Dates::addDays($today, -13) < $debutMois ? Dates::addDays($today, -13) : $debutMois;
        $postes = Store::readWhile('Postes', fn($p) => $p['jour'] >= $depuis); if (!self::staff($u)) $postes = array_values(array_filter($postes, fn($p) => $p['agent_id'] === $u['id']));
        $f = fn($pred) => array_values(array_filter($postes, $pred)); $jour = self::agreger($f(fn($p) => $p['jour'] === $today)); $mois = self::agreger($f(fn($p) => $p['jour'] >= $debutMois));
        $serie = []; for ($i = 13; $i >= 0; $i--) { $j = Dates::addDays($today, -$i); $a = self::agreger($f(fn($p) => $p['jour'] === $j)); $serie[] = ['jour' => $j, 'litres' => $a['litres'], 'recu' => $a['recu']]; }
        $out = ['jour' => $jour, 'mois' => $mois, 'serie' => $serie, 'ouverts' => count(array_filter(Postes::ouverts(), fn($p) => self::staff($u) || $p['agent_id'] === $u['id'])), 'cuves' => [], 'par_carburant' => [], 'alertes' => ['cuves_bas' => 0, 'stock_bas' => 0, 'stock_rupture' => 0, 'ecarts_caisse' => 0, 'ecarts_cuve' => 0], 'ecarts' => []];
        if (!self::staff($u)) return $out;
        $carbs = Station::carburants(); $ids = []; foreach ($postes as $p) if ($p['jour'] >= $debutMois && self::clos($p)) $ids[$p['id']] = 1;
        $min = Dates::addDays($debutMois, -1); $out['par_carburant'] = self::parCarburant(array_values(array_filter(Store::readWhile('Releves', fn($r) => $r['jour'] >= $min), fn($r) => isset($ids[$r['poste_id']]))), $carbs);
        $out['cuves'] = array_map(function ($c) use ($carbs) { $f = null; foreach ($carbs as $x) if ($x['id'] === $c['carburant_id']) $f = $x; $c['carburant'] = $f ? $f['nom'] : ''; $c['couleur'] = $f ? $f['couleur'] : '#888888'; return $c; }, Cuves::liste($u));
        $tc = num_(Params::get()['tolerance_caisse']); $flag = array_values(array_filter($postes, fn($p) => self::clos($p) && abs(num_($p['ecart'])) > $tc));
        $out['ecarts'] = array_map([Postes::class, 'typed'], array_reverse(array_slice($flag, -5)));
        $al = Stock::alertes(); $out['alertes'] = ['cuves_bas' => count(array_filter($out['cuves'], fn($c) => $c['bas'])), 'stock_bas' => count($al['bas']), 'stock_rupture' => count($al['rupture']), 'ecarts_caisse' => count($flag), 'ecarts_cuve' => count(array_filter($out['cuves'], fn($c) => $c['dernier'] && $c['dernier']['alerte']))];
        $cm = array_filter(Store::readWhile('Mouvements', fn($m) => $m['jour'] >= $debutMois), fn($m) => $m['type'] === 'vente'); $t = 0.0; foreach ($cm as $m) $t += -num_($m['qte']) * num_($m['pu']); $out['comptoir_mois'] = round2_($t);
        $d = 0.0; foreach (Store::readWhile('Depenses', fn($x) => $x['jour'] >= $debutMois) as $x) $d += num_($x['montant']); $out['depenses_mois'] = round2_($d); return $out;
    }
    public static function rapport(?array $u, ?array $o): array {
        $o = $o ?? []; $today = Dates::today(); $du = Dates::valid($o['du'] ?? null) ? $o['du'] : substr($today, 0, 8) . '01'; $au = Dates::valid($o['au'] ?? null) ? $o['au'] : $today;
        if ($du > $au) throw httpErr_('La date de début est après la date de fin'); if (Dates::diffDays($au, $du) > 366) throw httpErr_('Période limitée à un an');
        $postes = array_values(array_filter(Store::readWhile('Postes', fn($p) => $p['jour'] >= $du), fn($p) => $p['jour'] <= $au && self::clos($p))); $ids = []; foreach ($postes as $p) $ids[$p['id']] = 1;
        $carbs = Station::carburants(); $min = Dates::addDays($du, -1); $rels = array_values(array_filter(Store::readWhile('Releves', fn($r) => $r['jour'] >= $min), fn($r) => isset($ids[$r['poste_id']])));
        $tot = self::agreger($postes); $tc = num_(Params::get()['tolerance_caisse']); $parAgent = []; $parJour = [];
        foreach ($postes as $p) {
            $a = $parAgent[$p['agent_id']] ?? ['nom' => $p['agent_nom'], 'postes' => 0, 'litres' => 0.0, 'attendu' => 0.0, 'recu' => 0.0, 'ecart' => 0.0, 'alertes' => 0]; $x = self::agreger([$p]);
            $a['postes']++; $a['litres'] += $x['litres']; $a['attendu'] += $x['attendu']; $a['recu'] += $x['recu']; $a['ecart'] += $x['ecart']; if (abs($x['ecart']) > $tc) $a['alertes']++; $parAgent[$p['agent_id']] = $a; $parJour[$p['jour']][] = $p;
        }
        $agents = array_values(array_map(function ($a) { foreach (['litres', 'attendu', 'recu', 'ecart'] as $f) $a[$f] = round2_($a[$f]); return $a; }, $parAgent)); usort($agents, fn($a, $b) => $b['attendu'] <=> $a['attendu']);
        ksort($parJour); $jours = []; foreach ($parJour as $j => $ps) { $a = self::agreger($ps); $jours[] = ['jour' => (string)$j, 'litres' => $a['litres'], 'attendu' => $a['attendu'], 'recu' => $a['recu'], 'ecart' => $a['ecart']]; }
        $cuveCarb = []; foreach (Store::readTable('Cuves') as $c) $cuveCarb[$c['id']] = $c['carburant_id'];
        $livs = array_values(array_filter(Store::readTable('Livraisons'), fn($l) => $l['jour'] >= $du && $l['jour'] <= $au)); $livTot = ['n' => count($livs), 'facture' => 0.0, 'recu' => 0.0, 'total' => 0.0, 'paye' => 0.0];
        foreach ($livs as $l) { $livTot['facture'] += num_($l['facture']); $livTot['recu'] += num_($l['recu']); $livTot['total'] += num_($l['total']); $livTot['paye'] += num_($l['paye']); }
        foreach ($livTot as $k => $v) $livTot[$k] = $k === 'n' ? $v : round2_($v); $livTot['ecart'] = round2_($livTot['recu'] - $livTot['facture']);
        $cout = []; $lim = Dates::addDays($au, -365);
        foreach (Store::readTable('Livraisons') as $l) { if ($l['jour'] <= $au && $l['jour'] >= $lim && num_($l['recu']) > 0) { $f = $cuveCarb[$l['cuve_id']] ?? ''; $cout[$f]['v'] = ($cout[$f]['v'] ?? 0) + num_($l['recu']); $cout[$f]['t'] = ($cout[$f]['t'] ?? 0) + num_($l['total']); } }
        $parCarb = self::parCarburant($rels, $carbs); $marge = 0.0; $margeConnue = count($parCarb) > 0;
        foreach ($parCarb as &$c) { $k = $cout[$c['id']] ?? null; if ($k && $k['v'] > 0) { $c['cout_moyen'] = round2_($k['t'] / $k['v']); $c['marge'] = round2_($c['montant'] - $c['litres'] * $c['cout_moyen']); $marge += $c['marge']; } else { $c['cout_moyen'] = null; $c['marge'] = null; $margeConnue = false; } } unset($c);
        $jaug = array_values(array_filter(Store::readTable('Jaugeages'), fn($j) => $j['jour'] >= $du && $j['jour'] <= $au)); $e = 0.0; $pt = 0.0; foreach ($jaug as $j) { $e += num_($j['ecart']); $pt += min(0.0, num_($j['ecart'])); }
        $jT = ['n' => count($jaug), 'ecart' => round2_($e), 'pertes' => round2_($pt)];
        $mv = array_filter(Store::readWhile('Mouvements', fn($m) => $m['jour'] >= $du), fn($m) => $m['jour'] <= $au); $prods = []; foreach (Store::readTable('Produits') as $p) $prods[$p['id']] = $p;
        $comptoir = ['ca' => 0.0, 'marge' => 0.0, 'internes' => 0.0, 'pertes' => 0.0];
        foreach ($mv as $m) { $q = -num_($m['qte']); $cp = isset($prods[$m['produit_id']]) ? num_($prods[$m['produit_id']]['prix_achat']) : 0.0; if ($m['type'] === 'vente') { $comptoir['ca'] += $q * num_($m['pu']); $comptoir['marge'] += $q * (num_($m['pu']) - $cp); } elseif ($m['type'] === 'interne') $comptoir['internes'] += $q * $cp; elseif ($m['type'] === 'perte') $comptoir['pertes'] += $q * $cp; }
        foreach ($comptoir as $k => $v) $comptoir[$k] = round2_($v);
        $dep = array_filter(Store::readWhile('Depenses', fn($d) => $d['jour'] >= $du), fn($d) => $d['jour'] <= $au); $depTotal = 0.0; $parDep = []; foreach ($dep as $d) { $depTotal += num_($d['montant']); $parDep[$d['categorie']] = round2_(($parDep[$d['categorie']] ?? 0) + num_($d['montant'])); } $depTotal = round2_($depTotal);
        return ['du' => $du, 'au' => $au, 'total' => $tot, 'par_carburant' => $parCarb, 'agents' => $agents, 'jours' => $jours, 'livraisons' => $livTot, 'jaugeages' => $jT, 'comptoir' => $comptoir, 'depenses' => $depTotal, 'depenses_par_categorie' => (object)$parDep,
            'marge_carburant' => count($parCarb) ? round2_($marge) : null, 'marge_complete' => $margeConnue, 'resultat' => round2_($marge + $comptoir['marge'] - $depTotal)];
    }
    public static function badges(array $u): array {
        $out = ['postes' => count(array_filter(Postes::ouverts(), fn($p) => self::staff($u) || $p['agent_id'] === $u['id'])), 'stock' => 0, 'cuves' => 0];
        if (self::staff($u)) { $a = Stock::alertes(); $out['stock'] = count($a['rupture']) + count($a['bas']); $out['cuves'] = count(array_filter(Cuves::liste($u), fn($c) => $c['bas'] || ($c['dernier'] && $c['dernier']['alerte']))); }
        return $out;
    }
}

/** Installation, structure et modèles de station (petite, standard, grande). */
class Setup {
    const PRIX = ['Gasoil' => 29.01, 'Essence super' => 45.62, 'Essence sans plomb' => 45.17];
    const COULEURS = ['Gasoil' => '#1E5AA8', 'Essence super' => '#F58220', 'Essence sans plomb' => '#2E9E5B'];
    const MODELES = [
        'petite' => ['nom' => 'Petite station', 'emoji' => '⛽', 'carburants' => ['Gasoil', 'Essence sans plomb'], 'cuves' => [['Cuve 1', 'Gasoil', 20000], ['Cuve 2', 'Essence sans plomb', 20000]], 'pompes' => 1, 'pistolets' => [[0, 'Gasoil', 0], [0, 'Essence sans plomb', 1]]],
        'standard' => ['nom' => 'Station standard', 'emoji' => '⛽', 'carburants' => ['Gasoil', 'Essence super', 'Essence sans plomb'], 'cuves' => [['Cuve 1', 'Gasoil', 30000], ['Cuve 2', 'Essence super', 20000], ['Cuve 3', 'Essence sans plomb', 20000]], 'pompes' => 2, 'pistolets' => [[0, 'Gasoil', 0], [0, 'Essence super', 1], [1, 'Gasoil', 0], [1, 'Essence sans plomb', 2]]],
        'grande' => ['nom' => 'Grande station', 'emoji' => '⛽', 'carburants' => ['Gasoil', 'Essence super', 'Essence sans plomb'], 'cuves' => [['Cuve 1', 'Gasoil', 30000], ['Cuve 2', 'Gasoil', 30000], ['Cuve 3', 'Essence super', 20000], ['Cuve 4', 'Essence sans plomb', 20000], ['Cuve 5', 'Essence sans plomb', 20000]], 'pompes' => 4, 'pistolets' => [[0, 'Gasoil', 0], [0, 'Essence super', 2], [1, 'Gasoil', 1], [1, 'Essence sans plomb', 3], [2, 'Gasoil', 0], [2, 'Essence sans plomb', 4], [3, 'Gasoil', 1], [3, 'Essence super', 2]]],
    ];
    const EXEMPLES = [['Huile moteur 5W30 (1 L)', 'huile', 'pce', 900, 1250, 24], ['Huile moteur 15W40 (5 L)', 'huile', 'pce', 3200, 4200, 8], ['Huile de boîte (1 L)', 'huile', 'pce', 800, 1100, 10], ['Filtre à huile', 'filtre', 'pce', 350, 600, 15], ['Filtre à air', 'filtre', 'pce', 500, 850, 10],
        ['Filtre à gasoil', 'filtre', 'pce', 650, 1000, 8], ['Liquide de refroidissement (5 L)', 'consommable', 'pce', 900, 1400, 12], ['Lave-glace (5 L)', 'consommable', 'pce', 300, 500, 14], ['Graisse (boîte)', 'consommable', 'boite', 400, 650, 10], ['Chiffons (lot)', 'consommable', 'pack', 120, 200, 20]];
    public static function install(string $email, string $password, string $nom): array {
        Store::setTenant('', ''); if (Agents::all()) throw httpErr_('L\'application est déjà installée');
        $a = Agents::ensureAdmin($email, $password, $nom !== '' ? $nom : 'Éditeur'); if (Params::get()['prestataire_nom'] === '') Params::set(['prestataire_nom' => Cfg::NOM]); return $a;
    }
    public static function installed(): bool { return Store::withMaster(fn() => count(Agents::all()) > 0); }
    public static function modeles(): array { $o = []; foreach (self::MODELES as $k => $m) $o[] = ['code' => $k, 'nom' => $m['nom'], 'emoji' => $m['emoji'], 'pompes' => $m['pompes'], 'pistolets' => count($m['pistolets']), 'cuves' => count($m['cuves']), 'carburants' => $m['carburants']]; return $o; }
    public static function appliquerModele(?array $user, $type, bool $exemples): array {
        $m = self::MODELES[$type] ?? null; if (!$m) throw httpErr_('Modèle de station invalide');
        if (Store::readTable('Pistolets') || Store::readTable('Cuves')) throw httpErr_('La station est déjà configurée : modifiez-la dans Réglages');
        $carbs = []; $ordre = 0; $existants = Store::readTable('Carburants'); $cNeufs = [];
        foreach ($m['carburants'] as $nom) { $e = null; foreach ($existants as $x) if ($x['nom'] === $nom) $e = $x; if ($e) { $carbs[$nom] = $e['id']; continue; } $ordre++; $c = ['id' => newId_('G'), 'nom' => $nom, 'prix' => s_(self::PRIX[$nom]), 'couleur' => self::COULEURS[$nom], 'ordre' => (string)(count($existants) + $ordre), 'actif' => '1']; $carbs[$nom] = $c['id']; $cNeufs[] = $c; }
        Store::append('Carburants', $cNeufs); $cuves = [];
        foreach ($m['cuves'] as $c) $cuves[] = ['id' => newId_('T'), 'nom' => $c[0], 'carburant_id' => $carbs[$c[1]], 'capacite' => (string)$c[2], 'initial' => '0', 'seuil' => (string)round($c[2] * 0.15), 'actif' => '1'];
        Store::append('Cuves', $cuves); $pompes = []; for ($i = 0; $i < $m['pompes']; $i++) $pompes[] = ['id' => newId_('P'), 'nom' => 'Pompe ' . ($i + 1), 'actif' => '1']; Store::append('Pompes', $pompes);
        $pis = []; foreach ($m['pistolets'] as $x) $pis[] = ['id' => newId_('N'), 'pompe_id' => $pompes[$x[0]]['id'], 'nom' => $x[1], 'carburant_id' => $carbs[$x[1]], 'cuve_id' => $cuves[$x[2]]['id'], 'indexe' => '0', 'actif' => '1']; Store::append('Pistolets', $pis);
        Params::set(['modele' => $type, 'emoji' => $m['emoji']]); $n = 0;
        if ($exemples && !Store::readTable('Produits')) foreach (self::EXEMPLES as $e) { Stock::produitSave($user, ['nom' => $e[0], 'categorie' => $e[1], 'unite' => $e[2], 'prix_achat' => $e[3], 'prix_vente' => $e[4], 'stock' => $e[5]]); $n++; }
        return ['modele' => $type, 'carburants' => count($cNeufs), 'cuves' => count($cuves), 'pompes' => count($pompes), 'pistolets' => count($pis), 'produits' => $n];
    }
}
