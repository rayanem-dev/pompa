const test = require('node:test');
const assert = require('node:assert');
const { creer } = require(process.env.POMPA_BACKEND === 'php' ? './aide-php' : './aide');
const app = creer(); const { call, run, ok, fail, env } = app; const T = {};
const cuve = (nom) => ok(call(T.g, 'cuves')).find((c) => c.nom === nom);
const cfg = () => ok(call(T.g, 'configuration'));
const prod = (nom) => ok(call(T.g, 'produits')).find((p) => p.nom === nom);
const fins = (op, ajout) => op.releves.map((r) => ({ id: r.id, fin: r.debut + ajout }));

test('installation et modèle « station standard »', () => {
  run("Setup.install('g@s.dz', 'gerantpw12', 'Gérant')"); run("Params.set({ prestataire_nom: 'STATION TEST' })");
  T.g = ok(call(null, 'login', 'g@s.dz', 'gerantpw12', '')).token;
  fail(call(T.g, 'modeleAppliquer', 'inconnu'), /invalide/);
  const r = ok(call(T.g, 'modeleAppliquer', 'standard', true));
  assert.deepStrictEqual([r.carburants, r.cuves, r.pompes, r.pistolets, r.produits], [3, 3, 2, 4, 10]);
  fail(call(T.g, 'modeleAppliquer', 'standard', true), /déjà configurée/);
  const me = ok(call(T.g, 'me')); assert.strictEqual(me.params.modele, 'standard'); assert.strictEqual(me.config.pistolets.length, 4);
  assert.deepStrictEqual(ok(call(T.g, 'modeles')).map((m) => m.code), ['petite', 'standard', 'grande']);
});

test('équipe : profils et droits', () => {
  ok(call(T.g, 'agentCreate', { nom: 'Yacine Pompiste', email: 'yacine@s.dz', password: 'yacinepw12', role: 'agent' }));
  ok(call(T.g, 'agentCreate', { nom: 'Sofiane Pompiste', email: 'sofiane@s.dz', password: 'sofianepw1', role: 'agent' }));
  ok(call(T.g, 'agentCreate', { nom: 'Nadia Responsable', email: 'nadia@s.dz', password: 'nadiapw123', role: 'chef' }));
  fail(call(T.g, 'agentCreate', { nom: 'Xavier', email: 'x@s.dz', password: 'xxxxxxxx1', role: 'livreur' }), /Profil invalide/);
  fail(call(T.g, 'agentCreate', { nom: 'Doublon', email: 'YACINE@s.dz', password: 'xxxxxxxx1' }), /déjà utilisé/);
  T.y = ok(call(null, 'login', 'yacine@s.dz', 'yacinepw12', '')).token; T.s = ok(call(null, 'login', 'sofiane@s.dz', 'sofianepw1', '')).token; T.c = ok(call(null, 'login', 'nadia@s.dz', 'nadiapw123', '')).token;
  ['agentsManage', 'rapport', 'cuves', 'livraisons', 'fournisseurs', 'depenses', 'alertes'].forEach((f) => fail(call(T.y, f, {}), /refusé/));
  ['paramsSave', 'cuveSave', 'carburantSave', 'pistoletSave', 'jaugeageCreer', 'livraisonCreer', 'depenseSave'].forEach((f) => fail(call(T.y, f, {}), /refusé/));
  fail(call(T.c, 'agentsManage'), /refusé/); fail(call(T.c, 'cuveSave', {}), /refusé/); ok(call(T.c, 'cuves'));
  assert.ok(!('prix_achat' in ok(call(T.y, 'produits'))[0])); assert.ok('prix_achat' in ok(call(T.c, 'produits'))[0]);
  fail(call(T.y, 'stockMouvement', { produit_id: prod('Filtre à air').id, type: 'entree', qte: 5 }), /refusé/);
});

