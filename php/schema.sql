-- Pompa — schéma MySQL (généré par dev/gen-php-schema.js : ne pas modifier à la main).
-- L'installateur (install.php) l'exécute pour vous ; vous pouvez aussi l'importer dans phpMyAdmin.
-- Chaque onglet de la version Google Sheets devient une table ; « station » vaut '' pour l'espace de l'éditeur, sinon le code de la station cliente.

CREATE TABLE IF NOT EXISTS pompa_props (k VARCHAR(64) NOT NULL PRIMARY KEY, v TEXT NOT NULL) DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS pompa_cache (k VARCHAR(190) NOT NULL PRIMARY KEY, v TEXT NOT NULL, exp BIGINT NOT NULL) DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS pompa_mails (id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY, date VARCHAR(19) NOT NULL, a VARCHAR(255) NOT NULL, sujet VARCHAR(255) NOT NULL, corps TEXT NOT NULL) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pompa_agents (
  seq BIGINT NOT NULL AUTO_INCREMENT,
  station VARCHAR(24) NOT NULL DEFAULT '',
  `id` VARCHAR(64) NOT NULL,
  `nom` VARCHAR(255) NOT NULL DEFAULT '',
  `email` VARCHAR(255) NOT NULL DEFAULT '',
  `hash` VARCHAR(255) NOT NULL DEFAULT '',
  `salt` VARCHAR(255) NOT NULL DEFAULT '',
  `role` VARCHAR(255) NOT NULL DEFAULT '',
  `actif` VARCHAR(255) NOT NULL DEFAULT '',
  `type` VARCHAR(255) NOT NULL DEFAULT '',
  `contrat` VARCHAR(255) NOT NULL DEFAULT '',
  `tel` VARCHAR(255) NOT NULL DEFAULT '',
  `cree_le` VARCHAR(255) NOT NULL DEFAULT '',
  PRIMARY KEY (station, `id`),
  UNIQUE KEY k_seq (seq)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pompa_params (
  seq BIGINT NOT NULL AUTO_INCREMENT,
  station VARCHAR(24) NOT NULL DEFAULT '',
  `cle` VARCHAR(64) NOT NULL,
  `valeur` VARCHAR(255) NOT NULL DEFAULT '',
  PRIMARY KEY (station, `cle`),
  UNIQUE KEY k_seq (seq)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pompa_carburants (
  seq BIGINT NOT NULL AUTO_INCREMENT,
  station VARCHAR(24) NOT NULL DEFAULT '',
  `id` VARCHAR(64) NOT NULL,
  `nom` VARCHAR(255) NOT NULL DEFAULT '',
  `prix` VARCHAR(255) NOT NULL DEFAULT '',
  `couleur` VARCHAR(255) NOT NULL DEFAULT '',
  `ordre` VARCHAR(255) NOT NULL DEFAULT '',
  `actif` VARCHAR(255) NOT NULL DEFAULT '',
  PRIMARY KEY (station, `id`),
  UNIQUE KEY k_seq (seq)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pompa_cuves (
  seq BIGINT NOT NULL AUTO_INCREMENT,
  station VARCHAR(24) NOT NULL DEFAULT '',
  `id` VARCHAR(64) NOT NULL,
  `nom` VARCHAR(255) NOT NULL DEFAULT '',
  `carburant_id` VARCHAR(255) NOT NULL DEFAULT '',
  `capacite` VARCHAR(255) NOT NULL DEFAULT '',
  `initial` VARCHAR(255) NOT NULL DEFAULT '',
  `seuil` VARCHAR(255) NOT NULL DEFAULT '',
  `actif` VARCHAR(255) NOT NULL DEFAULT '',
  PRIMARY KEY (station, `id`),
  UNIQUE KEY k_seq (seq)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pompa_pompes (
  seq BIGINT NOT NULL AUTO_INCREMENT,
  station VARCHAR(24) NOT NULL DEFAULT '',
  `id` VARCHAR(64) NOT NULL,
  `nom` VARCHAR(255) NOT NULL DEFAULT '',
  `actif` VARCHAR(255) NOT NULL DEFAULT '',
  PRIMARY KEY (station, `id`),
  UNIQUE KEY k_seq (seq)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pompa_pistolets (
  seq BIGINT NOT NULL AUTO_INCREMENT,
  station VARCHAR(24) NOT NULL DEFAULT '',
  `id` VARCHAR(64) NOT NULL,
  `pompe_id` VARCHAR(255) NOT NULL DEFAULT '',
  `nom` VARCHAR(255) NOT NULL DEFAULT '',
  `carburant_id` VARCHAR(255) NOT NULL DEFAULT '',
  `cuve_id` VARCHAR(255) NOT NULL DEFAULT '',
  `indexe` VARCHAR(255) NOT NULL DEFAULT '',
  `actif` VARCHAR(255) NOT NULL DEFAULT '',
  PRIMARY KEY (station, `id`),
  UNIQUE KEY k_seq (seq)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pompa_postes (
  seq BIGINT NOT NULL AUTO_INCREMENT,
  station VARCHAR(24) NOT NULL DEFAULT '',
  `id` VARCHAR(64) NOT NULL,
  `num` VARCHAR(255) NOT NULL DEFAULT '',
  `jour` VARCHAR(10) NOT NULL DEFAULT '',
  `agent_id` VARCHAR(255) NOT NULL DEFAULT '',
  `agent_nom` VARCHAR(255) NOT NULL DEFAULT '',
  `ouvert_le` VARCHAR(19) NOT NULL DEFAULT '',
  `ferme_le` VARCHAR(19) NOT NULL DEFAULT '',
  `statut` VARCHAR(255) NOT NULL DEFAULT '',
  `litres` VARCHAR(255) NOT NULL DEFAULT '',
  `comptoir` VARCHAR(255) NOT NULL DEFAULT '',
  `attendu` VARCHAR(255) NOT NULL DEFAULT '',
  `especes` VARCHAR(255) NOT NULL DEFAULT '',
  `carte` VARCHAR(255) NOT NULL DEFAULT '',
  `bons` VARCHAR(255) NOT NULL DEFAULT '',
  `ecart` VARCHAR(255) NOT NULL DEFAULT '',
  `trou` VARCHAR(255) NOT NULL DEFAULT '',
  `note` TEXT NOT NULL,
  KEY k_jour (station, `jour`),
  PRIMARY KEY (station, `id`),
  UNIQUE KEY k_seq (seq)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pompa_releves (
  seq BIGINT NOT NULL AUTO_INCREMENT,
  station VARCHAR(24) NOT NULL DEFAULT '',
  `id` VARCHAR(64) NOT NULL,
  `poste_id` VARCHAR(255) NOT NULL DEFAULT '',
  `jour` VARCHAR(10) NOT NULL DEFAULT '',
  `date` VARCHAR(19) NOT NULL DEFAULT '',
  `pistolet_id` VARCHAR(255) NOT NULL DEFAULT '',
  `nom` VARCHAR(255) NOT NULL DEFAULT '',
  `carburant_id` VARCHAR(255) NOT NULL DEFAULT '',
  `cuve_id` VARCHAR(255) NOT NULL DEFAULT '',
  `prix` VARCHAR(255) NOT NULL DEFAULT '',
  `debut` VARCHAR(255) NOT NULL DEFAULT '',
  `fin` VARCHAR(255) NOT NULL DEFAULT '',
  `litres` VARCHAR(255) NOT NULL DEFAULT '',
  `montant` VARCHAR(255) NOT NULL DEFAULT '',
  KEY k_jour (station, `jour`),
  KEY k_date (station, `date`),
  PRIMARY KEY (station, `id`),
  UNIQUE KEY k_seq (seq)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pompa_livraisons (
  seq BIGINT NOT NULL AUTO_INCREMENT,
  station VARCHAR(24) NOT NULL DEFAULT '',
  `id` VARCHAR(64) NOT NULL,
  `num` VARCHAR(255) NOT NULL DEFAULT '',
  `date` VARCHAR(19) NOT NULL DEFAULT '',
  `jour` VARCHAR(10) NOT NULL DEFAULT '',
  `cuve_id` VARCHAR(255) NOT NULL DEFAULT '',
  `cuve_nom` VARCHAR(255) NOT NULL DEFAULT '',
  `fournisseur_id` VARCHAR(255) NOT NULL DEFAULT '',
  `fournisseur_nom` VARCHAR(255) NOT NULL DEFAULT '',
  `bl` VARCHAR(255) NOT NULL DEFAULT '',
  `facture` VARCHAR(255) NOT NULL DEFAULT '',
  `recu` VARCHAR(255) NOT NULL DEFAULT '',
  `cout` VARCHAR(255) NOT NULL DEFAULT '',
  `total` VARCHAR(255) NOT NULL DEFAULT '',
  `paye` VARCHAR(255) NOT NULL DEFAULT '',
  `agent_nom` VARCHAR(255) NOT NULL DEFAULT '',
  `note` TEXT NOT NULL,
  KEY k_jour (station, `jour`),
  KEY k_date (station, `date`),
  PRIMARY KEY (station, `id`),
  UNIQUE KEY k_seq (seq)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pompa_jaugeages (
  seq BIGINT NOT NULL AUTO_INCREMENT,
  station VARCHAR(24) NOT NULL DEFAULT '',
  `id` VARCHAR(64) NOT NULL,
  `date` VARCHAR(19) NOT NULL DEFAULT '',
  `jour` VARCHAR(10) NOT NULL DEFAULT '',
  `cuve_id` VARCHAR(255) NOT NULL DEFAULT '',
  `cuve_nom` VARCHAR(255) NOT NULL DEFAULT '',
  `mesure` VARCHAR(255) NOT NULL DEFAULT '',
  `theorique` VARCHAR(255) NOT NULL DEFAULT '',
  `ecart` VARCHAR(255) NOT NULL DEFAULT '',
  `agent_nom` VARCHAR(255) NOT NULL DEFAULT '',
  `note` TEXT NOT NULL,
  KEY k_jour (station, `jour`),
  KEY k_date (station, `date`),
  PRIMARY KEY (station, `id`),
  UNIQUE KEY k_seq (seq)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pompa_produits (
  seq BIGINT NOT NULL AUTO_INCREMENT,
  station VARCHAR(24) NOT NULL DEFAULT '',
  `id` VARCHAR(64) NOT NULL,
  `nom` VARCHAR(255) NOT NULL DEFAULT '',
  `categorie` VARCHAR(255) NOT NULL DEFAULT '',
  `unite` VARCHAR(255) NOT NULL DEFAULT '',
  `prix_achat` VARCHAR(255) NOT NULL DEFAULT '',
  `prix_vente` VARCHAR(255) NOT NULL DEFAULT '',
  `stock` VARCHAR(255) NOT NULL DEFAULT '',
  `seuil` VARCHAR(255) NOT NULL DEFAULT '',
  `actif` VARCHAR(255) NOT NULL DEFAULT '',
  `note` TEXT NOT NULL,
  `cree_le` VARCHAR(255) NOT NULL DEFAULT '',
  PRIMARY KEY (station, `id`),
  UNIQUE KEY k_seq (seq)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pompa_mouvements (
  seq BIGINT NOT NULL AUTO_INCREMENT,
  station VARCHAR(24) NOT NULL DEFAULT '',
  `id` VARCHAR(64) NOT NULL,
  `date` VARCHAR(19) NOT NULL DEFAULT '',
  `jour` VARCHAR(10) NOT NULL DEFAULT '',
  `produit_id` VARCHAR(255) NOT NULL DEFAULT '',
  `nom` VARCHAR(255) NOT NULL DEFAULT '',
  `type` VARCHAR(255) NOT NULL DEFAULT '',
  `qte` VARCHAR(255) NOT NULL DEFAULT '',
  `pu` VARCHAR(255) NOT NULL DEFAULT '',
  `ref` VARCHAR(255) NOT NULL DEFAULT '',
  `agent_nom` VARCHAR(255) NOT NULL DEFAULT '',
  `note` TEXT NOT NULL,
  KEY k_jour (station, `jour`),
  KEY k_date (station, `date`),
  PRIMARY KEY (station, `id`),
  UNIQUE KEY k_seq (seq)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pompa_fournisseurs (
  seq BIGINT NOT NULL AUTO_INCREMENT,
  station VARCHAR(24) NOT NULL DEFAULT '',
  `id` VARCHAR(64) NOT NULL,
  `nom` VARCHAR(255) NOT NULL DEFAULT '',
  `tel` VARCHAR(255) NOT NULL DEFAULT '',
  `adresse` VARCHAR(255) NOT NULL DEFAULT '',
  `note` TEXT NOT NULL,
  PRIMARY KEY (station, `id`),
  UNIQUE KEY k_seq (seq)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pompa_depenses (
  seq BIGINT NOT NULL AUTO_INCREMENT,
  station VARCHAR(24) NOT NULL DEFAULT '',
  `id` VARCHAR(64) NOT NULL,
  `date` VARCHAR(19) NOT NULL DEFAULT '',
  `jour` VARCHAR(10) NOT NULL DEFAULT '',
  `categorie` VARCHAR(255) NOT NULL DEFAULT '',
  `libelle` VARCHAR(255) NOT NULL DEFAULT '',
  `montant` VARCHAR(255) NOT NULL DEFAULT '',
  `agent_nom` VARCHAR(255) NOT NULL DEFAULT '',
  KEY k_jour (station, `jour`),
  KEY k_date (station, `date`),
  PRIMARY KEY (station, `id`),
  UNIQUE KEY k_seq (seq)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pompa_clients (
  seq BIGINT NOT NULL AUTO_INCREMENT,
  station VARCHAR(24) NOT NULL DEFAULT '',
  `code` VARCHAR(64) NOT NULL,
  `nom` VARCHAR(255) NOT NULL DEFAULT '',
  `classeur_id` VARCHAR(255) NOT NULL DEFAULT '',
  `statut` VARCHAR(255) NOT NULL DEFAULT '',
  `fin_licence` VARCHAR(255) NOT NULL DEFAULT '',
  `contact` VARCHAR(255) NOT NULL DEFAULT '',
  `exec_url` VARCHAR(255) NOT NULL DEFAULT '',
  `cree_le` VARCHAR(255) NOT NULL DEFAULT '',
  `note` TEXT NOT NULL,
  `vitrine` VARCHAR(255) NOT NULL DEFAULT '',
  PRIMARY KEY (station, `code`),
  UNIQUE KEY k_seq (seq)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pompa_prospects (
  seq BIGINT NOT NULL AUTO_INCREMENT,
  station VARCHAR(24) NOT NULL DEFAULT '',
  `id` VARCHAR(64) NOT NULL,
  `date` VARCHAR(19) NOT NULL DEFAULT '',
  `societe` VARCHAR(255) NOT NULL DEFAULT '',
  `nom` VARCHAR(255) NOT NULL DEFAULT '',
  `email` VARCHAR(255) NOT NULL DEFAULT '',
  `tel` VARCHAR(255) NOT NULL DEFAULT '',
  `message` TEXT NOT NULL,
  `statut` VARCHAR(255) NOT NULL DEFAULT '',
  `note` TEXT NOT NULL,
  `client` VARCHAR(255) NOT NULL DEFAULT '',
  KEY k_date (station, `date`),
  PRIMARY KEY (station, `id`),
  UNIQUE KEY k_seq (seq)
) DEFAULT CHARSET=utf8mb4;
