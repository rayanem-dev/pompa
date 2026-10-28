/**
 * Petit stock de la station : huiles, filtres et consommables (catalogue, mouvements, alertes).
 * Mouvements : entrée (achat, recalcule le coût moyen), vente au comptoir (rattachée au poste ouvert du vendeur : elle entre dans sa recette attendue),
 * consommation interne, perte, inventaire (quantité comptée) et ajustement.
 */
var Stock = (function () {
  function round3(n) { return Math.round((Number(n) + Number.EPSILON) * 1000) / 1000; }
  function staff(u) { return u && (u.role === 'admin' || u.role === 'chef'); }
  var ENTIERES = ['pce', 'boite', 'pack'];
  function typed(p, u) {
    var o = Object.assign({}, p); ['prix_achat', 'prix_vente', 'stock', 'seuil'].forEach(function (k) { o[k] = num_(p[k]); }); o.seuil = p.seuil === '' ? num_(Params.get().seuil_defaut) : o.seuil; o.actif = p.actif === '1';
    o.bas = o.stock <= o.seuil; o.rupture = o.stock <= 0; if (!staff(u)) delete o.prix_achat; return o;
  }
  function liste(u, o) {
    o = o || {}; var rows = Store.readTable('Produits'); if (!o.tous) rows = rows.filter(function (p) { return p.actif === '1'; });
    return rows.map(function (p) { return typed(p, u); }).sort(function (a, b) { return a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' }); });
  }
  function produitSave(u, o) {
    o = o || {}; var nom = clip_(o.nom, 80); if (nom.length < 2) throw httpErr_('Nom du produit obligatoire');
    var cat = CFG.CATEGORIES.indexOf(o.categorie) >= 0 ? o.categorie : 'autre'; var unite = CFG.UNITES.indexOf(o.unite) >= 0 ? o.unite : 'pce';
    var pa = round2_(num_(o.prix_achat)); var pv = round2_(num_(o.prix_vente)); if (pa < 0 || pv < 0) throw httpErr_('Prix invalide');
    var seuil = o.seuil === '' || o.seuil === undefined || o.seuil === null ? '' : String(round2_(num_(o.seuil))); if (seuil !== '' && num_(seuil) < 0) throw httpErr_('Seuil invalide');
    var rows = Store.readTable('Produits'); var p = o.id ? rows.filter(function (x) { return x.id === o.id; })[0] : null; if (o.id && !p) throw httpErr_('Produit introuvable');
    if (rows.some(function (x) { return x.nom.toLowerCase() === nom.toLowerCase() && (!p || x.id !== p.id) && x.actif === '1'; })) throw httpErr_('Ce produit existe déjà');
    var neuf = !p; p = p || { id: newId_('Q'), stock: '0', actif: '1', cree_le: Dates.today() };
    p.nom = nom; p.categorie = cat; p.unite = unite; p.prix_achat = String(pa); p.prix_vente = String(pv); p.seuil = seuil; p.note = clip_(o.note, 200);
    Store.upsert('Produits', p);
    var q = round3(num_(o.stock)); if (neuf && q > 0) appliquer(u, [{ produit: p, delta: q, type: 'entree', pu: pa, note: 'Stock initial' }]);
    return typed(p, u);
  }
  function archiver(u, id, actif) {
    var p = Store.readTable('Produits').filter(function (x) { return x.id === id; })[0]; if (!p) throw httpErr_('Produit introuvable');
    p.actif = bool_(actif) ? '1' : '0'; Store.upsert('Produits', p); return typed(p, u);
  }
  // Applique des variations : items = [{ produit, delta, type, pu, ref, note }] ; met à jour le produit et le journal.
  function appliquer(u, items) {
    if (!items.length) return; var now = Dates.now(); var jour = Dates.today(); var agent = u ? u.nom : 'système'; var mouvs = []; var prods = {};
    items.forEach(function (it) {
      var p = prods[it.produit.id] || it.produit; p.stock = String(round3(num_(p.stock) + it.delta)); prods[p.id] = p;
      mouvs.push({ id: newId_('M'), date: now, jour: jour, produit_id: p.id, nom: p.nom, type: it.type, qte: String(round3(it.delta)), pu: String(round2_(num_(it.pu))), ref: it.ref || '', agent_nom: agent, note: clip_(it.note, 200) });
    });
    Store.upsertMany('Produits', Object.keys(prods).map(function (k) { return prods[k]; })); Store.append('Mouvements', mouvs);
  }
  // type : entree | vente | interne | perte | inventaire | ajustement
  function mouvement(u, o) {
    o = o || {}; var p = Store.readTable('Produits').filter(function (x) { return x.id === o.produit_id; })[0]; if (!p || p.actif !== '1') throw httpErr_('Produit introuvable ou archivé');
    var type = o.type; var q = round3(num_(o.qte)); var prm = Params.get();
    if (['entree', 'vente', 'interne', 'perte', 'inventaire', 'ajustement'].indexOf(type) < 0) throw httpErr_('Opération inconnue');
    if (type !== 'vente' && !staff(u)) throw httpErr_('Accès refusé : ce profil n\'a pas ce droit', 'FORBIDDEN');
    var delta; var pu = 0; var ref = '';
    if (type === 'inventaire') { if (o.qte === '' || o.qte === undefined || q < 0) throw httpErr_('Quantité invalide'); delta = q - num_(p.stock); }
    else if (type === 'ajustement') { delta = q; }
    else { if (!(q > 0)) throw httpErr_('Quantité invalide'); delta = type === 'entree' ? q : -q; }
    if (ENTIERES.indexOf(p.unite) >= 0 && round3(delta) % 1 !== 0) throw httpErr_('Quantité entière requise : ' + p.nom);
    if (!delta) return typed(p, u);
    if (num_(p.stock) + delta < 0 && !(type === 'vente' && prm.stock_negatif === '1') && type !== 'entree') throw httpErr_('Stock insuffisant : ' + p.nom + ' (disponible : ' + num_(p.stock) + ' ' + p.unite + ')');
    if (type === 'vente') {
      pu = staff(u) && o.pu !== undefined && o.pu !== '' ? round2_(num_(o.pu)) : num_(p.prix_vente); if (pu < 0) throw httpErr_('Prix invalide');
      var po = Postes.ouverts().filter(function (x) { return x.agent_id === u.id; })[0]; ref = po ? po.num : '';
    }
    if (type === 'entree') {
      pu = round2_(num_(o.pu === undefined || o.pu === '' ? p.prix_achat : o.pu)); if (pu < 0) throw httpErr_('Prix d\'achat invalide');
      var avant = Math.max(0, num_(p.stock)); p.prix_achat = String(avant + q > 0 ? round2_((avant * num_(p.prix_achat) + q * pu) / (avant + q)) : pu);
    }
    appliquer(u, [{ produit: p, delta: delta, type: type, pu: pu, ref: ref, note: o.note }]);
    return typed(p, u);
  }
  function mouvements(u, o) {
    o = o || {}; var du = Dates.valid(o.du) ? o.du : Dates.addDays(Dates.today(), -30);
    var rows = Store.readWhile('Mouvements', function (m) { return m.jour >= du; });
    if (o.produit_id) rows = rows.filter(function (m) { return m.produit_id === o.produit_id; });
    if (!staff(u)) rows = rows.filter(function (m) { return m.agent_nom === u.nom; });
    return rows.reverse().slice(0, Math.min(500, Number(o.limite) || 200)).map(function (m) { m.qte = num_(m.qte); m.pu = num_(m.pu); return m; });
  }
  function alertes() {
    var def = num_(Params.get().seuil_defaut); var bas = []; var rupture = [];
    Store.readTable('Produits').forEach(function (x) {
      if (x.actif !== '1') return; var s = num_(x.stock); var seuil = x.seuil === '' ? def : num_(x.seuil); var b = { id: x.id, nom: x.nom, stock: s, unite: x.unite, seuil: seuil };
      if (s <= 0) rupture.push(b); else if (s <= seuil) bas.push(b);
    });
    return { rupture: rupture, bas: bas };
  }
  return { liste: liste, produitSave: produitSave, archiver: archiver, mouvement: mouvement, mouvements: mouvements, alertes: alertes, appliquer: appliquer, round3: round3 };
})();
