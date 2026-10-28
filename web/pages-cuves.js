/* Pompa — pages : cuves (stock théorique, jaugeage) et livraisons de carburant (fournisseurs). */
'use strict';

/* ---------- Cuves ---------- */
function CuvesPage() {
  var out = h('div', { class: 'stack' });
  function load() {
    out.replaceChildren(loading());
    Promise.all([call('cuves'), call('jaugeages', { du: addDays(today(), -60) }), call('configuration')]).then(function (r) {
      var cuves = r[0]; var jaug = r[1]; var carbs = {}; r[2].carburants.forEach(function (c) { carbs[c.id] = c; });
      out.replaceChildren(
        cuves.length ? h('div', { class: 'grid2' }, cuves.map(function (c) {
          var f = carbs[c.carburant_id] || {}; var d = c.dernier;
          return h('section', { class: 'card stack' }, h('div', { class: 'bar' }, fuelDot(f.couleur), h('h2', { class: 'grow' }, c.nom), c.bas ? h('span', { class: 'badge danger' }, tr('Niveau bas')) : null),
            h('div', null, h('div', { class: 'bar between' }, h('span', { class: 'muted' }, tr(f.nom || '')), h('b', { class: 'grosv' }, lit(c.theorique))), h('div', { class: 'bar-h tank' + (c.bas ? ' low' : '') }, h('i', { style: 'width:' + c.niveau + '%;background:' + (c.bas ? 'var(--danger)' : f.couleur) })),
              h('small', null, nf(c.niveau, 0) + ' % · ' + trf('Place disponible : {v}', { v: lit(c.place) }) + ' · ' + trf('Seuil : {v}', { v: lit(c.seuil) }))),
            d ? h('div', { class: 'bar between' }, h('span', { class: 'muted' }, tr('Dernier jaugeage') + ' · ' + frDate(d.date)), h('span', null, lit(d.mesure) + ' ', h('span', { class: 'badge ' + (d.alerte ? 'danger' : Math.abs(d.ecart) < 0.5 ? '' : 'warn') }, (d.ecart > 0 ? '+' : '') + lit(d.ecart)))) : h('p', { class: 'muted' }, tr('Aucun jaugeage : mesurez la cuve à la jauge pour fixer le stock de référence.')),
            h('button', { class: 'primary', type: 'button', onclick: function () { jaugeageBox(c, load); } }, '📏 ' + tr('Faire un jaugeage')));
        })) : empty('🛢️', 'Aucune cuve : créez-les dans Réglages.'),
        jaug.length ? h('section', { class: 'card stack' }, h('h2', null, tr('Historique des jaugeages')), h('div', { class: 'gridwrap' }, h('table', { class: 'table' }, h('thead', null, h('tr', null, [['Date', 0], ['Cuve', 0], ['Mesuré', 1], ['Théorique', 1], ['Écart', 1], ['Par', 0]].map(function (c) { return h('th', { class: c[1] ? 'num' : '' }, tr(c[0])); }))),
          h('tbody', null, jaug.map(function (j) { var tol = Number(S.me.params.tolerance_cuve) || 0; return h('tr', null, h('td', null, frDateTime(j.date)), h('td', null, j.cuve_nom), h('td', { class: 'num' }, nf(j.mesure)), h('td', { class: 'num' }, nf(j.theorique)), h('td', { class: 'num' }, h('span', { class: 'badge ' + (Math.abs(j.ecart) > tol ? 'danger' : Math.abs(j.ecart) < 0.5 ? '' : 'warn') }, (j.ecart > 0 ? '+' : '') + nf(j.ecart))), h('td', null, j.agent_nom)); }))))) : null);
    }).catch(function (e) { out.replaceChildren(h('p', { class: 'msg err' }, tr(e.message))); });
  }
  load(); return out;
}
function jaugeageBox(c, done) {
  var m; var box = msgBox(); var btn = h('button', { class: 'primary', type: 'submit' }, tr('Enregistrer')); var mes = h('input', { type: 'number', step: 'any', min: '0', inputmode: 'decimal', required: true }); var note = h('input'); var ec = h('p', { class: 'muted' });
  mes.oninput = function () { if (mes.value === '') { ec.textContent = ''; return; } var e = Number(mes.value) - c.theorique; ec.textContent = tr('Écart') + ' : ' + (e > 0 ? '+' : '') + lit(e); ec.className = Math.abs(e) > (Number(S.me.params.tolerance_cuve) || 0) ? 'msg err' : 'msg ok'; };
  m = modal(c.nom + ' — ' + tr('Jaugeage'), h('form', { class: 'stack', onsubmit: function (e) { e.preventDefault(); act(btn, box, function () { return call('jaugeageCreer', { cuve_id: c.id, mesure: mes.value, note: note.value }); }).then(function (r) { if (r) { m.close(); toast(Math.abs(r.ecart) > (Number(S.me.params.tolerance_cuve) || 0) ? 'Jaugeage enregistré : écart anormal' : 'Jaugeage enregistré'); done(); } }); } },
    h('p', { class: 'muted' }, tr('Stock théorique') + ' : ' + lit(c.theorique)), field('Volume mesuré à la jauge (L)', mes), ec, field('Note', note), box, h('div', { class: 'foot' }, btn)));
}

