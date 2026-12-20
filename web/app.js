/* Pompa — coque de l'application : menu, routes, page d'accueil / connexion, démarrage. */
'use strict';
var NAV = [
  ['/', '🏠', 'Accueil', ['admin', 'chef', 'agent']],
  ['/postes', '⏱️', 'Postes', ['admin', 'chef', 'agent'], 'postes'],
  ['/cuves', '🛢️', 'Cuves', ['admin', 'chef'], 'cuves'],
  ['/livraisons', '🚚', 'Livraisons', ['admin', 'chef']],
  ['/stock', '📦', 'Stock', ['admin', 'chef', 'agent'], 'stock'],
  ['/depenses', '💸', 'Dépenses', ['admin', 'chef']],
  ['/rapports', '📈', 'Rapports', ['admin', 'chef']],
  ['/equipe', '🧑‍🤝‍🧑', 'Équipe', ['admin']],
  ['/connexions', '🟢', 'Connexions', ['admin']],
  ['/reglages', '⚙️', 'Réglages', ['admin']],
  ['/aide', '❓', 'Aide', ['admin', 'chef', 'agent']],
  ['/apropos', 'ℹ️', 'À propos', ['admin'], null, 'client']
];
var OWNER_NAV = [['/clients', '⛽', 'Stations'], ['/prospects', '📨', 'Prospects'], ['/version', '🏷️', 'Version']];
var PAGES_PUBLIQUES = { '/charte': function () { return CharteHtml(); }, '/nouveautes': function () { return NouveautesPage(); } };

function currentPath() { var p = (location.hash || '#/').slice(1) || '/'; return p.split('?')[0]; }
function go(path) { if (currentPath() === path) render(); else location.hash = '#' + path; }
function navClick(path) { return function (ev) { ev.preventDefault(); go(path); }; }
function role() { return S.user ? S.user.role : ''; }
function isStaff() { return role() === 'admin' || role() === 'chef'; }
function routeOk(path) {
  if (!S.user) return false; var all = NAV.concat(OWNER_NAV.map(function (n) { return [n[0], n[1], n[2], ['admin']]; }));
  if (OWNER_NAV.some(function (n) { return n[0] === path; })) return S.owner;
  var n = all.filter(function (x) { return x[0] === path; })[0];
  if (path === '/nouveautes' || path === '/charte') return true;
  if (path === '/apropos' && S.owner) return false;
  return !!n && n[3].indexOf(role()) >= 0;
}
function titleFor(path) { var n = NAV.concat(OWNER_NAV).filter(function (x) { return x[0] === path; })[0]; return n ? n[2] : path === '/nouveautes' ? 'Nouveautés' : 'Pompa'; }
function menuFor() {
  var items = NAV.filter(function (n) { return n[3].indexOf(role()) >= 0 && !(n[0] === '/apropos' && S.owner); });
  return S.owner ? items.concat(OWNER_NAV) : items;
}

function badgeDot(key) { var n = S.badges && key ? S.badges[key] : 0; return n ? h('span', { class: 'dot' }, n > 99 ? '99+' : n) : null; }
function loadBadges() { if (!S.user) return; call('badges').then(function (b) { var ch = JSON.stringify(b) !== JSON.stringify(S.badges); S.badges = b; if (ch) refreshDots(); }).catch(function () { /* silencieux */ }); }
function refreshDots() {
  document.querySelectorAll('[data-badge]').forEach(function (el) { var n = S.badges ? S.badges[el.getAttribute('data-badge')] : 0; var d = el.querySelector('.dot'); if (d) d.remove(); if (n) el.append(h('span', { class: 'dot' }, n > 99 ? '99+' : n)); });
}

