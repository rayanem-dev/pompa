/** Tableau de bord et rapports : litres, recettes attendues et remises, écarts de caisse et de cuve, livraisons, comptoir, dépenses. Seuls les postes clôturés comptent. */
var Rapports = (function () {
  function staff(u) { return u && (u.role === 'admin' || u.role === 'chef'); }
  function clos(p) { return p.statut === 'clos'; }
  function agreger(postes) {
    var r = { postes: 0, litres: 0, attendu: 0, recu: 0, ecart: 0, comptoir: 0, carburant: 0 };
    postes.filter(clos).forEach(function (p) { r.postes += 1; r.litres += num_(p.litres); r.attendu += num_(p.attendu); r.recu += num_(p.especes) + num_(p.carte) + num_(p.bons); r.ecart += num_(p.ecart); r.comptoir += num_(p.comptoir); });
    ['litres', 'attendu', 'recu', 'ecart', 'comptoir'].forEach(function (k) { r[k] = round2_(r[k]); }); r.carburant = round2_(r.attendu - r.comptoir); return r;
  }
  function parCarburant(rels, carbs) {
    var m = {}; rels.forEach(function (r) { if (r.fin === '') return; var x = m[r.carburant_id] || (m[r.carburant_id] = { litres: 0, montant: 0 }); x.litres += num_(r.litres); x.montant += num_(r.montant); });
    return Object.keys(m).map(function (id) { var c = carbs.filter(function (x) { return x.id === id; })[0]; return { id: id, nom: c ? c.nom : '?', couleur: c ? c.couleur : '#888888', litres: round2_(m[id].litres), montant: round2_(m[id].montant) }; }).sort(function (a, b) { return b.litres - a.litres; });
  }
  function dashboard(u) {
    var today = Dates.today(); var debutMois = today.slice(0, 8) + '01'; var depuis = Dates.addDays(today, -13) < debutMois ? Dates.addDays(today, -13) : debutMois;
    var postes = Store.readWhile('Postes', function (p) { return p.jour >= depuis; });
    if (!staff(u)) postes = postes.filter(function (p) { return p.agent_id === u.id; });
    var jour = agreger(postes.filter(function (p) { return p.jour === today; })); var mois = agreger(postes.filter(function (p) { return p.jour >= debutMois; }));
    var serie = []; for (var i = 13; i >= 0; i -= 1) { var j = Dates.addDays(today, -i); var a = agreger(postes.filter(function (p) { return p.jour === j; })); serie.push({ jour: j, litres: a.litres, recu: a.recu }); }
    var out = { jour: jour, mois: mois, serie: serie, ouverts: Postes.ouverts().filter(function (p) { return staff(u) || p.agent_id === u.id; }).length, cuves: [], par_carburant: [], alertes: { cuves_bas: 0, stock_bas: 0, stock_rupture: 0, ecarts_caisse: 0, ecarts_cuve: 0 }, ecarts: [] };
    if (!staff(u)) return out;
    var carbs = Station.carburants(); var ids = {}; postes.filter(function (p) { return p.jour >= debutMois && clos(p); }).forEach(function (p) { ids[p.id] = 1; });
    out.par_carburant = parCarburant(Store.readWhile('Releves', function (r) { return r.jour >= Dates.addDays(debutMois, -1); }).filter(function (r) { return ids[r.poste_id]; }), carbs);
    out.cuves = Cuves.liste(u).map(function (c) { var f = carbs.filter(function (x) { return x.id === c.carburant_id; })[0]; c.carburant = f ? f.nom : ''; c.couleur = f ? f.couleur : '#888888'; return c; });
    var tc = num_(Params.get().tolerance_caisse); var flag = postes.filter(function (p) { return clos(p) && Math.abs(num_(p.ecart)) > tc; });
    out.ecarts = flag.slice(-5).reverse().map(Postes.typed);
    var al = Stock.alertes(); out.alertes = { cuves_bas: out.cuves.filter(function (c) { return c.bas; }).length, stock_bas: al.bas.length, stock_rupture: al.rupture.length, ecarts_caisse: flag.length, ecarts_cuve: out.cuves.filter(function (c) { return c.dernier && c.dernier.alerte; }).length };
    var cm = Store.readWhile('Mouvements', function (m) { return m.jour >= debutMois; }).filter(function (m) { return m.type === 'vente'; }); out.comptoir_mois = round2_(cm.reduce(function (s, m) { return s + -num_(m.qte) * num_(m.pu); }, 0));
    out.depenses_mois = round2_(Store.readWhile('Depenses', function (d) { return d.jour >= debutMois; }).reduce(function (s, d) { return s + num_(d.montant); }, 0));
    return out;
  }
  function rapport(u, o) {
    o = o || {}; var today = Dates.today(); var du = Dates.valid(o.du) ? o.du : today.slice(0, 8) + '01'; var au = Dates.valid(o.au) ? o.au : today;
    if (du > au) throw httpErr_('La date de début est après la date de fin'); if (Dates.diffDays(au, du) > 366) throw httpErr_('Période limitée à un an');
    var postes = Store.readWhile('Postes', function (p) { return p.jour >= du; }).filter(function (p) { return p.jour <= au && clos(p); }); var ids = {}; postes.forEach(function (p) { ids[p.id] = 1; });
    var carbs = Station.carburants(); var rels = Store.readWhile('Releves', function (r) { return r.jour >= Dates.addDays(du, -1); }).filter(function (r) { return ids[r.poste_id]; });
    var tot = agreger(postes); var tc = num_(Params.get().tolerance_caisse); var parAgent = {}; var parJour = {};
    postes.forEach(function (p) {
      var a = parAgent[p.agent_id] || (parAgent[p.agent_id] = { nom: p.agent_nom, postes: 0, litres: 0, attendu: 0, recu: 0, ecart: 0, alertes: 0 }); var x = agreger([p]);
      a.postes += 1; a.litres += x.litres; a.attendu += x.attendu; a.recu += x.recu; a.ecart += x.ecart; if (Math.abs(x.ecart) > tc) a.alertes += 1;
      (parJour[p.jour] = parJour[p.jour] || []).push(p);
    });
    var agents = Object.keys(parAgent).map(function (k) { var a = parAgent[k]; ['litres', 'attendu', 'recu', 'ecart'].forEach(function (f) { a[f] = round2_(a[f]); }); return a; }).sort(function (a, b) { return b.attendu - a.attendu; });
    var jours = Object.keys(parJour).sort().map(function (j) { var a = agreger(parJour[j]); return { jour: j, litres: a.litres, attendu: a.attendu, recu: a.recu, ecart: a.ecart }; });
    var cuveCarb = {}; Store.readTable('Cuves').forEach(function (c) { cuveCarb[c.id] = c.carburant_id; });
    var livs = Store.readTable('Livraisons').filter(function (l) { return l.jour >= du && l.jour <= au; }); var livTot = { n: livs.length, facture: 0, recu: 0, total: 0, paye: 0 };
    livs.forEach(function (l) { livTot.facture += num_(l.facture); livTot.recu += num_(l.recu); livTot.total += num_(l.total); livTot.paye += num_(l.paye); });
    Object.keys(livTot).forEach(function (k) { livTot[k] = round2_(livTot[k]); }); livTot.ecart = round2_(livTot.recu - livTot.facture);
    // coût moyen d'achat par carburant (livraisons de l'année précédant la fin de période)
    var cout = {}; Store.readTable('Livraisons').filter(function (l) { return l.jour <= au && l.jour >= Dates.addDays(au, -365) && num_(l.recu) > 0; }).forEach(function (l) { var f = cuveCarb[l.cuve_id]; var c = cout[f] || (cout[f] = { v: 0, t: 0 }); c.v += num_(l.recu); c.t += num_(l.total); });
    var parCarb = parCarburant(rels, carbs); var marge = 0; var margeConnue = parCarb.length > 0;
    parCarb.forEach(function (c) { var k = cout[c.id]; if (k && k.v > 0) { c.cout_moyen = round2_(k.t / k.v); c.marge = round2_(c.montant - c.litres * c.cout_moyen); marge += c.marge; } else { c.cout_moyen = null; c.marge = null; margeConnue = false; } });
    var jaug = Store.readTable('Jaugeages').filter(function (j) { return j.jour >= du && j.jour <= au; }); var jT = { n: jaug.length, ecart: round2_(jaug.reduce(function (s, j) { return s + num_(j.ecart); }, 0)), pertes: round2_(jaug.reduce(function (s, j) { return s + Math.min(0, num_(j.ecart)); }, 0)) };
    var mv = Store.readWhile('Mouvements', function (m) { return m.jour >= du; }).filter(function (m) { return m.jour <= au; }); var prods = {}; Store.readTable('Produits').forEach(function (p) { prods[p.id] = p; });
    var comptoir = { ca: 0, marge: 0, internes: 0, pertes: 0 };
    mv.forEach(function (m) { var q = -num_(m.qte); var cp = prods[m.produit_id] ? num_(prods[m.produit_id].prix_achat) : 0; if (m.type === 'vente') { comptoir.ca += q * num_(m.pu); comptoir.marge += q * (num_(m.pu) - cp); } else if (m.type === 'interne') comptoir.internes += q * cp; else if (m.type === 'perte') comptoir.pertes += q * cp; });
    Object.keys(comptoir).forEach(function (k) { comptoir[k] = round2_(comptoir[k]); });
    var dep = Store.readWhile('Depenses', function (d) { return d.jour >= du; }).filter(function (d) { return d.jour <= au; }); var depTotal = round2_(dep.reduce(function (s, d) { return s + num_(d.montant); }, 0)); var parDep = {}; dep.forEach(function (d) { parDep[d.categorie] = round2_((parDep[d.categorie] || 0) + num_(d.montant)); });
    return { du: du, au: au, total: tot, par_carburant: parCarb, agents: agents, jours: jours, livraisons: livTot, jaugeages: jT, comptoir: comptoir, depenses: depTotal, depenses_par_categorie: parDep,
      marge_carburant: parCarb.length ? round2_(marge) : null, marge_complete: margeConnue, resultat: round2_(marge + comptoir.marge - depTotal) };
  }
  // Pastilles du menu : postes ouverts, stock et cuves à surveiller.
  function badges(u) {
    var out = { postes: 0, stock: 0, cuves: 0 };
    out.postes = Postes.ouverts().filter(function (p) { return staff(u) || p.agent_id === u.id; }).length;
    if (staff(u)) { var a = Stock.alertes(); out.stock = a.rupture.length + a.bas.length; out.cuves = Cuves.liste(u).filter(function (c) { return c.bas || (c.dernier && c.dernier.alerte); }).length; }
    return out;
  }
  return { dashboard: dashboard, rapport: rapport, badges: badges };
})();
