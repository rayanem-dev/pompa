/* Pompa — pages : dépenses, rapports, équipe, réglages. */
'use strict';

/* ---------- Dépenses ---------- */
function DepensesPage() {
  var wrap = h('div', { class: 'stack' }); var du = today().slice(0, 8) + '01'; var au = today();
  function load() {
    wrap.replaceChildren(loading());
    call('depenses', { du: du, au: au }).then(function (list) {
      var tot = list.reduce(function (s, d) { return s + d.montant; }, 0);
      var cat = h('input', { list: 'depcats', placeholder: tr('Catégorie') }); var lib = h('input', { placeholder: tr('Libellé') }); var mt = h('input', { type: 'number', step: 'any', min: '0', placeholder: '0', inputmode: 'decimal' }); var jr = h('input', { type: 'date', value: today(), max: today() }); var box = msgBox(); var btn = h('button', { class: 'primary', type: 'submit' }, '➕ ' + tr('Ajouter'));
      var form = h('form', { class: 'card compact stack', onsubmit: function (e) { e.preventDefault(); act(btn, box, function () { return call('depenseSave', { categorie: cat.value, libelle: lib.value, montant: mt.value, jour: jr.value }); }).then(function (r) { if (r) load(); }); } },
        h('datalist', { id: 'depcats' }, ['Loyer', 'Électricité', 'Eau', 'Salaires', 'Transport', 'Entretien', 'Impôts', 'Divers'].map(function (x) { return h('option', { value: tr(x) }); })), h('div', { class: 'row' }, field('Catégorie', cat), field('Libellé', lib, 'grow2'), field('Montant', mt), field('Date', jr)), box, btn);
      var d1 = h('input', { type: 'date', value: du }); var d2 = h('input', { type: 'date', value: au }); d1.onchange = function () { du = d1.value; load(); }; d2.onchange = function () { au = d2.value; load(); };
      wrap.replaceChildren(form, h('div', { class: 'row' }, field('Du', d1), field('Au', d2), h('div', { class: 'kpi card', style: 'flex:1 1 200px' }, h('div', { class: 'l' }, tr('Total des dépenses')), h('div', { class: 'v' }, money(tot)))),
        list.length ? h('div', { class: 'list' }, list.map(function (d) { return h('div', { class: 'item' }, h('span', { class: 'ico' }, '💸'), h('div', { class: 'main' }, h('b', null, d.libelle), h('small', null, frDate(d.jour) + ' · ' + d.categorie + ' · ' + d.agent_nom)), h('div', { class: 'end' }, money(d.montant)), h('button', { class: 'ghost sm danger', type: 'button', onclick: function () { confirmBox('Supprimer cette dépense ?', 'Supprimer', true).then(function (y) { if (y) call('depenseDelete', d.id).then(load); }); } }, '🗑')); })) : empty('💸', 'Aucune dépense sur cette période'));
    });
  }
  load(); return wrap;
}

