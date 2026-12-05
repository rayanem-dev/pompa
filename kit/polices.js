// Police arabe du kit : Cairo (licence OFL, kit/polices/), intégrée en base64 pour que le PDF ne dépende d'aucune police installée.
// Le latin garde Inter : Cairo ne sert que pour les lettres arabes (les polices de la pile sont essayées caractère par caractère).
const fs = require('node:fs'); const path = require('node:path');
const face = (poids) => `@font-face{font-family:"Cairo";font-weight:${poids};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname, 'polices', `Cairo-arabic-${poids}.woff2`)).toString('base64')}) format("woff2")}`;
module.exports = { FACES_AR: [400, 700, 800].map(face).join('\n'), PILE: '"Inter","Cairo","DejaVu Sans"' };
