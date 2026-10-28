/* Pompa — pages : accueil (gérant et pompiste), postes (ouverture, clôture, détail, correction). */
'use strict';
var kpi = function (cls, l, v, hint) { return h('div', { class: 'card kpi ' + cls }, h('div', { class: 'l' }, tr(l)), h('div', { class: 'v' }, v), hint ? h('small', null, hint) : null); };
function ecartBadge(e) { var tol = Number((S.me.params || {}).tolerance_caisse) || 0; if (Math.abs(e) < 0.5) return h('span', { class: 'badge' }, tr('Caisse juste')); return h('span', { class: 'badge ' + (e < 0 ? (Math.abs(e) > tol ? 'danger' : 'warn') : 'info') }, (e > 0 ? '+' : '') + money(e)); }
function nonConfig() { var c = S.me.config || {}; return !(c.pistolets && c.pistolets.length); }
function fuelDot(c) { return h('i', { class: 'dot-c', style: 'background:' + (c || '#888') }); }

/* ---------- Accueil ---------- */
function AccueilPage() { return isStaff() ? GerantAccueil() : PompisteAccueil(); }

function SetupCard() {
  if (!nonConfig() || role() !== 'admin') return nonConfig() ? h('div', { class: 'card compact' }, h('p', { class: 'msg warn' }, tr('La station n’est pas encore configurée : demandez au gérant de créer les pompes et les pistolets.'))) : null;
  return h('section', { class: 'card stack' }, h('h2', null, '🚀 ' + tr('Configurez votre station')), h('p', { class: 'muted' }, tr('Choisissez un modèle : il crée les carburants, les cuves, les pompes et les pistolets. Vous pourrez tout modifier dans Réglages.')), ModeleChoix());
}
function ModeleChoix() {
  var wrap = h('div', { class: 'stack' }); var ex = h('input', { type: 'checkbox', checked: true }); var box = msgBox();
  var types = h('div', { class: 'types' });
  call('modeles').then(function (ms) {
    ms.forEach(function (m) {
      var detail = trf('{p} pompe(s) · {n} pistolets · {c} cuves', { p: m.pompes, n: m.pistolets, c: m.cuves });
      types.append(h('button', { class: 'card type', type: 'button', onclick: function () {
        confirmBox(trf('Appliquer le modèle « {n} » ? {d}.', { n: tr(m.nom), d: detail }), 'Appliquer').then(function (y) { if (!y) return;
          call('modeleAppliquer', m.code, ex.checked).then(function () { return call('me').then(setMe); }).then(function () { toast('Station configurée'); render(); }).catch(function (e) { box.show(tr(e.message), false); }); }); } },
        h('div', { class: 'e' }, m.emoji), h('h3', null, tr(m.nom)), h('p', { class: 'muted' }, detail), h('small', null, m.carburants.map(tr).join(' · '))));
    });
  });
  wrap.append(types, h('label', { class: 'inline' }, ex, tr('Ajouter des produits d’exemple (huiles, filtres, consommables)')), box);
  return wrap;
}

