# Kit commercial de Pompa

Tout pour vendre Pompa, dans les trois langues du produit (français, anglais, arabe de droite à gauche). Ordre de la liste « kitcom » de la bibliothèque `lib`.

| # | Livrable | Dossier | Génération |
|---|---|---|---|
| 0 | **Démonstration simulée** : script de 10 minutes et captures propres (ordinateur et téléphone) | `demo/DEMO.md`, `captures/<langue>/` | `node kit/1-captures.js` |
| 1 | **Aide complète dans l'application** (guides par profil, bouton ❓, captures) | `../web/aide.js`, `../web/aide/<langue>/` | `node dev/aide-captures.js` |
| 2 | **Manuel PDF** avec captures, un chapitre par profil (pompiste, responsable, gérant) | `manuel/Pompa-manuel-<langue>.pdf` | `node kit/2-manuel.js` |
| 3 | **Présentation PowerPoint** (11 diapositives, arabe de droite à gauche) | `presentation/Pompa-presentation-<langue>.pptx` | `python3 kit/3-presentation.py` (python-pptx) |
| 4 | **E-mails vendeur HTML** prêts à envoyer : premier contact, version direction, relance, message court | `emails/<langue>/` | `node kit/4-emails.js` |
| 5 | **Flyer A5 recto-verso** avec QR code et **dépliant A4 à deux plis** | `flyer/Pompa-flyer-A5-recto-verso-<langue>.pdf`, `flyer/Pompa-depliant-A4-2-plis-<langue>.pdf` | `node kit/5-flyer.js` |

Tout régénérer : `npm run kit` (Chromium via Playwright, Python avec `python-pptx`, `pdftoppm` facultatif pour contrôler les PDF).

## À savoir

- **Textes** : `textes.js` est la source unique des textes commerciaux (slogan, arguments, profils, signature). Le manuel reprend les guides de l'aide intégrée (`web/aide.js`) et leurs traductions (`web/i18n.js`) : l'aide et le manuel ne peuvent pas se contredire.
- **QR code** : il pointe vers `POMPA_URL` (par défaut `https://jawladev.com/#pompa`, la page d’essai gratuit de la vitrine). Si l'adresse change : `POMPA_URL=https://… QRCODE_DIR=/chemin/vers/node_modules node kit/qr.js` puis `npm run kit` (`qrcode` n'est pas une dépendance du projet : `npm i qrcode` dans un dossier de travail).
- **Signature et contact** (règle du propriétaire, novembre 2026) : « JawlaDev », `pompa@jawladev.com` et le formulaire `https://jawladev.com/#contact/pompa`. Jamais de téléphone, de WhatsApp ni d'adresse personnelle ; jamais d'adresse `github.io`. Plus de démo sans inscription dans le kit : tout mène à l’inscription à l’essai gratuit sur la vitrine. Aucun prix n'est écrit dans le kit : à ajouter vous-même dans les e-mails et la présentation si vous le souhaitez.
- **Polices** : les PDF embarquent leurs polices. Dans PowerPoint, la présentation utilise Arial (présente sur Windows et macOS) ; l'aperçu LibreOffice sans cette police peut mal former certaines lettres arabes, PowerPoint et Google Slides les rendent correctement.
- **E-mails** : les fichiers `.html` s'ouvrent dans un navigateur ; copiez la page affichée dans votre messagerie, ou importez le fichier si elle accepte le HTML (mise en page en tableaux, styles en ligne, compatible Gmail et Outlook). Les objets sont dans `objets.txt`.

Police arabe : Cairo (licence OFL, `kit/polices/`), intégrée aux PDF (manuel, flyer, dépliant) par `kit/polices.js`.
