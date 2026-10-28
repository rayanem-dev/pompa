> **Version de référence conservée.** La version actuelle de Pompa (Google Apps Script ou PHP/MySQL) est à la racine du dépôt ; ce dossier garde la première version React + Supabase, hors ligne.

# Pompa – gestion de station-service (PWA)

Application web installable (PWA), hors ligne d'abord, en français et en arabe (RTL).

## Fonctionnalités
- **Postes** : ouverture, index de départ/fin par pistolet, clôture avec espèces / TPE / bons, écart de caisse par pompiste.
- **Cuves** : stock théorique (initial + livraisons − ventes), jaugeage réel, écart, alerte niveau bas.
- **Livraisons** : bon de livraison, volume facturé vs reçu.
- **Stock** : huiles, filtres, consommables ; entrées, ventes comptoir, sorties internes, seuils d'alerte.
- **Rapports** : par période, par pompiste, par carburant, export CSV et PDF (impression).
- **Équipe** : le gérant crée ses pompistes. **Réglages** : carburants/prix, cuves, pompes, pistolets.
- **Super admin** : crée les stations clientes (avec compte gérant), prolonge l'abonnement, suspend/réactive. Une station suspendue ou expirée est bloquée.
- **Rôles** : superadmin, gérant (tout), pompiste (postes et stock uniquement).

## Démarrer
```bash
npm install
npm run dev
```
Sans configuration, l'app tourne en **mode démo 100 % local** (données d'exemple, choix du profil à l'écran de connexion).

## Mode production (Supabase)
1. Créez un projet Supabase, exécutez `supabase/schema.sql` dans l'éditeur SQL.
2. Déployez la fonction : `supabase functions deploy create-user`.
3. Créez un utilisateur dans *Authentication*, puis insérez son profil `superadmin` (commande en bas de `schema.sql`).
4. Copiez `.env.example` en `.env` et renseignez `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`.
5. `npm run build` et hébergez `dist/` en HTTPS (Netlify, Cloudflare Pages, Vercel…).

Les données sont saisies en local (IndexedDB) puis synchronisées automatiquement au retour du réseau (dernière modification gagnante).

## Stack
React + TypeScript + Vite, Tailwind, react-router, react-hook-form + zod, Dexie (IndexedDB), Supabase, i18next, Recharts, vite-plugin-pwa.