function GerantAccueil() {
  return asyncBlock(function () { return call('dashboard').then(function (d) {
    var A = d.alertes; var alertes = [];
    if (A.cuves_bas) alertes.push(['🛢️', trf('{n} cuve(s) à un niveau bas : pensez à commander.', { n: A.cuves_bas }), '/cuves']);
    if (A.ecarts_cuve) alertes.push(['⚠️', trf('{n} cuve(s) avec un écart de jaugeage anormal.', { n: A.ecarts_cuve }), '/cuves']);
    if (A.ecarts_caisse) alertes.push(['💰', trf('{n} poste(s) avec un écart de caisse au-delà de la tolérance.', { n: A.ecarts_caisse }), '/postes']);
    if (A.stock_rupture + A.stock_bas) alertes.push(['📦', trf('{n} produit(s) à réapprovisionner.', { n: A.stock_rupture + A.stock_bas }), '/stock']);
    var max = Math.max.apply(null, d.serie.map(function (x) { return x.litres; }).concat([1])); var tot = d.par_carburant.reduce(function (s, c) { return s + c.litres; }, 0) || 1;
    var ouverts = asyncBlock(function () { return call('postes', { statut: 'ouvert' }).then(function (l) { return l.length ? h('div', { class: 'list' }, l.map(function (p) { return h('div', { class: 'item click', onclick: function () { posteBox(p.id, function () { render(); }); } }, h('span', { class: 'ico' }, '⏱️'), h('div', { class: 'main' }, h('b', null, p.agent_nom), h('small', null, p.num + ' · ' + trf('depuis {h}', { h: hhmm(p.ouvert_le) }))), h('span', { class: 'badge warn' }, tr('En cours'))); })) : h('p', { class: 'muted' }, tr('Aucun poste ouvert en ce moment.')); }); });
    return h('div', { class: 'stack' }, SetupCard(),
      alertes.length ? h('div', { class: 'stack', style: 'gap:8px' }, alertes.map(function (a) { return h('button', { class: 'item click alerte', type: 'button', onclick: function () { go(a[2]); } }, h('span', { class: 'ico' }, a[0]), h('div', { class: 'main' }, a[1])); })) : null,
      h('div', { class: 'grid' }, kpi('accent', 'Litres vendus aujourd’hui', lit(d.jour.litres), trf('{n} poste(s) clos', { n: d.jour.postes })), kpi('', 'Recettes remises aujourd’hui', money(d.jour.recu)), kpi('', 'Écart de caisse (jour)', money(d.jour.ecart)), kpi('', 'Postes ouverts', nf(d.ouverts, 0))),
      h('div', { class: 'grid2' },
        h('section', { class: 'card' }, h('h2', null, tr('Litres vendus — 14 derniers jours')), h('div', { class: 'chart' }, d.serie.map(function (x, i) { return h('div', { class: 'b' + (i === d.serie.length - 1 ? ' today' : ''), style: 'height:' + Math.max(3, Math.round(x.litres / max * 100)) + '%', title: frDate(x.jour) + ' : ' + lit(x.litres) }); }))),
        h('section', { class: 'card stack' }, h('h2', null, tr('Niveau des cuves')), d.cuves.length ? d.cuves.map(CuveLine) : empty('🛢️', 'Aucune cuve'))),
      h('div', { class: 'grid2' },
        h('section', { class: 'card stack' }, h('h2', null, tr('Ce mois-ci, par carburant')), d.par_carburant.length ? d.par_carburant.map(function (c) { return h('div', null, h('div', { class: 'bar' }, fuelDot(c.couleur), h('span', { class: 'grow' }, tr(c.nom)), h('b', null, lit(c.litres))), h('div', { class: 'bar-h' }, h('i', { style: 'width:' + Math.round(c.litres / tot * 100) + '%;background:' + c.couleur }))); }) : empty('⛽', 'Aucune vente ce mois-ci'),
          h('div', { class: 'row' }, kpi('', 'Recette du mois', money(d.mois.recu)), kpi('', 'Ventes comptoir (mois)', money(d.comptoir_mois)))),
        h('section', { class: 'card stack' }, h('h2', null, tr('Pompistes en service')), ouverts, d.ecarts.length ? h('div', null, h('h3', null, tr('Derniers écarts de caisse')), h('div', { class: 'list' }, d.ecarts.map(function (p) { return h('div', { class: 'item click', onclick: function () { posteBox(p.id, function () { render(); }); } }, h('div', { class: 'main' }, h('b', null, p.agent_nom), h('small', null, frDate(p.jour) + ' · ' + p.num)), ecartBadge(p.ecart)); }))) : null)));
  }); });
}
function CuveLine(c) {
  var warn = c.bas || (c.dernier && c.dernier.alerte);
  return h('div', null, h('div', { class: 'bar' }, fuelDot(c.couleur), h('span', { class: 'grow' }, c.nom + ' · ' + tr(c.carburant || '')), h('b', null, lit(c.theorique))), h('div', { class: 'bar-h tank' + (c.bas ? ' low' : '') }, h('i', { style: 'width:' + c.niveau + '%;background:' + (c.bas ? 'var(--danger)' : c.couleur) })),
    h('small', null, nf(c.niveau, 0) + ' % / ' + lit(c.capacite) + (warn ? ' · ' + (c.bas ? tr('Niveau bas') : tr('Écart de jaugeage')) : '')));
}

