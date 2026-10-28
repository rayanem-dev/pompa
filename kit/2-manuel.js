// Kit commercial, étape 2 : manuel PDF avec captures, pour chaque profil (pompiste, responsable, gérant, éditeur), en français, anglais et arabe (de droite à gauche).
// Les guides viennent de web/aide.js et leurs traductions de web/i18n.js : l'aide intégrée et le manuel ne peuvent pas diverger.   Usage : node kit/2-manuel.js [fr en ar]
'use strict';
const fs = require('node:fs'); const path = require('node:path'); const vm = require('node:vm');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const { T, SIGNATURE } = require('./textes'); const racine = path.join(__dirname, '..');
const langues = process.argv.slice(2).length ? process.argv.slice(2) : ['fr', 'en', 'ar'];
const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(racine, 'web', 'i18n.js'), 'utf8'), ctx); const I18N = ctx.window.I18N;
const aide = vm.runInNewContext(fs.readFileSync(path.join(racine, 'web', 'aide.js'), 'utf8') + '; ({ AIDE, FAQ })', { ROUTES: {}, normalise: (s) => s, role: () => '' });
const CAPTURE = { 'poste-ouvrir': 'm2-ouvrir-poste', 'stock-vendre': 'm4-vente-comptoir', 'poste-cloturer': 'm5-cloturer-poste', 'postes-liste': '03-postes', cuves: '05-cuves', 'livraison-nouvelle': '08-livraison-nouvelle', stock: '09-stock', rapports: '10-rapports', 'accueil-modele': '14-assistant-demarrage', equipe: '12-equipe', reglages: '11-reglages' };
const version = JSON.parse(fs.readFileSync(path.join(racine, 'web', 'version.json'), 'utf8')).version;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const img = (lang, nom) => { const f = path.join(__dirname, 'captures', lang, nom + '.png'); return fs.existsSync(f) ? 'data:image/png;base64,' + fs.readFileSync(f).toString('base64') : ''; };
const logo = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(racine, 'web', 'logo.svg')).toString('base64');