test('livraisons de carburant : validations, écart facturé / reçu, stock théorique', () => {
  const fo = ok(call(T.g, 'fournisseurSave', { nom: 'Naftal', tel: '0770' })); T.fo = fo;
  const c1 = cuve('Cuve 1'); const c2 = cuve('Cuve 2');
  fail(call(T.g, 'livraisonCreer', { cuve_id: c1.id, facture: 10000 }), /bon de livraison/);
  fail(call(T.g, 'livraisonCreer', { cuve_id: c1.id, bl: 'BL1', facture: 0 }), /facturé invalide/);
  fail(call(T.g, 'livraisonCreer', { cuve_id: c1.id, bl: 'BL1', facture: 99999 }), /ne peut pas contenir/);
  fail(call(T.g, 'livraisonCreer', { cuve_id: 'inconnue', bl: 'BL1', facture: 1000 }), /Cuve introuvable/);
  const l = ok(call(T.g, 'livraisonCreer', { cuve_id: c1.id, bl: 'BL-100', fournisseur_id: fo.id, facture: 20000, recu: 19950, cout: 22.5, paye: 100000 }));
  assert.strictEqual(l.ecart, -50); assert.strictEqual(l.total, 450000); assert.strictEqual(l.reste, 350000);
  ok(call(T.c, 'livraisonCreer', { cuve_id: c2.id, bl: 'BL-101', fournisseur_id: fo.id, facture: 15000, cout: 36 }));
  ok(call(T.g, 'livraisonCreer', { cuve_id: cuve('Cuve 3').id, bl: 'BL-102', facture: 15000, fournisseur_nom: 'Autre', cout: 35, paye: 0 }));
  assert.strictEqual(cuve('Cuve 1').theorique, 19950); assert.strictEqual(cuve('Cuve 2').theorique, 15000);
  assert.strictEqual(cuve('Cuve 1').niveau, 66.5);
  assert.strictEqual(ok(call(T.g, 'fournisseurs')).find((f) => f.id === fo.id).dette, 350000 + 540000 - 540000 + 0);
  const p = ok(call(T.g, 'livraisonPayer', l.id, 50000)); assert.strictEqual(p.reste, 300000); fail(call(T.g, 'livraisonPayer', l.id, 999999999), /Montant invalide/);
  fail(call(T.g, 'fournisseurDelete', fo.id), /livraisons enregistrées/);
  assert.strictEqual(ok(call(T.g, 'livraisons', {})).length, 3);
});

test('postes : ouverture, conflits de pistolets, clôture, écart de caisse', () => {
  const libres = ok(call(T.y, 'pistoletsLibres')); assert.strictEqual(libres.length, 4); assert.ok(libres.every((n) => !n.pris_par));
  fail(call(T.y, 'posteCloturer', { poste_id: 'x' }), /Poste introuvable/);
  const a = libres.filter((n) => /Pompe 1/.test(n.nom)).map((n) => n.id);
  const op = ok(call(T.y, 'posteOuvrir', { pistolets: a, debuts: {} })); T.opY = op;
  assert.strictEqual(op.releves.length, 2); assert.strictEqual(op.poste.statut, 'ouvert'); assert.match(op.poste.num, /^P\d{6}-001$/);
  fail(call(T.y, 'posteOuvrir', {}), /déjà un poste ouvert/);
  assert.ok(ok(call(T.s, 'pistoletsLibres')).filter((n) => n.pris_par === 'Yacine Pompiste').length === 2);
  fail(call(T.s, 'posteOuvrir', { pistolets: a }), /déjà pris par un autre poste : .*Yacine/);
  const op2 = ok(call(T.s, 'posteOuvrir', {})); assert.strictEqual(op2.releves.length, 2, 'par défaut : les pistolets libres'); T.opS = op2;
  assert.strictEqual(ok(call(T.y, 'posteCourant')).poste.id, op.poste.id);
  fail(call(T.y, 'posteCloturer', { poste_id: op.poste.id, releves: [{ id: op.releves[0].id, fin: 100 }], especes: 0 }), /Index de fin manquant/);
  fail(call(T.y, 'posteCloturer', { poste_id: op.poste.id, releves: fins(op, -5), especes: 0 }), /inférieur/);
  fail(call(T.s, 'posteCloturer', { poste_id: op.poste.id, releves: fins(op, 100), especes: 0 }), /pas votre poste/);
  fail(call(T.y, 'posteCloturer', { poste_id: op.poste.id, releves: fins(op, 100), especes: -1 }), /Montant invalide/);
  // 100 L par pistolet : prix gasoil 29,01 et super 45,62
  const attendu = Math.round((100 * 29.01 + 100 * 45.62) * 100) / 100;
  const r = ok(call(T.y, 'posteCloturer', { poste_id: op.poste.id, releves: fins(op, 100), especes: 6000, carte: 1000, bons: 500, note: 'RAS' }));
  assert.strictEqual(r.poste.statut, 'clos'); assert.strictEqual(r.poste.litres, 200); assert.strictEqual(r.poste.attendu, attendu); assert.strictEqual(r.poste.ecart, Math.round((7500 - attendu) * 100) / 100);
  fail(call(T.y, 'posteCloturer', { poste_id: op.poste.id, releves: fins(op, 100), especes: 0 }), /déjà clôturé/);
  assert.strictEqual(cuve('Cuve 1').theorique, 19950 - 100); assert.strictEqual(cuve('Cuve 2').theorique, 15000 - 100);
  assert.ok(ok(call(T.g, 'configuration')).pistolets.filter((n) => n.indexe === 100).length === 2);
  T.attendu = attendu;
});

