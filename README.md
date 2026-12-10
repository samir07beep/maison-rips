# Maison Rips

Plateforme de paquets mystère — Next.js 15, TypeScript, Tailwind, Prisma et NOWPayments crypto checkout.

## Déploiement

La commande `npm run build` génère Prisma Client puis compile Next.js. Elle ne modifie plus la base de données et ne lance pas le seed pendant le build. Avant le premier déploiement, configurez les variables de `.env.example`, appliquez le schéma avec `npx prisma db push`, puis initialisez le catalogue. Le seed complet exige `ADMIN_EMAIL` et `ADMIN_PASSWORD` (12 caractères minimum) et efface les données existantes : ne le lancez jamais sur une base de production déjà utilisée. `DATABASE_URL` sert aux connexions applicatives; `DIRECT_URL` doit pointer vers l'URL PostgreSQL directe (non poolée) pour les commandes Prisma de schéma. Gardez toutes les valeurs secrètes dans les variables d'environnement de l'hébergeur et ne les commitez jamais.

## Démarrage

```bash
npm install
# Configure DATABASE_URL, DIRECT_URL, AUTH_SECRET and ADMIN_* first.
npx prisma db push
npm run db:topup
npm run admin:create
npm run dev
```

Le seed complet (`npm run db:seed`) efface les données existantes. Réservez-le à une base jetable ou neuve; utilisez `npm run db:topup` pour les mises à jour incrémentales et `npm run admin:create` pour créer/renouveler l'administrateur sans supprimer les comptes.

## Paiements en cryptomonnaie

La recharge du portefeuille passe par une facture crypto hébergée par NOWPayments. Le solde n'est crédité qu'après réception d'un IPN signé, avec statut final `finished` et vérification de la facture, du montant et de la devise. Suivez [docs/NOWPAYMENTS_SETUP.md](docs/NOWPAYMENTS_SETUP.md) pour la configuration. Obtenez l'approbation écrite de NOWPayments pour le modèle réel de mystery boxes avant d'activer les paiements.

## Enrichir le catalogue existant

Pour ajouter les nouvelles boxes et pièces à une base déjà utilisée, exécutez `npm run db:topup` une seule fois depuis un environnement disposant de `DATABASE_URL` et `DIRECT_URL`. Cette commande est incrémentale : elle ajoute les nouveaux produits et boxes sans supprimer les comptes, commandes, articles, transactions ou annonces. Ne lancez pas `npm run db:seed` sur une base de production existante : le seed complet reconstruit les données.
