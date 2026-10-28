// Génère le QR code de Pompa (kit/qr/pompa.svg et .png) vers POMPA_URL (par défaut l'adresse du site).   Usage : POMPA_URL=https://… node kit/qr.js
// Nécessite le paquet « qrcode » (npm i qrcode dans un dossier de travail ; indiquez-le avec QRCODE_DIR=/chemin/vers/node_modules). Les fichiers produits sont versionnés : ce script ne sert qu'à les refaire.
'use strict';
const fs = require('node:fs'); const path = require('node:path');
const { URL } = require('./textes');
let QR; try { QR = require(process.env.QRCODE_DIR ? path.join(process.env.QRCODE_DIR, 'qrcode') : 'qrcode'); } catch (e) { console.error('Paquet « qrcode » introuvable (npm i qrcode, puis QRCODE_DIR=…/node_modules).'); process.exit(1); }
(async () => {
  fs.mkdirSync(path.join(__dirname, 'qr'), { recursive: true });
  const opts = { errorCorrectionLevel: 'M', margin: 1, color: { dark: '#13233A', light: '#FFFFFF' } };
  fs.writeFileSync(path.join(__dirname, 'qr', 'pompa.svg'), await QR.toString(URL, Object.assign({ type: 'svg' }, opts)));
  await QR.toFile(path.join(__dirname, 'qr', 'pompa.png'), URL, Object.assign({ width: 600 }, opts));
  console.log('QR code créé pour ' + URL);
})();
