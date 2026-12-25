/**
 * Point d'entrée : doGet (sondes publiques et page), doPost (API pour la page hébergée ailleurs), rpc (google.script.run) et table des fonctions HANDLERS.
 * Chaque fonction déclare ses profils autorisés (roles) et si elle écrit (write : exécution sous verrou). Les fonctions « Éditeur » viennent de comptespreme.
 */
var STAFF_ = ['admin', 'chef']; var TOUS_ = ['admin', 'chef', 'agent'];

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function decode64_(s) { return Utilities.newBlob(Utilities.base64DecodeWebSafe(String(s || ''))).getDataAsString('UTF-8'); }

function doGet(e) {
  var q = (e && e.parameter) || {};
  try {
    Store.reset(); Store.setTenant('', '');
    if ('ping' in q) return json_({ ok: true, version: CFG.VERSION });
    if ('resolve' in q) { var r = Tenants.resolve(q.resolve); return json_({ ok: true, nom: r.nom, exec_url: r.exec_url }); }
    if ('entreprises' in q) return json_({ ok: true, entreprises: Tenants.vitrine() });
  } catch (err) { return json_({ ok: false, error: err.message }); }
  return HtmlService.createHtmlOutputFromFile('Index').setTitle(CFG.NOM).addMetaTag('viewport', 'width=device-width, initial-scale=1').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function doPost(e) {
  var b = {}; try { b = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return json_({ ok: false, error: 'Requête illisible' }); }
  return json_(rpc(b.token, b.fn, b.args));
}
// Appel depuis la page (google.script.run.rpc(jeton, fonction, [arguments])) ou depuis doPost.
function rpc(token, fn, args) {
  try { return { ok: true, data: dispatch_(token, String(fn || ''), Array.isArray(args) ? args : []) }; }
  catch (e) { Logger.log('rpc ' + fn + ' : ' + (e && e.stack || e)); return { ok: false, error: e && e.message ? e.message : String(e), code: e && e.code || 'ERREUR' }; }
}
function dispatch_(token, fn, a) {
  Store.reset(); Store.setTenant('', '');
  if (PUBLIC_[fn]) return PUBLIC_[fn](a);
  var h = HANDLERS[fn]; if (!h) throw httpErr_('Fonction inconnue : ' + fn);
  var exec = function () {
    var u = Auth.resume(token);
    if (h.roles.indexOf(u.role) < 0) throw httpErr_('Accès refusé : ce profil n\'a pas ce droit', 'FORBIDDEN');
    return h.fn(u, a);
  };
  if (!h.write) return exec();
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { return exec(); } finally { lock.releaseLock(); }
}

// Fonctions publiques (sans session).
var PUBLIC_ = {
  appInfo: function (a) {
    var info = { installe: Setup.installed(), version: CFG.VERSION, shell: CFG.APP_SHELL_URL, copyright: CFG.COPYRIGHT, nom: CFG.NOM, multi: false, prestataire: '' };
    if (!info.installe) return info;
    info.multi = Tenants.multi(); var code = a[0];
    if (!info.multi || code) { Tenants.use(code); info.prestataire = Params.get().prestataire_nom; }
    Store.setTenant('', ''); return info;
  },
  login: function (a) { return Demo.compte(a[0], a[1]) ? Demo.connecter(a[0]) : Auth.login(a[0], a[1], a[2]); },
  demo: function (a) { return Demo.connecter(a[0] || 'demo'); },
  install: function (a) {
    var cle = String(PropertiesService.getScriptProperties().getProperty('INSTALL_KEY') || '');
    if (!cle) throw httpErr_('Définissez d\'abord la propriété de script INSTALL_KEY (Paramètres du projet Apps Script)');
    if (Setup.installed()) throw httpErr_('L\'application est déjà installée');
    if (String(a[3] || '') !== cle) throw httpErr_('Clé d\'installation incorrecte');
    if (!validEmail_(a[0])) throw httpErr_('Email invalide'); if (String(a[1] || '').length < 8) throw httpErr_('Mot de passe : 8 caractères minimum');
    Setup.install(email_(a[0]), String(a[1]), clip_(a[2], 80)); PropertiesService.getScriptProperties().setProperty('OWNER_EMAILS', email_(a[0]));
    return { ok: true };
  },
  entreprises: function () { return { entreprises: Tenants.vitrine() }; },
  changelog: function () { return { version: CFG.VERSION, copyright: CFG.COPYRIGHT, versions: changelogView('tous') }; },
  charte: function () {
    return { editeur: Tenants.contact().nom, sections: [
      { titre: 'Qui est responsable ?', texte: 'L\'éditeur de ' + CFG.NOM + ' héberge le service ; chaque station reste responsable des données de sa propre activité (postes, ventes, stocks, personnel).' },
      { titre: 'Quelles données ?', texte: 'Comptes des utilisateurs (nom, e-mail), configuration de la station, postes et index des pompes, livraisons et jaugeages des cuves, petit stock, dépenses.' },
      { titre: 'Pourquoi ?', texte: 'Uniquement pour faire fonctionner la gestion de la station : contrôle des quantités reçues et vendues, recettes des pompistes, stock.' },
      { titre: 'Où sont-elles ?', texte: 'Dans un classeur Google Sheets privé par station, sur le compte Google de l\'éditeur (ou, pour la version PHP, dans la base MySQL de l\'hébergeur). Aucune donnée n\'est vendue ni partagée.' },
      { titre: 'Qui y accède ?', texte: 'Les utilisateurs de la station selon leur profil. L\'éditeur peut ouvrir un espace pour du support ; chaque accès est journalisé.' },
      { titre: 'Mots de passe', texte: 'Les mots de passe ne sont jamais stockés en clair : seule une empreinte salée est conservée.' },
      { titre: 'Durée de conservation', texte: 'Tant que la licence est active. À la fin du contrat, les données peuvent être exportées puis supprimées sur demande.' },
      { titre: 'Vos droits', texte: 'Chaque personne peut demander l\'accès, la correction ou la suppression de ses données auprès de la station, ou de l\'éditeur.' },
      { titre: 'Cookies et stockage local', texte: 'Le navigateur mémorise seulement la langue, le thème et la session en cours. Aucun suivi publicitaire.' }
    ] };
  }
};

function me_(u) {
  var p = Params.get();
  return { user: Agents.publicAgent(u), code: Store.tenantCode(), owner: Tenants.isOwner(u), canSetup: u.role === 'admin', version: CFG.VERSION, params: Object.assign({ prestataire: p.prestataire_nom }, p), config: Station.configuration() };
}
function agentsView_(list) { return list.map(function (a) { return { id: a.id, nom: a.nom, email: a.email, role: a.role, contrat: a.contrat, tel: a.tel, actif: a.actif === '1', cree_le: a.cree_le }; }); }

var HANDLERS = {
  // --- Session et profil
  me: { roles: TOUS_, fn: function (u) { return me_(u); } },
  logout: { roles: TOUS_, fn: function () { return true; } },
  badges: { roles: TOUS_, fn: function (u) { return Rapports.badges(u); } },
  monMotDePasse: { roles: TOUS_, write: true, fn: function (u, a) {
    var o = a[0] || {}; if (!Agents.verify(Agents.get(u.id), o.actuel)) throw httpErr_('Mot de passe actuel incorrect'); Agents.setPassword(u, u.id, o.nouveau); return true; } },
  // --- Tableau de bord et rapports
  dashboard: { roles: TOUS_, fn: function (u) { return Rapports.dashboard(u); } },
  rapport: { roles: STAFF_, fn: function (u, a) { return Rapports.rapport(u, a[0]); } },
  // --- Configuration de la station (carburants, cuves, pompes, pistolets)
  configuration: { roles: TOUS_, fn: function () { return Station.configuration(); } },
  carburantSave: { roles: ['admin'], write: true, fn: function (u, a) { return Station.carburantSave(u, a[0]); } },
  carburantDelete: { roles: ['admin'], write: true, fn: function (u, a) { return Station.carburantDelete(u, a[0]); } },
  cuveSave: { roles: ['admin'], write: true, fn: function (u, a) { return Station.cuveSave(u, a[0]); } },
  cuveDelete: { roles: ['admin'], write: true, fn: function (u, a) { return Station.cuveDelete(u, a[0]); } },
  pompeSave: { roles: ['admin'], write: true, fn: function (u, a) { return Station.pompeSave(u, a[0]); } },
  pompeDelete: { roles: ['admin'], write: true, fn: function (u, a) { return Station.pompeDelete(u, a[0]); } },
  pistoletSave: { roles: ['admin'], write: true, fn: function (u, a) { return Station.pistoletSave(u, a[0]); } },
  pistoletDelete: { roles: ['admin'], write: true, fn: function (u, a) { return Station.pistoletDelete(u, a[0]); } },
  // --- Postes
  posteCourant: { roles: TOUS_, fn: function (u) { return Postes.courant(u); } },
  pistoletsLibres: { roles: TOUS_, fn: function () { return Postes.libres(); } },
  posteOuvrir: { roles: TOUS_, write: true, fn: function (u, a) { return Postes.ouvrir(u, a[0]); } },
  posteCloturer: { roles: TOUS_, write: true, fn: function (u, a) { return Postes.cloturer(u, a[0]); } },
  posteCorriger: { roles: STAFF_, write: true, fn: function (u, a) { return Postes.corriger(u, a[0], a[1]); } },
  posteAnnuler: { roles: STAFF_, write: true, fn: function (u, a) { return Postes.annuler(u, a[0], a[1]); } },
  postes: { roles: TOUS_, fn: function (u, a) { return Postes.liste(u, a[0]); } },
  poste: { roles: TOUS_, fn: function (u, a) { return Postes.get(u, a[0]); } },
  // --- Cuves, jaugeages et livraisons de carburant
  cuves: { roles: STAFF_, fn: function (u) { return Cuves.liste(u); } },
  jaugeageCreer: { roles: STAFF_, write: true, fn: function (u, a) { return Cuves.jaugeageCreer(u, a[0]); } },
  jaugeages: { roles: STAFF_, fn: function (u, a) { return Cuves.jaugeages(u, a[0]); } },
  livraisons: { roles: STAFF_, fn: function (u, a) { return Livraisons.liste(u, a[0]); } },
  livraisonCreer: { roles: STAFF_, write: true, fn: function (u, a) { return Livraisons.creer(u, a[0]); } },
  livraisonPayer: { roles: STAFF_, write: true, fn: function (u, a) { return Livraisons.payer(u, a[0], a[1]); } },
  livraisonSupprimer: { roles: ['admin'], write: true, fn: function (u, a) { return Livraisons.supprimer(u, a[0]); } },
  fournisseurs: { roles: STAFF_, fn: function () { return Livraisons.fournisseurs(); } },
  fournisseurSave: { roles: STAFF_, write: true, fn: function (u, a) { return Livraisons.fournisseurSave(u, a[0]); } },
  fournisseurDelete: { roles: STAFF_, write: true, fn: function (u, a) { return Livraisons.fournisseurDelete(u, a[0]); } },
  // --- Petit stock (huiles, filtres, consommables)
  produits: { roles: TOUS_, fn: function (u, a) { return Stock.liste(u, a[0]); } },
  produitSave: { roles: STAFF_, write: true, fn: function (u, a) { return Stock.produitSave(u, a[0]); } },
  produitArchiver: { roles: STAFF_, write: true, fn: function (u, a) { return Stock.archiver(u, a[0], a[1]); } },
  stockMouvement: { roles: TOUS_, write: true, fn: function (u, a) { return Stock.mouvement(u, a[0]); } },
  mouvements: { roles: TOUS_, fn: function (u, a) { return Stock.mouvements(u, a[0]); } },
  alertes: { roles: STAFF_, fn: function () { return Stock.alertes(); } },
  // --- Dépenses
  depenses: { roles: STAFF_, fn: function (u, a) { return Depenses.liste(u, a[0]); } },
  depenseSave: { roles: STAFF_, write: true, fn: function (u, a) { return Depenses.save(u, a[0]); } },
  depenseDelete: { roles: STAFF_, write: true, fn: function (u, a) { return Depenses.supprimer(u, a[0]); } },
  // --- Équipe et réglages
  agentsManage: { roles: ['admin'], fn: function () { return agentsView_(Agents.all()); } },
  agentCreate: { roles: ['admin'], write: true, fn: function (u, a) { return Agents.create(u, a[0]); } },
  agentUpdate: { roles: ['admin'], write: true, fn: function (u, a) { var x = Agents.update(u, a[0], a[1] || {}); return agentsView_([x])[0]; } },
  agentPassword: { roles: ['admin'], write: true, fn: function (u, a) { var p = String(a[1] || '') || Agents.genPassword(); Agents.setPassword(u, a[0], p); return { password: p }; } },
  paramsSave: { roles: ['admin'], write: true, fn: function (u, a) { return Params.save(u, a[0]); } },
  modeles: { roles: ['admin'], fn: function () { return Setup.modeles(); } },
  modeleAppliquer: { roles: ['admin'], write: true, fn: function (u, a) { return Setup.appliquerModele(u, a[0], bool_(a[1])); } },

  changelogMoi: { roles: ['agent', 'chef', 'admin', 'client'], fn: function (u) { return { version: CFG.VERSION, copyright: CFG.COPYRIGHT, versions: changelogView(Tenants.isOwner(u) ? 'proprio' : (u.role === 'admin' || u.role === 'chef') ? 'staff' : 'tous') }; } },
  connexions: { roles: ['admin'], fn: function (u) {
    var out = { maintenant: new Date().toISOString() };
    if (Tenants.isOwner(u)) { out.entreprises = Tenants.activityAll(u); out.journal = Auth.journal(); } else out.gens = Auth.activity(); // l'éditeur voit toutes les entreprises
    return out;
  } },
  clients: { roles: ['admin'], fn: function (u) { return Tenants.clients(u); } },
  clientCreate: { roles: ['admin'], write: true, fn: function (u, a) { return Tenants.create(u, a[0] || {}); } },
  prospects: { roles: ['admin'], fn: function (u) { return Prospects.list(u); } },
  prospectUpdate: { roles: ['admin'], write: true, fn: function (u, a) { return Prospects.update(u, a[0], a[1] || {}); } },
  prospectConvertir: { roles: ['admin'], write: true, fn: function (u, a) { return Prospects.convertir(u, a[0], a[1] || {}); } },
  clientAcces: { roles: ['admin'], fn: function (u, a) { return Tenants.access(u, a[0], a[1]); } },
  clientUtilisateurs: { roles: ['admin'], fn: function (u, a) { return Tenants.users(u, a[0]); } },
  clientAdmins: { roles: ['admin'], fn: function (u, a) { return Tenants.admins(u, a[0]); } },
  clientAdminUpdate: { roles: ['admin'], write: true, fn: function (u, a) { return Tenants.adminUpdate(u, a[0], a[1]); } },
  clientUsersAll: { roles: ['admin'], fn: function (u, a) { return Tenants.usersAll(u, a[0]); } },
  clientUserUpdate: { roles: ['admin'], write: true, fn: function (u, a) { return Tenants.userUpdate(u, a[0], a[1], a[2] || {}); } },
  clientUserPassword: { roles: ['admin'], write: true, fn: function (u, a) { return Tenants.userPassword(u, a[0], a[1], a[2]); } },
  clientUserEnvoyerAcces: { roles: ['admin'], write: true, fn: function (u, a) { return Tenants.userSendAccess(u, a[0], a[1]); } },
  clientDelete: { roles: ['admin'], write: true, fn: function (u, a) { return Tenants.remove(u, a[0], a[1]); } },
  editeurContact: { roles: ['admin'], fn: function (u) { Tenants.requireOwner(u); return Tenants.contact(); } },
  editeurContactSave: { roles: ['admin'], write: true, fn: function (u, a) { return Tenants.setContact(u, a[0] || {}); } },
  apropos: { roles: ['admin'], fn: function (u) { return Tenants.apropos(u); } },
  commentaire: { roles: ['admin'], write: true, fn: function (u, a) { return Tenants.commentaire(u, a[0] || {}); } },
  clientEnvoyer: { roles: ['admin'], fn: function (u, a) { return Tenants.envoyerMessage(u, a[0], a[1], a[2]); } },
  clientTest: { roles: ['admin'], fn: function (u, a) { return Tenants.test(u, a[0]); } },
  clientUpdate: { roles: ['admin'], write: true, fn: function (u, a) { return Tenants.update(u, a[0], a[1] || {}); } },
};