/* ---------- Coque ---------- */
function Shell(path) {
  var items = menuFor(); var title = tr(titleFor(path));
  var link = function (n) { return h('a', { class: 'navlink' + (n[0] === path ? ' on' : ''), href: '#' + n[0], 'data-badge': n[4] || null, onclick: navClick(n[0]) }, h('span', { class: 'e' }, n[1]), tr(n[2]), badgeDot(n[4])); };
  var side = h('aside', { class: 'side' }, h('div', { class: 'brand' }, h('img', { src: 'logo.svg', alt: '' }), 'Pompa'),
    items.filter(function (n) { return !OWNER_NAV.some(function (o) { return o[0] === n[0]; }); }).map(link),
    S.owner ? [h('div', { class: 'navgroup' }, tr('Console éditeur')), OWNER_NAV.map(link)] : null);
  var ent = typeof entSelect === 'function' ? entSelect() : null;
  var guide = typeof AIDE !== 'undefined' ? AIDE.filter(function (g) { return g.page === path && aideVisible(g); })[0] : null;
  var helpBtn = path === '/aide' ? null : h('a', { class: 'btn ghost sm helpbtn', href: '#/aide' + (guide ? '?s=' + guide.id : ''), title: tr('Aide'), 'aria-label': tr('Aide'), onclick: function (ev) { ev.preventDefault(); location.hash = '#/aide' + (guide ? '?s=' + guide.id : ''); } }, '❓');
  var top = h('header', { class: 'top' }, h('img', { class: 'brand-m', src: 'logo.svg', alt: '' }), h('h1', null, title), ent, helpBtn,
    h('button', { class: 'who ghost', type: 'button', 'aria-label': tr('Mon compte'), onclick: compteBox }, h('span', { class: 'nm muted' }, S.me.params.prestataire_nom || ''), h('span', { class: 'avatar' }, initials(S.user.nom))));
  var banner = S.back ? h('div', { class: 'banner' }, '🛟 ' + trf('Support : vous êtes dans l’espace de {nom}', { nom: S.back.societe }), h('button', { class: 'sm', type: 'button', onclick: function () { enterClient('', ''); } }, tr('Retour à l’administration'))) : null;
  var page = ROUTES[path] ? ROUTES[path]() : empty('🤔', 'Page introuvable');
  return h('div', { class: 'app' }, side, h('div', { class: 'shell-main' }, top, banner, h('main', { id: 'page' }, page)), tabbar(items, path));
}
function tabbar(items, path) {
  var r = role(); var primary = r === 'agent' ? ['/', '/postes', '/stock', '/aide'] : ['/', '/postes', '/cuves', '/stock'];
  var els = primary.map(function (p) { var n = items.filter(function (x) { return x[0] === p; })[0]; return n ? h('a', { href: '#' + n[0], class: n[0] === path ? 'on' : '', 'data-badge': n[4] || null, onclick: navClick(n[0]) }, h('span', { class: 'e' }, n[1]), tr(n[2]), badgeDot(n[4])) : null; }).filter(Boolean);
  els.push(h('button', { type: 'button', onclick: function () { plusBox(items, path); } }, h('span', { class: 'e' }, '☰'), tr('Plus')));
  return h('nav', { class: 'tabbar', style: 'grid-template-columns:repeat(' + els.length + ',1fr)' }, els);
}
function plusBox(items, path) {
  var m; var list = h('div', { class: 'list' }, items.map(function (n) { return h('a', { class: 'item click', href: '#' + n[0], style: 'text-decoration:none;color:inherit', onclick: function (ev) { ev.preventDefault(); m.close(); go(n[0]); } }, h('span', { class: 'ico' }, n[1]), h('div', { class: 'main' }, h('b', null, tr(n[2]))), badgeDot(n[4])); }),
    h('button', { class: 'item click', type: 'button', style: 'text-align:start', onclick: function () { m.close(); compteBox(); } }, h('span', { class: 'ico' }, '👤'), h('div', { class: 'main' }, h('b', null, tr('Mon compte')))));
  m = modal('Menu', list);
}
function compteBox() {
  var m; var u = S.user; var a = h('input', { type: 'password', autocomplete: 'current-password' }); var b = h('input', { type: 'password', autocomplete: 'new-password' }); var box = msgBox(); var btn = h('button', { class: 'primary', type: 'submit' }, tr('Changer le mot de passe'));
  var form = h('form', { onsubmit: function (e) { e.preventDefault(); act(btn, box, function () { return call('monMotDePasse', { actuel: a.value, nouveau: b.value }); }, 'Mot de passe modifié').then(function (r) { if (r) { a.value = ''; b.value = ''; } }); } },
    h('div', { class: 'item', style: 'margin-bottom:12px' }, h('span', { class: 'ico' }, initials(u.nom)), h('div', { class: 'main' }, h('b', null, u.nom), h('small', null, u.email + ' · ' + tr(ROLE_LIB[u.role] || u.role)))),
    h('div', { class: 'stack' }, field('Mot de passe actuel', a), field('Nouveau mot de passe (8 caractères minimum)', b), box, btn),
    h('div', { class: 'foot' }, h('button', { type: 'button', class: 'danger', onclick: function () { m.close(); logout(); } }, tr('Se déconnecter'))));
  m = modal('Mon compte', form);
}
function logout() { call('logout').catch(function () {}).then(function () { sessionEnd(); }); }