test('ventes au comptoir rattachées au poste : recette attendue et stock', () => {
  const huile = prod('Huile moteur 5W30 (1 L)'); const avant = huile.stock; assert.strictEqual(avant, 24);
  const v0 = ok(call(T.y, 'stockMouvement', { produit_id: huile.id, type: 'vente', qte: 1 })); assert.strictEqual(v0.stock, 23);
  assert.strictEqual(ok(call(T.y, 'mouvements', {}))[0].ref, '', 'sans poste ouvert : pas de rattachement');
  const op = ok(call(T.y, 'posteOuvrir', {})); assert.strictEqual(op.releves.length, 2, 'seuls les pistolets libres');
  assert.strictEqual(op.poste.trou, 0);
  ok(call(T.y, 'stockMouvement', { produit_id: huile.id, type: 'vente', qte: 2 }));
  const m = ok(call(T.y, 'mouvements', {}))[0]; assert.strictEqual(m.ref, op.poste.num); assert.strictEqual(m.qte, -2); assert.strictEqual(m.pu, 1250);
  fail(call(T.y, 'stockMouvement', { produit_id: huile.id, type: 'vente', qte: 99 }), /Stock insuffisant/);
  fail(call(T.y, 'stockMouvement', { produit_id: huile.id, type: 'vente', qte: 1.5 }), /entière/);
  assert.strictEqual(ok(call(T.y, 'stockMouvement', { produit_id: huile.id, type: 'vente', qte: 1, pu: 1 })).stock, 20, 'un pompiste ne peut pas changer le prix');
  assert.strictEqual(ok(call(T.y, 'mouvements', {}))[0].pu, 1250);
  const r = ok(call(T.y, 'posteCloturer', { poste_id: op.poste.id, releves: fins(op, 10), especes: 0 }));
  const carb = 10 * 29.01 + 10 * 45.62; assert.strictEqual(r.poste.comptoir, 3 * 1250); assert.strictEqual(r.poste.attendu, Math.round((carb + 3750) * 100) / 100);
  T.opY2 = op; T.huile = huile;
});

