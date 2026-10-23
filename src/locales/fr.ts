const fr = {
  common: {
    save: 'Enregistrer', add: 'Ajouter', edit: 'Modifier', details: 'Détails', note: 'Note', date: 'Date', search: 'Rechercher…',
    saved: 'Enregistré ✓', confirmDelete: 'Supprimer cet élément ?', active: 'Actif', inactive: 'Inactif',
  },
  roles: { superadmin: 'Super administrateur', manager: 'Gérant', attendant: 'Pompiste' },
  auth: {
    tagline: 'Gestion de station-service', email: 'Email', password: 'Mot de passe', login: 'Se connecter', logout: 'Quitter',
    demoNote: 'Mode démo local (aucun serveur configuré). Choisissez un profil pour essayer l’application.',
  },
  blocked: {
    suspended: 'Compte suspendu', expired: 'Abonnement expiré',
    help: 'Contactez votre fournisseur pour réactiver votre accès. Vos données sont conservées.',
  },
  sync: { demo: 'Mode démo', offline: 'Hors ligne', syncing: 'Synchronisation…', error: 'Erreur de synchro', ok: 'Synchronisé', pending: '{{n}} en attente' },
  nav: { dashboard: 'Accueil', shifts: 'Postes', tanks: 'Cuves', deliveries: 'Livraisons', stock: 'Stock', reports: 'Rapports', team: 'Équipe', settings: 'Réglages', stations: 'Stations' },
  dash: {
    today: 'Activité du jour', litres: 'Litres vendus', revenue: 'Recettes', gap: 'Écart caisse', openShifts: 'Postes ouverts',
    week: 'Ventes des 7 derniers jours (L)', tanks: 'Niveau des cuves', recent: 'Derniers postes clôturés',
    lowTank: '{{name}} : niveau bas, pensez à commander.', lowStock: '{{n}} article(s) sous le seuil de stock.',
  },
  shifts: {
    sub: 'Ouverture, relevés d’index et clôture avec contrôle de caisse', open: 'Ouvrir un poste', close: 'Clôturer', none: 'Aucun poste pour le moment.',
    noNozzles: 'Aucun pistolet configuré. Le gérant doit d’abord créer pompes et pistolets dans Réglages.',
    myOpen: 'Vous avez un poste ouvert. Clôturez-le en fin de service.', statusOpen: 'Ouvert', statusClosed: 'Clôturé',
    balanced: 'Caisse juste', gap: 'Écart', expected: 'Recette attendue', received: 'Recette versée', cash: 'Espèces', card: 'TPE / carte', coupons: 'Bons / coupons',
    attendant: 'Pompiste', startIndexes: 'Index de départ', endIndexes: 'Index de fin', from: 'départ',
    alreadyOpen: 'Ce pompiste a déjà un poste ouvert.', opened: 'Poste ouvert ✓', closed: 'Poste clôturé ✓',
  },
  tanks: {
    sub: 'Stock théorique et jaugeage réel', none: 'Aucune cuve. Ajoutez-en dans Réglages.', tank: 'Cuve', low: 'Niveau bas',
    theoretical: 'Théorique', lastDip: 'Dernier jaugeage', dip: 'Faire un jaugeage', history: 'Historique des jaugeages', measured: 'Volume mesuré',
    overCapacity: 'Volume supérieur à la capacité de la cuve.',
  },
  deliv: {
    sub: 'Volume facturé et volume réellement reçu', add: 'Nouvelle livraison', none: 'Aucune livraison enregistrée.', supplier: 'Fournisseur',
    invoiced: 'Facturé (L)', received: 'Reçu (L)', unitCost: 'Prix d’achat / L', gapWarn: 'Écart de {{v}} entre facturé et reçu.',
  },
  stock: {
    value: 'Valeur du stock', add: 'Nouvel article', none: 'Aucun article.', all: 'Toutes catégories', product: 'Article', category: 'Catégorie', unit: 'Unité',
    qty: 'Quantité', minQty: 'Seuil minimum', buyPrice: 'Prix d’achat', sellPrice: 'Prix de vente', low: 'Réapprovisionner', move: 'Mouvement',
    in: 'Entrée', sale: 'Vente', internal: 'Sortie interne', insufficient: 'Stock insuffisant.', current: 'Stock actuel',
    cat: { huile: 'Huiles', filtre: 'Filtres', consommable: 'Consommables', autre: 'Autres' },
  },
  reports: {
    from: 'Du', to: 'Au', week: '7 jours', month: '30 jours', byAttendant: 'Par pompiste', byFuel: 'Par carburant', counter: 'Ventes au comptoir',
    attendant: 'Pompiste', shifts: 'Postes', fuel: 'Carburant', amount: 'Montant', delivered: 'Carburant reçu', profit: 'Marge',
  },
  team: { sub: 'Comptes de vos pompistes', add: 'Nouveau pompiste', name: 'Nom', role: 'Rôle', status: 'Statut', deactivate: 'Désactiver', activate: 'Activer' },
  settings: {
    logo: 'Logo de l’application',
    general: 'Général', station: 'Station', currency: 'Monnaie', expires: 'Abonnement jusqu’au', language: 'Langue', fuels: 'Carburants et prix',
    tanks: 'Cuves', pumps: 'Pompes et pistolets', addNozzle: 'Ajouter un pistolet', index: 'Index', price: 'Prix / L', color: 'Couleur',
    capacity: 'Capacité', initial: 'Volume initial', minLevel: 'Seuil bas',
    dlg: { fuel: 'Carburant', tank: 'Cuve', pump: 'Pompe', nozzle: 'Pistolet' },
  },
  admin: {
    sub: 'Gestion des stations clientes', add: 'Nouvelle station', total: 'Stations', active: 'Actives', blocked: 'Bloquées', none: 'Aucune station cliente.',
    suspended: 'Suspendue', expired: 'Expirée', days: 'jours', year: 'an', suspend: 'Suspendre', reactivate: 'Réactiver',
    confirmSuspend: 'Suspendre cette station ? Ses utilisateurs seront bloqués.', city: 'Ville', phone: 'Téléphone', owner: 'Propriétaire', manager: 'Compte du gérant',
  },
};
export default fr;
export type Dict = typeof fr;