function html(lang) {
  const t = T[lang]; const tr = (x) => (I18N[lang] && I18N[lang][x]) || x; let n = 0;
  const guide = (g) => { n += 1; const c = CAPTURE[g.img]; const src = c ? img(lang, c) : ''; const mobile = c && c.startsWith('m');
    return `<section class="g"><h3><span>${n}</span> ${esc(tr(g.titre))}</h3><p>${esc(tr(g.intro))}</p><ol>${g.etapes.map((e) => `<li>${esc(tr(e))}</li>`).join('')}</ol>${g.astuce ? `<p class="astuce">💡 ${esc(tr(g.astuce))}</p>` : ''}${src ? `<figure class="${mobile ? 'mob' : ''}"><img src="${src}"><figcaption>${esc(t.capLegende)} — ${esc(tr(g.titre))}</figcaption></figure>` : ''}</section>`; };
  const part = (titre, profil) => `<h2>${esc(titre)}</h2>${aide.AIDE.filter((g) => g.profil === profil).map(guide).join('')}`;
  const editeur = `<h2>${esc(t.pourEditeur)}</h2>` + t.editeur.map((e, i) => `<section class="g"><h3><span>${i + 1}</span> ${esc(e[0])}</h3><p>${esc(e[1])}</p></section>`).join('') + `<figure><img src="${img(lang, '15-console-editeur')}"><figcaption>${esc(t.capLegende)} — ${esc(t.pourEditeur)}</figcaption></figure>`;
  const faq = `<h2>${esc(t.faq)}</h2>` + aide.FAQ.map((x) => `<section class="g"><h3>${esc(tr(x[0]))}</h3><p>${esc(tr(x[1]))}</p></section>`).join('');
  const sommaire = [t.intro, t.pourPompiste, t.pourStaff, t.pourGerant, t.pourEditeur, t.faq];
  return `<!doctype html><html lang="${lang}" dir="${t.dir}"><head><meta charset="utf-8"><title>${esc(t.nom)} — ${esc(t.manuel)}</title><style>
@page{size:A4;margin:16mm 14mm 18mm}*{box-sizing:border-box}body{font:11pt/1.55 "Inter","DejaVu Sans",system-ui,sans-serif;color:#13233A;margin:0}
.cover{height:262mm;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;page-break-after:always;background:linear-gradient(160deg,#E3EDFA,#fff 60%)}.cover img.logo{width:42mm;border-radius:9mm}.cover h1{font-size:44pt;margin:8mm 0 2mm;color:#1E5AA8}.cover .sl{font-size:16pt;color:#F58220;font-weight:700;margin:0 0 6mm}.cover .m{font-size:20pt;margin:10mm 0 2mm}.cover small{color:#5F7189;font-size:11pt}
h2{font-size:20pt;color:#1E5AA8;border-bottom:3px solid #F58220;padding-bottom:2mm;margin:0 0 6mm;page-break-before:always}h2.first{page-break-before:avoid}
.g{break-inside:avoid;margin:0 0 7mm}.g h3{font-size:14pt;margin:0 0 2mm;display:flex;gap:3mm;align-items:center}.g h3 span{background:#1E5AA8;color:#fff;border-radius:50%;width:8mm;height:8mm;display:inline-flex;align-items:center;justify-content:center;font-size:11pt;flex:0 0 8mm}
ol{padding-inline-start:7mm;margin:2mm 0}li{margin:1mm 0}.astuce{background:#FFF3D6;color:#7A4E00;padding:3mm 4mm;border-radius:3mm}
figure{margin:3mm 0 0;text-align:center}figure img{max-width:100%;max-height:120mm;border:1px solid #DCE5F1;border-radius:3mm}figure.mob img{max-height:125mm;max-width:62mm}figcaption{font-size:9pt;color:#5F7189;margin-top:1mm}
.toc li{font-size:13pt;margin:3mm 0}.contact{margin-top:10mm;padding:5mm;border:1px solid #DCE5F1;border-radius:3mm}
</style></head><body>
<section class="cover"><img class="logo" src="${logo}"><h1>${esc(t.nom)}</h1><p class="sl">${esc(t.slogan)}</p><p class="m">${esc(t.manuel)}</p><small>${esc(t.version)} ${version} — © 2026 JawlaDev</small></section>
<h2 class="first" style="page-break-before:avoid">${esc(t.sommaire)}</h2><ol class="toc">${sommaire.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
<h2 style="page-break-before:avoid;margin-top:10mm">${esc(t.intro)}</h2><p>${esc(t.introTexte)}</p>
<ul>${t.roles.map((r) => `<li><b>${esc(r[0])}</b> — ${esc(r[1])}</li>`).join('')}</ul>
${part(t.pourPompiste, 'agent')}${part(t.pourStaff, 'staff')}${part(t.pourGerant, 'admin')}${editeur}${faq}
<div class="contact"><b>${esc(t.contact)}</b><br>${esc(SIGNATURE.nom)} — ${esc(SIGNATURE.court)}<br>☎ <span dir="ltr">${SIGNATURE.tel}</span> · ✉ <span dir="ltr">${SIGNATURE.email}</span></div></body></html>`;
}
(async () => {
  const b = await chromium.launch(); fs.mkdirSync(path.join(__dirname, 'manuel'), { recursive: true });
  for (const l of langues) {
    const p = await b.newPage(); await p.setContent(html(l), { waitUntil: 'load' });
    const f = path.join(__dirname, 'manuel', `Pompa-manuel-${l}.pdf`);
    await p.pdf({ path: f, format: 'A4', printBackground: true, displayHeaderFooter: true, margin: { top: '16mm', bottom: '18mm', left: '14mm', right: '14mm' },
      headerTemplate: '<span></span>', footerTemplate: `<div style="width:100%;font-size:8px;color:#5F7189;text-align:center">${T[l].nom} — ${T[l].manuel} — <span class="pageNumber"></span>/<span class="totalPages"></span></div>` });
    console.log('Manuel : ' + path.relative(racine, f) + ' (' + Math.round(fs.statSync(f).size / 1024) + ' Ko)'); await p.close();
  }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
