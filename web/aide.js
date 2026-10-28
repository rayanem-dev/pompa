/* Pompa — aide intégrée : guides pas à pas par profil, avec captures d'écran, et questions fréquentes. Chaque texte passe par tr() (traduit en anglais et en arabe). */
'use strict';
// profil : agent = pompiste, staff = responsable et gérant, admin = gérant seul.  page : écran où le bouton « ? » ouvre ce guide.
var AIDE = [
  { id: 'poste-ouvrir', profil: 'agent', page: '/', ico: '▶️', titre: 'Ouvrir mon poste', img: 'poste-ouvrir',
    intro: 'Avant de servir le premier client, vous ouvrez votre poste : c’est lui qui rattache les litres et l’argent à votre nom.',
    etapes: ['Sur l’écran d’accueil, touchez « Ouvrir mon poste ».', 'Pour chaque pistolet que vous allez utiliser, relevez l’index affiché sur le compteur et vérifiez qu’il correspond au chiffre proposé.', 'Si le chiffre est différent, corrigez-le : le gérant sera prévenu de la différence.', 'Décochez les pistolets que vous n’utilisez pas, puis touchez « Ouvrir le poste ».'],
    astuce: 'Un pistolet déjà pris par un autre pompiste apparaît grisé : il ne peut pas être utilisé dans deux postes en même temps.' },
  { id: 'comptoir', profil: 'agent', page: '/stock', ico: '🛒', titre: 'Vendre au comptoir (huile, filtre…)', img: 'stock-vendre',
    intro: 'Les ventes de produits faites pendant votre poste sont ajoutées à la recette que vous devez remettre.',
    etapes: ['Ouvrez l’onglet « Stock » et trouvez le produit (recherche par nom).', 'Touchez « Vendre », indiquez la quantité.', 'Validez : le stock diminue et la vente est rattachée à votre poste ouvert.'],
    astuce: 'Ouvrez votre poste avant de vendre : sans poste ouvert, la vente n’est pas comptée dans votre recette.' },
  { id: 'poste-cloturer', profil: 'agent', page: '/postes', ico: '🏁', titre: 'Clôturer mon poste', img: 'poste-cloturer',
    intro: 'En fin de service, vous relevez les index de fin et vous déclarez l’argent remis. Pompa calcule la recette attendue et l’écart.',
    etapes: ['Touchez « Clôturer mon poste ».', 'Saisissez l’index de fin de chaque pistolet : les litres et le montant se calculent tout seuls.', 'Indiquez l’argent remis : espèces, carte et bons.', 'Vérifiez la ligne « Écart » : en vert la caisse est juste, en rouge il manque de l’argent.', 'Touchez « Clôturer le poste », puis imprimez le bordereau si besoin.'],
    astuce: 'Une erreur de saisie après la clôture ? Demandez au responsable ou au gérant de corriger le poste.' },
  { id: 'ecart', profil: 'agent', page: '', ico: '⚖️', titre: 'Comprendre l’écart de caisse', img: '',
    intro: 'Écart = argent remis − recette attendue.',
    etapes: ['Recette attendue = litres vendus × prix de chaque carburant + ventes au comptoir de votre poste.', 'Un écart négatif (rouge) signifie qu’il manque de l’argent ; positif, qu’il y en a trop.', 'Une petite différence est tolérée : le seuil est réglé par le gérant.'] },

  { id: 'suivi-postes', profil: 'staff', page: '/postes', ico: '⏱️', titre: 'Suivre les postes et les écarts', img: 'postes-liste',
    intro: 'La liste des postes montre qui travaille, les litres vendus et l’écart de caisse de chacun.',
    etapes: ['Ouvrez « Postes » : choisissez la période et, si besoin, un pompiste.', 'Touchez un poste pour voir le détail : index, litres, montants, espèces, carte, bons.', 'Un poste encore ouvert peut être clôturé à la place du pompiste ou annulé s’il a été ouvert par erreur.', 'Pour corriger une erreur de saisie dans un poste clôturé, touchez « Corriger » : la correction est tracée.'],
    astuce: 'Un avertissement jaune « index de départ différents » signale des litres vendus entre deux postes sans être enregistrés : à vérifier.' },
  { id: 'cuves', profil: 'staff', page: '/cuves', ico: '🛢️', titre: 'Contrôler les cuves (jaugeage)', img: 'cuves',
    intro: 'Le stock théorique d’une cuve = dernier jaugeage + carburant reçu − litres vendus depuis. Le jaugeage compare ce chiffre à la mesure réelle.',
    etapes: ['Mesurez la cuve avec la jauge.', 'Ouvrez « Cuves », touchez « Faire un jaugeage » et saisissez le volume mesuré.', 'Pompa affiche l’écart : au-delà de la tolérance, une alerte rouge apparaît sur l’accueil.', 'Le jaugeage devient la nouvelle référence de la cuve.'],
    astuce: 'Faites le jaugeage entre deux postes, quand aucun pistolet de la cuve n’est en service.' },
  { id: 'livraisons', profil: 'staff', page: '/livraisons', ico: '🚚', titre: 'Enregistrer une livraison de carburant', img: 'livraison-nouvelle',
    intro: 'Chaque livraison compare le volume facturé au volume réellement reçu.',
    etapes: ['Ouvrez « Livraisons » et touchez « Livraison ».', 'Choisissez la cuve, saisissez le numéro du bon de livraison et le fournisseur.', 'Indiquez le volume facturé, puis le volume reçu mesuré à la jauge après le dépotage.', 'Saisissez le prix d’achat par litre et le montant payé : le reste est une dette fournisseur, que vous soldez plus tard.'],
    astuce: 'Un écart entre facturé et reçu est signalé en rouge : gardez le bon de livraison pour réclamer.' },
  { id: 'stock', profil: 'staff', page: '/stock', ico: '📦', titre: 'Gérer le stock (huiles, filtres, consommables)', img: 'stock',
    intro: 'Le catalogue regroupe les produits vendus au comptoir ou utilisés par la station.',
    etapes: ['Touchez « Produit » pour en créer un : nom, catégorie, prix d’achat et de vente, seuil d’alerte, stock initial.', 'Touchez « Mouvement » : entrée (achat), vente, usage interne, perte, inventaire ou ajustement.', 'Le prix d’achat moyen est recalculé à chaque entrée.', 'Les produits sous le seuil sont signalés sur l’accueil.'] },
  { id: 'rapports', profil: 'staff', page: '/rapports', ico: '📈', titre: 'Lire les rapports', img: 'rapports',
    intro: 'Les rapports résument une période : litres, recettes, écarts, livraisons, pertes de cuve, marge et résultat.',
    etapes: ['Choisissez la période (7 jours, ce mois, l’année…).', 'Consultez les totaux par pompiste, par carburant et par jour.', 'Exportez en CSV pour Excel, ou imprimez la page.'],
    astuce: 'La marge carburant utilise le prix d’achat moyen de vos livraisons : enregistrez le prix d’achat à chaque livraison.' },

  { id: 'demarrer', profil: 'admin', page: '/reglages', ico: '🚀', titre: 'Configurer la station au démarrage', img: 'accueil-modele',
    intro: 'La première fois, vous choisissez un modèle de station ; Pompa crée les carburants, les cuves, les pompes et les pistolets.',
    etapes: ['Sur l’accueil, choisissez « Petite », « Standard » ou « Grande station » (avec ou sans produits d’exemple).', 'Ouvrez « Réglages » : vérifiez le nom de la station, la devise et les prix des carburants.', 'Pour chaque cuve, indiquez la capacité et le volume de départ ; faites un premier jaugeage.', 'Dans « Pompes et pistolets », saisissez l’index actuel du compteur de chaque pistolet.', 'Créez les comptes de vos pompistes dans « Équipe ».'] },
  { id: 'equipe', profil: 'admin', page: '/equipe', ico: '🧑‍🤝‍🧑', titre: 'Créer l’équipe et les accès', img: 'equipe',
    intro: 'Chaque personne a son compte et ne voit que ce qui la concerne.',
    etapes: ['Ouvrez « Équipe » puis « Utilisateur ».', 'Choisissez le profil : Pompiste (son poste et la vente au comptoir), Responsable (postes, cuves, stock, chiffres) ou Gérant (tout).', 'Notez le mot de passe provisoire affiché et transmettez-le à la personne.', 'Pour retirer l’accès, décochez « Compte actif » (l’historique est conservé).'] },
  { id: 'reglages', profil: 'admin', page: '/reglages', ico: '⚙️', titre: 'Prix, tolérances et alertes', img: 'reglages',
    intro: 'Réglages vous permet d’adapter Pompa à votre station.',
    etapes: ['Changez le prix d’un carburant : le nouveau prix s’applique aux prochains postes, les anciens gardent leur prix.', 'Fixez l’écart de caisse toléré par poste et l’écart de cuve toléré (en litres) : au-delà, des alertes apparaissent.', 'Ajoutez une cuve, une pompe ou un pistolet quand la station évolue.', 'Un élément déjà utilisé est archivé, jamais effacé : l’historique reste exact.'] }
];
var FAQ = [
  ['J’ai oublié de clôturer mon poste hier.', 'Le responsable ou le gérant peut clôturer un poste à votre place : ouvrez le poste dans « Postes » et touchez « Clôturer à sa place ».'],
  ['Je me suis trompé d’index à la clôture.', 'Demandez au responsable ou au gérant : « Corriger » recalcule les litres, la recette attendue, l’écart et le stock de la cuve.'],
  ['Le pistolet est déjà pris par un autre poste.', 'Un pistolet ne peut être dans deux postes à la fois. Faites clôturer l’autre poste, ou choisissez un autre pistolet.'],
  ['Pourquoi y a-t-il un écart entre le stock théorique et la jauge ?', 'Évaporation, erreur de mesure, litres servis sans poste ouvert, fuite ou vol. Refaites une mesure : si l’écart persiste, vérifiez les index et les livraisons.'],
  ['Comment changer le prix du carburant ?', 'Réglages › Carburants et prix. Le nouveau prix s’applique aux postes ouverts après la modification.'],
  ['J’ai oublié mon mot de passe.', 'Demandez au gérant : dans « Équipe », il génère un nouveau mot de passe. Le gérant s’adresse à l’éditeur de Pompa.'],
  ['Comment installer Pompa sur mon téléphone ?', 'Touchez le bouton « Installer » en haut de l’écran (sur iPhone : Partager › Sur l’écran d’accueil).'],
  ['Pompa fonctionne-t-il sans internet ?', 'Non : une connexion est nécessaire pour enregistrer. Si le réseau coupe, attendez son retour avant de valider ; vos saisies à l’écran ne sont pas perdues tant que la page reste ouverte.']
];
function aideVue() { return role() === 'agent' ? 'agent' : role() === 'admin' ? 'admin' : 'staff'; }
function aideVisible(g) { var r = role(); return g.profil === 'agent' || (g.profil === 'staff' && r !== 'agent') || (g.profil === 'admin' && r === 'admin'); }
function aideImg(nom) {
  var img = h('img', { class: 'aide-img', alt: '', loading: 'lazy', src: 'aide/' + S.lang + '/' + nom + '.png' });
  img.onerror = function () { if (!img.dataset.fr) { img.dataset.fr = 1; img.src = 'aide/fr/' + nom + '.png'; } else img.remove(); };
  return img;
}
function aideGuide(g, ouvert) {
  var d = h('details', { class: 'card aide', id: 'aide-' + g.id }); if (ouvert) d.setAttribute('open', '');
  d.append(h('summary', null, h('span', { class: 'e' }, g.ico), h('b', null, tr(g.titre))), h('div', { class: 'aide-corps' }, h('p', null, tr(g.intro)), h('ol', null, g.etapes.map(function (e) { return h('li', null, tr(e)); })), g.astuce ? h('p', { class: 'astuce' }, '💡 ' + tr(g.astuce)) : null, g.img ? aideImg(g.img) : null));
  return d;
}
function AidePage() {
  var qs = new URLSearchParams((location.hash.split('?')[1] || '')); var cible = qs.get('s') || ''; var f = { q: '' }; var out = h('div', { class: 'stack' });
  var vue = AIDE.filter(aideVisible); var mine = vue.filter(function (g) { return g.profil === aideVue() || (aideVue() === 'admin' && g.profil === 'admin'); });
  function draw() {
    var q = normalise(f.q);
    var gs = vue.filter(function (g) { return !q || normalise(tr(g.titre) + ' ' + tr(g.intro) + ' ' + g.etapes.map(tr).join(' ')).indexOf(q) >= 0; });
    var fq = FAQ.filter(function (x) { return !q || normalise(tr(x[0]) + ' ' + tr(x[1])).indexOf(q) >= 0; });
    var groupe = function (titre, l) { return l.length ? h('div', { class: 'stack' }, h('h2', null, tr(titre)), l.map(function (g) { return aideGuide(g, g.id === cible || (!!q && gs.length <= 3)); })) : null; };
    out.replaceChildren(groupe('Pour le pompiste', gs.filter(function (g) { return g.profil === 'agent'; })), groupe('Pour le responsable et le gérant', gs.filter(function (g) { return g.profil === 'staff'; })), groupe('Pour le gérant', gs.filter(function (g) { return g.profil === 'admin'; })),
      fq.length ? h('div', { class: 'stack' }, h('h2', null, tr('Questions fréquentes')), fq.map(function (x) { return h('details', { class: 'card aide' }, h('summary', null, h('b', null, tr(x[0]))), h('div', { class: 'aide-corps' }, h('p', null, tr(x[1])))); })) : null,
      !gs.length && !fq.length ? empty('🔎', 'Aucun résultat') : null);
    var c = cible && document.getElementById('aide-' + cible); if (c) setTimeout(function () { c.scrollIntoView({ block: 'start' }); }, 50);
  }
  var q = h('input', { type: 'search', placeholder: tr('Rechercher dans l’aide…') }); q.oninput = function () { f.q = q.value; draw(); };
  draw(); void mine;
  return h('div', { class: 'stack' }, h('div', { class: 'card compact stack' }, h('b', null, '❓ ' + tr('Comment pouvons-nous vous aider ?')), q, h('p', { class: 'muted' }, tr('Besoin d’aide ? Contactez votre responsable ou le support de Pompa.'))), out);
}
Object.assign(ROUTES, { '/aide': AidePage });