/* ---------- Rapports ---------- */
function RapportsPage() {
  var f = S.fr = S.fr || { du: today().slice(0, 8) + '01', au: today() }; var out = h('div', { class: 'stack' });
  function load() {
    out.replaceChildren(loading());
    call('rapport', f).then(function (r) {
      var t = r.total; var tbl = function (head, rows) { return h('div', { class: 'gridwrap' }, h('table', { class: 'table' }, h('thead', null, h('tr', null, head.map(function (x, i) { return h('th', { class: i ? 'num' : '' }, tr(x)); }))), h('tbody', null, rows.map(function (row) { return h('tr', null, row.map(function (c, i) { return h('td', { class: i ? 'num' : '' }, c); })); })))); };
      var sec = function (title, el) { return h('section', { class: 'card stack' }, h('h2', null, tr(title)), el); }; var emp = function (e, t2) { return empty(e, t2); };
      var gain = function (v) { return h('span', { class: 'badge ' + (v < -0.5 ? 'danger' : Math.abs(v) < 0.5 ? '' : 'info') }, (v > 0 ? '+' : '') + nf(v)); };
      out.replaceChildren(
        h('div', { class: 'grid' }, kpi('accent', 'Litres vendus', lit(t.litres)), kpi('', 'Recette attendue', money(t.attendu)), kpi('', 'Argent remis', money(t.recu)), kpi('', 'Écart de caisse', money(t.ecart)), kpi('', 'Écart livraisons (facturé / reçu)', lit(r.livraisons.ecart)), kpi('', 'Pertes constatées en cuve', lit(r.jaugeages.pertes)),
          kpi('', 'Marge carburant estimée', r.marge_carburant === null ? '—' : money(r.marge_carburant), r.marge_complete ? null : tr('Prix d’achat inconnu pour certains carburants')), kpi('', 'Résultat estimé', money(r.resultat), tr('marge carburant + comptoir − dépenses'))),
        h('div', { class: 'grid2' }, sec('Par pompiste', r.agents.length ? tbl(['Pompiste', 'Postes', 'Litres', 'Attendu', 'Remis', 'Écart'], r.agents.map(function (a) { return [a.nom + (a.alertes ? ' ⚠' : ''), nf(a.postes, 0), nf(a.litres), nf(a.attendu), nf(a.recu), gain(a.ecart)]; })) : emp('🧑', 'Aucun poste clos')),
          sec('Par carburant', r.par_carburant.length ? tbl(['Carburant', 'Litres', 'Montant', 'Coût moyen', 'Marge'], r.par_carburant.map(function (c) { return [h('span', null, fuelDot(c.couleur), ' ' + tr(c.nom)), nf(c.litres), nf(c.montant), c.cout_moyen === null ? '—' : nf(c.cout_moyen), c.marge === null ? '—' : nf(c.marge)]; })) : emp('⛽', 'Aucune vente'))),
        sec('Par jour', r.jours.length ? tbl(['Jour', 'Litres', 'Attendu', 'Remis', 'Écart'], r.jours.map(function (j) { return [frDate(j.jour), nf(j.litres), nf(j.attendu), nf(j.recu), gain(j.ecart)]; })) : emp('📈', 'Aucun poste clos')),
        h('div', { class: 'grid2' }, sec('Livraisons de carburant', tbl(['', 'Valeur'], [['Livraisons', nf(r.livraisons.n, 0)], ['Volume facturé', lit(r.livraisons.facture)], ['Volume reçu', lit(r.livraisons.recu)], ['Écart', lit(r.livraisons.ecart)], ['Total', money(r.livraisons.total)], ['Payé', money(r.livraisons.paye)]])),
          sec('Cuves et comptoir', tbl(['', 'Valeur'], [['Jaugeages', nf(r.jaugeages.n, 0)], ['Écart cumulé des jaugeages', lit(r.jaugeages.ecart)], ['Ventes au comptoir', money(r.comptoir.ca)], ['Marge comptoir', money(r.comptoir.marge)], ['Consommation interne (coût)', money(r.comptoir.internes)], ['Pertes de stock (coût)', money(r.comptoir.pertes)]]))),
        Object.keys(r.depenses_par_categorie).length ? sec('Dépenses par catégorie', tbl(['Catégorie', 'Montant'], Object.keys(r.depenses_par_categorie).map(function (k) { return [k, nf(r.depenses_par_categorie[k])]; }))) : null,
        h('div', { class: 'bar' }, h('button', { type: 'button', onclick: function () { download('pompa-' + r.du + '-' + r.au + '.csv', csv([['Pompiste', 'Postes', 'Litres', 'Attendu', 'Remis', 'Écart']].concat(r.agents.map(function (a) { return [a.nom, a.postes, a.litres, a.attendu, a.recu, a.ecart]; })).concat([[], ['Jour', 'Litres', 'Attendu', 'Remis', 'Écart']]).concat(r.jours.map(function (j) { return [j.jour, j.litres, j.attendu, j.recu, j.ecart]; })).concat([[], ['Carburant', 'Litres', 'Montant']]).concat(r.par_carburant.map(function (c) { return [c.nom, c.litres, c.montant]; })))); } }, '⬇️ ' + tr('Exporter en CSV')), h('button', { type: 'button', onclick: function () { window.print(); } }, '🖨 ' + tr('Imprimer'))));
    }).catch(function (e) { out.replaceChildren(h('p', { class: 'msg err' }, tr(e.message))); });
  }
  var du = h('input', { type: 'date', value: f.du }); var au = h('input', { type: 'date', value: f.au }); du.onchange = function () { f.du = du.value; load(); }; au.onchange = function () { f.au = au.value; load(); };
  function range(a, b2) { f.du = a; f.au = b2; du.value = a; au.value = b2; load(); }
  var t = today(); var prev = new Date(t.slice(0, 8) + '01T12:00:00Z'); prev.setUTCMonth(prev.getUTCMonth() - 1); var p1 = prev.toISOString().slice(0, 10); var p2 = addDays(t.slice(0, 8) + '01', -1);
  load();
  return h('div', { class: 'stack' }, h('div', { class: 'card compact no-print' }, h('div', { class: 'pill-row' }, [['Aujourd’hui', t, t], ['7 jours', addDays(t, -6), t], ['Ce mois', t.slice(0, 8) + '01', t], ['Mois dernier', p1, p2], ['Cette année', t.slice(0, 4) + '-01-01', t]].map(function (x) { return h('button', { class: 'pill', type: 'button', onclick: function () { range(x[1], x[2]); } }, tr(x[0])); })), h('div', { class: 'row', style: 'margin-top:8px' }, field('Du', du), field('Au', au))), out);
}

