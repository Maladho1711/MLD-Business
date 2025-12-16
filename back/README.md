# MLD Business Backend API

Backend API pour l'application MLD Business avec MongoDB.

## Installation

1. Installer les dépendances :
```bash
npm install
```

2. Configurer les variables d'environnement :
Créer un fichier `.env` à la racine du dossier `backend` avec le contenu suivant :
```
MONGODB_URI=mongodb+srv://maladhob5:Kadiatou2@clusterdw03.wqjnl8l.mongodb.net/mld_business?retryWrites=true&w=majority&appName=ClusterDW03
PORT=5000
NODE_ENV=development
```

Ou copier le fichier `.env.example` :
```bash
cp .env.example .env
```

3. Démarrer le serveur :
```bash
# Mode développement (avec nodemon)
npm run dev

# Mode production
npm start
```

## Endpoints API

### Transactions
- `GET /api/transactions` - Récupérer toutes les transactions
- `GET /api/transactions/:id` - Récupérer une transaction
- `POST /api/transactions` - Créer une transaction
- `PUT /api/transactions/:id` - Mettre à jour une transaction
- `DELETE /api/transactions/:id` - Supprimer une transaction

### Motos
- `GET /api/motos` - Récupérer toutes les motos
- `GET /api/motos/:id` - Récupérer une moto
- `POST /api/motos` - Créer une moto
- `PUT /api/motos/:id` - Mettre à jour une moto
- `DELETE /api/motos/:id` - Supprimer une moto

### Dettes
- `GET /api/debts` - Récupérer toutes les dettes
- `GET /api/debts/:id` - Récupérer une dette
- `POST /api/debts` - Créer une dette
- `PUT /api/debts/:id` - Mettre à jour une dette
- `DELETE /api/debts/:id` - Supprimer une dette

### Tontines
- `GET /api/tontines` - Récupérer toutes les tontines
- `GET /api/tontines/:id` - Récupérer une tontine
- `POST /api/tontines` - Créer une tontine
- `PUT /api/tontines/:id` - Mettre à jour une tontine
- `DELETE /api/tontines/:id` - Supprimer une tontine

## Structure

```
backend/
├── config/
│   └── database.js      # Configuration MongoDB
├── models/
│   ├── Transaction.js    # Modèle Transaction
│   ├── Moto.js           # Modèle Moto
│   ├── Debt.js           # Modèle Debt
│   └── Tontine.js        # Modèle Tontine
├── routes/
│   ├── transactions.js   # Routes Transactions
│   ├── motos.js          # Routes Motos
│   ├── debts.js          # Routes Dettes
│   └── tontines.js       # Routes Tontines
├── .env                  # Variables d'environnement
├── server.js             # Point d'entrée
└── package.json
```

## Technologies

- **Express.js** - Framework web
- **MongoDB** - Base de données
- **Mongoose** - ODM pour MongoDB
- **CORS** - Gestion des requêtes cross-origin
- **dotenv** - Gestion des variables d'environnement

