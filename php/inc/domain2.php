<?php
declare(strict_types=1);
/**
 * Postes (équipes) des pompistes : ouverture avec les index de départ des pistolets, clôture avec les index de fin et l'argent remis.
 * Recette attendue = litres vendus × prix + ventes de produits au comptoir pendant le poste ; écart = remis − attendu (négatif = manque).
 */
class Postes {
    private static function staff(?array $u): bool { return $u && ($u['role'] === 'admin' || $u['role'] === 'chef'); }
    public static function typed(array $p): array { $o = $p; foreach (['litres', 'comptoir', 'attendu', 'especes', 'carte', 'bons', 'ecart', 'trou'] as $k) $o[$k] = num_($p[$k]); $o['remis'] = round2_($o['especes'] + $o['carte'] + $o['bons']); return $o; }
    public static function relTyped(array $r): array { $o = $r; foreach (['prix', 'debut', 'litres', 'montant'] as $k) $o[$k] = num_($r[$k]); $o['fin'] = $r['fin'] === '' ? null : num_($r['fin']); return $o; }
    private static function numero(string $jour): string {
        $pre = 'P' . str_replace('-', '', substr($jour, 2)) . '-'; $max = 0;
        foreach (Store::tail('Postes', 80) as $p) if ($p['jour'] === $jour && strpos($p['num'], $pre) === 0) $max = max($max, (int)substr($p['num'], strlen($pre)));
        return $pre . substr('00' . ($max + 1), -3);
    }
    public static function trouver($id): ?array { foreach (Store::readTable('Postes') as $p) if ($p['id'] === $id) return $p; return null; }
    private static function relevesDe(array $p): array { $min = Dates::addDays($p['jour'], -1); return array_values(array_filter(Store::readWhile('Releves', fn($r) => $r['jour'] >= $min), fn($r) => $r['poste_id'] === $p['id'])); }
    public static function ouverts(): array { return array_values(array_filter(Store::readTable('Postes'), fn($p) => $p['statut'] === 'ouvert')); }
    private static function comptoirDe(array $p): float {
        $t = 0.0; foreach (Store::readWhile('Mouvements', fn($m) => $m['jour'] >= $p['jour']) as $m) if ($m['type'] === 'vente' && $m['ref'] === $p['num']) $t += -num_($m['qte']) * num_($m['pu']); return round2_($t);
    }
    private static function cash(array $o): array { $out = []; foreach (['especes', 'carte', 'bons'] as $k) { $n = round2_(num_($o[$k] ?? 0)); if ($n < 0) throw httpErr_('Montant invalide : ' . $k); $out[$k] = $n; } return $out; }
    private static function calculer(array $releves, array $fins): array {
        $litres = 0.0; $montant = 0.0; $rows = [];
        foreach ($releves as $r) {
            if (!array_key_exists($r['id'], $fins) || $fins[$r['id']] === '' || $fins[$r['id']] === null) throw httpErr_('Index de fin manquant : ' . $r['nom']);
            $fin = num_($fins[$r['id']]); $debut = num_($r['debut']); if ($fin < $debut) throw httpErr_('Index de fin inférieur à l\'index de départ : ' . $r['nom']);
            $l = round2_($fin - $debut); if ($l > 200000) throw httpErr_('Volume invraisemblable : ' . $r['nom']); $m = round2_($l * num_($r['prix'])); $litres += $l; $montant += $m;
            $rows[] = array_merge($r, ['fin' => s_($fin), 'litres' => s_($l), 'montant' => s_($m)]);
        }
        return ['rows' => $rows, 'litres' => round2_($litres), 'montant' => round2_($montant)];
    }
    public static function config(): array {
        $cfg = Station::configuration(); $pompes = []; $cuves = []; $carbs = [];
        foreach ($cfg['pompes'] as $x) $pompes[$x['id']] = $x; foreach ($cfg['cuves'] as $x) $cuves[$x['id']] = $x; foreach ($cfg['carburants'] as $x) $carbs[$x['id']] = $x;
        return [$cfg, $pompes, $cuves, $carbs];
    }
    public static function ouvrir(?array $u, ?array $o): array {
        $o = $o ?? []; $jour = Dates::today();
        $agent = self::staff($u) && !empty($o['agent_id']) ? Agents::get($o['agent_id']) : Agents::get($u['id']); if (!$agent || $agent['actif'] !== '1') throw httpErr_('Pompiste introuvable');
        foreach (self::ouverts() as $p) if ($p['agent_id'] === $agent['id']) throw httpErr_('Ce pompiste a déjà un poste ouvert');
        $prises = []; foreach (self::ouverts() as $p) foreach (self::relevesDe($p) as $r) $prises[$r['pistolet_id']] = $p['agent_nom'];
        [$cfg, $pompes, $cuves, $carbs] = self::config();
        $dispo = array_values(array_filter($cfg['pistolets'], fn($n) => $n['actif'] && isset($pompes[$n['pompe_id']]) && $pompes[$n['pompe_id']]['actif'] && isset($cuves[$n['cuve_id']]) && $cuves[$n['cuve_id']]['actif']));
        if (!$dispo) throw httpErr_('Aucun pistolet configuré : le gérant doit d\'abord créer les pompes et les pistolets');
        $choisis = (!empty($o['pistolets']) && is_array($o['pistolets'])) ? array_values(array_filter($dispo, fn($n) => in_array($n['id'], $o['pistolets'], true))) : array_values(array_filter($dispo, fn($n) => !isset($prises[$n['id']])));
        if (!$choisis) throw httpErr_('Aucun pistolet libre : tous sont déjà pris par un autre poste');
        foreach ($choisis as $n) if (isset($prises[$n['id']])) throw httpErr_('Pistolet déjà pris par un autre poste : ' . $n['nom'] . ' (' . $prises[$n['id']] . ')');
        $debuts = $o['debuts'] ?? []; $trou = 0.0; $id = newId_('S');
        $p = ['id' => $id, 'num' => self::numero($jour), 'jour' => $jour, 'agent_id' => $agent['id'], 'agent_nom' => $agent['nom'], 'ouvert_le' => Dates::now(), 'ferme_le' => '', 'statut' => 'ouvert', 'litres' => '0', 'comptoir' => '0', 'attendu' => '0', 'especes' => '0', 'carte' => '0', 'bons' => '0', 'ecart' => '0', 'trou' => '0', 'note' => ''];
        $rels = [];
        foreach ($choisis as $n) {
            $d = (!isset($debuts[$n['id']]) || $debuts[$n['id']] === '') ? $n['indexe'] : round2_(num_($debuts[$n['id']])); if ($d < 0) throw httpErr_('Index de départ invalide : ' . $n['nom']); $trou += $d - $n['indexe'];
            $rels[] = ['id' => newId_('R'), 'poste_id' => $id, 'jour' => $jour, 'date' => '', 'pistolet_id' => $n['id'], 'nom' => $pompes[$n['pompe_id']]['nom'] . ' — ' . $n['nom'], 'carburant_id' => $n['carburant_id'], 'cuve_id' => $n['cuve_id'], 'prix' => s_($carbs[$n['carburant_id']]['prix']), 'debut' => s_($d), 'fin' => '', 'litres' => '0', 'montant' => '0'];
        }
        $p['trou'] = s_(round2_($trou)); Store::append('Postes', [$p]); Store::append('Releves', $rels);
        return ['poste' => self::typed($p), 'releves' => array_map([self::class, 'relTyped'], $rels)];
    }
    public static function cloturer(?array $u, ?array $o): array {
        $o = $o ?? []; $p = self::trouver($o['poste_id'] ?? ''); if (!$p) throw httpErr_('Poste introuvable'); if ($p['statut'] !== 'ouvert') throw httpErr_('Ce poste est déjà clôturé');
        if (!self::staff($u) && $p['agent_id'] !== $u['id']) throw httpErr_('Accès refusé : ce n\'est pas votre poste', 'FORBIDDEN');
        $fins = []; foreach (($o['releves'] ?? []) as $r) $fins[$r['id']] = $r['fin'] ?? '';
        $rels = self::relevesDe($p); $calc = self::calculer($rels, $fins); $c = self::cash($o); $now = Dates::now();
        $comptoir = self::comptoirDe($p); $attendu = round2_($calc['montant'] + $comptoir); $remis = round2_($c['especes'] + $c['carte'] + $c['bons']);
        foreach ($calc['rows'] as &$r) $r['date'] = $now; unset($r);
        Store::upsertMany('Releves', $calc['rows']); $pist = Store::readTable('Pistolets'); $maj = [];
        foreach ($calc['rows'] as $r) foreach ($pist as $n) if ($n['id'] === $r['pistolet_id']) { $n['indexe'] = $r['fin']; $maj[] = $n; }
        Store::upsertMany('Pistolets', $maj);
        $p['statut'] = 'clos'; $p['ferme_le'] = $now; $p['litres'] = s_($calc['litres']); $p['comptoir'] = s_($comptoir); $p['attendu'] = s_($attendu); $p['especes'] = s_($c['especes']); $p['carte'] = s_($c['carte']); $p['bons'] = s_($c['bons']); $p['ecart'] = s_(round2_($remis - $attendu)); $p['note'] = clip_($o['note'] ?? '', 300);
        Store::upsert('Postes', $p); return ['poste' => self::typed($p), 'releves' => array_map([self::class, 'relTyped'], $calc['rows'])];
    }
    public static function corriger(?array $u, $id, ?array $o): array {
        $o = $o ?? []; $p = self::trouver($id); if (!$p) throw httpErr_('Poste introuvable'); if ($p['statut'] !== 'clos') throw httpErr_('Seul un poste clôturé peut être corrigé');
        $rels = self::relevesDe($p); $fins = []; foreach ($rels as $r) $fins[$r['id']] = $r['fin']; foreach (($o['releves'] ?? []) as $r) if (isset($r['fin']) && $r['fin'] !== '') $fins[$r['id']] = $r['fin'];
        $calc = self::calculer($rels, $fins); $c = self::cash(['especes' => $o['especes'] ?? $p['especes'], 'carte' => $o['carte'] ?? $p['carte'], 'bons' => $o['bons'] ?? $p['bons']]);
        $pist = Store::readTable('Pistolets'); $maj = [];
        foreach ($calc['rows'] as $i => $r) foreach ($pist as $n) if ($n['id'] === $r['pistolet_id'] && num_($n['indexe']) === num_($rels[$i]['fin'])) { $n['indexe'] = $r['fin']; $maj[] = $n; }
        Store::upsertMany('Releves', $calc['rows']); Store::upsertMany('Pistolets', $maj);
        $comptoir = self::comptoirDe($p); $attendu = round2_($calc['montant'] + $comptoir);
        $p['litres'] = s_($calc['litres']); $p['comptoir'] = s_($comptoir); $p['attendu'] = s_($attendu); $p['especes'] = s_($c['especes']); $p['carte'] = s_($c['carte']); $p['bons'] = s_($c['bons']); $p['ecart'] = s_(round2_($c['especes'] + $c['carte'] + $c['bons'] - $attendu));
        $motif = clip_($o['note'] ?? '', 120); $p['note'] = clip_(($p['note'] !== '' ? $p['note'] . ' | ' : '') . 'Corrigé par ' . $u['nom'] . ($motif !== '' ? ' : ' . $motif : ''), 300);
        Store::upsert('Postes', $p); return ['poste' => self::typed($p), 'releves' => array_map([self::class, 'relTyped'], $calc['rows'])];
    }
    public static function annuler(?array $u, $id, $motif): array {
        $p = self::trouver($id); if (!$p) throw httpErr_('Poste introuvable'); if ($p['statut'] !== 'ouvert') throw httpErr_('Seul un poste ouvert peut être annulé');
        $motif = clip_($motif, 200); if (mb_strlen($motif) < 3) throw httpErr_('Indiquez le motif de l\'annulation');
        Store::writeTable('Releves', array_values(array_filter(Store::readTable('Releves'), fn($r) => $r['poste_id'] !== $id)));
        $p['statut'] = 'annule'; $p['ferme_le'] = Dates::now(); $p['note'] = clip_('Annulé par ' . $u['nom'] . ' : ' . $motif, 300); Store::upsert('Postes', $p); return self::typed($p);
    }
    public static function liste(?array $u, ?array $o): array {
        $o = $o ?? []; $today = Dates::today(); $du = Dates::valid($o['du'] ?? null) ? $o['du'] : Dates::addDays($today, -6); $au = Dates::valid($o['au'] ?? null) ? $o['au'] : $today;
        $rows = array_values(array_filter(Store::readWhile('Postes', fn($p) => $p['jour'] >= $du), fn($p) => $p['jour'] <= $au));
        if (!self::staff($u)) $rows = array_values(array_filter($rows, fn($p) => $p['agent_id'] === $u['id'])); elseif (!empty($o['agent_id'])) $rows = array_values(array_filter($rows, fn($p) => $p['agent_id'] === $o['agent_id']));
        if (!empty($o['statut'])) $rows = array_values(array_filter($rows, fn($p) => $p['statut'] === $o['statut']));
        if (empty($o['statut']) && empty($o['du'])) foreach (self::ouverts() as $p) { if ($p['jour'] < $du && (self::staff($u) || $p['agent_id'] === $u['id'])) { $dup = false; foreach ($rows as $x) if ($x['id'] === $p['id']) $dup = true; if (!$dup) array_unshift($rows, $p); } }
        return array_map([self::class, 'typed'], array_slice(array_reverse($rows), 0, 400));
    }
    public static function get(?array $u, $id): array {
        $p = self::trouver($id); if (!$p) throw httpErr_('Poste introuvable'); if (!self::staff($u) && $p['agent_id'] !== $u['id']) throw httpErr_('Accès refusé', 'FORBIDDEN');
        return ['poste' => self::typed($p), 'releves' => array_map([self::class, 'relTyped'], self::relevesDe($p))];
    }
    public static function courant(array $u): array { foreach (self::ouverts() as $p) if ($p['agent_id'] === $u['id']) return ['poste' => self::typed($p), 'releves' => array_map([self::class, 'relTyped'], self::relevesDe($p))]; return ['poste' => null, 'releves' => []]; }
    public static function libres(): array {
        $prises = []; foreach (self::ouverts() as $p) foreach (self::relevesDe($p) as $r) $prises[$r['pistolet_id']] = $p['agent_nom'];
        [$cfg, $pompes, $cuves, $carbs] = self::config(); $out = [];
        foreach ($cfg['pistolets'] as $n) {
            if (!($n['actif'] && isset($pompes[$n['pompe_id']]) && $pompes[$n['pompe_id']]['actif'] && isset($cuves[$n['cuve_id']]) && $cuves[$n['cuve_id']]['actif'])) continue;
            $c = $carbs[$n['carburant_id']] ?? null;
            $out[] = ['id' => $n['id'], 'nom' => $pompes[$n['pompe_id']]['nom'] . ' — ' . $n['nom'], 'carburant' => $c ? $c['nom'] : '', 'couleur' => $c ? $c['couleur'] : '', 'prix' => $c ? $c['prix'] : 0, 'indexe' => $n['indexe'], 'pris_par' => $prises[$n['id']] ?? ''];
        }
        return $out;
    }
}

