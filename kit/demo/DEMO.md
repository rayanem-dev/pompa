# Démonstration simulée de Pompa (10 minutes)

Une démonstration de bout en bout, avec des données fictives réalistes, qui se rejoue à l'identique et sans aucune erreur.

## Préparer

```sh
POMPA_RESET=1 npm start        # http://localhost:8787 — recrée la démonstration (3 stations, 2 semaines d'activité)
```

| Rôle | Code entreprise | E-mail | Mot de passe |
|---|---|---|---|
| Éditeur (vous) | `ADMIN` | `admin@pompa.local` | `pompa1234` |
| Gérant — station standard | `ALAMAL` | `gerant@alamal.dz` | `demo1234` |
| Responsable | `ALAMAL` | `responsable@alamal.dz` | `demo1234` |
| Pompiste | `ALAMAL` | `sofiane@alamal.dz` (`yacine@`, `karim@`) | `demo1234` |
| Petite station / grande station | `LEPHARE` / `SAHARA` | `gerant@lephare.dz` / `gerant@sahara.dz` | `demo1234` |

Ouvrez le gérant sur l'ordinateur et le pompiste sur un téléphone (ou une fenêtre étroite) pour que le client voie les deux côtés.

## Déroulé

| Min | Écran | Ce que vous montrez | Phrase clé |
|---|---|---|---|
| 0:00 | Page d'accueil | Les trois tailles de station, le formulaire d'essai gratuit | « Une station, c'est un cahier de plus : Pompa le remplace. » |
| 1:00 | **Pompiste** · Ouvrir mon poste | Les index proposés, les pistolets déjà pris (grisés) | « Impossible de servir sur le même pistolet que son collègue. » |
| 2:00 | Pompiste · Stock › Vendre | Une huile vendue au comptoir | « La vente est rattachée à *son* poste. » |
| 3:00 | Pompiste · Clôturer mon poste | Index de fin, espèces/carte/bons : l'écart apparaît en direct | « L'écart de caisse se calcule tout seul, au centime. » |
| 4:30 | **Gérant** · Accueil | Litres du jour, cuves, alertes, pompistes en service | « Vous voyez tout, même depuis la maison. » |
| 5:30 | Postes › détail | Le poste qui vient d'être clôturé, le bouton Corriger (tracé) | « Une erreur de saisie se corrige, et la correction reste visible. » |
| 6:30 | Cuves › Faire un jaugeage | Saisir un volume mesuré : l'écart avec le stock théorique s'affiche | « Une cuve qui perd du carburant ne peut plus se cacher. » |
| 7:30 | Livraisons › Nouvelle livraison | Facturé 20 000 L, reçu 19 950 L : −50 L en rouge | « Vous gardez la preuve pour réclamer au fournisseur. » |
| 8:30 | Rapports | Par pompiste, par carburant, marge estimée, export CSV | « En fin de mois, tout est déjà calculé. » |
| 9:30 | Aide (bouton ❓) · changer la langue | Le guide du profil, l'arabe de droite à gauche | « Vos pompistes n'ont besoin d'aucune formation. » |
| 10:00 | Proposition | Essai gratuit : la station est préparée en 24 h | « Je vous prépare votre station demain. » |

## Rejouer et recapturer

`node kit/1-captures.js` rejoue ce parcours dans Chromium (en français, anglais et arabe) sur un serveur jetable, prend les captures de `kit/captures/` et échoue à la moindre erreur JavaScript.