test('stock : entrées, coût moyen, inventaire, pertes et alertes', () => {
  const f = prod('Filtre à air'); assert.strictEqual(f.stock, 10);
  const e = ok(call(T.c, 'stockMouvement', { produit_id: f.id, type: 'entree', qte: 10, pu: 600 })); assert.strictEqual(e.stock, 20); assert.strictEqual(e.prix_achat, 550); // (10×500 + 10×600) / 20
  assert.strictEqual(ok(call(T.c, 'stockMouvement', { produit_id: f.id, type: 'perte', qte: 2, note: 'cassés' })).stock, 18);
  assert.strictEqual(ok(call(T.c, 'stockMouvement', { produit_id: f.id, type: 'interne', qte: 1 })).stock, 17);
  assert.strictEqual(ok(call(T.c, 'stockMouvement', { produit_id: f.id, type: 'inventaire', qte: 4, note: 'comptage' })).stock, 4);
  assert.strictEqual(ok(call(T.c, 'stockMouvement', { produit_id: f.id, type: 'ajustement', qte: -1 })).stock, 3);
  fail(call(T.c, 'stockMouvement', { produit_id: f.id, type: 'perte', qte: 50 }), /Stock insuffisant/);
  fail(call(T.c, 'stockMouvement', { produit_id: f.id, type: 'magie', qte: 1 }), /inconnue/); fail(call(T.c, 'stockMouvement', { produit_id: f.id, type: 'entree', qte: 0 }), /Quantité invalide/);
  const al = ok(call(T.c, 'alertes')); assert.ok(al.bas.some((x) => x.nom === 'Filtre à air')); assert.strictEqual(al.rupture.length, 0);
  const p = ok(call(T.g, 'produitSave', { nom: 'Bougie', categorie: 'consommable', unite: 'pce', prix_achat: 100, prix_vente: 180, stock: 7, seuil: 2 })); assert.strictEqual(p.stock, 7);
  fail(call(T.g, 'produitSave', { nom: 'bougie', prix_vente: 1 }), /existe déjà/); fail(call(T.g, 'produitSave', { nom: 'B' }), /Nom du produit/);
  assert.strictEqual(ok(call(T.g, 'produitArchiver', p.id, false)).actif, false); assert.ok(!ok(call(T.g, 'produits')).some((x) => x.id === p.id)); assert.ok(ok(call(T.g, 'produits', { tous: true })).some((x) => x.id === p.id));
  assert.ok(ok(call(T.c, 'mouvements', { produit_id: f.id })).length >= 5);
});

test('index de départ différent de l\'index enregistré : le « trou » est signalé', () => {
  const lib = ok(call(T.y, 'pistoletsLibres')); const n = lib[0]; const d = {}; d[n.id] = n.indexe + 40;
  const op = ok(call(T.y, 'posteOuvrir', { debuts: d })); assert.strictEqual(op.poste.trou, 40);
  assert.strictEqual(op.releves.find((r) => r.pistolet_id === n.id).debut, n.indexe + 40);
  ok(call(T.c, 'posteAnnuler', op.poste.id, 'ouvert par erreur')); fail(call(T.c, 'posteAnnuler', op.poste.id, 'encore'), /Seul un poste ouvert/);
  assert.strictEqual(ok(call(T.y, 'posteCourant')).poste, null);
  fail(call(T.y, 'posteAnnuler', op.poste.id, 'moi'), /refusé/); fail(call(T.c, 'posteAnnuler', T.opY.poste.id, 'x'), /Indiquez le motif|Seul un poste ouvert/);
});

test('correction d\'un poste clôturé (gérant ou responsable) et droits de consultation', () => {
  fail(call(T.y, 'posteCorriger', T.opY.poste.id, {}), /refusé/);
  const rel = ok(call(T.c, 'poste', T.opY.poste.id)).releves;
  const c = ok(call(T.c, 'posteCorriger', T.opY.poste.id, { releves: rel.map((r) => ({ id: r.id, fin: r.debut + 120 })), especes: 8000, note: 'faute de frappe' }));
  assert.strictEqual(c.poste.litres, 240); assert.match(c.poste.note, /Corrigé par Nadia Responsable : faute de frappe/);
  assert.strictEqual(c.poste.attendu, Math.round((120 * 29.01 + 120 * 45.62) * 100) / 100); assert.strictEqual(c.poste.especes, 8000);
  assert.strictEqual(cuve('Cuve 1').theorique, 19950 - 120 - 10, 'la cuve suit la correction');
  fail(call(T.c, 'posteCorriger', T.opS.poste.id, {}), /Seul un poste clôturé/);
  fail(call(T.s, 'poste', T.opY.poste.id), /refusé/); assert.ok(ok(call(T.y, 'postes', {})).every((p) => p.agent_nom === 'Yacine Pompiste'));
  assert.ok(ok(call(T.c, 'postes', {})).length >= 3);
});