/** Cuves : stock théorique et jaugeage. Stock théorique = dernier jaugeage (sinon volume initial) + carburant reçu depuis − litres vendus depuis. */
class Cuves {
    public static function charger(): array {
        $jaug = Store::readTable('Jaugeages'); $cu = array_values(array_filter(Store::readTable('Cuves'), fn($c) => $c['actif'] === '1')); $tous = count($cu) > 0; $min = '';
        foreach ($cu as $c) { $d = self::lastOf($jaug, $c['id']); if (!$d) { $tous = false; break; } if ($min === '' || $d['date'] < $min) $min = $d['date']; }
        $jour = ($tous && $min !== '') ? Dates::addDays(substr($min, 0, 10), -2) : '';
        return ['jaug' => $jaug, 'liv' => Store::readTable('Livraisons'), 'rel' => ($tous && $min !== '') ? Store::readWhile('Releves', fn($r) => $r['jour'] >= $jour) : Store::readTable('Releves')];
    }
    private static function lastOf(array $jaug, string $id): ?array { $best = null; foreach ($jaug as $j) if ($j['cuve_id'] === $id && ($best === null || $j['date'] > $best['date'])) $best = $j; return $best; }
    public static function theorique(array $c, array $d, ?string $jusque = null): float {
        $dip = self::lastOf($d['jaug'], $c['id']); $depuis = $dip ? $dip['date'] : ''; $vol = $dip ? num_($dip['mesure']) : num_($c['initial']);
        foreach ($d['liv'] as $l) if ($l['cuve_id'] === $c['id'] && $l['date'] > $depuis && (!$jusque || $l['date'] <= $jusque)) $vol += num_($l['recu']);
        foreach ($d['rel'] as $r) if ($r['cuve_id'] === $c['id'] && $r['fin'] !== '' && $r['date'] > $depuis && (!$jusque || $r['date'] <= $jusque)) $vol -= num_($r['litres']);
        return round2_($vol);
    }
    public static function vue(array $c, array $d): array {
        $cap = num_($c['capacite']); $th = self::theorique($c, $d); $dip = self::lastOf($d['jaug'], $c['id']); $tol = num_(Params::get()['tolerance_cuve']);
        return ['id' => $c['id'], 'nom' => $c['nom'], 'carburant_id' => $c['carburant_id'], 'capacite' => $cap, 'seuil' => num_($c['seuil']), 'initial' => num_($c['initial']), 'actif' => $c['actif'] === '1', 'theorique' => $th, 'niveau' => $cap ? max(0.0, min(100.0, round2_($th / $cap * 100))) : 0.0, 'bas' => $th <= num_($c['seuil']), 'place' => round2_(max(0.0, $cap - $th)),
            'dernier' => $dip ? ['date' => $dip['date'], 'mesure' => num_($dip['mesure']), 'ecart' => num_($dip['ecart']), 'alerte' => abs(num_($dip['ecart'])) > $tol] : null];
    }
    public static function liste(?array $u): array { $d = self::charger(); return array_map(fn($c) => self::vue($c, $d), array_values(array_filter(Store::readTable('Cuves'), fn($c) => $c['actif'] === '1'))); }
    public static function une($id): array { foreach (Store::readTable('Cuves') as $c) if ($c['id'] === $id) return $c; throw httpErr_('Cuve introuvable'); }
    private static function typed(array $j): array { foreach (['mesure', 'theorique', 'ecart'] as $k) $j[$k] = num_($j[$k]); return $j; }
    public static function jaugeageCreer(?array $u, ?array $o): array {
        $o = $o ?? []; $c = self::une($o['cuve_id'] ?? ''); $m = round2_(num_($o['mesure'] ?? 0)); if (!(isset($o['mesure']) && $o['mesure'] !== '' && $m >= 0)) throw httpErr_('Volume mesuré invalide');
        if ($m > num_($c['capacite']) * 1.02) throw httpErr_('Le volume mesuré dépasse la capacité de la cuve');
        $d = self::charger(); $th = self::theorique($c, $d);
        $j = ['id' => newId_('J'), 'date' => Dates::now(), 'jour' => Dates::today(), 'cuve_id' => $c['id'], 'cuve_nom' => $c['nom'], 'mesure' => s_($m), 'theorique' => s_($th), 'ecart' => s_(round2_($m - $th)), 'agent_nom' => $u['nom'], 'note' => clip_($o['note'] ?? '', 200)];
        Store::append('Jaugeages', [$j]); return self::typed($j);
    }
    public static function jaugeages(?array $u, ?array $o): array {
        $o = $o ?? []; $du = Dates::valid($o['du'] ?? null) ? $o['du'] : Dates::addDays(Dates::today(), -30); $au = Dates::valid($o['au'] ?? null) ? $o['au'] : Dates::today();
        $rows = array_values(array_filter(Store::readWhile('Jaugeages', fn($j) => $j['jour'] >= $du), fn($j) => $j['jour'] <= $au));
        if (!empty($o['cuve_id'])) $rows = array_values(array_filter($rows, fn($j) => $j['cuve_id'] === $o['cuve_id']));
        return array_map([self::class, 'typed'], array_slice(array_reverse($rows), 0, 300));
    }
}