/* ---------- Livraisons de carburant ---------- */
function LivraisonsPage() {
  var f = S.fl = S.fl || { jours: 90 }; var out = h('div', { class: 'stack' });
  function load() {
    out.replaceChildren(loading());
    Promise.all([call('livraisons', { du: addDays(today(), -f.jours) }), call('fournisseurs')]).then(function (r) {
      var l = r[0]; var fo = r[1]; var dette = fo.reduce(function (s, x) { return s + x.dette; }, 0); var ecart = l.reduce(function (s, x) { return s + x.ecart; }, 0);
      out.replaceChildren(h('div', { class: 'bar' }, h('div', { class: 'pill-row grow' }, [[30, '30 jours'], [90, '90 jours'], [365, '1 an']].map(function (p) { return h('button', { class: 'pill' + (f.jours === p[0] ? ' on' : ''), type: 'button', onclick: function () { f.jours = p[0]; load(); } }, tr(p[1])); })),
          h('button', { type: 'button', onclick: function () { fournisseursBox(load); } }, '🏭 ' + tr('Fournisseurs')), h('button', { class: 'primary', type: 'button', onclick: function () { livraisonBox(load); } }, '➕ ' + tr('Livraison'))),
        h('div', { class: 'grid' }, kpi('', 'Livraisons', nf(l.length, 0)), kpi('', 'Écart facturé / reçu', lit(ecart)), kpi('', 'Dettes fournisseurs', money(dette))),
        l.length ? h('div', { class: 'list' }, l.map(function (x) { return h('div', { class: 'item click', onclick: function () { livraisonDetail(x, load); } }, h('span', { class: 'ico' }, '🚚'), h('div', { class: 'main' }, h('b', null, x.cuve_nom + ' · ' + lit(x.recu)), h('small', null, frDate(x.jour) + ' · BL ' + x.bl + ' · ' + (x.fournisseur_nom || '—'))), h('div', { class: 'end' }, x.ecart ? h('span', { class: 'badge ' + (x.ecart < 0 ? 'danger' : 'info') }, (x.ecart > 0 ? '+' : '') + lit(x.ecart)) : h('span', { class: 'badge' }, tr('Conforme')), x.reste > 0 ? h('div', null, h('small', null, tr('Reste') + ' ' + money(x.reste))) : null)); })) : empty('🚚', 'Aucune livraison sur cette période'));
    }).catch(function (e) { out.replaceChildren(h('p', { class: 'msg err' }, tr(e.message))); });
  }
  load(); return out;
}
function livraisonBox(done) {
  var m; var box = msgBox(); var btn = h('button', { class: 'primary', type: 'submit' }, tr('Enregistrer')); var body = h('div', null, loading()); m = modal('Nouvelle livraison', body);
  Promise.all([call('cuves'), call('fournisseurs'), call('configuration')]).then(function (r) {
    var cuves = r[0]; var fo = r[1]; var carbs = {}; r[2].carburants.forEach(function (c) { carbs[c.id] = c; });
    var cu = h('select', null, cuves.map(function (c) { return h('option', { value: c.id }, c.nom + ' · ' + tr((carbs[c.carburant_id] || {}).nom || '') + ' (' + trf('place : {v}', { v: lit(c.place) }) + ')'); }));
    var fs = h('select', null, h('option', { value: '' }, '—'), fo.map(function (x) { return h('option', { value: x.id }, x.nom); })); var fn = h('input', { placeholder: tr('ou nom du fournisseur') });
    var bl = h('input', { required: true }); var fa = h('input', { type: 'number', step: 'any', min: '0', inputmode: 'decimal', required: true }); var re = h('input', { type: 'number', step: 'any', min: '0', inputmode: 'decimal' }); var co = h('input', { type: 'number', step: 'any', min: '0', inputmode: 'decimal', placeholder: '0' }); var pa = h('input', { type: 'number', step: 'any', min: '0', inputmode: 'decimal', placeholder: tr('tout payé') }); var jr = h('input', { type: 'date', value: today(), max: today() }); var note = h('input');
    var info = h('p', { class: 'muted' }); function maj() { var a = Number(fa.value) || 0; var b = re.value === '' ? a : Number(re.value) || 0; info.textContent = a ? tr('Écart') + ' : ' + (b - a > 0 ? '+' : '') + lit(b - a) + (co.value ? ' · ' + tr('Total') + ' : ' + money(a * Number(co.value)) : '') : ''; info.className = b !== a ? 'msg warn' : 'muted'; } [fa, re, co].forEach(function (i) { i.oninput = maj; });
    var form = h('form', { class: 'stack', onsubmit: function (e) { e.preventDefault();
      act(btn, box, function () { return call('livraisonCreer', { cuve_id: cu.value, jour: jr.value, bl: bl.value, fournisseur_id: fs.value, fournisseur_nom: fn.value, facture: fa.value, recu: re.value, cout: co.value, paye: pa.value === '' ? undefined : pa.value, note: note.value }); }).then(function (x) { if (x) { m.close(); toast('Livraison enregistrée'); done(); } }); } },
      field('Cuve', cu), h('div', { class: 'row' }, field('N° du bon de livraison', bl), field('Date', jr)), h('div', { class: 'row' }, field('Fournisseur', fs), field('Autre fournisseur', fn)),
      h('div', { class: 'row' }, field('Volume facturé (L)', fa), field('Volume reçu (L, mesuré)', re)), info, h('div', { class: 'row' }, field('Prix d’achat / L', co), field('Montant payé', pa)), field('Note', note), box, h('div', { class: 'foot' }, btn));
    body.replaceChildren(form);
  }).catch(function (e) { body.replaceChildren(h('p', { class: 'msg err' }, tr(e.message))); });
}
function livraisonDetail(x, done) {
  var m; var box = msgBox(); var row = function (l, v) { return h('div', { class: 'bar between' }, h('span', { class: 'muted' }, tr(l)), h('b', null, v)); };
  var mt = h('input', { type: 'number', step: 'any', min: '0', inputmode: 'decimal', placeholder: money(x.reste) }); var pb = h('button', { class: 'orange', type: 'button' }, '💵 ' + tr('Payer'));
  pb.onclick = function () { act(pb, box, function () { return call('livraisonPayer', x.id, mt.value); }).then(function (r) { if (r) { m.close(); toast('Paiement enregistré'); done(); } }); };
  var acts = h('div', { class: 'foot' }, role() === 'admin' ? h('button', { class: 'danger', type: 'button', onclick: function () { confirmBox('Supprimer cette livraison ? Le stock théorique de la cuve sera recalculé.', 'Supprimer', true).then(function (y) { if (y) call('livraisonSupprimer', x.id).then(function () { m.close(); done(); }).catch(function (e) { toast(e.message); }); }); } }, tr('Supprimer')) : null);
  m = modal('Livraison ' + x.num, h('div', { class: 'stack' }, row('Cuve', x.cuve_nom), row('Date', frDateTime(x.date)), row('Bon de livraison', x.bl), row('Fournisseur', x.fournisseur_nom || '—'), row('Volume facturé (L)', lit(x.facture)), row('Volume reçu (L, mesuré)', lit(x.recu)), row('Écart', (x.ecart > 0 ? '+' : '') + lit(x.ecart)), row('Prix d’achat / L', money(x.cout)), row('Total', money(x.total)), row('Payé', money(x.paye)), x.note ? h('p', { class: 'muted' }, x.note) : null,
    x.reste > 0 ? h('div', { class: 'card compact stack' }, h('b', null, tr('Reste à payer') + ' : ' + money(x.reste)), h('div', { class: 'bar' }, h('div', { class: 'grow' }, mt), pb), box) : null, acts));
}
function fournisseursBox(done) {
  var m; var body = h('div', null, loading()); m = modal('Fournisseurs', body, { onClose: done });
  function load() {
    call('fournisseurs').then(function (l) {
      var nom = h('input', { placeholder: tr('Nom') }); var tel = h('input', { type: 'tel', placeholder: tr('Téléphone') }); var box = msgBox(); var add = h('button', { class: 'primary', type: 'submit' }, '➕');
      body.replaceChildren(h('div', { class: 'stack' }, l.length ? h('div', { class: 'list' }, l.map(function (x) { return h('div', { class: 'item' }, h('div', { class: 'main' }, h('b', null, x.nom), h('small', null, x.tel || '')), x.dette > 0 ? h('span', { class: 'badge warn' }, tr('Dû') + ' ' + money(x.dette)) : null, h('button', { class: 'ghost sm danger', type: 'button', onclick: function () { call('fournisseurDelete', x.id).then(load).catch(function (e) { box.show(tr(e.message), false); }); } }, '🗑')); })) : h('p', { class: 'muted' }, tr('Aucun fournisseur')),
        h('form', { class: 'row', onsubmit: function (e) { e.preventDefault(); act(add, box, function () { return call('fournisseurSave', { nom: nom.value, tel: tel.value }); }).then(function (r) { if (r) load(); }); } }, field('Nom', nom, 'grow2'), field('Téléphone', tel), h('div', { class: 'auto' }, add)), box));
    });
  }
  load();
}
Object.assign(ROUTES, { '/cuves': CuvesPage, '/livraisons': LivraisonsPage });
