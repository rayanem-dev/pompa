// Génère php/inc/tables.php (colonnes des tables) et php/schema.sql (MySQL) à partir de serveur/Config.gs : une seule source de vérité pour les deux versions.
// Usage : node dev/gen-php-schema.js          (un test vérifie que les fichiers générés sont à jour)
'use strict';
const fs = require('node:fs'); const path = require('node:path');
const { loadApp } = require('./load');
const racine = path.join(__dirname, '..');
const TABLES = JSON.parse(loadApp().run('JSON.stringify(CFG.TABLES)')); const PRINCIPAL = JSON.parse(loadApp().run('JSON.stringify(CFG.TABLES_PRINCIPAL)'));
const LONGS = ['note', 'message', 'lignes']; const COURTS = { jour: 'VARCHAR(10)', date: 'VARCHAR(19)', ouvert_le: 'VARCHAR(19)', ferme_le: 'VARCHAR(19)' };
const type = (col, i) => (i === 0 ? 'VARCHAR(64)' : LONGS.includes(col) ? 'TEXT' : COURTS[col] || 'VARCHAR(255)');
const php = ['<?php', '// Fichier généré par dev/gen-php-schema.js à partir de serveur/Config.gs : ne pas modifier à la main.', 'return [', "  'tables' => ["];
Object.keys(TABLES).forEach((n) => php.push(`    '${n}' => [${TABLES[n].map((c) => `'${c}'`).join(', ')}],`));
php.push('  ],', `  'principal' => [${PRINCIPAL.map((c) => `'${c}'`).join(', ')}],`, "  'longs' => [" + LONGS.map((c) => `'${c}'`).join(', ') + '],', "  'courts' => [" + Object.keys(COURTS).map((k) => `'${k}' => '${COURTS[k]}'`).join(', ') + '],', '];', '');
const sql = ['-- Pompa — schéma MySQL (généré par dev/gen-php-schema.js : ne pas modifier à la main).', '-- L\'installateur (install.php) l\'exécute pour vous ; vous pouvez aussi l\'importer dans phpMyAdmin.', '-- Chaque onglet de la version Google Sheets devient une table ; « station » vaut \'\' pour l\'espace de l\'éditeur, sinon le code de la station cliente.', '',
  "CREATE TABLE IF NOT EXISTS pompa_props (k VARCHAR(64) NOT NULL PRIMARY KEY, v TEXT NOT NULL) DEFAULT CHARSET=utf8mb4;",
  "CREATE TABLE IF NOT EXISTS pompa_cache (k VARCHAR(190) NOT NULL PRIMARY KEY, v TEXT NOT NULL, exp BIGINT NOT NULL) DEFAULT CHARSET=utf8mb4;",
  "CREATE TABLE IF NOT EXISTS pompa_mails (id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY, date VARCHAR(19) NOT NULL, a VARCHAR(255) NOT NULL, sujet VARCHAR(255) NOT NULL, corps TEXT NOT NULL) DEFAULT CHARSET=utf8mb4;", ''];
Object.keys(TABLES).forEach((n) => {
  const cols = TABLES[n]; const keyCol = cols[0];
  sql.push(`CREATE TABLE IF NOT EXISTS pompa_${n.toLowerCase()} (`, '  seq BIGINT NOT NULL AUTO_INCREMENT,', "  station VARCHAR(24) NOT NULL DEFAULT '',");
  cols.forEach((c, i) => sql.push(`  \`${c}\` ${type(c, i)} NOT NULL${i === 0 || type(c, i) === 'TEXT' ? '' : ' DEFAULT \'\''},`));
  const idx = ['jour', 'date'].filter((c) => cols.includes(c)).map((c) => `  KEY k_${c} (station, \`${c}\`),`);
  sql.push(...idx, `  PRIMARY KEY (station, \`${keyCol}\`),`, '  UNIQUE KEY k_seq (seq)', ') DEFAULT CHARSET=utf8mb4;', '');
});
module.exports = { php: php.join('\n'), sql: sql.join('\n') };
if (require.main === module) {
  fs.writeFileSync(path.join(racine, 'php', 'inc', 'tables.php'), module.exports.php); fs.writeFileSync(path.join(racine, 'php', 'schema.sql'), module.exports.sql);
  console.log('php/inc/tables.php et php/schema.sql générés (' + Object.keys(TABLES).length + ' tables).');
}