/* ---------- Public : accueil, connexion, essai ---------- */
var MODELES_PUB = [['⛽', 'Petite station', '1 pompe, 2 pistolets : gasoil et sans plomb'], ['🏪', 'Station standard', '2 pompes, 4 pistolets, 3 carburants et 3 cuves'], ['🏢', 'Grande station', '4 pompes, 8 pistolets et 5 cuves']];
var FONCTIONS = [['⏱️', 'Postes des pompistes', 'Index de départ et de fin de chaque pistolet, argent remis, écart de caisse calculé tout seul.'], ['🛢️', 'Cuves sous contrôle', 'Stock théorique, jaugeage réel et alerte dès qu’un écart ou un niveau bas apparaît.'], ['🚚', 'Livraisons de carburant', 'Bon de livraison, volume facturé comparé au volume reçu, paiement du fournisseur.'],
  ['📦', 'Petit stock', 'Huiles, filtres et consommables : ventes au comptoir rattachées au poste, alertes de stock bas.'], ['📈', 'Chiffres clairs', 'Litres, recettes, pertes, marge estimée, par pompiste et par carburant ; export CSV.'], ['🌍', 'Français · العربية · English', 'Interface multilingue, de droite à gauche en arabe, thème clair ou sombre, installable sur téléphone.']];

