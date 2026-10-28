/** Livraisons de carburant : bon de livraison, volume facturé et volume réellement reçu (mesuré à la jauge), coût, paiement du fournisseur. Un volume reçu augmente le stock théorique de la cuve. */
var Livraisons = (function () {
  function typed(l) { var o = Object.assign({}, l); ['facture', 'recu', 'cout', 'total', 'paye'].forEach(function (k) { o[k] = num_(l[k]); }); o.ecart = round2_(o.recu - o.facture); o.reste = round2_(o.total - o.paye); return o; }
  function fournisseurs() {
    var dettes = {}; Store.readTable('Livraisons').forEach(function (a) { if (a.fournisseur_id) dettes[a.fournisseur_id] = (dettes[a.fournisseur_id] || 0) + num_(a.total) - num_(a.paye); });
    return Store.readTable('Fournisseurs').map(function (f) { f.dette = round2_(dettes[f.id] || 0); return f; }).sort(function (a, b) { return a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' }); });
  }
  function fournisseurSave(u, o) {
    o = o || {}; var nom = clip_(o.nom, 80); if (nom.length < 2) throw httpErr_('Nom du fournisseur obligatoire');
    var rows = Store.readTable('Fournisseurs'); var f = o.id ? rows.filter(function (x) { return x.id === o.id; })[0] : null; if (o.id && !f) throw httpErr_('Fournisseur introuvable');
    f = f || { id: newId_('F') }; f.nom = nom; f.tel = clip_(o.tel, 30); f.adresse = clip_(o.adresse, 200); f.note = clip_(o.note, 300); Store.upsert('Fournisseurs', f); return f;
  }
  function fournisseurDelete(u, id) {
    if (Store.readTable('Livraisons').some(function (a) { return a.fournisseur_id === id; })) throw httpErr_('Ce fournisseur a des livraisons enregistrées : il ne peut pas être supprimé');
    Store.remove('Fournisseurs', id); return { supprime: id };
  }
  function creer(u, o) {
    o = o || {}; var c = Cuves.une(o.cuve_id); if (c.actif !== '1') throw httpErr_('Cuve archivée');
    var f = o.fournisseur_id ? Store.readTable('Fournisseurs').filter(function (x) { return x.id === o.fournisseur_id; })[0] : null; if (o.fournisseur_id && !f) throw httpErr_('Fournisseur introuvable');
    var bl = clip_(o.bl, 40); if (!bl) throw httpErr_('Numéro du bon de livraison obligatoire');
    var facture = round2_(num_(o.facture)); var recu = round2_(num_(o.recu === undefined || o.recu === '' ? o.facture : o.recu)); var cout = round2_(num_(o.cout));
    if (!(facture > 0)) throw httpErr_('Volume facturé invalide'); if (recu < 0) throw httpErr_('Volume reçu invalide'); if (cout < 0) throw httpErr_('Prix d\'achat invalide');
    var vue = Cuves.vue(c, Cuves.charger());
    if (recu > vue.place + 0.01 && !(o.forcer && u.role === 'admin')) throw httpErr_('La cuve ne peut pas contenir ce volume (place disponible : ' + vue.place + ' L)');
    var jour = Dates.valid(o.jour) ? o.jour : Dates.today(); if (jour > Dates.today()) throw httpErr_('Date dans le futur');
    var date = jour === Dates.today() ? Dates.now() : jour + ' 12:00:00';
    var total = round2_(cout * facture); var paye = Math.min(total, Math.max(0, round2_(num_(o.paye === undefined ? total : o.paye))));
    var l = { id: newId_('L'), num: 'L' + jour.slice(2).replace(/-/g, '') + '-' + Utilities.getUuid().slice(0, 3).toUpperCase(), date: date, jour: jour, cuve_id: c.id, cuve_nom: c.nom, fournisseur_id: f ? f.id : '', fournisseur_nom: f ? f.nom : clip_(o.fournisseur_nom, 80),
      bl: bl, facture: String(facture), recu: String(recu), cout: String(cout), total: String(total), paye: String(paye), agent_nom: u.nom, note: clip_(o.note, 300) };
    Store.append('Livraisons', l); return typed(l);
  }
  function liste(u, o) {
    o = o || {}; var du = Dates.valid(o.du) ? o.du : Dates.addDays(Dates.today(), -90); var au = Dates.valid(o.au) ? o.au : Dates.today();
    var rows = Store.readTable('Livraisons').filter(function (a) { return a.jour >= du && a.jour <= au; }); // lecture complète : une livraison peut être saisie avec une date passée
    if (o.cuve_id) rows = rows.filter(function (a) { return a.cuve_id === o.cuve_id; });
    return rows.reverse().map(typed);
  }
  function payer(u, id, montant) {
    var a = Store.readTable('Livraisons').filter(function (x) { return x.id === id; })[0]; if (!a) throw httpErr_('Livraison introuvable');
    var m = round2_(num_(montant)); if (!(m > 0) || m > round2_(num_(a.total) - num_(a.paye))) throw httpErr_('Montant invalide');
    a.paye = String(round2_(num_(a.paye) + m)); Store.upsert('Livraisons', a); return typed(a);
  }
  function supprimer(u, id) {
    var a = Store.readTable('Livraisons').filter(function (x) { return x.id === id; })[0]; if (!a) throw httpErr_('Livraison introuvable');
    Store.remove('Livraisons', id); return { supprime: id };
  }
  return { fournisseurs: fournisseurs, fournisseurSave: fournisseurSave, fournisseurDelete: fournisseurDelete, creer: creer, liste: liste, payer: payer, supprimer: supprimer };
})();
