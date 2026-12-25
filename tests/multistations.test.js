const test = require('node:test');
const assert = require('node:assert');
const { creer } = require(process.env.POMPA_BACKEND === 'php' ? './aide-php' : './aide');
const app = creer(); const { call, run, env, ok, fail, get, b64 } = app; const T = {};

test('installation : clé obligatoire, un seul compte éditeur', () => {
  assert.strictEqual(ok(call(null, 'appInfo')).installe, false);
  fail(call(null, 'install', 'ed@t.fr', 'editeurpw1', 'Éditeur', 'x'), /INSTALL_KEY/);
  env.props.INSTALL_KEY = 'secret-123';
  fail(call(null, 'install', 'ed@t.fr', 'editeurpw1', 'Éditeur', 'mauvaise'), /incorrecte/);
  fail(call(null, 'install', 'pas-un-mail', 'editeurpw1', 'Éditeur', 'secret-123'), /Email invalide/);
  ok(call(null, 'install', 'ed@t.fr', 'editeurpw1', 'Éditeur', 'secret-123'));
  fail(call(null, 'install', 'autre@t.fr', 'editeurpw1', 'Pirate', 'secret-123'), /déjà installée/);
  assert.strictEqual(ok(call(null, 'appInfo')).installe, true);
  run("Params.set({ prestataire_nom: 'MA STATION' })");
  fail(call(null, 'login', 'ed@t.fr', 'faux-mot-de-passe', 'ADMIN'), /incorrect/);
  T.owner = ok(call(null, 'login', 'ed@t.fr', 'editeurpw1', 'ADMIN')).token;
  assert.strictEqual(ok(call(T.owner, 'me')).owner, true);
});

test('blocage après trop d\'échecs de connexion', () => {
  for (let i = 0; i < 8; i += 1) call(null, 'login', 'ed@t.fr', 'mauvais' + i, 'ADMIN');
  fail(call(null, 'login', 'ed@t.fr', 'editeurpw1', 'ADMIN'), /Trop de tentatives/);
  Object.keys(env.cache).forEach((k) => delete env.cache[k]);
  T.owner = ok(call(null, 'login', 'ed@t.fr', 'editeurpw1', 'ADMIN')).token;
});