function Public(path) {
  if (PAGES_PUBLIQUES[path]) return h('div', { class: 'landing' }, h('div', { class: 'wrap', style: 'padding-top:20px' }, h('button', { class: 'sm', onclick: function () { go('/'); } }, '← ' + tr('Retour')), PAGES_PUBLIQUES[path]()));
  var info = S.info;
  var acces = [h('a', { class: 'btn primary', href: '#connexion', onclick: function (ev) { ev.preventDefault(); versBloc('connexion'); } }, '👋 ' + tr('Se connecter'))];
  if (info.installe) acces.push(h('a', { class: 'btn orange', href: '#essai', onclick: function (ev) { ev.preventDefault(); versBloc('essai'); } }, '🎁 ' + tr('Demander un essai gratuit')));
  if (info.installe) acces.push(BoutonDemo('btn'));
  var hero = h('section', { class: 'hero' }, h('img', { class: 'logo', src: 'logo.svg', alt: 'Pompa' }), h('h1', null, h('b', null, 'Pompa')), h('p', { class: 'lead' }, tr('La gestion de votre station-service : postes, cuves, livraisons, stock et recettes de chaque pompiste.')),
    h('div', { class: 'hero-actions' }, acces));
  var body = [];
  if (!info.installe) body.push(InstallCard());
  else {
    body.push(h('div', { class: 'duo' }, h('div', { class: 'auth', id: 'connexion' }, LoginCard()), EssaiCard()));
    body.push(h('div', { class: 'feat' }, FONCTIONS.map(function (f) { return h('div', { class: 'card' }, h('div', { class: 'e' }, f[0]), h('h3', null, tr(f[1])), h('p', { class: 'muted' }, tr(f[2]))); })));
    body.push(h('div', { class: 'types' }, MODELES_PUB.map(function (m) { return h('div', { class: 'card type' }, h('div', { class: 'e' }, m[0]), h('h3', null, tr(m[1])), h('p', { class: 'muted' }, tr(m[2]))); })));
    body.push(asyncBlock(function () { return call('entreprises').then(function (r) { return r.entreprises.length ? h('section', { class: 'card' }, h('h2', null, tr('Ils nous font confiance')), h('div', { class: 'bar' }, r.entreprises.map(function (e) { return h('span', { class: 'badge' }, e.nom); }))) : h('span'); }); }));
  }
  return h('div', { class: 'landing' }, hero, h('div', { class: 'wrap' }, body));
}
// Démonstration en un clic (comptes demo / demo) : station fictive refaite chaque jour ; la première ouverture du jour peut prendre quelques secondes.
function BoutonDemo(cls) {
  var box = msgBox(); var b = h('button', { class: cls, type: 'button', title: tr('Identifiant demo, mot de passe demo : données fictives') }, '▶ ' + tr('Essayer la démo'));
  b.onclick = function () { act(b, box, function () { return call('demo', 'demo'); }).then(function (r) { if (r) { saveSession(r.token); S.back = null; boot(); } }); };
  return h('span', { class: 'demo-un-clic' }, b, box);
}
function versBloc(id) { var el = document.getElementById(id); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); var i = el.querySelector('input,select,textarea'); if (i) setTimeout(function () { i.focus({ preventScroll: true }); }, 400); } }
function InstallCard() {
  var f = { email: '', password: '', nom: '', cle: '' }; var box = msgBox(); var btn = h('button', { class: 'primary big', type: 'submit' }, tr('Installer'));
  var bind = function (k, type) { var el = h('input', { type: type || 'text', autocomplete: type === 'password' ? 'new-password' : 'off' }); el.oninput = function () { f[k] = el.value; }; return el; };
  return h('form', { class: 'card auth', onsubmit: function (e) {
    e.preventDefault(); act(btn, box, function () { return call('install', f.email, f.password, f.nom, f.cle); }).then(function (r) { if (r) { toast('Installation terminée : connectez-vous'); boot(); } });
  } }, h('h2', null, '🚀 ' + tr('Première installation')), h('p', { class: 'muted' }, tr('Créez le compte de l’éditeur. La clé d’installation est la propriété de script INSTALL_KEY (voir le guide).')),
    h('div', { class: 'stack' }, field('Nom', bind('nom')), field('E-mail', bind('email', 'email')), field('Mot de passe (8 caractères minimum)', bind('password', 'password')), field('Clé d’installation', bind('cle', 'password')), box, btn));
}
function InvitationCard(jeton) { // lien reçu par e-mail : choisir son mot de passe (lien à usage unique)
  var box = msgBox(); var pw = h('input', { type: 'password', autocomplete: 'new-password', minlength: '8' }); var pw2 = h('input', { type: 'password', autocomplete: 'new-password', minlength: '8' });
  var nom = h('p', { class: 'muted', style: 'margin:0' }); var btn = h('button', { class: 'primary big', type: 'submit' }, tr('Choisir mon mot de passe'));
  call('invitation', jeton).then(function (i) { nom.textContent = '🏬 ' + i.nom + ' · ' + i.email; }).catch(function (e) { box.show(e.message); btn.disabled = true; });
  return h('form', { class: 'card', onsubmit: function (e) {
    e.preventDefault(); if (pw.value !== pw2.value) { box.show('Les deux mots de passe sont différents'); return; }
    act(btn, box, function () { return call('invitation', jeton, pw.value); }).then(function (r) {
      if (!r) return; try { localStorage.setItem('pompa-code', r.code); } catch (er) { /* ignore */ }
      saveSession(r.token); S.back = null; history.replaceState(null, '', location.pathname + '?c=' + encodeURIComponent(r.code) + '#/'); boot();
    });
  } }, h('h2', null, '👋 ' + tr('Bienvenue')), nom, field('Mot de passe', pw), field('Confirmez le mot de passe', pw2), box, btn);
}
function LoginCard() {
  var invitation = new URLSearchParams(location.search).get('invitation'); if (invitation) return InvitationCard(invitation);
  var multi = S.info.multi; var saved = ''; try { saved = localStorage.getItem('pompa-code') || ''; } catch (e) { /* ignore */ }
  var code = h('input', { value: (new URLSearchParams(location.search).get('c') || saved || '').toUpperCase(), placeholder: 'ex. HORIZON', autocapitalize: 'characters', autocomplete: 'organization' });
  var mail = h('input', { type: 'email', autocomplete: 'username', placeholder: 'vous@exemple.dz' }); var pw = h('input', { type: 'password', autocomplete: 'current-password' });
  var box = msgBox(); var btn = h('button', { class: 'primary big', type: 'submit' }, tr('Se connecter'));
  var nom = h('p', { class: 'muted', style: 'margin:0' }, S.info.prestataire ? '🏬 ' + S.info.prestataire : '');
  if (multi) code.onchange = function () { call('appInfo', code.value).then(function (i) { nom.textContent = i.prestataire ? '🏬 ' + i.prestataire : ''; }).catch(function (e) { nom.textContent = tr(e.message); }); };
  return h('form', { class: 'card', novalidate: true, onsubmit: function (e) { // novalidate : l'identifiant « demo » n'est pas une adresse e-mail
    e.preventDefault();
    act(btn, box, function () { return call('login', mail.value, pw.value, multi ? code.value : ''); }).then(function (r) {
      if (!r) return; try { if (multi) localStorage.setItem('pompa-code', code.value.toUpperCase()); } catch (er) { /* ignore */ }
      saveSession(r.token); S.back = null; boot();
    });
  } }, h('h2', null, '👋 ' + tr('Connexion')), multi ? field('Code entreprise', code) : null, nom, field('E-mail', mail), field('Mot de passe', pw), box, btn, BoutonDemo('big'),
    multi ? h('p', { class: 'muted', style: 'margin-top:10px;font-size:.82rem' }, tr('Éditeur : code ADMIN.')) : null);
}
function EssaiCard() {
  var f = { societe: '', nom: '', email: '', tel: '', message: '', site: '' }; var type = '';
  var box = msgBox(); var btn = h('button', { class: 'orange big', type: 'submit' }, '🎁 ' + tr('Demander un essai gratuit'));
  var bind = function (k, type2, ph) { var el = h('input', { type: type2 || 'text', placeholder: ph || '' }); el.oninput = function () { f[k] = el.value; }; return el; };
  var sel = h('select', null, h('option', { value: '' }, '—'), MODELES_PUB.map(function (m) { return h('option', { value: tr(m[1]) }, m[0] + ' ' + tr(m[1])); })); sel.onchange = function () { type = sel.value; };
  var msg = h('textarea', { placeholder: tr('Parlez-nous de votre station (facultatif)') }); msg.oninput = function () { f.message = msg.value; };
  var trap = h('input', { name: 'site', tabindex: '-1', autocomplete: 'off', style: 'position:absolute;top:0;left:0;width:1px;height:1px;opacity:0;overflow:hidden;pointer-events:none', 'aria-hidden': 'true' }); trap.oninput = function () { f.site = trap.value; };
  return h('form', { class: 'card auth', id: 'essai', onsubmit: function (e) {
    e.preventDefault(); var o = Object.assign({}, f, { message: (type ? '[' + type + '] ' : '') + f.message });
    act(btn, box, function () { return call('prospect', o); }).then(function (r) { if (r) { box.show('✓ ' + tr('Merci ! Nous vous recontactons très vite.'), true); e.target.reset(); } });
  } }, h('h2', null, '🎁 ' + tr('Essai gratuit')), h('p', { class: 'muted' }, tr('Décrivez votre station : nous préparons votre espace de démonstration.')),
    h('div', { class: 'stack' }, field('Nom de la station', bind('societe')), field('Votre nom', bind('nom')), field('E-mail', bind('email', 'email')), field('Téléphone', bind('tel', 'tel')), field('Taille de la station', sel), field('Message', msg), trap, box, btn));
}
function CharteHtml() {
  return asyncBlock(function () { return call('charte').then(function (c) { return h('section', { class: 'card' }, h('h2', null, tr('Confidentialité')), c.sections.map(function (s) { return h('div', null, h('h3', null, s.titre), h('p', { class: 'muted' }, s.texte)); }), h('p', { class: 'muted' }, tr('Éditeur') + ' : ' + c.editeur)); }); });
}

