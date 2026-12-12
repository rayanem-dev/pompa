<?php
declare(strict_types=1);
/**
 * Sauvegardes multisites de Pompa : adaptateur propre à l'application, branché sur le cœur `sauvegardes.php` (identique à Sijil, recopié de lib/sauvegardes, ne pas le modifier).
 * Espace = une station (lignes dont la colonne `station` vaut son code) ; l'espace ADMIN (portée « editeur ») = les lignes sans station (comptes de l'éditeur), SANS l'annuaire
 * des clients ni les demandes d'essai (tables « principal »). La station DEMO, les e-mails, le cache et les propriétés techniques (clés, journaux) ne sont jamais sauvegardés.
 * Contenu d'un espace : {"format":"pompa-json","tables":{"Carburants":[{…},…],…}} ; la restauration valide tout AVANT de toucher à la base, puis remplace les lignes de la station dans une transaction.
 */
require_once __DIR__ . '/sauvegardes.php';

final class SauvegardesHotePompa implements SauvegardesHote {
    const SCHEMA = 1;
    public function application(): string { return 'pompa'; }
    public function version(): string { return Cfg::VERSION; }
    public function schema(): int { return self::SCHEMA; }
    public function espaces(): array {
        $o = ['ADMIN' => ['code' => 'ADMIN', 'nom' => 'Éditeur', 'prefixe' => '', 'portee' => 'editeur']];
        foreach (Tenants::list_() as $c) {
            if (($c['classeur_id'] ?? '') === '' || ($c['code'] ?? '') === '' || $c['code'] === Demo::CODE) continue;
            $o[(string)$c['code']] = ['code' => (string)$c['code'], 'nom' => (string)($c['nom'] ?: $c['code']), 'prefixe' => (string)$c['classeur_id'], 'portee' => 'espace'];
        }
        return $o;
    }
    /** Tables d'un espace : toutes celles de la station, jamais l'annuaire (Clients, Prospects). */
    public static function tables(): array { return array_values(array_diff(array_keys(Cfg::$tables), Cfg::$principal)); }
    private static function dans(array $e, callable $f) {
        $garde = [Store::tenantCode(), Store::tenantId()];
        try { $id = $e['portee'] === 'editeur' ? '' : (string)$e['prefixe']; Store::setTenant($id, $id); return $f(); }
        finally { Store::setTenant($garde[0], $garde[1]); }
    }
    public function exporter(array $espace): array {
        return $this->dans($espace, function () {
            $t = []; $n = 0; foreach (self::tables() as $nom) { $t[$nom] = Store::readTable($nom); $n += count($t[$nom]); }
            return ['format' => 'pompa-json', 'tables' => $t, 'nb_tables' => count($t), 'lignes' => $n];
        });
    }
    /** Vérifie tout le contenu (format, tables connues, colonnes connues, valeurs texte) avant d'écrire. */
    private static function valider(array $c): array {
        if (($c['format'] ?? '') !== 'pompa-json' || !is_array($c['tables'] ?? null)) throw new SauvegardesErreur('Contenu de sauvegarde inattendu');
        $permis = self::tables(); $out = [];
        foreach ($c['tables'] as $nom => $rows) {
            if (!in_array($nom, $permis, true) || !is_array($rows)) throw new SauvegardesErreur('Sauvegarde refusée : contenu inattendu dans le fichier');
            $cols = Cfg::$tables[$nom]; $ok = [];
            foreach ($rows as $r) {
                if (!is_array($r) || array_diff(array_keys($r), $cols)) throw new SauvegardesErreur('Sauvegarde refusée : contenu inattendu dans le fichier');
                $x = []; foreach ($cols as $col) { $v = $r[$col] ?? ''; if (!is_scalar($v) && $v !== null) throw new SauvegardesErreur('Sauvegarde refusée : contenu inattendu dans le fichier'); $x[$col] = (string)$v; }
                if ($x[$cols[0]] === '') throw new SauvegardesErreur('Sauvegarde refusée : contenu inattendu dans le fichier');
                $ok[] = $x;
            }
            $out[$nom] = $ok;
        }
        return $out;
    }
    public function importer(array $espace, array $contenu): array {
        $t = self::valider($contenu);   // 1) tout valider avant de toucher à quoi que ce soit
        return $this->dans($espace, function () use ($t) {
            $pdo = Db::$pdo; $pdo->beginTransaction(); $n = 0;
            try { foreach (self::tables() as $nom) { $rows = $t[$nom] ?? []; Store::writeTable($nom, $rows); $n += count($rows); } $pdo->commit(); }
            catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
            return ['tables' => count($t), 'lignes' => $n];
        });
    }
    /** Un seul espace restauré / sauvegardé à la fois : verrou de fichier dans le dossier de données (valable avec MySQL comme avec SQLite). */
    public function exclusif(callable $f) {
        $d = $this->dossierDonnees(); if (!is_dir($d) && !@mkdir($d, 0750, true) && !is_dir($d)) throw new SauvegardesErreur('Dossier de sauvegarde inaccessible');
        $h = @fopen($d . '/.verrou', 'c'); if (!$h) throw new SauvegardesErreur('Dossier de sauvegarde inaccessible');
        $ok = false; for ($i = 0; $i < 50 && !($ok = flock($h, LOCK_EX | LOCK_NB)); $i++) usleep(500000);
        if (!$ok) { fclose($h); throw new SauvegardesErreur('Le serveur est occupé, réessayez dans un instant'); }
        try { return $f(); } finally { flock($h, LOCK_UN); fclose($h); }
    }
    /** Le nom affiché de la station (Réglages) est accepté en plus du code et du nom d'annuaire. */
    public function nomsConfirmation(array $espace): array {
        if ($espace['portee'] !== 'espace') return [];
        try { return [$this->dans($espace, fn() => (string)Params::get()['prestataire_nom'])]; } catch (Throwable $e) { return []; }
    }
    /** Hors du site si `data_dir` est renseigné dans config.php ; sinon dossier « data » du site (fermé par .htaccess). */
    public function dossierDonnees(): string { return rtrim((string)(Cfg::$conf['data_dir'] ?? (__DIR__ . '/../data')), '/'); }
    public function urlBase(): string {
        $b = rtrim((string)(Cfg::$conf['base_url'] ?? ''), '/'); if ($b !== '') return $b;
        $s = rtrim(Cfg::shell(), '/'); if (preg_match('#^https://[A-Za-z0-9.-]+(:\d+)?$#', $s)) return $s;
        $h = (string)($_SERVER['HTTP_HOST'] ?? ''); if ($h !== '' && preg_match('/^[A-Za-z0-9.-]+(:\d+)?$/', $h)) return 'https://' . $h;
        throw new SauvegardesErreur('Adresse publique inconnue : renseignez base_url dans la configuration');
    }
    public function cleConfiguree(): string { return (string)(Cfg::$conf['backup_key'] ?? '') ?: (string)getenv('POMPA_BACKUP_KEY'); }
}