test('création d\'une station cliente : espace vierge, annuaire, séparation des données', () => {
  fail(call(T.owner, 'clientCreate', { code: 'X', nom: 'Court', admin_email: 'a@b.fr' }), /Code/);
  fail(call(T.owner, 'clientCreate', { code: 'ALPHA', nom: 'Alpha', admin_email: 'pas-un-mail' }), /invalide/);
  const r = ok(call(T.owner, 'clientCreate', { code: ' alpha ', nom: 'STATION ALPHA', admin_email: 'gerant@alpha.dz', admin_nom: 'Karim', fin_licence: '2099-12-31' }));
  assert.strictEqual(r.client.code, 'ALPHA'); assert.match(r.message, /Code entreprise : ALPHA/); assert.match(r.message, /Pompa/);
  T.alphaPw = r.admin.password;
  const b = ok(call(T.owner, 'clientCreate', { code: 'BETA', nom: 'STATION BETA', admin_email: 'gerant@beta.dz', admin_password: 'betapass12' }));
  assert.ok(b.admin.password);
  fail(call(T.owner, 'clientCreate', { code: 'ALPHA', nom: 'Doublon', admin_email: 'x@y.fr' }), /existe déjà/);
  fail(call(null, 'login', 'ed@t.fr', 'editeurpw1', ''), /Code entreprise requis/);
  fail(call(null, 'login', 'gerant@alpha.dz', T.alphaPw, 'BETA'), /incorrect/);
  T.alpha = ok(call(null, 'login', 'gerant@alpha.dz', T.alphaPw, 'ALPHA')).token;
  T.beta = ok(call(null, 'login', 'gerant@beta.dz', 'betapass12', 'beta')).token;
  assert.strictEqual(ok(call(T.alpha, 'me')).owner, false);
  assert.strictEqual(ok(call(T.alpha, 'me')).params.prestataire, 'STATION ALPHA');
  // les données d'une station n'apparaissent jamais dans une autre
  ok(call(T.alpha, 'modeleAppliquer', 'grande', true)); ok(call(T.beta, 'modeleAppliquer', 'petite', false));
  const ca = ok(call(T.alpha, 'configuration')); const cb = ok(call(T.beta, 'configuration'));
  assert.strictEqual(ca.pistolets.length, 8); assert.strictEqual(cb.pistolets.length, 2);
  assert.ok(ca.carburants.some((c) => c.nom === 'GPL') && !cb.carburants.some((c) => c.nom === 'GPL'));
  assert.strictEqual(ok(call(T.alpha, 'produits')).length, 10); assert.strictEqual(ok(call(T.beta, 'produits')).length, 0);
  // un même e-mail peut exister dans deux stations
  ok(call(T.alpha, 'agentCreate', { nom: 'Vendeur A', email: 'v@commun.dz', password: 'vendeurpw1', role: 'agent' }));
  ok(call(T.beta, 'agentCreate', { nom: 'Vendeur B', email: 'v@commun.dz', password: 'vendeurpw2', role: 'agent' }));
  assert.strictEqual(ok(call(null, 'login', 'v@commun.dz', 'vendeurpw1', 'ALPHA')).user.nom, 'Vendeur A');
  assert.strictEqual(ok(call(null, 'login', 'v@commun.dz', 'vendeurpw2', 'BETA')).user.nom, 'Vendeur B');
});

test('seul l\'éditeur gère les stations ; suspension et licence', () => {
  fail(call(T.alpha, 'clients'), /éditeur/); fail(call(T.alpha, 'clientCreate', { code: 'G', nom: 'G', admin_email: 'g@g.fr' }), /éditeur/);
  fail(call(T.alpha, 'clientUpdate', 'BETA', { statut: 'suspendu' }), /éditeur/);
  fail(call(T.owner, 'clientUpdate', 'ZZZ', { statut: 'actif' }), /introuvable/); fail(call(T.owner, 'clientUpdate', 'ALPHA', { statut: 'bizarre' }), /invalide/);
  ok(call(T.owner, 'clientUpdate', 'ALPHA', { statut: 'suspendu' }));
  fail(call(T.alpha, 'me'), /suspendu/); fail(call(null, 'login', 'gerant@alpha.dz', T.alphaPw, 'ALPHA'), /suspendu/);
  assert.strictEqual(ok(call(T.beta, 'me')).code, 'BETA', 'les autres stations ne sont pas touchées');
  ok(call(T.owner, 'clientUpdate', 'ALPHA', { statut: 'actif', fin_licence: '2020-01-01' }));
  fail(call(null, 'login', 'gerant@alpha.dz', T.alphaPw, 'ALPHA'), /Licence expirée le 01\/01\/2020/);
  ok(call(T.owner, 'clientUpdate', 'ALPHA', { fin_licence: '2099-01-01' }));
  T.alpha = ok(call(null, 'login', 'gerant@alpha.dz', T.alphaPw, 'ALPHA')).token;
});