test('jaugeage : écart avec le stock théorique, remise à zéro de la référence, alertes', () => {
  const c1 = cuve('Cuve 1'); const th = c1.theorique;
  fail(call(T.g, 'jaugeageCreer', { cuve_id: c1.id, mesure: 999999 }), /dépasse la capacité/); fail(call(T.g, 'jaugeageCreer', { cuve_id: c1.id }), /invalide/);
  const j = ok(call(T.c, 'jaugeageCreer', { cuve_id: c1.id, mesure: th - 120, note: 'jauge du soir' })); assert.strictEqual(j.ecart, -120); assert.strictEqual(j.theorique, th);
  const apres = cuve('Cuve 1'); assert.strictEqual(apres.theorique, th - 120, 'le jaugeage devient la nouvelle référence'); assert.strictEqual(apres.dernier.alerte, true, 'plus de 50 L d\'écart');
  env.decalage += 60000; // l'horloge avance (les événements sont ordonnés à la seconde près)
  const op = ok(call(T.s, 'posteCourant')); ok(call(T.s, 'posteCloturer', { poste_id: op.poste.id, releves: fins(op, 50), especes: 0 }));
  env.decalage += 60000;
  assert.strictEqual(cuve('Cuve 1').theorique, th - 120 - 50, 'seules les ventes après le jaugeage comptent');
  ok(call(T.g, 'livraisonCreer', { cuve_id: c1.id, bl: 'BL-200', facture: 5000, cout: 22 })); assert.strictEqual(cuve('Cuve 1').theorique, th - 170 + 5000);
  assert.strictEqual(ok(call(T.c, 'jaugeages', {})).length, 1);
  assert.ok(ok(call(T.g, 'badges')).cuves >= 1);
});

test('rapports et tableau de bord : cohérence des totaux', () => {
  const r = ok(call(T.g, 'rapport', {})); const sum = (k) => Math.round(r.agents.reduce((s, a) => s + a[k], 0) * 100) / 100;
  assert.strictEqual(r.total.postes, 3 + 0); assert.strictEqual(r.total.litres, sum('litres')); assert.strictEqual(r.total.attendu, sum('attendu')); assert.strictEqual(r.total.recu, sum('recu'));
  assert.strictEqual(r.par_carburant.reduce((s, c) => s + c.litres, 0), r.total.litres);
  assert.strictEqual(r.livraisons.n, 4); assert.strictEqual(r.livraisons.ecart, -50); assert.strictEqual(r.jaugeages.n, 1); assert.strictEqual(r.jaugeages.pertes, -120);
  assert.ok(r.comptoir.ca >= 3750 && r.comptoir.marge > 0); assert.ok(r.par_carburant.every((c) => c.cout_moyen > 0 && c.marge !== null)); assert.strictEqual(r.marge_complete, true);
  fail(call(T.g, 'rapport', { du: '2026-05-02', au: '2026-05-01' }), /début est après/); fail(call(T.g, 'rapport', { du: '2020-01-01', au: '2026-01-01' }), /un an/);
  const d = ok(call(T.g, 'dashboard')); assert.strictEqual(d.cuves.length, 3); assert.ok(d.cuves.every((c) => c.carburant)); assert.strictEqual(d.mois.postes, 3);
  assert.strictEqual(d.jour.postes, 3); assert.ok(d.alertes.ecarts_cuve >= 1 && d.alertes.stock_bas >= 1);
  const dp = ok(call(T.y, 'dashboard')); assert.strictEqual(dp.cuves.length, 0); assert.strictEqual(dp.mois.postes, 2, 'le pompiste ne voit que ses postes');
});

test('dépenses', () => {
  fail(call(T.g, 'depenseSave', { libelle: 'x', montant: 0 }), /Montant invalide/); fail(call(T.g, 'depenseSave', { libelle: 'x', montant: 5 }), /Libellé/);
  const d = ok(call(T.g, 'depenseSave', { categorie: 'Électricité', libelle: 'Facture', montant: 12000 })); assert.strictEqual(d.montant, 12000);
  assert.strictEqual(ok(call(T.g, 'depenses', {})).length, 1); assert.strictEqual(ok(call(T.g, 'rapport', {})).depenses, 12000);
  ok(call(T.g, 'depenseDelete', d.id)); assert.strictEqual(ok(call(T.g, 'depenses', {})).length, 0);
});

