/* Pompa — pages : petit stock (huiles, filtres, consommables), ventes au comptoir et mouvements. */
'use strict';
function StockPage() {
  var f = S.fs = S.fs || { q: '', cat: '', bas: false }; var out = h('div', { class: 'list' }); var all = []; var staff = isStaff();
  function draw() {
    var q = normalise(f.q); var rows = all.filter(function (p) { return (!f.cat || p.categorie === f.cat) && (!f.bas || p.bas) && (!q || normalise(p.nom).indexOf(q) >= 0); });
    out.replaceChildren(rows.length ? rows.map(function (p) {
      return h('div', { class: 'item stockrow' + (p.actif ? '' : ' off') }, h('span', { class: 'ico' }, p.categorie === 'huile' ? '🛢️' : p.categorie === 'filtre' ? '🧰' : p.categorie === 'consommable' ? '🧴' : '📦'), h('div', { class: 'main' }, h('b', null, p.nom), h('small', null, tr(CAT_LIB[p.categorie]) + ' · ' + money(p.prix_vente) + (staff ? ' · ' + tr('achat') + ' ' + money(p.prix_achat) : ''))),
        h('div', { class: 'end' }, h('span', { class: 'badge ' + (p.rupture ? 'danger' : p.bas ? 'warn' : '') }, qte(p.stock, p.unite) + (p.unite === 'pce' ? '' : '')), p.rupture ? h('small', null, tr('Rupture')) : p.bas ? h('small', null, tr('Stock bas')) : null),
        h('button', { class: 'sm primary', type: 'button', disabled: !p.actif, onclick: function () { mouvementBox(p, load); } }, tr(staff ? 'Mouvement' : 'Vendre')), staff ? h('button', { class: 'sm ghost', type: 'button', 'aria-label': tr('Modifier'), onclick: function () { produitBox(p, load); } }, '✏️') : null);
    }) : empty('📦', all.length ? 'Aucun produit ne correspond' : 'Aucun produit'));
  }
  function load() { call('produits', { tous: staff }).then(function (l) { all = l; draw(); }); }
  var q = h('input', { type: 'search', value: f.q, placeholder: tr('Rechercher un produit…') }); q.oninput = function () { f.q = q.value; draw(); };
  var cat = h('select', { onchange: function () { f.cat = this.value; draw(); } }, h('option', { value: '' }, tr('Toutes les catégories')), Object.keys(CAT_LIB).map(function (c) { return h('option', { value: c }, tr(CAT_LIB[c])); })); cat.value = f.cat;
  var bas = h('input', { type: 'checkbox', checked: f.bas }); bas.onchange = function () { f.bas = bas.checked; draw(); };
  var head = h('div', { class: 'stack' }, h('div', { class: 'bar' }, h('div', { class: 'grow' }, q), cat, staff ? h('button', { class: 'primary', type: 'button', onclick: function () { produitBox(null, load); } }, '➕ ' + tr('Produit')) : null, staff ? h('button', { type: 'button', onclick: function () { historiqueBox(); } }, '🕘 ' + tr('Historique')) : null), h('label', { class: 'inline' }, bas, tr('Seulement le stock bas ou en rupture')));
  load(); return h('div', { class: 'stack' }, head, out, staff ? null : h('p', { class: 'muted' }, tr('Vos ventes au comptoir sont ajoutées à la recette attendue de votre poste ouvert.')));
}
function produitBox(p, done) {
  var cur = p || { nom: '', categorie: 'huile', unite: 'pce', prix_achat: 0, prix_vente: 0, seuil: '', stock: 0, note: '' }; var m; var box = msgBox(); var btn = h('button', { class: 'primary', type: 'submit' }, tr('Enregistrer'));
  var nom = h('input', { value: cur.nom, required: true }); var cat = h('select', null, Object.keys(CAT_LIB).map(function (c) { return h('option', { value: c }, tr(CAT_LIB[c])); })); cat.value = cur.categorie; var un = h('select', null, Object.keys(UNITE_LIB).map(function (c) { return h('option', { value: c }, UNITE_LIB[c]); })); un.value = cur.unite;
  var num = function (v, ph) { return h('input', { type: 'number', step: 'any', min: '0', inputmode: 'decimal', value: v === undefined || v === '' ? '' : v, placeholder: ph || '' }); }; var pa = num(cur.prix_achat); var pv = num(cur.prix_vente); var se = num(p ? cur.seuil : '', tr('par défaut') + ' ' + S.me.params.seuil_defaut); var st = num(0); var note = h('input', { value: cur.note || '' });
  var form = h('form', { class: 'stack', onsubmit: function (e) { e.preventDefault(); act(btn, box, function () { return call('produitSave', { id: p && p.id, nom: nom.value, categorie: cat.value, unite: un.value, prix_achat: pa.value, prix_vente: pv.value, seuil: se.value, stock: st.value, note: note.value }); }).then(function (r) { if (r) { m.close(); toast('Produit enregistré'); done(); } }); } },
    field('Nom', nom), h('div', { class: 'row' }, field('Catégorie', cat), field('Unité', un)), h('div', { class: 'row' }, field('Prix d’achat', pa), field('Prix de vente', pv)), h('div', { class: 'row' }, field('Seuil d’alerte', se), p ? null : field('Stock initial', st)), field('Note', note), box,
    h('div', { class: 'foot' }, p ? h('button', { type: 'button', onclick: function () { call('produitArchiver', p.id, !p.actif).then(function () { m.close(); done(); }); } }, tr(p.actif ? 'Archiver' : 'Réactiver')) : null, btn));
  m = modal(p ? 'Modifier le produit' : 'Nouveau produit', form);
}
function mouvementBox(p, done) {
  var staff = isStaff(); var types = staff ? ['vente', 'entree', 'interne', 'perte', 'inventaire', 'ajustement'] : ['vente']; var type = 'vente'; var m; var box = msgBox(); var btn = h('button', { class: 'primary', type: 'submit' }, tr('Valider'));
  var q = h('input', { type: 'number', step: 'any', inputmode: 'decimal', value: '1', required: true }); var pu = h('input', { type: 'number', step: 'any', min: '0', inputmode: 'decimal', value: p.prix_vente }); var note = h('input'); var puF = field('Prix unitaire', pu); var seg = h('div', { class: 'pill-row' });
  function drawSeg() { seg.replaceChildren(types.map(function (t) { return h('button', { class: 'pill' + (t === type ? ' on' : ''), type: 'button', onclick: function () { type = t; pu.value = t === 'vente' ? p.prix_vente : t === 'entree' ? p.prix_achat : 0; puF.style.display = (t === 'vente' && staff) || t === 'entree' ? '' : 'none'; q.value = t === 'inventaire' ? p.stock : t === 'ajustement' ? '' : '1'; drawSeg(); } }, tr(TYPE_MVT[t][0])); })); }
  drawSeg(); if (!staff) puF.style.display = 'none';
  var form = h('form', { class: 'stack', onsubmit: function (e) { e.preventDefault(); act(btn, box, function () { return call('stockMouvement', { produit_id: p.id, type: type, qte: q.value, pu: pu.value, note: note.value }); }).then(function (r) { if (r) { m.close(); toast(type === 'vente' ? 'Vente enregistrée' : 'Mouvement enregistré'); done(); } }); } },
    h('p', { class: 'muted' }, tr('Stock actuel') + ' : ' + qte(p.stock, p.unite)), staff ? seg : null, field('Quantité (' + (UNITE_LIB[p.unite] || p.unite) + ')', q), puF, field('Note', note), box, h('div', { class: 'foot' }, btn));
  m = modal(p.nom, form);
}
function historiqueBox() {
  var body = h('div', null, loading()); modal('Historique du stock', body, { wide: true });
  call('mouvements', { du: addDays(today(), -30) }).then(function (l) {
    body.replaceChildren(l.length ? h('div', { class: 'gridwrap' }, h('table', { class: 'table' }, h('thead', null, h('tr', null, [['Date', 0], ['Produit', 0], ['Type', 0], ['Quantité', 1], ['Par', 0]].map(function (c) { return h('th', { class: c[1] ? 'num' : '' }, tr(c[0])); }))),
      h('tbody', null, l.map(function (x) { var t = TYPE_MVT[x.type] || [x.type, '']; return h('tr', null, h('td', null, frDateTime(x.date)), h('td', null, x.nom), h('td', null, h('span', { class: 'badge ' + t[1] }, tr(t[0]))), h('td', { class: 'num' }, (x.qte > 0 ? '+' : '') + nf(x.qte, 3)), h('td', null, x.agent_nom)); })))) : empty('🕘', 'Aucun mouvement'));
  }).catch(function (e) { body.replaceChildren(h('p', { class: 'msg err' }, tr(e.message))); });
}
Object.assign(ROUTES, { '/stock': StockPage });
