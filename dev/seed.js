// Données de démonstration : l'éditeur (compte suprême) et trois stations types avec deux semaines d'activité (postes, livraisons, jaugeages, comptoir).
'use strict';
const DEMO = { editeur: { email: 'admin@pompa.local', mot_de_passe: 'pompa1234' }, mot_de_passe_stations: 'demo1234' };
const STATIONS = [
  { code: 'ALAMAL', nom: 'Station Al Amal', modele: 'standard', email: 'gerant@alamal.dz', ville: 'Alger', agents: ['Yacine B.', 'Sofiane M.', 'Karim H.'] },
  { code: 'LEPHARE', nom: 'Station Le Phare', modele: 'petite', email: 'gerant@lephare.dz', ville: 'Oran', agents: ['Hamza T.', 'Walid S.'] },
  { code: 'SAHARA', nom: 'Station du Sahara', modele: 'grande', email: 'gerant@sahara.dz', ville: 'Ouargla', agents: ['Rachid A.', 'Amine D.', 'Bilal K.', 'Mehdi Z.'] }
];
const Dates0 = (decal) => new Date(Date.now() + decal).toISOString().slice(0, 10);
function seed(app, opts) {
  opts = opts || {}; const { call, run, env } = app;
  const ok = (r) => { if (!r.ok) throw new Error(JSON.stringify(r)); return r.data; };
  let alea = 7; const rnd = () => { alea = (alea * 16807) % 2147483647; return alea / 2147483647; };
  const slug = (n) => n.toLowerCase().replace(/[^a-z]/g, '');
  run(`Setup.install('${DEMO.editeur.email}', '${DEMO.editeur.mot_de_passe}', 'Rayane (éditeur)')`);
  run("Params.set({ prestataire_nom: 'Pompa Démo' })");
  env.props.OWNER_EMAILS = DEMO.editeur.email; env.props.EDITEUR_NOM = 'Rayane M.'; env.props.EDITEUR_EMAIL = DEMO.editeur.email;
  const ed = ok(call(null, 'login', DEMO.editeur.email, DEMO.editeur.mot_de_passe, 'ADMIN')).token;
  (opts.stations || STATIONS).forEach((s, si) => {
    ok(call(ed, 'clientCreate', { code: s.code, nom: s.nom, admin_email: s.email, admin_nom: 'Gérant ' + s.nom, admin_password: DEMO.mot_de_passe_stations, statut: 'actif', fin_licence: '2030-12-31', vitrine: true }));
    const g = ok(call(null, 'login', s.email, DEMO.mot_de_passe_stations, s.code)).token;
    ok(call(g, 'paramsSave', { adresse: 'Route nationale, ' + s.ville, tel: '0555 12 34 56', nif: '0001' + (si + 1) + '2345678' }));
    ok(call(g, 'modeleAppliquer', s.modele, true));
    ok(call(g, 'agentCreate', { nom: 'Nadia (responsable)', email: 'responsable@' + s.code.toLowerCase() + '.dz', password: DEMO.mot_de_passe_stations, role: 'chef' }));
    s.agents.forEach((nom, i) => ok(call(g, 'agentCreate', { nom, email: slug(nom.split(' ')[0]) + '@' + s.code.toLowerCase() + '.dz', password: DEMO.mot_de_passe_stations, role: 'agent', tel: '0661 00 1' + i + ' 22' })));
    const naftal = ok(call(g, 'fournisseurSave', { nom: 'Naftal', tel: '0770 00 00 00' }));
    const cfg = ok(call(g, 'configuration'));
    const prods = ok(call(g, 'produits'));
    const agents = ok(call(g, 'agentsManage')).filter((a) => a.role === 'agent');
    const livrer = (cuve, volume, taux) => { const f = cfg.carburants.find((x) => x.id === cuve.carburant_id); const recu = Math.round(volume * (1 - taux)); ok(call(g, 'livraisonCreer', { cuve_id: cuve.id, bl: 'BL-' + Math.floor(10000 + rnd() * 89999), fournisseur_id: naftal.id, facture: volume, recu, cout: Math.round(f.prix * 0.78 * 100) / 100, paye: rnd() < 0.7 ? undefined : 0 })); };
    const JOURS = 14;
    for (let d = JOURS; d >= 0; d -= 1) {
      const base = d === 0 ? 0 : -d * 86400000;
      env.decalage = base + (d === 0 ? 0 : 5 * 3600000);
      if (d === JOURS) cfg.cuves.forEach((c) => livrer(c, Math.round(c.capacite * 0.8), 0));
      else {
        const cu = ok(call(g, 'cuves'));
        cu.forEach((c) => { if (c.niveau < 38) livrer(cfg.cuves.find((x) => x.id === c.id), Math.round((c.capacite * 0.88 - c.theorique) / 100) * 100, rnd() < 0.5 ? 0.002 : 0); });
      }
      if (d === 0) continue;
      const equipes = [[6, 14], [14, 22]];
      equipes.forEach((h, k) => {
        const ag = agents[(d + k) % agents.length];
        env.decalage = base + h[0] * 3600000 + 600000;
        let gt = ok(call(null, 'login', ag.email, DEMO.mot_de_passe_stations, s.code)).token;
        const op = ok(call(gt, 'posteOuvrir', {}));
        const fins = op.releves.map((r) => ({ id: r.id, fin: Math.round((r.debut + Math.round((60 + rnd() * 340) * 10) / 10) * 100) / 100 }));
        if (rnd() < 0.7) ok(call(gt, 'stockMouvement', { produit_id: prods[Math.floor(rnd() * prods.length)].id, type: 'vente', qte: 1 + Math.floor(rnd() * 2) }));
        env.decalage = base + h[1] * 3600000 - 300000;
        gt = ok(call(null, 'login', ag.email, DEMO.mot_de_passe_stations, s.code)).token; // la session de 6 h a expiré : le poste dure 8 h
        const comptoir = ok(call(gt, 'mouvements', { du: Dates0(base) })).filter((m) => m.type === 'vente' && m.ref === op.poste.num).reduce((sum, m) => sum - m.qte * m.pu, 0);
        const carburant = fins.reduce((sum, f, i) => sum + (f.fin - op.releves[i].debut) * op.releves[i].prix, 0);
        const manque = rnd() < 0.22 ? -Math.round(50 + rnd() * 700) : 0; const total = Math.round(carburant + comptoir) + manque;
        const carte = Math.round(total * 0.18); const bons = Math.round(total * 0.07);
        ok(call(gt, 'posteCloturer', { poste_id: op.poste.id, releves: fins, especes: total - carte - bons, carte, bons, note: manque ? 'Manque constaté à la remise' : '' }));
      });
      if (d % 3 === 0) {
        env.decalage = base + 22.5 * 3600000;
        ok(call(g, 'cuves')).forEach((c, i) => { const perte = (d === 6 && i === 0) ? -Math.round(c.capacite * 0.012) : -Math.round(rnd() * 25); ok(call(g, 'jaugeageCreer', { cuve_id: c.id, mesure: c.theorique + perte, note: d === 6 && i === 0 ? 'Écart anormal à vérifier' : '' })); });
      }
      if (d === 10) { env.decalage = base + 9 * 3600000; ok(call(g, 'depenseSave', { categorie: 'Salaires', libelle: 'Salaires du mois', montant: 180000 })); ok(call(g, 'depenseSave', { categorie: 'Électricité', libelle: 'Facture d\'électricité', montant: 24500 })); }
      if (d === 8) { env.decalage = base + 9 * 3600000; prods.slice(0, 2).forEach((p) => ok(call(g, 'stockMouvement', { produit_id: p.id, type: 'entree', qte: 12, pu: p.prix_achat }))); }
    }
    // Aujourd'hui : un poste ouvert (en cours) et un produit sous le seuil.
    env.decalage = 0; const ag = agents[0]; const gt = ok(call(null, 'login', ag.email, DEMO.mot_de_passe_stations, s.code)).token;
    const lib = ok(call(gt, 'pistoletsLibres')); ok(call(gt, 'posteOuvrir', { pistolets: lib.slice(0, Math.ceil(lib.length / 2)).map((n) => n.id) })); // la moitié des pistolets : un collègue peut ouvrir le sien
    const bas = prods[1]; const st = ok(call(g, 'produits')).find((p) => p.id === bas.id); if (st.stock > 3) ok(call(g, 'stockMouvement', { produit_id: bas.id, type: 'inventaire', qte: 3, note: 'Inventaire' }));
  });
  env.decalage = 0; env.mails.length = 0;
}
module.exports = { seed, DEMO, STATIONS };