test('configuration : carburants, cuves, pompes, pistolets (archivage des éléments utilisés)', () => {
  fail(call(T.g, 'carburantSave', { nom: 'Gasoil', prix: 30 }), /existe déjà/); fail(call(T.g, 'carburantSave', { nom: 'GPL', prix: 0 }), /Prix invalide/);
  const gpl = ok(call(T.g, 'carburantSave', { nom: 'GPL', prix: 9, couleur: '#123456' })); assert.strictEqual(gpl.couleur, '#123456');
  const gasoil = cfg().carburants.find((c) => c.nom === 'Gasoil'); assert.strictEqual(ok(call(T.g, 'carburantSave', { id: gasoil.id, nom: 'Gasoil', prix: 31.5 })).prix, 31.5);
  assert.strictEqual(ok(call(T.g, 'carburantDelete', gpl.id)).supprime, gpl.id); assert.strictEqual(ok(call(T.g, 'carburantDelete', gasoil.id)).archive, gasoil.id);
  ok(call(T.g, 'carburantSave', { id: gasoil.id, nom: 'Gasoil', prix: 29.01, actif: true }));
  fail(call(T.g, 'cuveSave', { nom: 'C', carburant_id: gasoil.id, capacite: 100, initial: 500 }), /Volume initial invalide/);
  const nc = ok(call(T.g, 'cuveSave', { nom: 'Cuve 9', carburant_id: gasoil.id, capacite: 10000, initial: 1000, seuil: 500 })); assert.strictEqual(cuve('Cuve 9').theorique, 1000);
  const pp = ok(call(T.g, 'pompeSave', { nom: 'Pompe 9' }));
  fail(call(T.g, 'pistoletSave', { nom: 'X', pompe_id: pp.id, cuve_id: nc.id, carburant_id: cfg().carburants.find((c) => c.nom === 'Essence super').id }), /ne contient pas ce carburant/);
  const pi = ok(call(T.g, 'pistoletSave', { nom: 'Gasoil 9', pompe_id: pp.id, cuve_id: nc.id, indexe: 500 })); assert.strictEqual(pi.indexe, 500);
  assert.strictEqual(ok(call(T.g, 'pistoletDelete', pi.id)).supprime, pi.id); assert.strictEqual(ok(call(T.g, 'pompeDelete', pp.id)).supprime, pp.id); assert.strictEqual(ok(call(T.g, 'cuveDelete', nc.id)).supprime, nc.id);
  const usedC = cuve('Cuve 1'); assert.strictEqual(ok(call(T.g, 'cuveDelete', usedC.id)).archive, usedC.id); assert.ok(!ok(call(T.g, 'cuves')).some((c) => c.id === usedC.id), 'une cuve archivée disparaît de la liste');
  ok(call(T.g, 'cuveSave', { id: usedC.id, nom: 'Cuve 1', carburant_id: usedC.carburant_id, capacite: usedC.capacite, seuil: usedC.seuil, actif: true }));
});

test('réglages de la station', () => {
  fail(call(T.g, 'paramsSave', { prestataire_nom: 'A' }), /Nom de la station/); fail(call(T.g, 'paramsSave', { tolerance_caisse: -5 }), /invalide/);
  const p = ok(call(T.g, 'paramsSave', { adresse: 'Route 1', tolerance_cuve: 80, tolerance_caisse: 200, stock_negatif: true })); assert.strictEqual(p.tolerance_cuve, '80'); assert.strictEqual(p.stock_negatif, '1');
  ok(call(T.g, 'paramsSave', { stock_negatif: false }));
  fail(call(T.g, 'paramsSave', { devise: '' }), /Devise/);
});

test('sessions : jeton inconnu, déconnexion', () => {
  fail(call('faux-jeton', 'dashboard'), /Session expirée/); fail(call(null, 'dashboard'), /Session expirée/);
  const t = ok(call(null, 'login', 'g@s.dz', 'gerantpw12', '')).token; ok(call(t, 'logout')); ok(call(t, 'dashboard'));
  void env;
});
