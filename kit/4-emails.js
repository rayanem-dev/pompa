// Kit commercial, étape 4 : e-mails vendeur en HTML mis en page, prêts à envoyer (premier contact, version direction, relance) + message court WhatsApp / SMS,
// en français, anglais et arabe. Style : les points importants d'abord, puis la proposition d'essai gratuit.   Usage : node kit/4-emails.js
'use strict';
const fs = require('node:fs'); const path = require('node:path');
const { T, SIGNATURE, URL } = require('./textes');
const wa = 'https://wa.me/213' + SIGNATURE.tel.replace(/^0/, '');
const E = {
  fr: {
    pre1: 'Contrôlez les écarts de caisse, les cuves et les livraisons depuis votre téléphone.', pre2: 'Moins de pertes, plus de visibilité : Pompa pour la direction.', pre3: 'Un essai gratuit, sans engagement : nous préparons votre station en 24 h.',
    h1: 'Savoir où passe chaque litre et chaque dinar', h2: 'Reprenez la main sur les pertes, les écarts et les livraisons', h3: 'Un essai gratuit de Pompa, sans engagement ?',
    i1: 'Je m’appelle Rayane. J’ai conçu Pompa pour les gérants de stations-service qui veulent, chaque jour, comprendre leurs chiffres sans passer des heures sur des cahiers.',
    i2: 'Quand une station tourne avec plusieurs pompistes et plusieurs cuves, les pertes se cachent dans les détails. Pompa les rend visibles dès le jour même, sans équipement à installer.',
    i3: 'Je me permets de revenir vers vous : beaucoup de gérants me disent qu’ils n’ont pas le temps de tester un outil de plus. Pompa se prend en main en une matinée, et l’essai ne coûte rien.',
    pts: 'Ce que Pompa change concrètement', ptsDir: 'Ce que la direction y gagne', ptsRel: 'En bref',
    dir: ['Écart de caisse par pompiste et par poste, calculé automatiquement (index de départ et de fin, espèces, carte, bons).', 'Pertes de carburant repérées : stock théorique de chaque cuve comparé au jaugeage réel, alerte au-delà de la tolérance que vous fixez.', 'Livraisons vérifiées : volume facturé comparé au volume réellement reçu, dettes fournisseurs suivies.', 'Pilotage à distance : le gérant voit l’activité du jour depuis son téléphone, où qu’il soit.', 'Deux hébergements au choix : Google (gratuit) ou PHP/MySQL chez votre hébergeur, vos données restent à vous.'],
    rel: ['Écarts de caisse calculés tout seuls', 'Cuves et livraisons sous contrôle', 'Rapports par pompiste et par carburant'],
    off: 'Notre proposition', offT: 'Un essai gratuit : nous préparons votre station (carburants, cuves, pompes, pistolets, vos pompistes) en 24 h, vous testez pendant 30 jours, sans engagement.', cta: 'Je demande mon essai gratuit', cta2: 'Écrire sur WhatsApp', demo: 'Je peux aussi vous faire une démonstration de 20 minutes, au téléphone ou sur place.',
    ps: 'L’aide est intégrée à l’application (en français, en arabe et en anglais) : vos pompistes n’ont pas besoin de formation longue.', bye: 'Cordialement', ou: 'ou', objets: [T.fr.email.objet1, T.fr.email.objet2, T.fr.email.objet3], sal: 'Bonjour,', dirLabel: 'Direction',
  },
  en: {
    pre1: 'Control cash gaps, tanks and deliveries from your phone.', pre2: 'Fewer losses, more visibility: Pompa for management.', pre3: 'A free trial, no commitment: we set up your station within 24 h.',
    h1: 'Know where every litre and every dinar goes', h2: 'Take back control of losses, gaps and deliveries', h3: 'A free Pompa trial, no commitment?',
    i1: 'My name is Rayane. I built Pompa for service-station managers who want to understand their figures every day without spending hours on notebooks.',
    i2: 'When a station runs with several attendants and several tanks, losses hide in the details. Pompa makes them visible the same day, with no equipment to install.',
    i3: 'I’m following up: many managers tell me they have no time to test one more tool. Pompa takes a morning to learn, and the trial costs nothing.',
    pts: 'What Pompa changes in practice', ptsDir: 'What management gains', ptsRel: 'In short',
    dir: ['Cash gap per attendant and per shift, calculated automatically (start and end index, cash, card, coupons).', 'Fuel losses spotted: each tank’s theoretical stock compared with the real gauging, alert beyond the tolerance you set.', 'Checked deliveries: invoiced volume compared with the volume actually received, supplier debts tracked.', 'Remote control: the manager sees the day’s activity from their phone, wherever they are.', 'Two hosting options: Google (free) or PHP/MySQL on your own hosting, your data stays yours.'],
    rel: ['Cash gaps calculated automatically', 'Tanks and deliveries under control', 'Reports by attendant and by fuel'],
    off: 'Our offer', offT: 'A free trial: we set up your station (fuels, tanks, pumps, nozzles, your attendants) within 24 h, you test for 30 days, no commitment.', cta: 'I want my free trial', cta2: 'Write on WhatsApp', demo: 'I can also give you a 20-minute demonstration, by phone or on site.',
    ps: 'The help is built into the app (in French, Arabic and English): your attendants need no long training.', bye: 'Kind regards', ou: 'or', objets: [T.en.email.objet1, T.en.email.objet2, T.en.email.objet3], sal: 'Hello,', dirLabel: 'Management',
  },
  ar: {
    pre1: 'راقب فوارق الصندوق والخزانات والتوريدات من هاتفك.', pre2: 'خسائر أقل ورؤية أوضح : بومبا للإدارة.', pre3: 'تجربة مجانية دون التزام : نجهّز محطتك في 24 ساعة.',
    h1: 'اعرف أين يذهب كل لتر وكل دينار', h2: 'استعد السيطرة على الخسائر والفوارق والتوريدات', h3: 'تجربة مجانية لبومبا دون التزام ؟',
    i1: 'اسمي رايان. صمّمت بومبا لمسيّري محطات الوقود الذين يريدون أن يفهموا أرقامهم كل يوم دون قضاء ساعات في الدفاتر.',
    i2: 'حين تعمل المحطة بعدة عمال وعدة خزانات، تختبئ الخسائر في التفاصيل. بومبا يُظهرها في اليوم نفسه، دون أي تجهيزات تُركَّب.',
    i3: 'أعود إليكم : كثير من المسيّرين يقولون إنهم لا يملكون الوقت لتجربة أداة أخرى. بومبا يُتقن استعماله في صباح واحد، والتجربة لا تكلّف شيئًا.',
    pts: 'ما الذي يغيّره بومبا عمليًا', ptsDir: 'ما تربحه الإدارة', ptsRel: 'باختصار',
    dir: ['فارق الصندوق لكل عامل ولكل مناوبة، يُحسب تلقائيًا (قراءة البداية والنهاية، نقدًا، بطاقة، قسائم).', 'اكتشاف خسائر الوقود : المخزون النظري لكل خزان مقارنًا بالقياس الفعلي، وتنبيه عند تجاوز الحد الذي تحدده.', 'توريدات موثّقة : مقارنة الحجم المفوتر بالحجم المستلم فعلًا ومتابعة ديون الموردين.', 'تسيير عن بُعد : يرى المسيّر نشاط اليوم من هاتفه أينما كان.', 'استضافتان للاختيار : Google (مجانية) أو PHP/MySQL عند مستضيفك، وبياناتك تبقى ملكًا لك.'],
    rel: ['فوارق الصندوق تُحسب تلقائيًا', 'الخزانات والتوريدات تحت المراقبة', 'تقارير حسب عامل المضخة وحسب الوقود'],
    off: 'عرضنا', offT: 'تجربة مجانية : نجهّز محطتك (الوقود والخزانات والمضخات والمسدسات وعمالك) في 24 ساعة، وتجرّب 30 يومًا دون التزام.', cta: 'أطلب تجربتي المجانية', cta2: 'راسلني على واتساب', demo: 'يمكنني أيضًا تقديم عرض توضيحي مدته 20 دقيقة، هاتفيًا أو في عين المكان.',
    ps: 'المساعدة مدمجة في التطبيق (بالفرنسية والعربية والإنجليزية) : عمالك لا يحتاجون إلى تكوين طويل.', bye: 'مع أطيب التحيات', ou: 'أو', objets: [T.ar.email.objet1, T.ar.email.objet2, T.ar.email.objet3], sal: 'السلام عليكم،', dirLabel: 'الإدارة',
  },
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function page(lang, num) {
  const t = T[lang]; const e = E[lang]; const rtl = t.dir === 'rtl'; const al = rtl ? 'right' : 'left';
  const intro = [e.i1, e.i2, e.i3][num - 1]; const titre = [e.h1, e.h2, e.h3][num - 1]; const pre = [e.pre1, e.pre2, e.pre3][num - 1];
  const liste = num === 2 ? e.dir : num === 3 ? e.rel : t.points.map((p) => p[1] + ' — ' + p[2]); const sousTitre = num === 2 ? e.ptsDir : num === 3 ? e.ptsRel : e.pts;
  const li = liste.map((x) => { const i = x.indexOf(' — '); const gras = num === 1 && i > 0 ? `<b style="color:#1E5AA8">${esc(x.slice(0, i))}</b> — ${esc(x.slice(i + 3))}` : esc(x); return `<tr><td style="padding:6px 0;vertical-align:top;width:26px;color:#F58220;font-size:18px;line-height:22px">✔</td><td style="padding:6px 0;font-size:15px;line-height:22px;color:#13233A;text-align:${al}">${gras}</td></tr>`; }).join('');
  const btn = (href, txt, bg, fg) => `<a href="${href}" style="display:inline-block;background:${bg};color:${fg};text-decoration:none;font-weight:700;font-size:16px;padding:14px 26px;border-radius:12px;margin:4px 6px">${esc(txt)}</a>`;
  return `<!doctype html>
<html lang="${lang}" dir="${t.dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(e.objets[num - 1])}</title></head>
<body style="margin:0;padding:0;background:#F2F6FB">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(pre)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F2F6FB"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;font-family:Arial,'Segoe UI',Tahoma,sans-serif;direction:${t.dir};text-align:${al}">
<tr><td style="background:#1E5AA8;padding:22px 28px"><table role="presentation" width="100%"><tr><td style="font-size:26px;font-weight:800;color:#ffffff;text-align:${al}">⛽ ${esc(t.nom)}</td><td style="font-size:13px;color:#FFD9B0;text-align:${rtl ? 'left' : 'right'}">${esc(t.slogan)}</td></tr></table></td></tr>
<tr><td style="padding:28px 28px 8px"><h1 style="margin:0 0 14px;font-size:24px;line-height:30px;color:#13233A">${esc(titre)}</h1>
<p style="margin:0 0 6px;font-size:15px;line-height:23px;color:#13233A">${esc(e.sal)}</p><p style="margin:0 0 6px;font-size:15px;line-height:23px;color:#13233A">${esc(intro)}</p></td></tr>
<tr><td style="padding:8px 28px 4px"><h2 style="margin:10px 0 6px;font-size:17px;color:#1E5AA8">${esc(sousTitre)}</h2><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${li}</table></td></tr>
<tr><td style="padding:16px 28px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF3E5;border-radius:12px"><tr><td style="padding:18px 20px;text-align:${al}"><div style="font-size:13px;font-weight:700;color:#C25E00;text-transform:uppercase;letter-spacing:.5px">🎁 ${esc(e.off)}</div><p style="margin:6px 0 0;font-size:16px;line-height:24px;color:#13233A;font-weight:600">${esc(e.offT)}</p></td></tr></table></td></tr>
<tr><td align="center" style="padding:14px 20px 6px">${btn(URL, e.cta, '#F58220', '#2A1600')}${btn(wa, e.cta2, '#1E5AA8', '#ffffff')}</td></tr>
<tr><td style="padding:10px 28px 4px"><p style="margin:0 0 8px;font-size:14px;line-height:21px;color:#5F7189">${esc(e.demo)}</p><p style="margin:0;font-size:14px;line-height:21px;color:#5F7189"><b>${esc(T[lang].email.ps)}</b> ${esc(e.ps)}</p></td></tr>
<tr><td style="padding:18px 28px 26px"><p style="margin:0 0 4px;font-size:15px;color:#13233A">${esc(e.bye)},</p><p style="margin:0;font-size:15px;line-height:22px;color:#13233A"><b>${esc(SIGNATURE.nom)}</b> — ${esc(SIGNATURE.court)}<br>☎ <a href="tel:+213${SIGNATURE.tel.replace(/^0/, '')}" style="color:#1E5AA8;text-decoration:none">${SIGNATURE.tel}</a> · ✉ <a href="mailto:${SIGNATURE.email}" style="color:#1E5AA8;text-decoration:none">${SIGNATURE.email}</a></p></td></tr>
<tr><td style="background:#F2F6FB;padding:14px 28px;font-size:12px;color:#5F7189;text-align:center">${esc(t.nom)} · © 2026 JawlaDev</td></tr>
</table></td></tr></table></body></html>
`;
}
const NOMS = ['1-premier-contact', '2-version-direction', '3-relance'];
for (const lang of ['fr', 'en', 'ar']) {
  const dir = path.join(__dirname, 'emails', lang); fs.mkdirSync(dir, { recursive: true });
  NOMS.forEach((n, i) => fs.writeFileSync(path.join(dir, n + '.html'), page(lang, i + 1)));
  fs.writeFileSync(path.join(dir, '4-message-court-whatsapp-sms.txt'), T[lang].email.court + URL + '\n\n' + SIGNATURE.court + ' — ' + SIGNATURE.tel + '\n');
  fs.writeFileSync(path.join(dir, 'objets.txt'), E[lang].objets.map((o, i) => `${NOMS[i]} : ${o}`).join('\n') + '\n');
  console.log('E-mails : kit/emails/' + lang + ' (3 e-mails HTML, message court, objets)');
}
