<?php
declare(strict_types=1);
/**
 * Installateur de Pompa (version PHP / MySQL) : à ouvrir une seule fois dans le navigateur.
 * Il vérifie la base, crée les tables, écrit config.php et génère la clé d'installation. Il se verrouille ensuite (config.php existe) : supprimez-le du serveur.
 */
$racine = __DIR__; $confFile = $racine . '/config.php'; $erreur = ''; $ok = false; $cle = '';
function h(string $s): string { return htmlspecialchars($s, ENT_QUOTES, 'UTF-8'); }
$verrou = is_file($confFile);
$defaut = ['host' => 'localhost', 'base' => '', 'user' => '', 'pass' => '', 'prefix' => 'pompa_', 'url' => ((!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost') . rtrim(dirname($_SERVER['SCRIPT_NAME'] ?? '/'), '/') . '/'];
$v = $defaut;
if (!$verrou && ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    foreach ($defaut as $k => $_) $v[$k] = trim((string)($_POST[$k] ?? ''));
    try {
        if (!extension_loaded('pdo_mysql')) throw new Exception('L\'extension PHP pdo_mysql est absente : demandez son activation à votre hébergeur.');
        if (!preg_match('/^[a-z0-9_]{1,12}$/i', $v['prefix'])) throw new Exception('Préfixe : lettres, chiffres ou _ (12 caractères maximum).');
        $cle = bin2hex(random_bytes(8));
        $conf = ['db' => ['dsn' => 'mysql:host=' . $v['host'] . ';dbname=' . $v['base'] . ';charset=utf8mb4', 'user' => $v['user'], 'pass' => $v['pass']], 'prefix' => $v['prefix'], 'timezone' => 'Africa/Algiers', 'mail_from' => 'no-reply@' . ($_SERVER['HTTP_HOST'] ?? 'localhost'),
            'props' => ['INSTALL_KEY' => $cle, 'APP_SHELL_URL' => rtrim($v['url'], '/') . '/'], 'debug' => false];
        require_once $racine . '/inc/bootstrap.php'; Cfg::init($conf); Db::connect($conf['db']); Db::install();
        if (file_put_contents($confFile, "<?php\n// Généré par install.php : contient les identifiants de la base, ne le publiez jamais.\nreturn " . var_export($conf, true) . ";\n") === false) throw new Exception('Impossible d\'écrire config.php : vérifiez les droits d\'écriture du dossier.');
        @chmod($confFile, 0640); $ok = true;
    } catch (Throwable $e) { $erreur = $e->getMessage(); $cle = ''; }
}
?><!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Installation de Pompa</title>
<style>body{font:16px/1.5 system-ui,sans-serif;background:#F2F6FB;color:#13233A;margin:0;padding:24px}main{max-width:520px;margin:auto;background:#fff;border:1px solid #DCE5F1;border-radius:16px;padding:22px;box-shadow:0 6px 18px rgba(19,35,58,.07)}h1{margin:0 0 4px;color:#1E5AA8}label{display:block;font-weight:600;font-size:.85rem;color:#5F7189;margin-top:12px}input{width:100%;box-sizing:border-box;padding:10px;border:1px solid #DCE5F1;border-radius:10px;font:inherit;margin-top:4px}button{margin-top:18px;width:100%;padding:12px;border:0;border-radius:12px;background:#1E5AA8;color:#fff;font:inherit;font-weight:700;cursor:pointer}.e{background:#FBE9E7;color:#C0392B;padding:10px;border-radius:10px;margin-top:12px}.o{background:#E3F4EA;color:#1F8A57;padding:10px;border-radius:10px;margin-top:12px}code{background:#E3EDFA;padding:2px 6px;border-radius:6px}</style></head><body><main>
<h1>⛽ Pompa</h1><p>Installation (version PHP / MySQL)</p>
<?php if ($verrou && !$ok): ?><div class="o">Pompa est déjà installé (config.php existe). Pour des raisons de sécurité, <b>supprimez install.php</b> du serveur.</div>
<?php elseif ($ok): ?><div class="o"><b>Installation terminée.</b><br>Clé d'installation : <code><?= h($cle) ?></code> (notez-la, elle ne sera plus affichée).</div>
<ol><li>Supprimez <code>install.php</code> du serveur.</li><li>Ouvrez <a href="<?= h(rtrim($v['url'], '/') . '/') ?>"><?= h(rtrim($v['url'], '/') . '/') ?></a> : l'écran « Première installation » demande votre e-mail, un mot de passe et la clé ci-dessus. C'est le compte de l'éditeur.</li><li>Ensuite : <i>Stations → Nouveau client</i> crée la station d'un client.</li></ol>
<?php else: ?><p>Créez d'abord une base MySQL vide chez votre hébergeur, puis renseignez ses accès.</p><?php if ($erreur): ?><div class="e"><?= h($erreur) ?></div><?php endif; ?>
<form method="post"><label>Serveur MySQL<input name="host" value="<?= h($v['host']) ?>" required></label><label>Nom de la base<input name="base" value="<?= h($v['base']) ?>" required></label><label>Utilisateur<input name="user" value="<?= h($v['user']) ?>" required></label><label>Mot de passe<input name="pass" type="password" value="<?= h($v['pass']) ?>"></label>
<label>Préfixe des tables<input name="prefix" value="<?= h($v['prefix']) ?>"></label><label>Adresse publique du site (avec le « / » final)<input name="url" value="<?= h($v['url']) ?>" required></label><button>Installer</button></form><?php endif; ?>
</main></body></html>