/* ---------- Démarrage ---------- */
function devineLangue() { var l = String(navigator.language || 'fr').slice(0, 2); return l === 'ar' || l === 'en' ? l : 'fr'; }
function montePied() {
  if (S.footerMounted || !S.info) return; S.footerMounted = true;
  BasDePage.monter({ cible: '#pied', nom: 'Pompa', version: S.info.version, versionLien: '#/nouveautes', comparer: { urlSite: (S.info.shell || '') + 'version.json' }, copyright: S.info.copyright || '© 2026 JawlaDev — Tous droits réservés',
    copyrightLien: { texte: 'JawlaDev', href: 'https://jawladev.com/' }, liens: [{ label: 'Confidentialité', href: '#/charte' }], actualiser: function () { S.verCheck = null; boot(); },
    langues: [['fr', 'Français'], ['ar', 'العربية'], ['en', 'English']], langue: devineLangue(), surLangue: function (c) { setLang(c); if (window.BoutonInstaller) BoutonInstaller.maj({ langue: c }); if (window.ThemeDynamique && S.saisonMode) ThemeDynamique.maj({ langue: c }); }, cle: 'pompa', t: tr });
  S.lang = BasDePage.langue(); document.documentElement.lang = S.lang; BasDePage.maj({});
  // Pastille « Installer » (norme JawlaDev, boutoninstaller 1.2.0) avec l'icône de l'application : toujours visible tant que l'application n'est pas installée ; un clic installe (Chrome / Edge / Android), sinon infobulle de consigne (iPhone, autres navigateurs) ; masquée en mode standalone.
  S.pastille = h('div', { class: 'bi-slot flottante' }); document.body.append(S.pastille); placePastille(); window.addEventListener('resize', placePastille);
  BoutonInstaller.monter({ cible: S.pastille, nom: 'Pompa', icone: 'icons/icon-192.png', langue: S.lang, serviceWorker: 'sw.js', t: tr });
  // L'événement « installable » a pu arriver avant que le bouton écoute : on le lui rejoue.
  if (window.__bip) { var bip = window.__bip, rejeu = new Event('beforeinstallprompt'); rejeu.prompt = function () { return bip.prompt(); }; Object.defineProperty(rejeu, 'userChoice', { get: function () { return bip.userChoice; } }); window.dispatchEvent(rejeu); }
}
function render() {
  var root = document.getElementById('root'); if (!root) return;
  document.body.classList.toggle('has-tabbar', !!S.user);
  if (!S.info) { root.replaceChildren(loading()); return; }
  var path = currentPath();
  if (S.user && !routeOk(path)) { path = role() === 'livreur' ? '/livraisons' : '/'; if (currentPath() !== path) { history.replaceState(null, '', '#' + path); } }
  S.path = path; window.scrollTo(0, 0);
  root.replaceChildren(S.user ? Shell(path) : Public(path));
  document.title = (S.user ? tr(titleFor(path)) + ' · ' : '') + 'Pompa';
  saison(); placePastille();
}
/** La pastille « Installer » vit dans un emplacement qui change de place : dans l'en-tête sur les écrans connectés (elle ne recouvre alors aucune commande), flottante en haut de l'écran sur l'accueil public. */
function placePastille() {
  var p = S.pastille; if (!p) return; var top = document.querySelector('header.top');
  // Mobile connecté : la langue et le thème (bas de page) occupent le haut de l'en-tête ; la pastille a sa propre ligne juste dessous, pour ne jamais masquer une commande.
  if (top && window.matchMedia('(max-width: 860px)').matches) { p.className = 'bi-slot sousentete'; if (p.previousSibling !== top) top.after(p); }
  else if (top) { var qui = top.querySelector('.who'); p.className = 'bi-slot dansentete'; if (p.parentNode !== top || p.nextSibling !== qui) top.insertBefore(p, qui); }
  else if (p.parentNode !== document.body || p.className !== 'bi-slot flottante') { p.className = 'bi-slot flottante'; document.body.append(p); }
}
/** Thème saisonnier discret (brique themedynamique, copiée de lib) : accueil et connexion = tout ; écrans de travail connectés = guirlande très discrète, sans neige ni étoiles. */
function saison() {   // (la pastille suit aussi les changements de taille d'écran : voir placePastille)
  if (!window.ThemeDynamique) return; var mode = S.user ? 'travail' : 'accueil';
  if (S.saisonMode === mode) return; if (S.saisonMode) ThemeDynamique.demonter(); S.saisonMode = mode;
  ThemeDynamique.monter({ langue: S.lang, mode: mode, theme: { a: 'var(--accent)', z: 4 } });
}
function setMe(me) { S.me = me; S.user = me.user; S.owner = !!me.owner; S.clientsFetched = false; }
function boot() {
  var qs = new URLSearchParams(location.search); var saved = ''; try { saved = localStorage.getItem('pompa-code') || ''; } catch (e) { /* ignore */ }
  var tk = null; try { tk = sessionStorage.getItem('tk') || localStorage.getItem('pompa-tk'); S.back = JSON.parse(sessionStorage.getItem('bk') || 'null'); } catch (e) { S.back = null; }
  if (!S.token && tk) S.token = tk; if (!tk) S.token = null;
  try { S.clientsList = JSON.parse(sessionStorage.getItem('cl') || 'null') || undefined; } catch (e) { /* ignore */ }
  render();
  var code = (qs.get('c') || saved || '').toUpperCase();
  call('appInfo', code).catch(function () { return call('appInfo', ''); }).then(function (info) { S.info = info; montePied(); }).then(function () {
    if (!S.token) return null;
    return call('me').then(setMe).catch(function () { S.token = null; S.user = null; try { sessionStorage.removeItem('tk'); localStorage.removeItem('pompa-tk'); } catch (e) { /* ignore */ } });
  }).then(function () { if (!S.token) { S.user = null; S.me = null; } render(); loadBadges(); }).catch(function (e) { document.getElementById('root').replaceChildren(h('div', { class: 'wrap', style: 'padding-top:40px' }, h('p', { class: 'msg err' }, tr(e.message)), h('button', { onclick: boot }, tr('Réessayer')))); });
}
window.addEventListener('hashchange', render);
setInterval(function () { if (S.user && !document.hidden) loadBadges(); }, 45000);