function PompisteAccueil() {
  return asyncBlock(function () { return Promise.all([call('posteCourant'), call('dashboard'), call('postes', { du: addDays(today(), -6) })]).then(function (r) {
    var cur = r[0]; var d = r[1]; var recents = r[2].filter(function (p) { return p.statut === 'clos'; }).slice(0, 5);
    var carte = cur.poste ? h('section', { class: 'card stack poste-on' }, h('div', { class: 'bar' }, h('h2', { class: 'grow' }, '⏱️ ' + tr('Mon poste est ouvert')), h('span', { class: 'badge warn' }, tr('En cours'))),
        h('p', { class: 'muted' }, cur.poste.num + ' · ' + trf('depuis {h}', { h: hhmm(cur.poste.ouvert_le) })),
        h('div', { class: 'list' }, cur.releves.map(function (x) { return h('div', { class: 'item' }, h('div', { class: 'main' }, h('b', null, x.nom), h('small', null, tr('Départ') + ' : ' + nf(x.debut))), h('span', { class: 'badge' }, money(x.prix) + ' / L')); })),
        h('div', { class: 'bar' }, h('button', { class: 'primary big', type: 'button', onclick: function () { clotureBox(cur, function () { render(); }); } }, '🏁 ' + tr('Clôturer mon poste')), h('button', { type: 'button', onclick: function () { go('/stock'); } }, '🛒 ' + tr('Vente au comptoir'))))
      : h('section', { class: 'card stack' }, SetupCard() || h('div', { class: 'stack' }, h('h2', null, '👋 ' + trf('Bonjour {n}', { n: S.user.nom.split(' ')[0] })), h('p', { class: 'muted' }, tr('Ouvrez votre poste avant de servir : vous relevez les index de départ des pistolets.')), h('button', { class: 'primary big', type: 'button', disabled: nonConfig(), onclick: function () { ouvrirBox(function () { render(); }); } }, '▶️ ' + tr('Ouvrir mon poste'))));
    return h('div', { class: 'stack' }, carte, h('div', { class: 'grid' }, kpi('', 'Mes litres (7 jours)', lit(d.mois.litres)), kpi('', 'Mes postes (mois)', nf(d.mois.postes, 0))),
      h('section', { class: 'card stack' }, h('h2', null, tr('Mes derniers postes')), recents.length ? h('div', { class: 'list' }, recents.map(function (p) { return h('div', { class: 'item click', onclick: function () { posteBox(p.id, function () { render(); }); } }, h('div', { class: 'main' }, h('b', null, frDate(p.jour) + ' · ' + p.num), h('small', null, lit(p.litres) + ' · ' + money(p.remis))), ecartBadge(p.ecart)); })) : h('p', { class: 'muted' }, tr('Aucun poste récent.'))));
  }); });
}

/* ---------- Ouverture d'un poste ---------- */
function ouvrirBox(done) {
  var m; var box = msgBox(); var btn = h('button', { class: 'primary', type: 'submit' }, tr('Ouvrir le poste')); var body = h('div', null, loading());
  m = modal('Ouvrir un poste', body);
  Promise.all([call('pistoletsLibres'), isStaff() ? call('agentsManage') : Promise.resolve([])]).then(function (r) {
    var libres = r[0]; var agents = r[1].filter(function (a) { return a.actif; }); var who = h('select', null, agents.map(function (a) { return h('option', { value: a.id }, a.nom); })); who.value = S.user.id;
    var rows = libres.map(function (n) {
      var cb = h('input', { type: 'checkbox', checked: !n.pris_par, disabled: !!n.pris_par }); var ix = h('input', { type: 'number', step: 'any', min: '0', inputmode: 'decimal', value: n.indexe, disabled: !!n.pris_par }); var warn = h('small', { class: 'msg warn' });
      ix.oninput = function () { warn.textContent = Number(ix.value) !== n.indexe ? trf('Différent de l’index enregistré ({v})', { v: nf(n.indexe) }) : ''; };
      return { n: n, cb: cb, ix: ix, el: h('div', { class: 'item nozzle' + (n.pris_par ? ' off' : '') }, cb, h('div', { class: 'main' }, h('b', null, fuelDot(n.couleur), ' ' + n.nom), h('small', null, n.pris_par ? trf('Pris par {n}', { n: n.pris_par }) : tr(n.carburant) + ' · ' + money(n.prix) + ' / L'), warn), ix) };
    });
    var form = h('form', { class: 'stack', onsubmit: function (e) {
      e.preventDefault(); var sel = rows.filter(function (x) { return x.cb.checked && !x.n.pris_par; }); var debuts = {}; sel.forEach(function (x) { debuts[x.n.id] = x.ix.value; });
      act(btn, box, function () { return call('posteOuvrir', { agent_id: isStaff() ? who.value : undefined, pistolets: sel.map(function (x) { return x.n.id; }), debuts: debuts }); }).then(function (res) { if (res) { m.close(); toast('Poste ouvert'); done(); } });
    } }, isStaff() ? field('Pompiste', who) : null, h('p', { class: 'muted' }, tr('Relevez l’index affiché sur chaque pistolet que vous allez utiliser.')), h('div', { class: 'list' }, rows.map(function (x) { return x.el; })), box, h('div', { class: 'foot' }, btn));
    body.replaceChildren(form);
  }).catch(function (e) { body.replaceChildren(h('p', { class: 'msg err' }, tr(e.message))); });
}