test('sondes publiques : ping, resolve, vitrine ; plus aucune demande d\'essai publique', () => {
  assert.deepStrictEqual(get({ ping: '1' }), { ok: true, version: run('CFG.VERSION') });
  assert.strictEqual(get({ resolve: 'beta' }).nom, 'STATION BETA'); assert.strictEqual(get({ resolve: 'inconnu' }).ok, false);
  assert.deepStrictEqual(get({ entreprises: '' }).entreprises, []);
  ok(call(T.owner, 'clientUpdate', 'BETA', { vitrine: true }));
  assert.deepStrictEqual(get({ entreprises: '' }).entreprises, [{ code: 'BETA', nom: 'STATION BETA' }]);
  // La vitrine (jawladev.com) reçoit désormais les demandes : plus aucune porte publique ici (ni GET ?prospect=, ni appel « prospect »).
  try { get({ prospect: b64({ societe: 'Robot', email: 'r@r.fr' }) }); } catch (e) { /* aucune réponse : l'appel n'existe plus */ } fail(call(null, 'prospect', { societe: 'Robot', email: 'r@r.fr' }), /./);
  assert.strictEqual(ok(call(T.owner, 'prospects')).length, 0, 'aucune demande publique enregistrée');
  ok(call(T.owner, 'editeurContactSave', { nom: 'Éditeur', email: 'contact@editeur.dz', tel: '0555' })); env.mails.length = 0;
  assert.strictEqual(run("Prospects.soumettre({ societe: 'Station Horizon', nom: 'Sara', email: 'Sara@horizon.dz', tel: '0666', message: 'Station à Oran' })").ok, true);
  assert.strictEqual(run("Prospects.soumettre({ societe: 'Station Horizon', email: 'sara@horizon.dz', message: 'Mise à jour' })").ok, true);
  const l = ok(call(T.owner, 'prospects')); assert.strictEqual(l.length, 1); assert.strictEqual(env.mails.length, 1);
  fail(call(T.alpha, 'prospects'), /éditeur|Réservé/i);
  const c = ok(call(T.owner, 'prospectConvertir', l[0].id, { code: 'HORIZON', jours: 14, envoyer: true }));
  assert.strictEqual(c.client.statut, 'essai'); assert.ok(env.mails.some((m) => m.to === 'sara@horizon.dz' && /Code entreprise : HORIZON/.test(m.body)));
});

test('accès support : connexion à la place d\'un utilisateur, journalisée, sans droits d\'éditeur', () => {
  const adm = ok(call(T.owner, 'clientAcces', 'ALPHA')); const me = ok(call(adm.token, 'me'));
  assert.deepStrictEqual([me.user.role, me.code, me.owner], ['admin', 'ALPHA', false]);
  const liste = ok(call(T.owner, 'clientUtilisateurs', 'ALPHA')); assert.ok(liste.length >= 2 && !liste.some((u) => 'hash' in u || 'salt' in u));
  const v = liste.find((u) => u.role === 'agent'); const s = ok(call(T.owner, 'clientAcces', 'ALPHA', v.id));
  assert.strictEqual(ok(call(s.token, 'me')).user.role, 'agent'); fail(call(s.token, 'clientUtilisateurs', 'ALPHA'), /éditeur|refusé/i);
  assert.ok(ok(call(T.owner, 'connexions')).journal.some((j) => j[1] === 'ALPHA' && /Support/.test(j[2]) && j[3] === 'support'));
  ok(call(T.owner, 'clientUpdate', 'ALPHA', { statut: 'suspendu' })); fail(call(T.owner, 'clientAcces', 'ALPHA'), /suspendu/i); ok(call(T.owner, 'clientUpdate', 'ALPHA', { statut: 'actif' }));
});

test('connexions : l\'éditeur voit toutes les stations, un client voit les siennes', () => {
  const ent = () => ok(call(T.owner, 'connexions'));
  const avant = ent().entreprises.find((e) => e.code === 'BETA').gens.find((g) => g.email === 'gerant@beta.dz').n;
  const b = ok(call(null, 'login', 'gerant@beta.dz', 'betapass12', 'BETA')).token; ok(call(b, 'badges'));
  const g = ent().entreprises.find((e) => e.code === 'BETA').gens.find((x) => x.email === 'gerant@beta.dz');
  assert.strictEqual(g.en_ligne, true); assert.strictEqual(g.n, avant + 1);
  const own = ok(call(b, 'connexions')); assert.ok(own.gens && !own.entreprises);
});