/** Livraisons de carburant : bon de livraison, volume facturé et reçu, coût, paiement du fournisseur. */
class Livraisons {
    private static function typed(array $l): array { $o = $l; foreach (['facture', 'recu', 'cout', 'total', 'paye'] as $k) $o[$k] = num_($l[$k]); $o['ecart'] = round2_($o['recu'] - $o['facture']); $o['reste'] = round2_($o['total'] - $o['paye']); return $o; }
    public static function fournisseurs(): array {
        $dettes = []; foreach (Store::readTable('Livraisons') as $a) if ($a['fournisseur_id'] !== '') $dettes[$a['fournisseur_id']] = ($dettes[$a['fournisseur_id']] ?? 0) + num_($a['total']) - num_($a['paye']);
        $l = array_map(function ($f) use ($dettes) { $f['dette'] = round2_($dettes[$f['id']] ?? 0); return $f; }, Store::readTable('Fournisseurs')); usort($l, fn($a, $b) => lc_cmp($a['nom'], $b['nom'])); return $l;
    }
    public static function fournisseurSave(?array $u, ?array $o): array {
        $o = $o ?? []; $nom = clip_($o['nom'] ?? '', 80); if (mb_strlen($nom) < 2) throw httpErr_('Nom du fournisseur obligatoire');
        $rows = Store::readTable('Fournisseurs'); $f = null; if (!empty($o['id'])) foreach ($rows as $x) if ($x['id'] === $o['id']) $f = $x; if (!empty($o['id']) && !$f) throw httpErr_('Fournisseur introuvable');
        $f = $f ?? ['id' => newId_('F')]; $f['nom'] = $nom; $f['tel'] = clip_($o['tel'] ?? '', 30); $f['adresse'] = clip_($o['adresse'] ?? '', 200); $f['note'] = clip_($o['note'] ?? '', 300); Store::upsert('Fournisseurs', $f); return $f;
    }
    public static function fournisseurDelete(?array $u, $id): array {
        foreach (Store::readTable('Livraisons') as $a) if ($a['fournisseur_id'] === $id) throw httpErr_('Ce fournisseur a des livraisons enregistrées : il ne peut pas être supprimé');
        Store::remove('Fournisseurs', (string)$id); return ['supprime' => $id];
    }
    public static function creer(?array $u, ?array $o): array {
        $o = $o ?? []; $c = Cuves::une($o['cuve_id'] ?? ''); if ($c['actif'] !== '1') throw httpErr_('Cuve archivée');
        $f = null; if (!empty($o['fournisseur_id'])) { foreach (Store::readTable('Fournisseurs') as $x) if ($x['id'] === $o['fournisseur_id']) $f = $x; if (!$f) throw httpErr_('Fournisseur introuvable'); }
        $bl = clip_($o['bl'] ?? '', 40); if ($bl === '') throw httpErr_('Numéro du bon de livraison obligatoire');
        $facture = round2_(num_($o['facture'] ?? 0)); $recu = round2_(num_((!isset($o['recu']) || $o['recu'] === '') ? ($o['facture'] ?? 0) : $o['recu'])); $cout = round2_(num_($o['cout'] ?? 0));
        if (!($facture > 0)) throw httpErr_('Volume facturé invalide'); if ($recu < 0) throw httpErr_('Volume reçu invalide'); if ($cout < 0) throw httpErr_('Prix d\'achat invalide');
        $vue = Cuves::vue($c, Cuves::charger());
        if ($recu > $vue['place'] + 0.01 && !(!empty($o['forcer']) && $u['role'] === 'admin')) throw httpErr_('La cuve ne peut pas contenir ce volume (place disponible : ' . s_($vue['place']) . ' L)');
        $jour = Dates::valid($o['jour'] ?? null) ? $o['jour'] : Dates::today(); if ($jour > Dates::today()) throw httpErr_('Date dans le futur');
        $date = $jour === Dates::today() ? Dates::now() : $jour . ' 12:00:00'; $total = round2_($cout * $facture); $paye = min($total, max(0.0, round2_(num_(!array_key_exists('paye', $o) || $o['paye'] === null ? $total : $o['paye']))));
        $l = ['id' => newId_('L'), 'num' => 'L' . str_replace('-', '', substr($jour, 2)) . '-' . strtoupper(substr(uuid_(), 0, 3)), 'date' => $date, 'jour' => $jour, 'cuve_id' => $c['id'], 'cuve_nom' => $c['nom'], 'fournisseur_id' => $f ? $f['id'] : '', 'fournisseur_nom' => $f ? $f['nom'] : clip_($o['fournisseur_nom'] ?? '', 80),
            'bl' => $bl, 'facture' => s_($facture), 'recu' => s_($recu), 'cout' => s_($cout), 'total' => s_($total), 'paye' => s_($paye), 'agent_nom' => $u['nom'], 'note' => clip_($o['note'] ?? '', 300)];
        Store::append('Livraisons', [$l]); return self::typed($l);
    }
    public static function liste(?array $u, ?array $o): array {
        $o = $o ?? []; $du = Dates::valid($o['du'] ?? null) ? $o['du'] : Dates::addDays(Dates::today(), -90); $au = Dates::valid($o['au'] ?? null) ? $o['au'] : Dates::today();
        $rows = array_values(array_filter(Store::readTable('Livraisons'), fn($a) => $a['jour'] >= $du && $a['jour'] <= $au));
        if (!empty($o['cuve_id'])) $rows = array_values(array_filter($rows, fn($a) => $a['cuve_id'] === $o['cuve_id']));
        return array_map([self::class, 'typed'], array_reverse($rows));
    }
    public static function payer(?array $u, $id, $montant): array {
        $a = null; foreach (Store::readTable('Livraisons') as $x) if ($x['id'] === $id) $a = $x; if (!$a) throw httpErr_('Livraison introuvable');
        $m = round2_(num_($montant)); if (!($m > 0) || $m > round2_(num_($a['total']) - num_($a['paye']))) throw httpErr_('Montant invalide');
        $a['paye'] = s_(round2_(num_($a['paye']) + $m)); Store::upsert('Livraisons', $a); return self::typed($a);
    }
    public static function supprimer(?array $u, $id): array { $a = null; foreach (Store::readTable('Livraisons') as $x) if ($x['id'] === $id) $a = $x; if (!$a) throw httpErr_('Livraison introuvable'); Store::remove('Livraisons', (string)$id); return ['supprime' => $id]; }
}