/* ---------- Clôture d'un poste ---------- */
function clotureBox(cur, done) {
  var m; var box = msgBox(); var btn = h('button', { class: 'primary', type: 'submit' }, tr('Clôturer le poste')); var p = cur.poste; var comptoir = 0;
  var ins = cur.releves.map(function (x) { return h('input', { type: 'number', step: 'any', min: x.debut, inputmode: 'decimal', required: true, placeholder: tr('Index de fin') }); });
  var esp = h('input', { type: 'number', step: 'any', min: '0', inputmode: 'decimal', value: '' }); var car = h('input', { type: 'number', step: 'any', min: '0', inputmode: 'decimal', value: '' }); var bon = h('input', { type: 'number', step: 'any', min: '0', inputmode: 'decimal', value: '' }); var note = h('input', { placeholder: tr('Note (facultatif)') });
  var lines = cur.releves.map(function () { return h('small', null, ''); }); var sum = h('div', { class: 'card compact stack', style: 'gap:4px' });
  function calc() {
    var litres = 0; var mont = 0; cur.releves.forEach(function (x, i) { var f = ins[i].value === '' ? null : Number(ins[i].value); var l = f === null ? 0 : Math.max(0, f - x.debut); litres += l; mont += l * x.prix; lines[i].textContent = f === null ? '' : (f < x.debut ? '⚠ ' + tr('Index de fin inférieur à l’index de départ') : lit(l) + ' · ' + money(l * x.prix)); lines[i].className = f !== null && f < x.debut ? 'msg err' : ''; });
    var attendu = mont + comptoir; var recu = (Number(esp.value) || 0) + (Number(car.value) || 0) + (Number(bon.value) || 0); var ec = recu - attendu;
    var row = function (l, v, cls) { return h('div', { class: 'bar between ' + (cls || '') }, h('span', null, tr(l)), h('b', null, v)); };
    sum.replaceChildren(row('Litres vendus', lit(litres)), row('Carburant', money(mont)), comptoir ? row('Ventes au comptoir', money(comptoir)) : null, row('Recette attendue', money(attendu)), row('Argent remis', money(recu)), row('Écart', (ec > 0 ? '+' : '') + money(ec), Math.abs(ec) < 0.5 ? 'okc' : ec < 0 ? 'badc' : 'warnc'));
  }
  call('mouvements', { du: p.jour }).then(function (l) { comptoir = l.filter(function (x) { return x.type === 'vente' && x.ref === p.num; }).reduce(function (s, x) { return s - x.qte * x.pu; }, 0); calc(); }).catch(function () { calc(); });
  [esp, car, bon].concat(ins).forEach(function (i) { i.oninput = calc; }); calc();
  var form = h('form', { class: 'stack', onsubmit: function (e) {
    e.preventDefault();
    act(btn, box, function () { return call('posteCloturer', { poste_id: p.id, releves: cur.releves.map(function (x, i) { return { id: x.id, fin: ins[i].value }; }), especes: esp.value || 0, carte: car.value || 0, bons: bon.value || 0, note: note.value }); }).then(function (r) {
      if (!r) return; m.close(); toast('Poste clôturé'); done(); posteBox(p.id, function () { render(); });
    });
  } }, h('p', { class: 'muted' }, trf('Poste {n} · ouvert à {h}', { n: p.num, h: hhmm(p.ouvert_le) })),
    cur.releves.map(function (x, i) { return h('div', { class: 'item nozzle' }, h('div', { class: 'main' }, h('b', null, x.nom), h('small', null, tr('Départ') + ' : ' + nf(x.debut) + ' · ' + money(x.prix) + ' / L'), lines[i]), ins[i]); }),
    h('div', { class: 'row tri' }, field('Espèces', esp), field('Carte', car), field('Bons', bon)), sum, field('Note', note), box, h('div', { class: 'foot' }, btn));
  m = modal('Clôturer mon poste', form, { wide: true });
}

