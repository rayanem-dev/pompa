<?php
// Fichier généré par dev/gen-php-schema.js à partir de serveur/Config.gs : ne pas modifier à la main.
return [
  'tables' => [
    'Agents' => ['id', 'nom', 'email', 'hash', 'salt', 'role', 'actif', 'type', 'contrat', 'tel', 'cree_le'],
    'Params' => ['cle', 'valeur'],
    'Carburants' => ['id', 'nom', 'prix', 'couleur', 'ordre', 'actif'],
    'Cuves' => ['id', 'nom', 'carburant_id', 'capacite', 'initial', 'seuil', 'actif'],
    'Pompes' => ['id', 'nom', 'actif'],
    'Pistolets' => ['id', 'pompe_id', 'nom', 'carburant_id', 'cuve_id', 'indexe', 'actif'],
    'Postes' => ['id', 'num', 'jour', 'agent_id', 'agent_nom', 'ouvert_le', 'ferme_le', 'statut', 'litres', 'comptoir', 'attendu', 'especes', 'carte', 'bons', 'ecart', 'trou', 'note'],
    'Releves' => ['id', 'poste_id', 'jour', 'date', 'pistolet_id', 'nom', 'carburant_id', 'cuve_id', 'prix', 'debut', 'fin', 'litres', 'montant'],
    'Livraisons' => ['id', 'num', 'date', 'jour', 'cuve_id', 'cuve_nom', 'fournisseur_id', 'fournisseur_nom', 'bl', 'facture', 'recu', 'cout', 'total', 'paye', 'agent_nom', 'note'],
    'Jaugeages' => ['id', 'date', 'jour', 'cuve_id', 'cuve_nom', 'mesure', 'theorique', 'ecart', 'agent_nom', 'note'],
    'Produits' => ['id', 'nom', 'categorie', 'unite', 'prix_achat', 'prix_vente', 'stock', 'seuil', 'actif', 'note', 'cree_le'],
    'Mouvements' => ['id', 'date', 'jour', 'produit_id', 'nom', 'type', 'qte', 'pu', 'ref', 'agent_nom', 'note'],
    'Fournisseurs' => ['id', 'nom', 'tel', 'adresse', 'note'],
    'Depenses' => ['id', 'date', 'jour', 'categorie', 'libelle', 'montant', 'agent_nom'],
    'Clients' => ['code', 'nom', 'classeur_id', 'statut', 'fin_licence', 'contact', 'exec_url', 'cree_le', 'note', 'vitrine'],
    'Prospects' => ['id', 'date', 'societe', 'nom', 'email', 'tel', 'message', 'statut', 'note', 'client'],
  ],
  'principal' => ['Clients', 'Prospects'],
  'longs' => ['note', 'message', 'lignes'],
  'courts' => ['jour' => 'VARCHAR(10)', 'date' => 'VARCHAR(19)', 'ouvert_le' => 'VARCHAR(19)', 'ferme_le' => 'VARCHAR(19)'],
];
