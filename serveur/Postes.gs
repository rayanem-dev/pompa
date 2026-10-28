/**
 * Postes (équipes) des pompistes : ouverture avec les index de départ des pistolets, clôture avec les index de fin et l'argent remis.
 * Recette attendue = litres vendus × prix + ventes de produits faites au comptoir pendant le poste ; l'écart = remis − attendu (négatif = manque).
 * Les litres d'un poste clos sortent du stock théorique de la cuve du pistolet.
 */
var Postes = (function () {
  function staff(u) { return u && (u.role === 'admin' || u.role === 'chef'); }
  function typed(p) { var o = Object.assign({}, p); ['litres', 'comptoir', 'attendu', 'especes', 'carte', 'bons', 'ecart', 'trou'].forEach(function (k) { o[k] = num_(p[k]); }); o.remis = round2_(o.especes + o.carte + o.bons); return o; }
  function relTyped(r) { var o = Object.assign({}, r); ['prix', 'debut', 'litres', 'montant'].forEach(function (k) { o[k] = num_(r[k]); }); o.fin = r.fin === '' ? null : num_(r.fin); return o; }
  function numero(jour) {
    var pre = 'P' + jour.slice(2).replace(/-/g, '') + '-'; var max = 0;
    Store.tail('Postes', 80).forEach(function (p) { if (p.jour === jour && p.num.indexOf(pre) === 0) max = Math.max(max, Number(p.num.slice(pre.length)) || 0); });
    return pre + ('00' + (max + 1)).slice(-3);
  }
  function trouver(id) { return Store.readTable('Postes').filter(function (p) { return p.id === id; })[0] || null; }
  function relevesDe(p) { return Store.readWhile('Releves', function (r) { return r.jour >= Dates.addDays(p.jour, -1); }).filter(function (r) { return r.poste_id === p.id; }); }
  function ouverts() { return Store.readTable('Postes').filter(function (p) { return p.statut === 'ouvert'; }); }
  function comptoirDe(p) {
    return round2_(Store.readWhile('Mouvements', function (m) { return m.jour >= p.jour; }).filter(function (m) { return m.type === 'vente' && m.ref === p.num; }).reduce(function (s, m) { return s + -num_(m.qte) * num_(m.pu); }, 0));
  }
  function cash(o) { var out = {}; ['especes', 'carte', 'bons'].forEach(function (k) { var n = round2_(num_(o[k])); if (n < 0) throw httpErr_('Montant invalide : ' + k); out[k] = n; }); return out; }
  // Calcule litres, montants et écart à partir des index de fin fournis ({ id du relevé : index }).
  function calculer(releves, fins) {
    var litres = 0; var montant = 0; var rows = releves.map(function (r) {
      if (fins[r.id] === undefined || fins[r.id] === '' || fins[r.id] === null) throw httpErr_('Index de fin manquant : ' + r.nom);
      var fin = num_(fins[r.id]); var debut = num_(r.debut); if (fin < debut) throw httpErr_('Index de fin inférieur à l\'index de départ : ' + r.nom);
      var l = round2_(fin - debut); if (l > 200000) throw httpErr_('Volume invraisemblable : ' + r.nom); var m = round2_(l * num_(r.prix));
      litres += l; montant += m; return Object.assign({}, r, { fin: String(fin), litres: String(l), montant: String(m) });
    });
    return { rows: rows, litres: round2_(litres), montant: round2_(montant) };
  }

  function ouvrir(u, o) {
    o = o || {}; var jour = Dates.today();
    var agent = staff(u) && o.agent_id ? Agents.get(o.agent_id) : Agents.get(u.id); if (!agent || agent.actif !== '1') throw httpErr_('Pompiste introuvable');
    if (ouverts().some(function (p) { return p.agent_id === agent.id; })) throw httpErr_('Ce pompiste a déjà un poste ouvert');
    var prises = {}; ouverts().forEach(function (p) { relevesDe(p).forEach(function (r) { prises[r.pistolet_id] = p.agent_nom; }); });
    var cfg = Station.configuration(); var pompes = {}; cfg.pompes.forEach(function (x) { pompes[x.id] = x; }); var cuves = {}; cfg.cuves.forEach(function (x) { cuves[x.id] = x; }); var carbs = {}; cfg.carburants.forEach(function (x) { carbs[x.id] = x; });
    var dispo = cfg.pistolets.filter(function (n) { return n.actif && pompes[n.pompe_id] && pompes[n.pompe_id].actif && cuves[n.cuve_id] && cuves[n.cuve_id].actif; });
    if (!dispo.length) throw httpErr_('Aucun pistolet configuré : le gérant doit d\'abord créer les pompes et les pistolets');
    var choisis = Array.isArray(o.pistolets) && o.pistolets.length ? dispo.filter(function (n) { return o.pistolets.indexOf(n.id) >= 0; }) : dispo.filter(function (n) { return !prises[n.id]; });
    if (!choisis.length) throw httpErr_('Aucun pistolet libre : tous sont déjà pris par un autre poste');
    choisis.forEach(function (n) { if (prises[n.id]) throw httpErr_('Pistolet déjà pris par un autre poste : ' + n.nom + ' (' + prises[n.id] + ')'); });
    var debuts = o.debuts || {}; var trou = 0; var id = newId_('S'); var p = { id: id, num: numero(jour), jour: jour, agent_id: agent.id, agent_nom: agent.nom, ouvert_le: Dates.now(), ferme_le: '', statut: 'ouvert', litres: '0', comptoir: '0', attendu: '0', especes: '0', carte: '0', bons: '0', ecart: '0', trou: '0', note: '' };
    var rels = choisis.map(function (n) {
      var d = debuts[n.id] === undefined || debuts[n.id] === '' ? n.indexe : round2_(num_(debuts[n.id])); if (d < 0) throw httpErr_('Index de départ invalide : ' + n.nom);
      trou += d - n.indexe;
      return { id: newId_('R'), poste_id: id, jour: jour, date: '', pistolet_id: n.id, nom: pompes[n.pompe_id].nom + ' — ' + n.nom, carburant_id: n.carburant_id, cuve_id: n.cuve_id, prix: String(carbs[n.carburant_id].prix), debut: String(d), fin: '', litres: '0', montant: '0' };
    });
    p.trou = String(round2_(trou)); Store.append('Postes', p); Store.append('Releves', rels);
    return { poste: typed(p), releves: rels.map(relTyped) };
  }

  function cloturer(u, o) {
    o = o || {}; var p = trouver(o.poste_id); if (!p) throw httpErr_('Poste introuvable'); if (p.statut !== 'ouvert') throw httpErr_('Ce poste est déjà clôturé');
    if (!staff(u) && p.agent_id !== u.id) throw httpErr_('Accès refusé : ce n\'est pas votre poste', 'FORBIDDEN');
    var fins = {}; (o.releves || []).forEach(function (r) { fins[r.id] = r.fin; });
    var rels = relevesDe(p); var calc = calculer(rels, fins); var c = cash(o); var now = Dates.now();
    var comptoir = comptoirDe(p); var attendu = round2_(calc.montant + comptoir); var remis = round2_(c.especes + c.carte + c.bons);
    calc.rows.forEach(function (r) { r.date = now; });
    Store.upsertMany('Releves', calc.rows);
    var pistolets = Store.readTable('Pistolets'); var maj = [];
    calc.rows.forEach(function (r) { var n = pistolets.filter(function (x) { return x.id === r.pistolet_id; })[0]; if (n) { n.indexe = r.fin; maj.push(n); } });
    Store.upsertMany('Pistolets', maj);
    p.statut = 'clos'; p.ferme_le = now; p.litres = String(calc.litres); p.comptoir = String(comptoir); p.attendu = String(attendu); p.especes = String(c.especes); p.carte = String(c.carte); p.bons = String(c.bons); p.ecart = String(round2_(remis - attendu)); p.note = clip_(o.note, 300);
    Store.upsert('Postes', p);
    return { poste: typed(p), releves: calc.rows.map(relTyped) };
  }

  // Correction d'un poste clos par le gérant ou le responsable (erreur de saisie) : mêmes calculs, trace dans la note.
  function corriger(u, id, o) {
    o = o || {}; var p = trouver(id); if (!p) throw httpErr_('Poste introuvable'); if (p.statut !== 'clos') throw httpErr_('Seul un poste clôturé peut être corrigé');
    var rels = relevesDe(p); var fins = {}; rels.forEach(function (r) { fins[r.id] = r.fin; }); (o.releves || []).forEach(function (r) { if (r.fin !== undefined && r.fin !== '') fins[r.id] = r.fin; });
    var calc = calculer(rels, fins); var c = { especes: o.especes === undefined ? p.especes : o.especes, carte: o.carte === undefined ? p.carte : o.carte, bons: o.bons === undefined ? p.bons : o.bons }; c = cash(c);
    var pistolets = Store.readTable('Pistolets'); var maj = [];
    calc.rows.forEach(function (r, i) { var n = pistolets.filter(function (x) { return x.id === r.pistolet_id; })[0]; if (n && num_(n.indexe) === num_(rels[i].fin)) { n.indexe = r.fin; maj.push(n); } });
    Store.upsertMany('Releves', calc.rows); Store.upsertMany('Pistolets', maj);
    var comptoir = comptoirDe(p); var attendu = round2_(calc.montant + comptoir);
    p.litres = String(calc.litres); p.comptoir = String(comptoir); p.attendu = String(attendu); p.especes = String(c.especes); p.carte = String(c.carte); p.bons = String(c.bons); p.ecart = String(round2_(c.especes + c.carte + c.bons - attendu));
    var motif = clip_(o.note, 120); p.note = clip_((p.note ? p.note + ' | ' : '') + 'Corrigé par ' + u.nom + (motif ? ' : ' + motif : ''), 300);
    Store.upsert('Postes', p);
    return { poste: typed(p), releves: calc.rows.map(relTyped) };
  }

  // Annule un poste ouvert par erreur (aucune vente enregistrée).
  function annuler(u, id, motif) {
    var p = trouver(id); if (!p) throw httpErr_('Poste introuvable'); if (p.statut !== 'ouvert') throw httpErr_('Seul un poste ouvert peut être annulé');
    motif = clip_(motif, 200); if (motif.length < 3) throw httpErr_('Indiquez le motif de l\'annulation');
    Store.writeTable('Releves', Store.readTable('Releves').filter(function (r) { return r.poste_id !== id; }));
    p.statut = 'annule'; p.ferme_le = Dates.now(); p.note = clip_('Annulé par ' + u.nom + ' : ' + motif, 300); Store.upsert('Postes', p);
    return typed(p);
  }

  function liste(u, o) {
    o = o || {}; var today = Dates.today(); var du = Dates.valid(o.du) ? o.du : Dates.addDays(today, -6); var au = Dates.valid(o.au) ? o.au : today;
    var rows = Store.readWhile('Postes', function (p) { return p.jour >= du; }).filter(function (p) { return p.jour <= au; });
    if (!staff(u)) rows = rows.filter(function (p) { return p.agent_id === u.id; }); else if (o.agent_id) rows = rows.filter(function (p) { return p.agent_id === o.agent_id; });
    if (o.statut) rows = rows.filter(function (p) { return p.statut === o.statut; });
    // les postes encore ouverts d'un jour précédent restent visibles
    if (!o.statut && !o.du) ouverts().forEach(function (p) { if (p.jour < du && (staff(u) || p.agent_id === u.id) && !rows.some(function (x) { return x.id === p.id; })) rows.unshift(p); });
    return rows.reverse().slice(0, 400).map(typed);
  }
  function get(u, id) {
    var p = trouver(id); if (!p) throw httpErr_('Poste introuvable');
    if (!staff(u) && p.agent_id !== u.id) throw httpErr_('Accès refusé', 'FORBIDDEN');
    return { poste: typed(p), releves: relevesDe(p).map(relTyped) };
  }
  // Poste ouvert de l'utilisateur (écran d'accueil du pompiste) et pistolets encore libres.
  function courant(u) {
    var p = ouverts().filter(function (x) { return x.agent_id === u.id; })[0];
    return p ? { poste: typed(p), releves: relevesDe(p).map(relTyped) } : { poste: null, releves: [] };
  }
  function libres() {
    var prises = {}; ouverts().forEach(function (p) { relevesDe(p).forEach(function (r) { prises[r.pistolet_id] = p.agent_nom; }); });
    var cfg = Station.configuration(); var pompes = {}; cfg.pompes.forEach(function (x) { pompes[x.id] = x; }); var cuves = {}; cfg.cuves.forEach(function (x) { cuves[x.id] = x; }); var carbs = {}; cfg.carburants.forEach(function (x) { carbs[x.id] = x; });
    return cfg.pistolets.filter(function (n) { return n.actif && pompes[n.pompe_id] && pompes[n.pompe_id].actif && cuves[n.cuve_id] && cuves[n.cuve_id].actif; }).map(function (n) {
      return { id: n.id, nom: pompes[n.pompe_id].nom + ' — ' + n.nom, carburant: carbs[n.carburant_id] ? carbs[n.carburant_id].nom : '', couleur: carbs[n.carburant_id] ? carbs[n.carburant_id].couleur : '', prix: carbs[n.carburant_id] ? carbs[n.carburant_id].prix : 0, indexe: n.indexe, pris_par: prises[n.id] || '' };
    });
  }
  return { ouvrir: ouvrir, cloturer: cloturer, corriger: corriger, annuler: annuler, liste: liste, get: get, courant: courant, libres: libres, typed: typed, relTyped: relTyped, trouver: trouver, ouverts: ouverts };
})();
