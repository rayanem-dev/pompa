/**
 * Pompa — configuration. Un seul espace global (Apps Script) : toutes les briques lisent CFG.
 * L'adresse publique du site (GitHub Pages, ou vide si la page est servie par Apps Script) vient de la propriété de script APP_SHELL_URL.
 */
var CFG = {
  VERSION: '1.5.10',
  NOM: 'Pompa',
  EDITEUR: 'Pompa',
  COPYRIGHT: '© 2026 JawlaDev — Tous droits réservés',
  CODE_EDITEUR: 'ADMIN',          // code entreprise réservé à la console de l'éditeur (compte suprême)
  SESSION_SECONDS: 21600,          // 6 h (maximum du cache Apps Script)
  TZ: 'Africa/Algiers',
  get APP_SHELL_URL() { var u = String(PropertiesService.getScriptProperties().getProperty('APP_SHELL_URL') || ''); return u && u.slice(-1) !== '/' ? u + '/' : u; },
  // Onglets du classeur : colonnes dans l'ordre. « Clients » et « Prospects » n'existent que dans le classeur principal (annuaire de l'éditeur).
  TABLES: {
    Agents: ['id', 'nom', 'email', 'hash', 'salt', 'role', 'actif', 'type', 'contrat', 'tel', 'cree_le'],
    Params: ['cle', 'valeur'],
    Carburants: ['id', 'nom', 'prix', 'couleur', 'ordre', 'actif'],
    Cuves: ['id', 'nom', 'carburant_id', 'capacite', 'initial', 'seuil', 'actif'],
    Pompes: ['id', 'nom', 'actif'],
    Pistolets: ['id', 'pompe_id', 'nom', 'carburant_id', 'cuve_id', 'indexe', 'actif'],
    Postes: ['id', 'num', 'jour', 'agent_id', 'agent_nom', 'ouvert_le', 'ferme_le', 'statut', 'litres', 'comptoir', 'attendu', 'especes', 'carte', 'bons', 'ecart', 'trou', 'note'],
    Releves: ['id', 'poste_id', 'jour', 'date', 'pistolet_id', 'nom', 'carburant_id', 'cuve_id', 'prix', 'debut', 'fin', 'litres', 'montant'],
    Livraisons: ['id', 'num', 'date', 'jour', 'cuve_id', 'cuve_nom', 'fournisseur_id', 'fournisseur_nom', 'bl', 'facture', 'recu', 'cout', 'total', 'paye', 'agent_nom', 'note'],
    Jaugeages: ['id', 'date', 'jour', 'cuve_id', 'cuve_nom', 'mesure', 'theorique', 'ecart', 'agent_nom', 'note'],
    Produits: ['id', 'nom', 'categorie', 'unite', 'prix_achat', 'prix_vente', 'stock', 'seuil', 'actif', 'note', 'cree_le'],
    Mouvements: ['id', 'date', 'jour', 'produit_id', 'nom', 'type', 'qte', 'pu', 'ref', 'agent_nom', 'note'],
    Fournisseurs: ['id', 'nom', 'tel', 'adresse', 'note'],
    Depenses: ['id', 'date', 'jour', 'categorie', 'libelle', 'montant', 'agent_nom'],
    Clients: ['code', 'nom', 'classeur_id', 'statut', 'fin_licence', 'contact', 'exec_url', 'cree_le', 'note', 'vitrine'],
    Prospects: ['id', 'date', 'societe', 'nom', 'email', 'tel', 'message', 'statut', 'note', 'client']
  },
  TABLES_PRINCIPAL: ['Clients', 'Prospects'],
  ROLES: ['admin', 'chef', 'agent'],
  CATEGORIES: ['huile', 'filtre', 'consommable', 'autre'],
  UNITES: ['pce', 'l', 'kg', 'boite', 'pack']
};
var ONLINE_SECONDS = 180;
