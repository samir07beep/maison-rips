# Maison Rips

Plateforme de paquets mystère de luxe — Next.js 15, TypeScript, Tailwind, Prisma, Stripe (optionnel).

## Déploiement

La commande `npm run build` génère Prisma Client puis compile Next.js. Elle ne modifie plus la base de données et ne lance pas le seed pendant le build. Avant le premier déploiement, initialisez la base séparément avec `npx prisma db push` puis `npm run db:seed`. `DATABASE_URL` sert aux connexions applicatives; `DIRECT_URL` doit pointer vers l'URL PostgreSQL directe (non poolée) pour les commandes Prisma de schéma. Gardez ces deux variables dans les variables d'environnement de l'hébergeur et ne les commitez jamais.

## Démarrage

```bash
npm install
# Configure DATABASE_URL and DIRECT_URL before initializing the database.
npx prisma db push
npm run db:seed
npm run dev


## Enrichir le catalogue existant

Pour ajouter les nouvelles boxes et pièces à une base déjà utilisée, exécutez `npm run db:topup` une seule fois depuis un environnement disposant de `DATABASE_URL` et `DIRECT_URL`. Cette commande est incrémentale : elle ajoute les nouveaux produits et boxes sans supprimer les comptes, commandes, articles, transactions ou annonces. Ne lancez pas `npm run db:seed` sur une base de production existante : le seed complet reconstruit les données.
