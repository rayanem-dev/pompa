/** Installation, structure des onglets et modèles de station (petite, standard, grande). */
var Setup = (function () {
  // Prix indicatifs (dinar algérien) : à adapter dans Réglages. Cuve : [nom, carburant, capacité] ; pistolet : [pompe (0-based), carburant, cuve (0-based)].
  var PRIX = { 'Gasoil': 29.01, 'Essence super': 45.62, 'Essence sans plomb': 45.17 };
  var COULEURS = { 'Gasoil': '#1E5AA8', 'Essence super': '#F58220', 'Essence sans plomb': '#2E9E5B' };
  var MODELES = {
    petite: { nom: 'Petite station', emoji: '⛽', carburants: ['Gasoil', 'Essence sans plomb'], cuves: [['Cuve 1', 'Gasoil', 20000], ['Cuve 2', 'Essence sans plomb', 20000]], pompes: 1, pistolets: [[0, 'Gasoil', 0], [0, 'Essence sans plomb', 1]] },
    standard: { nom: 'Station standard', emoji: '⛽', carburants: ['Gasoil', 'Essence super', 'Essence sans plomb'], cuves: [['Cuve 1', 'Gasoil', 30000], ['Cuve 2', 'Essence super', 20000], ['Cuve 3', 'Essence sans plomb', 20000]],
      pompes: 2, pistolets: [[0, 'Gasoil', 0], [0, 'Essence super', 1], [1, 'Gasoil', 0], [1, 'Essence sans plomb', 2]] },
    grande: { nom: 'Grande station', emoji: '⛽', carburants: ['Gasoil', 'Essence super', 'Essence sans plomb'], cuves: [['Cuve 1', 'Gasoil', 30000], ['Cuve 2', 'Gasoil', 30000], ['Cuve 3', 'Essence super', 20000], ['Cuve 4', 'Essence sans plomb', 20000], ['Cuve 5', 'Essence sans plomb', 20000]],
      pompes: 4, pistolets: [[0, 'Gasoil', 0], [0, 'Essence super', 2], [1, 'Gasoil', 1], [1, 'Essence sans plomb', 3], [2, 'Gasoil', 0], [2, 'Essence sans plomb', 4], [3, 'Gasoil', 1], [3, 'Essence super', 2]] }
  };
  // Produits d'exemple : [nom, catégorie, unité, achat, vente, stock]
  var EXEMPLES = [['Huile moteur 5W30 (1 L)', 'huile', 'pce', 900, 1250, 24], ['Huile moteur 15W40 (5 L)', 'huile', 'pce', 3200, 4200, 8], ['Huile de boîte (1 L)', 'huile', 'pce', 800, 1100, 10], ['Filtre à huile', 'filtre', 'pce', 350, 600, 15], ['Filtre à air', 'filtre', 'pce', 500, 850, 10],
    ['Filtre à gasoil', 'filtre', 'pce', 650, 1000, 8], ['Liquide de refroidissement (5 L)', 'consommable', 'pce', 900, 1400, 12], ['Lave-glace (5 L)', 'consommable', 'pce', 300, 500, 14], ['Graisse (boîte)', 'consommable', 'boite', 400, 650, 10], ['Chiffons (lot)', 'consommable', 'pack', 120, 200, 20]];

  function tablesDe(principal) { return Object.keys(CFG.TABLES).filter(function (n) { return principal || CFG.TABLES_PRINCIPAL.indexOf(n) < 0; }); }
  // Crée les onglets manquants de l'espace courant (le classeur principal a en plus Clients et Prospects).
  function repairStructure() { tablesDe(!Store.tenantId()).forEach(function (n) { Store.sheet(n); }); }
  function readme() {
    var book = Store.ss(); if (book.getSheetByName('Lisez-moi')) return;
    var sh = book.insertSheet('Lisez-moi');
    sh.getRange(1, 1, 3, 1).setValues([['Pompa — ce classeur est la base de données de la station.'], ['Ne modifiez pas les onglets à la main : utilisez l\'application (risque de perte de données).'], ['Les montants sont en texte ; ne changez pas le format des cellules.']]);
  }
  // Premier lancement : crée le compte de l'éditeur (gérant du classeur principal).
  function install(email, password, nom) {
    Store.setTenant('', ''); Store.reset(); repairStructure();
    if (Agents.all().length) throw httpErr_('L\'application est déjà installée');
    var a = Agents.ensureAdmin(email, password, nom || 'Éditeur');
    readme();
    if (!Params.get().prestataire_nom) Params.set({ prestataire_nom: CFG.NOM });
    return a;
  }
  function installed() { return Store.withMaster(function () { return Agents.all().length > 0; }); }

  function modeles() { return Object.keys(MODELES).map(function (k) { var m = MODELES[k]; return { code: k, nom: m.nom, emoji: m.emoji, pompes: m.pompes, pistolets: m.pistolets.length, cuves: m.cuves.length, carburants: m.carburants }; }); }
  // Applique un modèle à la station courante (seulement si rien n'est encore configuré) ; produits d'exemple facultatifs.
  function appliquerModele(user, type, exemples) {
    var m = MODELES[type]; if (!m) throw httpErr_('Modèle de station invalide');
    if (Store.readTable('Pistolets').length || Store.readTable('Cuves').length) throw httpErr_('La station est déjà configurée : modifiez-la dans Réglages');
    var carbs = {}; var ordre = 0; var existants = Store.readTable('Carburants');
    var cNeufs = m.carburants.map(function (nom) { var e = existants.filter(function (x) { return x.nom === nom; })[0]; if (e) { carbs[nom] = e.id; return null; } ordre += 1; var c = { id: newId_('G'), nom: nom, prix: String(PRIX[nom]), couleur: COULEURS[nom], ordre: String(existants.length + ordre), actif: '1' }; carbs[nom] = c.id; return c; }).filter(Boolean);
    Store.append('Carburants', cNeufs);
    var cuves = m.cuves.map(function (c) { return { id: newId_('T'), nom: c[0], carburant_id: carbs[c[1]], capacite: String(c[2]), initial: '0', seuil: String(Math.round(c[2] * 0.15)), actif: '1' }; });
    Store.append('Cuves', cuves);
    var pompes = []; for (var i = 0; i < m.pompes; i += 1) pompes.push({ id: newId_('P'), nom: 'Pompe ' + (i + 1), actif: '1' });
    Store.append('Pompes', pompes);
    var pis = m.pistolets.map(function (x, i) { return { id: newId_('N'), pompe_id: pompes[x[0]].id, nom: x[1], carburant_id: carbs[x[1]], cuve_id: cuves[x[2]].id, indexe: '0', actif: '1' }; });
    Store.append('Pistolets', pis);
    Params.set({ modele: type, emoji: m.emoji });
    var n = 0; if (exemples && !Store.readTable('Produits').length) { EXEMPLES.forEach(function (e) { Stock.produitSave(user, { nom: e[0], categorie: e[1], unite: e[2], prix_achat: e[3], prix_vente: e[4], stock: e[5] }); n += 1; }); }
    return { modele: type, carburants: cNeufs.length, cuves: cuves.length, pompes: pompes.length, pistolets: pis.length, produits: n };
  }
  return { install: install, installed: installed, repairStructure: repairStructure, readme: readme, modeles: modeles, appliquerModele: appliquerModele, MODELES: MODELES };
})();