test('console : tous les utilisateurs d\'un client (modifier, mot de passe, accès par e-mail, désactiver)', () => {
  fail(call(T.alpha, 'clientUsersAll', 'ALPHA'), /éditeur/);
  const l = ok(call(T.owner, 'clientUsersAll', 'ALPHA')); assert.ok(l.length >= 2 && l[0].role === 'admin');
  const ag = l.find((u) => u.role === 'agent'); assert.ok(ag);
  const pw = ok(call(T.owner, 'clientUserPassword', 'ALPHA', ag.id, '')); assert.ok(pw.password.length >= 6);
  ok(call(null, 'login', ag.email, pw.password, 'ALPHA'));
  fail(call(T.owner, 'clientUserPassword', 'ALPHA', ag.id, 'abc'), /caractères|court|moins/i);
  const adm = l.find((u) => u.role === 'admin');
  fail(call(T.owner, 'clientUserUpdate', 'ALPHA', adm.id, { actif: false }), /dernier administrateur actif/);
  assert.strictEqual(ok(call(T.owner, 'clientUserUpdate', 'ALPHA', ag.id, { actif: false })).actif, '0');
  fail(call(T.owner, 'clientUserEnvoyerAcces', 'ALPHA', ag.id), /désactivé/);
  ok(call(T.owner, 'clientUserUpdate', 'ALPHA', ag.id, { actif: true, nom: 'Agent Renommé' }));
  fail(call(T.owner, 'clientUserUpdate', 'ALPHA', 'inconnu', { nom: 'X' }), /introuvable/);
  const avant = env.mails.length; const r = ok(call(T.owner, 'clientUserEnvoyerAcces', 'ALPHA', ag.id)); assert.strictEqual(r.to, ag.email);
  const m = env.mails[env.mails.length - 1]; assert.strictEqual(env.mails.length, avant + 1); assert.ok(/Mot de passe provisoire : \S{10}/.test(m.body) && /Code entreprise : ALPHA/.test(m.body));
  const nouveau = /Mot de passe provisoire : (\S+)/.exec(m.body)[1]; fail(call(null, 'login', ag.email, pw.password, 'ALPHA'), /incorrect/); ok(call(null, 'login', ag.email, nouveau, 'ALPHA'));
});

test('console : gérant d\'un client, suppression, nouveautés par profil, charte', () => {
  const adm = ok(call(T.owner, 'clientAdmins', 'BETA')); assert.strictEqual(adm.length, 1);
  const r = ok(call(T.owner, 'clientAdminUpdate', 'BETA', { id: adm[0].id, email: 'Nouveau@Beta.dz', password: 'nouveaupw1' }));
  assert.strictEqual(r.email, 'nouveau@beta.dz'); ok(call(null, 'login', 'nouveau@beta.dz', 'nouveaupw1', 'BETA'));
  fail(call(T.owner, 'clientAdminUpdate', 'BETA', { id: adm[0].id, email: 'pas-un-mail' }), /Email invalide/);
  fail(call(T.owner, 'clientDelete', 'HORIZON', 'oups'), /Confirmation incorrecte/);
  assert.strictEqual(ok(call(T.owner, 'clientDelete', 'horizon', 'horizon')).supprime, 'HORIZON');
  assert.strictEqual(get({ resolve: 'HORIZON' }).ok, false);
  const pub = JSON.stringify(ok(call(null, 'changelog')).versions); assert.ok(!/éditeur|Réglages/.test(pub));
  const staff = JSON.stringify(ok(call(T.alpha, 'changelogMoi')).versions); assert.ok(/Réglages/.test(staff) && !/éditeur/.test(staff));
  assert.ok(/éditeur/.test(JSON.stringify(ok(call(T.owner, 'changelogMoi')).versions)));
  const c = ok(call(null, 'charte')); assert.ok(c.sections.length >= 8 && c.sections.every((s) => s.titre && s.texte));
});