/* ---------- Équipe ---------- */
function EquipePage() {
  var wrap = h('div', { class: 'stack' });
  function load() {
    wrap.replaceChildren(loading());
    call('agentsManage').then(function (list) {
      wrap.replaceChildren(h('div', { class: 'bar' }, h('button', { class: 'primary', type: 'button', onclick: function () { agentBox(null, load); } }, '➕ ' + tr('Utilisateur')), h('span', { class: 'muted' }, tr('Gérant : tout · Responsable : postes, cuves, stock et chiffres · Pompiste : son poste et la vente au comptoir'))),
        h('div', { class: 'list' }, list.map(function (a) { return h('div', { class: 'item click', style: a.actif ? '' : 'opacity:.55', onclick: function () { agentBox(a, load); } }, h('span', { class: 'ico' }, initials(a.nom)), h('div', { class: 'main' }, h('b', null, a.nom), h('small', null, a.email + (a.tel ? ' · ' + a.tel : ''))), h('div', { class: 'end' }, h('span', { class: 'badge' + (a.role === 'admin' ? '' : ' info') }, tr(ROLE_LIB[a.role])), a.actif ? null : h('div', null, h('span', { class: 'badge gray' }, tr('Désactivé'))))); })));
    });
  }
  load(); return wrap;
}
function agentBox(a, done) {
  var cur = a || { nom: '', email: '', role: 'agent', tel: '', actif: true }; var m; var box = msgBox(); var btn = h('button', { class: 'primary', type: 'submit' }, tr('Enregistrer'));
  var nom = h('input', { value: cur.nom }); var email = h('input', { type: 'email', value: cur.email }); var tel = h('input', { type: 'tel', value: cur.tel || '' }); var pw = h('input', { placeholder: a ? tr('laisser vide = inchangé') : tr('vide = généré automatiquement') });
  var role2 = h('select', null, ['admin', 'chef', 'agent'].map(function (r) { return h('option', { value: r }, tr(ROLE_LIB[r])); })); role2.value = cur.role; var actif = h('input', { type: 'checkbox', checked: cur.actif !== false });
  function show(pass) { if (pass) box.show('✓ ' + trf('Mot de passe : {p} (à communiquer)', { p: pass }), true); }
  var form = h('form', { class: 'stack', onsubmit: function (e) {
    e.preventDefault();
    act(btn, box, function () {
      if (!a) return call('agentCreate', { nom: nom.value, email: email.value, role: role2.value, tel: tel.value, password: pw.value });
      return call('agentUpdate', a.id, { nom: nom.value, email: email.value, role: role2.value, tel: tel.value, actif: actif.checked }).then(function (r) { return pw.value ? call('agentPassword', a.id, pw.value).then(function () { return r; }) : r; });
    }).then(function (r) { if (!r) return; if (!a && r.password) { box.show('✓ ' + trf('Compte créé. Mot de passe : {p} (à communiquer)', { p: r.password }), true); btn.disabled = true; setTimeout(done, 100); } else { m.close(); done(); } });
  } }, h('div', { class: 'row' }, field('Nom', nom), field('Profil', role2)), h('div', { class: 'row' }, field('E-mail (identifiant)', email, 'grow2'), field('Téléphone', tel)), field(a ? 'Nouveau mot de passe' : 'Mot de passe', pw),
    a ? h('label', { class: 'inline' }, actif, tr('Compte actif')) : null, box, h('div', { class: 'foot' }, a ? h('button', { type: 'button', onclick: function () { act(null, box, function () { return call('agentPassword', a.id, ''); }).then(function (r) { if (r) show(r.password); }); } }, '🔑 ' + tr('Nouveau mot de passe')) : null, btn));
  m = modal(a ? 'Utilisateur' : 'Nouvel utilisateur', form);
}

