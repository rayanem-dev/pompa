// Kit commercial, étape 5 : flyer A5 recto-verso avec QR code et dépliant A4 à deux plis (3 volets, recto-verso), en français, anglais et arabe.   Usage : node kit/5-flyer.js [fr en ar]
'use strict';
const fs = require('node:fs'); const path = require('node:path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const { T, SIGNATURE, URL } = require('./textes'); const racine = path.join(__dirname, '..');
const langues = process.argv.slice(2).length ? process.argv.slice(2) : ['fr', 'en', 'ar'];
const b64 = (f, mime) => `data:${mime};base64,` + fs.readFileSync(f).toString('base64');
const logo = b64(path.join(racine, 'web', 'logo.svg'), 'image/svg+xml'); const qr = b64(path.join(__dirname, 'qr', 'pompa.png'), 'image/png');
const cap = (lang, n) => b64(path.join(__dirname, 'captures', lang, n + '.png'), 'image/png');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const CSS = `*{box-sizing:border-box;margin:0;padding:0}body{font:10pt/1.45 "Inter","DejaVu Sans",Arial,sans-serif;color:#13233A;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.sheet{overflow:hidden;position:relative;page-break-after:always}.sheet:last-child{page-break-after:auto}
.band{background:#1E5AA8;color:#fff}.or{color:#F58220}.bl{color:#1E5AA8}.muted{color:#5F7189}
.brand{display:flex;align-items:center;gap:3mm}.brand img{width:13mm;border-radius:3mm}.brand b{font-size:20pt;letter-spacing:-.5px}
.phone{border:2.2mm solid #13233A;border-radius:7mm;overflow:hidden;background:#fff;box-shadow:0 3mm 6mm rgba(19,35,58,.25)}.phone img{display:block;width:100%}
.pt{display:flex;gap:2.5mm;margin:0 0 3mm}.pt i{font-style:normal;font-size:13pt;flex:0 0 7mm}.pt b{display:block;color:#1E5AA8}.pt span{font-size:8.6pt;color:#13233A}
.cta{background:#F58220;color:#2A1600;border-radius:3mm;padding:3mm 4mm;font-weight:800;text-align:center}.qr{background:#fff;padding:1.5mm;border-radius:2mm;width:27mm;height:27mm}.qr img{width:100%;height:100%}
.contact{font-size:9pt}.contact b{font-size:10.5pt}.card{border:.3mm solid #DCE5F1;border-radius:3mm;padding:3mm;background:#fff}`;

function a5(lang) {
  const t = T[lang]; const rtl = t.dir === 'rtl';
  const recto = `<section class="sheet" style="width:148mm;height:210mm;background:#F2F6FB">
    <div class="band" style="height:34mm;padding:8mm 9mm 0"><div class="brand" ${rtl ? 'style="flex-direction:row-reverse;justify-content:flex-end"' : ''}><img src="${logo}"><b>${esc(t.nom)}</b></div></div>
    <div style="padding:7mm 9mm 0;text-align:center"><div style="font-size:21pt;line-height:1.15;font-weight:800" class="bl">${esc(t.slogan)}</div><p class="muted" style="margin:3mm 0 0;font-size:10.5pt">${esc(t.sous)}</p></div>
    <div style="display:flex;gap:6mm;padding:6mm 9mm 0;align-items:flex-start;${rtl ? 'flex-direction:row-reverse' : ''}">
      <div class="phone" style="flex:0 0 52mm"><img src="${cap(lang, 'm5-cloturer-poste')}"></div>
      <div style="flex:1;padding-top:2mm;text-align:${rtl ? 'right' : 'left'}">${t.points.slice(0, 4).map((p) => `<div class="pt" ${rtl ? 'style="flex-direction:row-reverse"' : ''}><i>${p[0]}</i><div><b>${esc(p[1])}</b><span>${esc(p[2])}</span></div></div>`).join('')}</div></div>
    <div style="position:absolute;left:9mm;right:9mm;bottom:8mm"><div class="cta" style="font-size:12.5pt">🎁 ${esc(t.cta)}</div></div></section>`;
  const verso = `<section class="sheet" style="width:148mm;height:210mm;background:#fff;direction:${t.dir}">
    <div style="padding:9mm 9mm 0"><div style="font-size:16pt;font-weight:800" class="bl">${esc(t.nom)} — ${esc(t.slogan)}</div><div style="height:1.2mm;width:18mm;background:#F58220;margin:2.5mm 0 4mm"></div></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:3mm;padding:0 9mm">${t.points.map((p) => `<div class="card"><div style="font-size:15pt">${p[0]}</div><b class="bl" style="font-size:10pt">${esc(p[1])}</b><div style="font-size:8.2pt;margin-top:1mm">${esc(p[2])}</div></div>`).join('')}</div>
    <div style="padding:4mm 9mm 0;display:grid;grid-template-columns:1fr 1fr;gap:3mm">${t.versions.map((v) => `<div class="card" style="background:#E3EDFA;border:0"><b class="bl" style="font-size:9.5pt">${esc(v[0])}</b><div style="font-size:8pt">${esc(v[1])}</div></div>`).join('')}</div>
    <div style="padding:4mm 9mm 0;font-size:8.6pt">${t.roles.map((r) => `<div style="margin-bottom:1.2mm"><b class="bl">${esc(r[0])}</b> — ${esc(r[1])}</div>`).join('')}</div>
    <div style="position:absolute;left:0;right:0;bottom:0;height:42mm" class="band"><div style="display:flex;align-items:center;gap:7mm;padding:7mm 9mm;${rtl ? 'flex-direction:row-reverse' : ''}"><div class="qr"><img src="${qr}"></div><div class="contact" style="flex:1;text-align:${rtl ? 'right' : 'left'}"><div style="font-size:12.5pt;font-weight:800;color:#FFD9B0">${esc(t.essai)}</div><div style="margin-top:2mm"><b>${esc(SIGNATURE.nom)}</b> — ${esc(SIGNATURE.court)}<br>☎ <span dir="ltr">${SIGNATURE.tel}</span><br>✉ <span dir="ltr">${SIGNATURE.email}</span><br><span dir="ltr" style="font-size:8pt">${URL}</span></div></div></div></div></section>`;
  return `<!doctype html><html lang="${lang}" dir="${t.dir}"><head><meta charset="utf-8"><style>@page{size:148mm 210mm;margin:0}${CSS}</style></head><body>${recto}${verso}</body></html>`;
}

function trifold(lang) {
  const t = T[lang]; const rtl = t.dir === 'rtl'; const W = 99; const al = rtl ? 'right' : 'left';
  const pan = (inner, style) => `<div style="width:${W}mm;height:210mm;padding:11mm 9mm;position:relative;${style || ''};text-align:${al}">${inner}</div>`;
  const pts = (list) => list.map((p) => `<div class="pt" ${rtl ? 'style="flex-direction:row-reverse"' : ''}><i>${p[0]}</i><div><b>${esc(p[1])}</b><span>${esc(p[2])}</span></div></div>`).join('');
  const couverture = pan(`<div class="brand" ${rtl ? 'style="flex-direction:row-reverse;justify-content:flex-end"' : ''}><img src="${logo}" style="background:#fff"><b>${esc(t.nom)}</b></div><div style="margin-top:16mm;font-size:23pt;line-height:1.15;font-weight:800">${esc(t.slogan)}</div><p style="margin-top:5mm;color:#DCE8F8;font-size:11pt">${esc(t.sous)}</p>
      <div class="phone" style="width:50mm;margin:12mm auto 0"><img src="${cap(lang, 'm5-cloturer-poste')}"></div>`, 'background:#1E5AA8;color:#fff');
  const arriere = pan(`<div style="text-align:center"><div class="brand" style="justify-content:center"><img src="${logo}"><b class="bl">${esc(t.nom)}</b></div><div style="margin-top:12mm;font-size:15pt;font-weight:800" class="bl">${esc(t.essai)}</div><div class="cta" style="margin:5mm 0;font-size:11pt">${esc(t.cta)}</div><div class="qr" style="margin:6mm auto;width:44mm;height:44mm;border:.3mm solid #DCE5F1"><img src="${qr}"></div>
      <div dir="ltr" style="font-size:8.5pt" class="muted">${URL}</div><div class="contact" style="margin-top:12mm"><b>${esc(SIGNATURE.nom)}</b><br>${esc(SIGNATURE.court)}<br>☎ <span dir="ltr">${SIGNATURE.tel}</span><br>✉ <span dir="ltr">${SIGNATURE.email}</span></div></div>`, 'background:#F2F6FB');
  const rabat = pan(`<div style="font-size:15pt;font-weight:800" class="bl">${esc(t.intro)}</div><div style="height:1.2mm;width:18mm;background:#F58220;margin:2.5mm 0 4mm"></div><p style="font-size:9pt;margin-bottom:5mm">${esc(t.introTexte)}</p>
      ${t.versions.map((v) => `<div class="card" style="background:#E3EDFA;border:0;margin-bottom:3mm"><b class="bl">${esc(v[0])}</b><div style="font-size:8.5pt">${esc(v[1])}</div></div>`).join('')}<div style="margin-top:6mm">${t.pourquoi.map((p) => `<div style="margin-bottom:2mm;font-size:9.5pt" class="bl"><b>✔ ${esc(p)}</b></div>`).join('')}</div>`, 'background:#fff');
  const probleme = pan(`<div style="font-size:15pt;font-weight:800" class="bl">${{ fr: 'Le quotidien d’une station', en: 'Daily life in a station', ar: 'يوميات المحطة' }[lang]}</div><div style="height:1.2mm;width:18mm;background:#F58220;margin:2.5mm 0 6mm"></div>${t.problemes.map((p) => `<div class="card" style="margin-bottom:3.5mm;font-size:9.5pt">⚠ ${esc(p)}</div>`).join('')}
      <div class="phone" style="width:44mm;margin:6mm auto 0"><img src="${cap(lang, 'm2-ouvrir-poste')}"></div>`, 'background:#fff');
  const solution = pan(`<div style="font-size:15pt;font-weight:800" class="bl">${{ fr: 'Pompa : tout sous contrôle', en: 'Pompa: everything under control', ar: 'بومبا : كل شيء تحت المراقبة' }[lang]}</div><div style="height:1.2mm;width:18mm;background:#F58220;margin:2.5mm 0 6mm"></div>${pts(t.points)}`, 'background:#F2F6FB');
  const roles = pan(`<div style="font-size:15pt;font-weight:800" class="bl">${{ fr: 'Chacun voit ce qui le concerne', en: 'Everyone sees what concerns them', ar: 'كل شخص يرى ما يخصّه' }[lang]}</div><div style="height:1.2mm;width:18mm;background:#F58220;margin:2.5mm 0 5mm"></div>${t.roles.map((r) => `<div class="card" style="margin-bottom:3mm"><b class="bl">${esc(r[0])}</b><div style="font-size:8.8pt">${esc(r[1])}</div></div>`).join('')}
      <div class="phone" style="width:auto;margin:5mm 0 0;border-radius:3mm;border-width:1.2mm"><img src="${cap(lang, '02-tableau-de-bord')}"></div>`, 'background:#fff');
  const rangee = (p) => `<section class="sheet" style="width:297mm;height:210mm;display:flex;${rtl ? 'flex-direction:row-reverse' : ''}">${p.join('')}</section>`;
  // Extérieur : rabat intérieur | dos | couverture ; intérieur : trois volets.
  return `<!doctype html><html lang="${lang}" dir="ltr"><head><meta charset="utf-8"><style>@page{size:297mm 210mm;margin:0}${CSS}</style></head><body>${rangee([rabat, arriere, couverture])}${rangee([probleme, solution, roles])}</body></html>`;
}
(async () => {
  const b = await chromium.launch(); fs.mkdirSync(path.join(__dirname, 'flyer'), { recursive: true });
  for (const l of langues) {
    const p = await b.newPage();
    for (const [nom, html] of [['flyer-A5-recto-verso', a5(l)], ['depliant-A4-2-plis', trifold(l)]]) {
      await p.setContent(html, { waitUntil: 'load' }); const f = path.join(__dirname, 'flyer', `Pompa-${nom}-${l}.pdf`);
      await p.pdf({ path: f, preferCSSPageSize: true, printBackground: true }); console.log('Flyer : ' + path.relative(racine, f) + ' (' + Math.round(fs.statSync(f).size / 1024) + ' Ko)');
    }
    await p.close();
  }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
