/**
 * Démonstration en un clic : la station « DEMO » (données fictives datées de la semaine écoulée), reconstruite chaque jour à la première connexion
 * (la remise à zéro de la nuit). Comptes : demo (gérant), demo-chef (responsable), demo-pompiste (pompiste), mot de passe « demo ».
 * Ces comptes n'ouvrent QUE la station DEMO ; leurs vrais mots de passe sont aléatoires. Aucune donnée réelle n'y est jamais mise.
 */
var Demo = (function () {
  var CODE = 'DEMO'; var JOURS = 7; var MOT_DE_PASSE = 'demo';
  var COMPTES = { 'demo': 'admin', 'demo-chef': 'chef', 'demo-pompiste': 'agent' };
  var EMAILS = { admin: 'gerant@station-demo.dz', chef: 'responsable@station-demo.dz' };
  var AGENTS = ['Yacine B.', 'Sofiane M.', 'Karim H.'];

  function compte(email, password) { return Object.prototype.hasOwnProperty.call(COMPTES, String(email || '').trim().toLowerCase()) && String(password || '') === MOT_DE_PASSE; }
  function props() { return PropertiesService.getScriptProperties(); }
  function pret() { return props().getProperty('DEMO_JOUR') === Dates.today() && !!Tenants.find(CODE); }

  function ok_(token, fn) {
    var r = rpc(token, fn, Array.prototype.slice.call(arguments, 2));
    if (!r.ok) throw new Error('Démonstration (' + fn + ') : ' + r.error);
    return r.data;
  }
  function session_(email) { Store.setTenant('', ''); Tenants.use(CODE); return Auth.openSession(CODE, Agents.byEmail(email)).token; }

  function proprietaire_() {
    var tous = Store.withMaster(function () { return Agents.all(); });
    var o = tous.filter(function (a) { return a.actif === '1' && Tenants.isOwner(a); })[0];
    if (!o) throw httpErr_('La démonstration n\'est pas disponible');
    return o;
  }

  function construire_() {
    var owner = proprietaire_();
    if (Tenants.find(CODE)) Tenants.remove(owner, CODE, CODE);
    var mdp = function () { return Utilities.getUuid().replace(/-/g, '').slice(0, 14); };
    Tenants.create(owner, { code: CODE, nom: 'Station Démo', admin_email: EMAILS.admin, admin_nom: 'Gérant (démo)', admin_password: mdp(), statut: 'actif', fin_licence: '', vitrine: false });
    var g = session_(EMAILS.admin);
    var alea = 7; var rnd = function () { alea = (alea * 16807) % 2147483647; return alea / 2147483647; };
    var jourDe = function (d) { return Dates.addDays(Dates.today(), -d); };
    ok_(g, 'paramsSave', { adresse: 'Route nationale, Alger', tel: '0555 12 34 56', nif: '000112345678' });
    ok_(g, 'modeleAppliquer', 'standard', true);
    ok_(g, 'agentCreate', { nom: 'Nadia (responsable)', email: EMAILS.chef, password: mdp(), role: 'chef' });
    AGENTS.forEach(function (nom, i) { ok_(g, 'agentCreate', { nom: nom, email: 'pompiste' + (i + 1) + '@station-demo.dz', password: mdp(), role: 'agent', tel: '0661 00 1' + i + ' 22' }); });
    var naftal = ok_(g, 'fournisseurSave', { nom: 'Naftal', tel: '0770 00 00 00' });
    var cfg = ok_(g, 'configuration'); var prods = ok_(g, 'produits');
    var agents = ok_(g, 'agentsManage').filter(function (a) { return a.role === 'agent'; });
    var livrer = function (cuve, volume, taux) {
      var f = cfg.carburants.filter(function (x) { return x.id === cuve.carburant_id; })[0]; var recu = Math.round(volume * (1 - taux));
      ok_(g, 'livraisonCreer', { cuve_id: cuve.id, bl: 'BL-' + Math.floor(10000 + rnd() * 89999), fournisseur_id: naftal.id, facture: volume, recu: recu, cout: Math.round(f.prix * 0.78 * 100) / 100, paye: rnd() < 0.7 ? undefined : 0 });
    };
    try {
      for (var d = JOURS; d >= 0; d -= 1) {
        var base = -d * 86400000;
        CLOCK_.decalage = base + (d === 0 ? 0 : 5 * 3600000);
        if (d === JOURS) cfg.cuves.forEach(function (c) { livrer(c, Math.round(c.capacite * 0.8), 0); });
        else ok_(g, 'cuves').forEach(function (c) { if (c.niveau < 38) livrer(cfg.cuves.filter(function (x) { return x.id === c.id; })[0], Math.round((c.capacite * 0.88 - c.theorique) / 100) * 100, rnd() < 0.5 ? 0.002 : 0); });
        if (d === 0) continue;
        [[6, 14], [14, 22]].forEach(function (h, k) {
          var ag = agents[(d + k) % agents.length];
          CLOCK_.decalage = base + h[0] * 3600000; var gt = session_(ag.email);
          CLOCK_.decalage = base + h[0] * 3600000 + 600000;
          var op = ok_(gt, 'posteOuvrir', {});
          var fins = op.releves.map(function (r) { return { id: r.id, fin: Math.round((r.debut + Math.round((60 + rnd() * 340) * 10) / 10) * 100) / 100 }; });
          if (rnd() < 0.7) ok_(gt, 'stockMouvement', { produit_id: prods[Math.floor(rnd() * prods.length)].id, type: 'vente', qte: 1 + Math.floor(rnd() * 2) });
          CLOCK_.decalage = base + h[1] * 3600000 - 300000; gt = session_(ag.email); // la session de 6 h a expiré : le poste dure 8 h
          var comptoir = ok_(gt, 'mouvements', { du: jourDe(d) }).filter(function (m) { return m.type === 'vente' && m.ref === op.poste.num; }).reduce(function (s, m) { return s - m.qte * m.pu; }, 0);
          var carburant = fins.reduce(function (s, f, i) { return s + (f.fin - op.releves[i].debut) * op.releves[i].prix; }, 0);
          var manque = rnd() < 0.22 ? -Math.round(50 + rnd() * 700) : 0; var total = Math.round(carburant + comptoir) + manque;
          var carte = Math.round(total * 0.18); var bons = Math.round(total * 0.07);
          ok_(gt, 'posteCloturer', { poste_id: op.poste.id, releves: fins, especes: total - carte - bons, carte: carte, bons: bons, note: manque ? 'Manque constaté à la remise' : '' });
        });
        if (d % 3 === 0) {
          CLOCK_.decalage = base + 22.5 * 3600000;
          ok_(g, 'cuves').forEach(function (c, i) { var perte = (d === 6 && i === 0) ? -Math.round(c.capacite * 0.012) : -Math.round(rnd() * 25); ok_(g, 'jaugeageCreer', { cuve_id: c.id, mesure: c.theorique + perte, note: d === 6 && i === 0 ? 'Écart anormal à vérifier' : '' }); });
        }
        if (d === 5) { CLOCK_.decalage = base + 9 * 3600000; ok_(g, 'depenseSave', { categorie: 'Salaires', libelle: 'Salaires du mois', montant: 180000 }); ok_(g, 'depenseSave', { categorie: 'Électricité', libelle: 'Facture d\'électricité', montant: 24500 }); }
        if (d === 4) { CLOCK_.decalage = base + 9 * 3600000; prods.slice(0, 2).forEach(function (p) { ok_(g, 'stockMouvement', { produit_id: p.id, type: 'entree', qte: 12, pu: p.prix_achat }); }); }
      }
      // Aujourd'hui : un poste ouvert (en cours) et un produit sous le seuil.
      CLOCK_.decalage = 0;
      var gt0 = session_(agents[0].email); var lib = ok_(gt0, 'pistoletsLibres');
      ok_(gt0, 'posteOuvrir', { pistolets: lib.slice(0, Math.ceil(lib.length / 2)).map(function (n) { return n.id; }) });
      var bas = prods[1]; var st = ok_(g, 'produits').filter(function (p) { return p.id === bas.id; })[0];
      if (st.stock > 3) ok_(g, 'stockMouvement', { produit_id: bas.id, type: 'inventaire', qte: 3, note: 'Inventaire' });
    } finally { CLOCK_.decalage = 0; Store.reset(); Store.setTenant('', ''); }
  }

  // Prépare la station du jour si besoin (un seul constructeur à la fois), puis ouvre la session du compte demandé.
  function connecter(email) {
    email = String(email || '').trim().toLowerCase(); var role = COMPTES[email];
    if (!role) throw httpErr_('E-mail ou mot de passe incorrect');
    if (!pret()) {
      var p = props(); var v = Number(p.getProperty('DEMO_VERROU') || 0);
      if (Date.now() - v < 180000) throw httpErr_('La démonstration se prépare : réessayez dans une minute');
      p.setProperty('DEMO_VERROU', String(Date.now()));
      try { construire_(); p.setProperty('DEMO_JOUR', Dates.today()); } finally { p.setProperty('DEMO_VERROU', '0'); }
    }
    Store.setTenant('', ''); Tenants.use(CODE);
    var agent = Store.readTable('Agents').filter(function (a) { return a.actif === '1' && a.role === role; })[0];
    var rep = Auth.openSession(CODE, agent); Store.setTenant('', '');
    rep.code = CODE; return rep;
  }

  return { compte: compte, connecter: connecter, CODE: CODE };
})();
