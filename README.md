# Maison Rips

Plateforme de paquets mystère de luxe — Next.js 15, TypeScript, Tailwind, Prisma, Stripe (optionnel).

## Déploiement

La commande `npm run build` génère Prisma Client puis compile Next.js. Elle ne modifie plus la base de données et ne lance pas le seed pendant le build. Avant le premier déploiement, initialisez la base séparément avec `npx prisma db push` puis `npm run db:seed`. `DATABASE_URL` est utilisée pour les connexions applicatives et les commandes Prisma. Si votre hébergeur fournit une URL poolée, utilisez une URL PostgreSQL directe pour `DATABASE_URL` pendant les commandes de schéma. Ne commitez jamais vos identifiants de base de données.

## Démarrage

```bash
npm install
# Configure DATABASE_URL before initializing the database.
npx prisma db push
npm run db:seed
npm run dev