/* ---------- Détail d'un poste ---------- */
function posteBox(id, done) {
  var m; var body = h('div', null, loading()); m = modal('Poste', body, { wide: true });
  call('poste', id).then(function (d) {
    var x = d.poste; var staff = isStaff();
    var row = function (l, v, cls) { return h('div', { class: 'bar between ' + (cls || '') }, h('span', null, tr(l)), h('b', null, v)); };
    var acts = h('div', { class: 'foot' });
    if (x.statut === 'clos') { acts.append(h('button', { type: 'button', onclick: function () { printPoste(d); } }, '🖨 ' + tr('Imprimer'))); if (staff) acts.append(h('button', { type: 'button', onclick: function () { m.close(); corrigerBox(d, done); } }, '✏️ ' + tr('Corriger'))); }
    if (x.statut === 'ouvert') { if (x.agent_id === S.user.id) acts.append(h('button', { class: 'primary', type: 'button', onclick: function () { m.close(); clotureBox({ poste: x, releves: d.releves }, done); } }, '🏁 ' + tr('Clôturer'))); else if (staff) acts.append(h('button', { class: 'primary', type: 'button', onclick: function () { m.close(); clotureBox({ poste: x, releves: d.releves }, done); } }, '🏁 ' + tr('Clôturer à sa place')));
      if (staff) acts.append(h('button', { class: 'danger', type: 'button', onclick: function () { askBox('Annuler ce poste', 'Motif de l’annulation', '').then(function (mo) { if (mo === null) return; call('posteAnnuler', x.id, mo).then(function () { m.close(); toast('Poste annulé'); done(); }).catch(function (e) { toast(e.message); }); }); } }, tr('Annuler le poste'))); }
    body.replaceChildren(h('div', { class: 'stack' },
      h('div', { class: 'bar' }, h('div', { class: 'grow' }, h('b', null, x.agent_nom), h('small', null, x.num + ' · ' + frDateTime(x.ouvert_le) + (x.ferme_le ? ' → ' + hhmm(x.ferme_le) : ''))), x.statut === 'clos' ? ecartBadge(x.ecart) : h('span', { class: 'badge ' + (x.statut === 'ouvert' ? 'warn' : 'gray') }, tr(x.statut === 'ouvert' ? 'En cours' : 'Annulé'))),
      h('div', { class: 'gridwrap' }, h('table', { class: 'table' }, h('thead', null, h('tr', null, [['Pistolet', 0], ['Départ', 1], ['Fin', 1], ['Litres', 1], ['Montant', 1]].map(function (c) { return h('th', { class: c[1] ? 'num' : '' }, tr(c[0])); }))),
        h('tbody', null, d.releves.map(function (r) { return h('tr', null, h('td', null, r.nom), h('td', { class: 'num' }, nf(r.debut)), h('td', { class: 'num' }, r.fin === null ? '…' : nf(r.fin)), h('td', { class: 'num' }, nf(r.litres)), h('td', { class: 'num' }, nf(r.montant))); })))),
      x.statut === 'clos' ? h('div', { class: 'card compact stack', style: 'gap:4px' }, row('Litres vendus', lit(x.litres)), x.comptoir ? row('Ventes au comptoir', money(x.comptoir)) : null, row('Recette attendue', money(x.attendu)), row('Espèces', money(x.especes)), row('Carte', money(x.carte)), row('Bons', money(x.bons)), row('Écart', (x.ecart > 0 ? '+' : '') + money(x.ecart), Math.abs(x.ecart) < 0.5 ? 'okc' : x.ecart < 0 ? 'badc' : 'warnc')) : null,
      staff && x.trou ? h('p', { class: 'msg warn' }, '⚠ ' + trf('Les index de départ diffèrent de {v} L des derniers index enregistrés (litres non rattachés à un poste).', { v: nf(x.trou) })) : null,
      x.note ? h('p', { class: 'muted' }, '“' + x.note + '”') : null, acts));
  }).catch(function (e) { body.replaceChildren(h('p', { class: 'msg err' }, tr(e.message))); });
}
function corrigerBox(d, done) {
  var m; var x = d.poste; var box = msgBox(); var btn = h('button', { class: 'primary', type: 'submit' }, tr('Enregistrer la correction'));
  var ins = d.releves.map(function (r) { return h('input', { type: 'number', step: 'any', value: r.fin, min: r.debut }); }); var esp = h('input', { type: 'number', step: 'any', min: '0', value: x.especes }); var car = h('input', { type: 'number', step: 'any', min: '0', value: x.carte }); var bon = h('input', { type: 'number', step: 'any', min: '0', value: x.bons }); var motif = h('input', { placeholder: tr('Motif de la correction') });
  var form = h('form', { class: 'stack', onsubmit: function (e) { e.preventDefault();
    act(btn, box, function () { return call('posteCorriger', x.id, { releves: d.releves.map(function (r, i) { return { id: r.id, fin: ins[i].value }; }), especes: esp.value, carte: car.value, bons: bon.value, note: motif.value }); }).then(function (r) { if (r) { m.close(); toast('Poste corrigé'); done(); } }); } },
    h('p', { class: 'msg warn' }, tr('La correction est tracée dans la note du poste.')), d.releves.map(function (r, i) { return field(r.nom + ' — ' + tr('Fin') + ' (' + tr('Départ') + ' ' + nf(r.debut) + ')', ins[i]); }),
    h('div', { class: 'row tri' }, field('Espèces', esp), field('Carte', car), field('Bons', bon)), field('Motif', motif), box, h('div', { class: 'foot' }, btn));
  m = modal('Corriger le poste', form);
}

