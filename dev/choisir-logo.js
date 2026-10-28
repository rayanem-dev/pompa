// Choisit le logo de l'application parmi web/logos/ (goutte, pistolet, vague), recopie web/logo.svg et régénère les icônes.   Usage : node dev/choisir-logo.js goutte|pistolet|vague
'use strict';
const fs = require('node:fs'); const path = require('node:path'); const { execFileSync } = require('node:child_process');
const nom = process.argv[2]; const dir = path.join(__dirname, '..', 'web', 'logos');
const dispo = fs.readdirSync(dir).filter((f) => f.endsWith('.svg')).map((f) => f.replace('.svg', ''));
if (!dispo.includes(nom)) { console.error('Logo inconnu. Choix : ' + dispo.join(', ')); process.exit(1); }
fs.copyFileSync(path.join(dir, nom + '.svg'), path.join(__dirname, '..', 'web', 'logo.svg'));
execFileSync(process.execPath, [path.join(__dirname, 'icons.js')], { stdio: 'inherit' });
console.log('Logo « ' + nom + ' » activé.');