/* ---------- Réglages ---------- */
function ReglagesPage() {
  var P = S.me.params; var inp = function (k, t, extra) { return h('input', Object.assign({ type: t || 'text', value: P[k] === undefined ? '' : P[k] }, extra || {})); }; var box = msgBox();
  var nom = inp('prestataire_nom'); var adr = inp('adresse'); var tel = inp('tel', 'tel'); var nif = inp('nif'); var dev = inp('devise'); var emo = inp('emoji', 'text', { maxlength: 4 });
  var tc = inp('tolerance_caisse', 'number', { min: '0', step: 'any' }); var tu = inp('tolerance_cuve', 'number', { min: '0', step: 'any' }); var seuil = inp('seuil_defaut', 'number', { min: '0' }); var sn = h('input', { type: 'checkbox', checked: P.stock_negatif === '1' });
  var btn = h('button', { class: 'primary', type: 'button' }, tr('Enregistrer les réglages'));
  btn.onclick = function () { act(btn, box, function () { return call('paramsSave', { prestataire_nom: nom.value, adresse: adr.value, tel: tel.value, nif: nif.value, devise: dev.value, emoji: emo.value, tolerance_caisse: tc.value, tolerance_cuve: tu.value, seuil_defaut: seuil.value, stock_negatif: sn.checked }); }, 'Réglages enregistrés').then(function (r) { if (r) call('me').then(setMe).then(render); }); };
  var cfg = h('div', { class: 'stack' });
  function drawCfg() {
    call('configuration').then(function (c) {
      var carbs = {}; c.carburants.forEach(function (x) { carbs[x.id] = x; }); var cuv = {}; c.cuves.forEach(function (x) { cuv[x.id] = x; });
      var del = function (fn, id) { return function () { confirmBox('Supprimer cet élément ? S’il a déjà servi, il sera seulement archivé.', 'Supprimer', true).then(function (y) { if (y) call(fn, id).then(function (r) { toast(r.archive ? 'Élément archivé' : 'Élément supprimé'); refresh(); }).catch(function (e) { toast(e.message); }); }); }; };
      var item = function (ico, title, sub, edit, rm, off) { return h('div', { class: 'item' + (off ? ' off' : '') }, h('span', { class: 'ico' }, ico), h('div', { class: 'main' }, h('b', null, title), h('small', null, sub)), h('button', { class: 'ghost sm', type: 'button', 'aria-label': tr('Modifier'), onclick: edit }, '✏️'), h('button', { class: 'ghost sm danger', type: 'button', 'aria-label': tr('Supprimer'), onclick: rm }, '🗑')); };
      cfg.replaceChildren(
        h('section', { class: 'card stack' }, h('div', { class: 'bar' }, h('h2', { class: 'grow' }, '⛽ ' + tr('Carburants et prix')), h('button', { class: 'sm primary', type: 'button', onclick: function () { carburantBox(null, refresh); } }, '➕')), c.carburants.length ? h('div', { class: 'list' }, c.carburants.map(function (x) { return item('⛽', h('span', null, fuelDot(x.couleur), ' ' + x.nom), money(x.prix) + ' / L' + (x.actif ? '' : ' · ' + tr('archivé')), function () { carburantBox(x, refresh); }, del('carburantDelete', x.id), !x.actif); })) : h('p', { class: 'muted' }, tr('Aucun carburant'))),
        h('section', { class: 'card stack' }, h('div', { class: 'bar' }, h('h2', { class: 'grow' }, '🛢️ ' + tr('Cuves')), h('button', { class: 'sm primary', type: 'button', onclick: function () { cuveBox(null, c, refresh); } }, '➕')), c.cuves.length ? h('div', { class: 'list' }, c.cuves.map(function (x) { return item('🛢️', x.nom, ((carbs[x.carburant_id] || {}).nom || '') + ' · ' + lit(x.capacite) + (x.actif ? '' : ' · ' + tr('archivée')), function () { cuveBox(x, c, refresh); }, del('cuveDelete', x.id), !x.actif); })) : h('p', { class: 'muted' }, tr('Aucune cuve'))),
        h('section', { class: 'card stack' }, h('div', { class: 'bar' }, h('h2', { class: 'grow' }, '🔧 ' + tr('Pompes et pistolets')), h('button', { class: 'sm primary', type: 'button', onclick: function () { simpleNomBox('Pompe', null, function (nm) { return call('pompeSave', { nom: nm }); }, refresh); } }, '➕ ' + tr('Pompe'))),
          c.pompes.length ? c.pompes.map(function (p) { return h('div', { class: 'stack' }, item('⛽', p.nom, p.actif ? '' : tr('archivée'), function () { simpleNomBox('Pompe', p, function (nm) { return call('pompeSave', { id: p.id, nom: nm }); }, refresh); }, del('pompeDelete', p.id), !p.actif),
            h('div', { class: 'list', style: 'margin-inline-start:18px' }, c.pistolets.filter(function (n) { return n.pompe_id === p.id; }).map(function (n) { return item('🔫', n.nom, ((cuv[n.cuve_id] || {}).nom || '') + ' · ' + tr('Index') + ' ' + nf(n.indexe) + (n.actif ? '' : ' · ' + tr('archivé')), function () { pistoletBox(n, p, c, refresh); }, del('pistoletDelete', n.id), !n.actif); }), h('button', { class: 'sm', type: 'button', style: 'justify-self:start', onclick: function () { pistoletBox(null, p, c, refresh); } }, '➕ ' + tr('Pistolet')))); }) : h('p', { class: 'muted' }, tr('Aucune pompe'))));
    });
  }
  function refresh() { call('me').then(setMe).then(drawCfg); }
  drawCfg();
  var ver = h('div'); var vp = typeof checkVersion === 'function' ? checkVersion(true) : Promise.resolve({ site: '' });
  vp.then(function (r) { BlocVersion.monter(ver, { site: r.site || '?', serveur: S.info.version, t: tr, libelles: { serveur: 'Serveur', alerte: 'Le site et le serveur ne sont pas à la même version : actualisez la page ou redéployez le serveur.' } }); });
  return h('div', { class: 'stack' }, nonConfig() ? h('section', { class: 'card stack' }, h('h2', null, '🚀 ' + tr('Modèle de station')), ModeleChoix()) : null,
    h('section', { class: 'card stack' }, h('h2', null, '⛽ ' + tr('Ma station')), h('div', { class: 'row' }, field('Nom de la station', nom, 'grow2'), field('Icône', emo, 'auto'), field('Devise', dev)), h('div', { class: 'row' }, field('Adresse', adr, 'grow2'), field('Téléphone', tel), field('NIF / RC', nif))),
    h('section', { class: 'card stack' }, h('h2', null, '🎯 ' + tr('Contrôles et alertes')), h('div', { class: 'row' }, field('Écart de caisse toléré par poste', tc), field('Écart de cuve toléré (litres)', tu), field('Alerte stock bas (par défaut)', seuil)), h('label', { class: 'inline' }, sn, tr('Autoriser la vente au comptoir sans stock'))),
    box, btn, cfg, S.me.code && S.me.code !== 'ADMIN' && S.me.code !== 'DEMO' ? SauvegardesCard() : null, S.me.owner ? DiagSauvegardesCard() : null, h('section', { class: 'card' }, h('h2', null, '🏷️ ' + tr('Version')), ver));
}
/** Sauvegardes de la station : les copies de chaque nuit sont programmées par JawlaDev ; ici, voir la liste, en faire une, la télécharger ou restaurer. */
function DiagSauvegardesCard() {   // compte éditeur : pourquoi la console ne lit pas les sauvegardes de cette application
  var out = h('div', { class: 'stack' }); var box = msgBox(); var btn = h('button', { type: 'button' }, tr('Vérifier'));
  btn.onclick = function () { act(btn, box, function () { return call('sauvegardesDiagnostic'); }).then(function (r) { if (!r) return;
    out.replaceChildren(r.map(function (l) { return h('p', { style: 'margin:2px 0' }, (l.ok ? '✅ ' : '❌ ') + l.nom + (l.detail ? ' : ' + l.detail : '')); })); }); };
  return h('section', { class: 'card' }, h('h2', null, '🛟 ' + tr('Diagnostic des sauvegardes')), h('p', { class: 'muted' }, tr('Vérifie le dossier de données, le chiffrement et la clé de la console, sans afficher aucun secret.')), box, btn, out);
}
function SauvegardesCard() {
  var corps = h('div', { class: 'stack' }); var box = msgBox();
  var typeNom = { auto: 'Automatique', manuelle: 'Manuelle', avant_restauration: 'Avant une restauration' };
  var taille = function (n) { return n >= 1048576 ? nf(n / 1048576, 1) + ' Mo' : nf(Math.max(1, n / 1024), 0) + ' Ko'; };
  function telecharger(b) {
    call('sauvegardeTelecharger', b.id).then(function (f) {
      var bin = atob(f.base64); var oct = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) oct[i] = bin.charCodeAt(i);
      var a = h('a', { href: URL.createObjectURL(new Blob([oct], { type: 'application/octet-stream' })), download: f.nom }); document.body.append(a); a.click(); setTimeout(function () { a.remove(); }, 1000);
    }).catch(function (e) { toast(e.message); });
  }
  function restaurer(b, nomStation) {
    var m; var mb = msgBox(); var conf = h('input', { required: true, autocomplete: 'off' }); var btn = h('button', { class: 'danger solid', type: 'submit' }, tr('Restaurer'));
    m = modal('Restaurer cette sauvegarde', h('form', { class: 'stack', onsubmit: function (e) { e.preventDefault();
      act(btn, mb, function () { return call('sauvegardeRestaurer', b.id, conf.value); }).then(function (r) { if (r) { m.close(); toast('Sauvegarde restaurée'); draw(); } }); } },
      h('p', null, tr('Les données de la station seront remplacées par celles du')+ ' ' + frDateTime(b.date) + '. ' + tr('Une sauvegarde de l’état actuel est faite juste avant.')),
      field('Retapez le nom de la station pour confirmer', conf), h('p', { class: 'muted' }, nomStation), mb, h('div', { class: 'foot' }, btn)));
  }
  function draw() {
    call('sauvegardesEtat').then(function (e) {
      var l = e.liste.length ? e.liste.map(function (b) {
        return h('div', { class: 'item' }, h('span', { class: 'ico' }, b.type === 'auto' ? '🌙' : '💾'), h('div', { class: 'main' }, h('b', null, frDateTime(b.date)), h('small', null, tr(typeNom[b.type] || b.type) + ' · ' + taille(b.taille))),
          h('button', { class: 'sm', type: 'button', onclick: function () { telecharger(b); } }, tr('Télécharger')), h('button', { class: 'sm danger', type: 'button', onclick: function () { restaurer(b, e.station); } }, tr('Restaurer')));
      }) : [h('p', { class: 'muted' }, tr('Aucune sauvegarde pour le moment.'))];
      corps.replaceChildren.apply(corps, l);
    }).catch(function (e) { corps.replaceChildren(h('p', { class: 'msg err' }, tr(e.message))); });
  }
  var btn = h('button', { class: 'sm primary', type: 'button' }, tr('Sauvegarder maintenant'));
  btn.onclick = function () { act(btn, box, function () { return call('sauvegardeCreer'); }).then(function (r) { if (r) { toast('Sauvegarde faite'); draw(); } }); };
  draw();
  return h('section', { class: 'card stack' }, h('div', { class: 'bar' }, h('h2', { class: 'grow' }, '💾 ' + tr('Sauvegardes')), btn),
    h('p', { class: 'muted' }, tr('Une copie chiffrée de votre station est faite chaque nuit. Vous pouvez en faire une à tout moment, la télécharger ou revenir à une date précise.')), box, corps);
}
function simpleNomBox(titre, cur, save, done) {
  var m; var box = msgBox(); var nm = h('input', { value: cur ? cur.nom : '', required: true }); var btn = h('button', { class: 'primary', type: 'submit' }, tr('Enregistrer'));
  m = modal(titre, h('form', { class: 'stack', onsubmit: function (e) { e.preventDefault(); act(btn, box, function () { return save(nm.value); }).then(function (r) { if (r) { m.close(); done(); } }); } }, field('Nom', nm), box, h('div', { class: 'foot' }, btn)));
}
function numIn(v, extra) { return h('input', Object.assign({ type: 'number', step: 'any', min: '0', inputmode: 'decimal', value: v === undefined ? '' : v }, extra || {})); }
function carburantBox(x, done) {
  var m; var box = msgBox(); var btn = h('button', { class: 'primary', type: 'submit' }, tr('Enregistrer')); var nm = h('input', { value: x ? x.nom : '', required: true }); var pr = numIn(x ? x.prix : '', { required: true }); var co = h('input', { type: 'color', value: x ? x.couleur : '#1E5AA8', style: 'height:42px;padding:2px' }); var ac = h('input', { type: 'checkbox', checked: x ? x.actif : true });
  m = modal(x ? 'Modifier le carburant' : 'Nouveau carburant', h('form', { class: 'stack', onsubmit: function (e) { e.preventDefault(); act(btn, box, function () { return call('carburantSave', { id: x && x.id, nom: nm.value, prix: pr.value, couleur: co.value, actif: ac.checked }); }).then(function (r) { if (r) { m.close(); toast('Enregistré'); done(); } }); } },
    field('Nom', nm), h('div', { class: 'row' }, field('Prix / L', pr), field('Couleur', co)), x ? h('label', { class: 'inline' }, ac, tr('Actif')) : null, x ? h('p', { class: 'muted' }, tr('Le nouveau prix s’applique aux prochains postes ; les postes passés gardent leur prix.')) : null, box, h('div', { class: 'foot' }, btn)));
}
function cuveBox(x, c, done) {
  var m; var box = msgBox(); var btn = h('button', { class: 'primary', type: 'submit' }, tr('Enregistrer')); var nm = h('input', { value: x ? x.nom : '', required: true }); var fu = h('select', null, c.carburants.filter(function (f) { return f.actif; }).map(function (f) { return h('option', { value: f.id }, f.nom); })); if (x) fu.value = x.carburant_id;
  var ca = numIn(x ? x.capacite : '', { required: true }); var ini = numIn(x ? x.initial : 0); var se = numIn(x ? x.seuil : 0); var ac = h('input', { type: 'checkbox', checked: x ? x.actif : true });
  m = modal(x ? 'Modifier la cuve' : 'Nouvelle cuve', h('form', { class: 'stack', onsubmit: function (e) { e.preventDefault(); act(btn, box, function () { return call('cuveSave', { id: x && x.id, nom: nm.value, carburant_id: fu.value, capacite: ca.value, initial: ini.value, seuil: se.value, actif: ac.checked }); }).then(function (r) { if (r) { m.close(); toast('Enregistré'); done(); } }); } },
    field('Nom', nm), field('Carburant', fu), h('div', { class: 'row' }, field('Capacité (L)', ca), field('Seuil d’alerte (L)', se)), field('Volume de départ (L)', ini), h('p', { class: 'muted' }, tr('Le volume de départ est celui de la cuve au moment où vous commencez à utiliser Pompa (ou 0 si vous enregistrez toutes les livraisons).')), x ? h('label', { class: 'inline' }, ac, tr('Active')) : null, box, h('div', { class: 'foot' }, btn)));
}
function pistoletBox(x, p, c, done) {
  var m; var box = msgBox(); var btn = h('button', { class: 'primary', type: 'submit' }, tr('Enregistrer')); var nm = h('input', { value: x ? x.nom : '', required: true }); var cu = h('select', null, c.cuves.filter(function (q) { return q.actif; }).map(function (q) { return h('option', { value: q.id }, q.nom + ' · ' + ((c.carburants.filter(function (f) { return f.id === q.carburant_id; })[0] || {}).nom || '')); })); if (x) cu.value = x.cuve_id;
  var ix = numIn(x ? x.indexe : 0); var ac = h('input', { type: 'checkbox', checked: x ? x.actif : true });
  m = modal(x ? 'Modifier le pistolet' : 'Nouveau pistolet', h('form', { class: 'stack', onsubmit: function (e) { e.preventDefault(); var cuv = c.cuves.filter(function (q) { return q.id === cu.value; })[0]; act(btn, box, function () { return call('pistoletSave', { id: x && x.id, pompe_id: p.id, nom: nm.value, cuve_id: cu.value, carburant_id: cuv ? cuv.carburant_id : '', indexe: ix.value, actif: ac.checked }); }).then(function (r) { if (r) { m.close(); toast('Enregistré'); done(); } }); } },
    field('Nom (ex. Gasoil)', nm), field('Cuve', cu), field('Index actuel du compteur', ix), x ? h('label', { class: 'inline' }, ac, tr('Actif')) : null, box, h('div', { class: 'foot' }, btn)));
}
Object.assign(ROUTES, { '/depenses': DepensesPage, '/rapports': RapportsPage, '/equipe': EquipePage, '/reglages': ReglagesPage,
  '/clients': function () { return ClientsPage(); }, '/prospects': function () { return ProspectsPage(); }, '/version': function () { return VersionPage(); }, '/connexions': function () { return ConnexionsPage(); }, '/nouveautes': function () { return NouveautesPage(); }, '/apropos': function () { return AProposPage(); } });
