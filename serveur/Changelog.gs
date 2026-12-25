/**
 * Nouveautés par version. Marqueurs en début de point : « # » = réservé aux gérants et responsables, « § » = réservé à l'éditeur, « ~ » = technique (visible dans l'application, jamais publié sur la vitrine : nouveautes.json).
 * Public (page d'accueil, pompistes) : points sans marqueur ; gérant : sans « § » ; éditeur : tout (marqueurs retirés).
 */
var CHANGELOG = [
  { v: '1.5.12', date: '2026-12-25', titre: 'Mise à jour', points: ['Mise à jour des éléments communs de l’application (pied de page).', '§ compte éditeur : liste de tous les utilisateurs d’un client (modifier, mot de passe, envoyer l’accès par e-mail, désactiver) ; briques de lib resynchronisées.'] },
  { v: '1.5.11', date: '2026-12-24', titre: 'Android', points: ['Impression des bordereaux adaptée à Android (préparation de l’application Android).', '~ android/ : configuration TWA (Bubblewrap), assetlinks.json généré, workflow de compilation manuel.'] },
  { v: '1.5.10', date: '2026-12-24', titre: 'Sauvegardes', points: ['§ Diagnostic des sauvegardes pour le compte éditeur (dossier de données, chiffrement, clé de la console).'] },
  { v: '1.5.9', date: '2026-12-23', titre: 'Assistant', points: ['Le bouton de l’assistant Naïm devient une pastille ronde et propose d’essayer gratuitement.', '~ brique naim 1.3.0 de lib.'] },
  { v: '1.5.8', date: '2026-12-22', titre: 'Assistant', points: ['Un assistant, Naïm, répond à vos questions sur l’utilisation de Pompa : bouton en bas de l’écran.', '~ brique naim 1.0.0 de lib (lit naim-kb.json).'] },
  { v: '1.5.7', date: '2026-12-22', titre: 'Assistant', points: ['~ Pompa publie le contenu de son aide pour l’assistant Naïm de jawladev.com (fichier naim-kb.json généré à partir de l’aide intégrée).'] },
  { v: '1.5.6', date: '2026-12-22', titre: 'Sécurité', points: ['Les demandes d’essai passent uniquement par jawladev.com : l’application ne reçoit plus de demande publique.'] },
  { v: '1.5.5', date: '2026-12-22', titre: 'Accueil', points: ['Le lien « Essayer gratuitement » de l’accueil mène directement au formulaire d’essai.'] },
  { v: '1.5.4', date: '2026-12-22', titre: 'Accueil', points: ['L’accueil ne propose plus que la connexion ; l’essai gratuit se demande sur jawladev.com.'] },
  { v: '1.5.3', date: '2026-12-21', titre: 'Installation', points: ['La pastille « Installer » se place toute seule dans un coin libre de l’écran : elle ne recouvre plus ni le titre, ni la langue, ni le thème, ni le bouton d’aide.', '~ boutoninstaller 1.3.0 (options position, decalage, evite).'] },
  { v: '1.5.2', date: '2026-12-20', titre: 'Décor de saison', points: ['Le décor de saison s’enrichit sur les écrans de travail : une courte ligne de vœux et une neige ou des étoiles très légères, sans gêner la saisie.'] },
  { v: '1.5.1', date: '2026-12-20', titre: 'Installation', points: ['Sur téléphone, la pastille « Installer » ne recouvre plus la langue ni le thème : elle a sa propre ligne sous l’en-tête.'] },
  { v: '1.5.0', date: '2026-12-20', titre: 'Décor de saison', points: ['Un décor de saison discret accompagne les fêtes (guirlande en fin d’année, croissant et étoiles pour le Ramadan et l’Aïd, vœux en français, anglais et arabe) ; sur les écrans de travail, seule une fine guirlande reste visible.', '~ themedynamique 1.0.0 (interrupteur themedynamique.json facultatif à la racine, jamais écrasé par le déploiement) ; sauvegardes 3.0.3 (codes de station numériques).'] },
  { v: '1.4.3', date: '2026-12-19', titre: 'Installation', points: ['La pastille « Installer » affiche maintenant l’icône de l’application et s’installe en un clic ; la page d’accueil en arabe ne se décale plus sur le côté.', '~ boutoninstaller 1.2.0 (pastille) ; le champ anti-robot caché n’est plus placé à -9999px (il élargissait la page en écriture de droite à gauche).'] },
  { v: '1.4.2', date: '2026-12-18', titre: 'Fiabilité', points: ['~ Sauvegardes : une erreur inattendue de la liste renvoie le code « erreur_<type> » (au lieu d’un corps vide) pour faciliter le diagnostic depuis la console.'] },
  { v: '1.4.1', date: '2026-12-12', titre: 'Fiabilité', points: ['~ Sauvegardes : le code d’erreur « dossier » signale un dossier de données non créable (renseigner data_dir dans config.php) ; un lien de téléchargement inconnu répond toujours 404.'] },
  { v: '1.4.0', date: '2026-12-12', titre: 'Sauvegardes', points: ['Une copie chiffrée de chaque station est faite chaque nuit ; l’administrateur de la station peut en faire une à tout moment, la télécharger ou restaurer sa station à une date précise.', '~ API d’administration : routes signées de sauvegarde et de restauration (liste, sauvegarde, lien de téléchargement à usage unique, restauration d’une station), format commun JawlaDev ; une restauration ne peut jamais viser une autre station.'] },
  { v: '1.3.4', date: '2026-12-12', titre: 'Installation', points: ['Une bande « Installer » reste affichée en haut de l’écran tant que l’application n’est pas installée, avec la marche à suivre si le navigateur ne propose rien.'] },
  { v: '1.3.3', date: '2026-12-08', titre: 'Nouveautés publiées', points: ['Les nouveautés de Pompa sont désormais publiées automatiquement sur la page de présentation JawlaDev.'] },
  { v: '1.3.2', date: '2026-12-05', titre: 'Envoi des e-mails', points: ['~ Pompa peut envoyer ses e-mails par la boîte pompa@ de l’hébergeur (envoi authentifié), pour que les invitations arrivent bien.'] },
  { v: '1.3.1', date: '2026-12-05', titre: 'E-mails', points: ['~ Les e-mails de Pompa (invitations, accès créés) partent maintenant de l’adresse pompa@ du domaine, mieux acceptée par les messageries.'] },
  { v: '1.3.0', date: '2026-12-05', titre: 'Actions JawlaDev', points: ['~ JawlaDev peut aussi créer une station d’essai (avec invitation par e-mail pour choisir le mot de passe) et prolonger, suspendre, réactiver ou convertir une licence.'] },
  { v: '1.2.0', date: '2026-12-05', titre: 'Administration JawlaDev', points: ['~ Une route d’administration en lecture seule, protégée par une clé secrète, permet à JawlaDev de consulter la liste des stations clientes et de leurs licences.'] },
  { v: '1.1.4', date: '2026-11-26', titre: 'Sécurité du serveur', points: ['~ Le serveur envoie les en-têtes de protection (HTTPS obligatoire, politique de contenu, anti-intégration dans d’autres sites) et laisse la vitrine JawlaDev lire la version.'] },
  { v: '1.1.3', date: '2026-11-25', titre: 'Parcours de test', points: ['~ L’identifiant « demo » est accepté dans le formulaire de connexion ; l’icône de l’application est à la racine du site ; toutes les pages sont traduites en anglais et en arabe (connexions, nouveautés, licence).'] },
  { v: '1.1.2', date: '2026-11-25', titre: 'Sécurité', points: ['~ Le site fonctionne avec la politique de sécurité du serveur : les petits scripts de la page d’accueil sont dans des fichiers séparés.'] },
  { v: '1.1.1', date: '2026-11-23', titre: 'GPL', points: ['Le carburant « Essence super » est remplacé par le GPL (gaz de pétrole liquéfié) dans les modèles de station ; gasoil et essence sans plomb restent.'] },
  { v: '1.1.0', date: '2026-11-23', titre: 'Démonstration', points: ['Démonstration en un clic : le bouton « Essayer la démo » (ou l’identifiant demo, mot de passe demo) ouvre une station fictive aux données de la semaine, refaite chaque jour.'] },
  { v: '1.0.5', date: '2026-11-23', titre: 'Bouton Installer', points: ['Le bouton « Installer » s’affiche de nouveau : l’annonce du navigateur n’est plus manquée quand la page se charge vite.'] },
  { v: '1.0.4', date: '2026-11-23', titre: 'Accueil et installation', points: ['Le bouton « Installer » est aussi sur la page d’accueil, avant la connexion.', 'Page d’accueil réorganisée : accès directs sous le titre, connexion et essai gratuit côte à côte.'] },
  { v: '1.0.3', date: '2026-11-23', titre: 'Lien JawlaDev', points: ['Le lien « JawlaDev » du pied de page ouvre jawladev.com.'] },
  { v: '1.0.2', date: '2026-11-02', titre: 'Rester connecté', points: ['« Rester connecté » fonctionne de nouveau après la fermeture du navigateur.'] },
  { v: '1.0.1', date: '2026-10-30', titre: 'Nouveau logo', points: ['Nouveau logo « Goutte & Jauge » : goutte bleue et orange avec compteur lumineux, dans un anneau.'] },
  { v: '1.0.0', date: '2026-10-28', titre: 'Première version', points: [
    'Postes des pompistes : index de départ et de fin de chaque pistolet, argent remis (espèces, carte, bons) et écart de caisse calculé automatiquement.',
    'Cuves : stock théorique (reçu moins vendu), jaugeage réel et alerte en cas d’écart ou de niveau bas.',
    'Livraisons de carburant : bon de livraison, volume facturé comparé au volume réellement reçu, paiement du fournisseur.',
    'Petit stock : huiles, filtres et consommables, ventes au comptoir rattachées au poste, alertes de stock bas.',
    'Tableau de bord du gérant : litres vendus, recettes, écarts, niveau des cuves.',
    'Rapports par période : par pompiste, par carburant, livraisons, pertes de cuve, résultat ; export CSV.',
    'Aide intégrée par profil, français, arabe (de droite à gauche) et anglais ; thème clair et sombre ; installable sur le téléphone.',
    '# Réglages : carburants et prix, cuves, pompes et pistolets, tolérances d’écart, équipe et profils (gérant, responsable, pompiste).',
    '# Correction d’un poste clôturé et annulation d’un poste ouvert par erreur (tracées).',
    '§ Console de l’éditeur : stations clientes, licences, essais, prospects, connexions et accès support.'
  ] }
];

function changelogView(mode) {
  var out = [];
  CHANGELOG.forEach(function (v) {
    var pts = v.points.filter(function (p) {
      if (/^§ /.test(p)) return mode === 'proprio';
      if (/^# /.test(p)) return mode === 'proprio' || mode === 'staff';
      return true;
    }).map(function (p) { return p.replace(/^[§#~] /, ''); });
    if (pts.length) out.push({ v: v.v, date: v.date, titre: v.titre, points: pts });
  });
  return out;
}
