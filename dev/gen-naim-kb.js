// Génère naim-kb.json (base de connaissances lue par l'assistant Naïm de jawladev.com) à partir de l'aide intégrée (web/aide.js : guides et questions fréquentes) et de ses traductions (web/i18n.js).
// Jamais écrit à la main : une seule source, l'aide. Même « version » que version.json. Contrat : rayanem-dev/naim, docs/CONTRAT-NAIM-KB.md.
'use strict';
const fs = require('node:fs'); const path = require('node:path'); const vm = require('node:vm');
const racine = path.join(__dirname, '..'); const BASE = 'https://pompa.jawladev.com/';
// Garde-fous : rien d'interne ni de personnel ne doit sortir (éditeur / console, e-mails autres que ceux de JawlaDev, téléphones, GitHub, jetons).
const INTERDIT = /éditeur|editor|publisher|الناشر|compte suprême|\bADMIN\b|github|@(?!jawladev\.com)|\+?\d[\d .]{8,}\d|token|jeton|apps script|script\.google/i;

function generer() {
  const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(racine, 'web', 'i18n.js'), 'utf8'), ctx);
  const src = fs.readFileSync(path.join(racine, 'web', 'aide.js'), 'utf8'); const finFaq = src.indexOf('\n];', src.indexOf('var FAQ')) + 3;   // seules les données : le reste du fichier dessine la page
  const aide = vm.runInNewContext(src.slice(0, finFaq) + '\n({ AIDE: AIDE, FAQ: FAQ })', {});
  const { en, ar } = ctx.window.I18N; const manque = [];
  const T = { fr: (s) => s, en: (s) => { if (!en[s]) manque.push(s); return en[s] || s; }, ar: (s) => { if (!ar[s]) manque.push(s); return ar[s] || s; } };
  const coupe = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…');
  const base = [];   // passages en français : { id, titre, texte, url, audience } ; traduits ensuite champ par champ
  aide.AIDE.forEach((g) => {
    const audience = g.profil === 'agent' ? 'utilisateur' : 'responsable'; const url = BASE + '#/aide?s=' + g.id;
    base.push({ id: g.id, titre: g.titre, texte: [g.titre + ' : ' + g.intro], url, audience });
    if (g.etapes && g.etapes.length) base.push({ id: g.id + '-etapes', titre: g.titre + ' : les étapes', texte: g.etapes.map((e, i) => (i + 1) + '. ' + e), url, audience, titreFr: 'les étapes' });
    if (g.astuce) base.push({ id: g.id + '-astuce', titre: g.titre + ' : à savoir', texte: [g.astuce], url, audience });
  });
  aide.FAQ.forEach((q, i) => base.push({ id: 'faq-' + (i + 1), titre: q[0], texte: [q[0] + ' ' + q[1]], url: BASE + '#/aide', audience: 'utilisateur', faq: [q[0], q[1]] }));
  const passages = []; const ids = new Set();
  base.forEach((p) => {
    if (INTERDIT.test(p.titre + ' ' + p.texte.join(' '))) return;   // passage jugé interne : non publié
    ['fr', 'en', 'ar'].forEach((l) => {
      let titre, texte; const t = T[l];
      if (p.faq) { titre = t(p.faq[0]); texte = titre + ' ' + t(p.faq[1]); }
      else if (p.id.endsWith('-etapes')) { const g = aide.AIDE.find((x) => x.id === p.id.slice(0, -7)); titre = t(g.titre) + (l === 'fr' ? ' : ' : ': ') + { fr: 'les étapes', en: 'the steps', ar: 'الخطوات' }[l]; texte = g.etapes.map((e, i) => (i + 1) + '. ' + t(e)).join(' '); }
      else if (p.id.endsWith('-astuce')) { const g = aide.AIDE.find((x) => x.id === p.id.slice(0, -7)); titre = t(g.titre) + (l === 'fr' ? ' : ' : ': ') + { fr: 'à savoir', en: 'good to know', ar: 'للعلم' }[l]; texte = t(g.astuce); }
      else { const g = aide.AIDE.find((x) => x.id === p.id); titre = t(g.titre); texte = titre + (l === 'fr' ? ' : ' : ': ') + t(g.intro); }
      titre = coupe(titre.replace(/\s+/g, ' ').trim(), 120); texte = coupe(texte.replace(/\s+/g, ' ').trim(), 1200);
      if (INTERDIT.test(titre + ' ' + texte)) return;
      if (titre.length >= 3 && texte.length >= 40) passages.push({ id: p.id, langue: l, titre, texte, url: p.url, audience: p.audience });
    });
  });
  passages.forEach((p) => ids.add(p.id));
  if (manque.length) throw new Error('Traductions manquantes pour naim-kb.json :\n' + [...new Set(manque)].join('\n'));
  const version = JSON.parse(fs.readFileSync(path.join(racine, 'web', 'version.json'), 'utf8')).version;
  return { schema: 1, appli: 'pompa', version, passages };
}
module.exports = { generer, INTERDIT };
if (require.main === module) { const sortie = process.argv[2] || path.join(racine, 'dist', 'naim-kb.json'); fs.mkdirSync(path.dirname(sortie), { recursive: true }); fs.writeFileSync(sortie, JSON.stringify(generer(), null, 1) + '\n'); console.log('naim-kb.json : ' + sortie); }