/* ---------- Page « Postes » ---------- */
function PostesPage() {
  var f = S.fp = S.fp || { jours: 7, agent: '', statut: '' }; var out = h('div', { class: 'stack' });
  function load() {
    out.replaceChildren(loading());
    var q = { du: addDays(today(), -(f.jours - 1)), au: today(), statut: f.statut || undefined, agent_id: f.agent || undefined };
    Promise.all([call('postes', q), isStaff() ? call('agentsManage') : Promise.resolve([])]).then(function (r) {
      var l = r[0]; var ag = r[1]; var sel = isStaff() ? h('select', { onchange: function () { f.agent = this.value; load(); } }, h('option', { value: '' }, tr('Tous les pompistes')), ag.filter(function (a) { return a.role !== 'admin' || true; }).map(function (a) { return h('option', { value: a.id }, a.nom); })) : null; if (sel) sel.value = f.agent;
      var tot = l.filter(function (p) { return p.statut === 'clos'; }); var litres = tot.reduce(function (s, p) { return s + p.litres; }, 0); var ecart = tot.reduce(function (s, p) { return s + p.ecart; }, 0);
      out.replaceChildren(h('div', { class: 'bar' }, h('div', { class: 'pill-row grow' }, [[1, 'Aujourd’hui'], [7, '7 jours'], [30, '30 jours']].map(function (p) { return h('button', { class: 'pill' + (f.jours === p[0] ? ' on' : ''), type: 'button', onclick: function () { f.jours = p[0]; load(); } }, tr(p[1])); })), sel, h('button', { class: 'primary', type: 'button', onclick: function () { ouvrirBox(load); }, disabled: nonConfig() }, '▶️ ' + tr('Ouvrir un poste'))),
        h('div', { class: 'grid' }, kpi('', 'Postes', nf(l.length, 0)), kpi('', 'Litres vendus', lit(litres)), isStaff() ? kpi('', 'Écart de caisse', money(ecart)) : null),
        l.length ? h('div', { class: 'list' }, l.map(function (p) { return h('div', { class: 'item click', onclick: function () { posteBox(p.id, load); } }, h('span', { class: 'ico' }, p.statut === 'ouvert' ? '⏱️' : p.statut === 'annule' ? '🚫' : '✅'), h('div', { class: 'main' }, h('b', null, p.agent_nom), h('small', null, frDate(p.jour) + ' · ' + hhmm(p.ouvert_le) + (p.ferme_le ? '–' + hhmm(p.ferme_le) : '') + ' · ' + p.num)), h('div', { class: 'end' }, p.statut === 'clos' ? [h('div', null, lit(p.litres)), ecartBadge(p.ecart)] : h('span', { class: 'badge ' + (p.statut === 'ouvert' ? 'warn' : 'gray') }, tr(p.statut === 'ouvert' ? 'En cours' : 'Annulé')))); })) : empty('⏱️', 'Aucun poste sur cette période'));
    }).catch(function (e) { out.replaceChildren(h('p', { class: 'msg err' }, tr(e.message))); });
  }
  load(); return out;
}
Object.assign(ROUTES, { '/': AccueilPage, '/postes': PostesPage });
