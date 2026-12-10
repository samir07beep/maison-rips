# Maison Rips

Plateforme de paquets mystère de luxe — Next.js 15, TypeScript, Tailwind, Prisma, Stripe (optionnel).

## Déploiement

La commande `npm run build` génère Prisma Client puis compile Next.js. Elle ne modifie plus la base de données et ne lance pas le seed pendant le build. Avant le premier déploiement, initialisez la base séparément avec `npx prisma db push` puis `npm run db:seed`. `DATABASE_URL` reste l’URL PostgreSQL directe utilisée par les commandes Prisma. En production Vercel, l’application privilégie automatiquement `DATABASE_POOL_URL`, puis `DATABASE_URL_POOLED` (déjà fourni par certaines intégrations Vercel), avant de retomber sur `DATABASE_URL`. Ne configurez pas l’utilisateur de migration (`prisma_migration`) comme compte de trafic applicatif si votre fournisseur fournit un compte runtime/pooler distinct. Pour un pooler PgBouncer en mode transaction, ajoutez `DATABASE_POOLER_PGBOUNCER=true`. Gardez `connection_limit=1` par instance serverless. Définissez ces variables pour Production et Preview, puis redéployez. Ne commitez jamais vos identifiants de base de données.

## Démarrage

```bash
npm install
# Configure DATABASE_URL before initializing the database.
npx prisma db push
npm run db:seed
npm run images:fetch -- --force
npm run dev
