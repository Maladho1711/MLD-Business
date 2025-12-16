import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/database.js';

// Routes
import authRoutes from './routes/auth.js';
import transactionRoutes from './routes/transactions.js';
import motoRoutes from './routes/motos.js';
import debtRoutes from './routes/debts.js';
import tontineRoutes from './routes/tontines.js';

// Charger les variables d'environnement
dotenv.config();

// Initialiser Express
const app = express();

// Connexion à MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes API
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/motos', motoRoutes);
app.use('/api/debts', debtRoutes);
app.use('/api/tontines', tontineRoutes);

// Route de test
app.get('/', (req, res) => {
  res.json({ 
    message: '🚀 MLD Business API est en ligne!',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      transactions: '/api/transactions',
      motos: '/api/motos',
      debts: '/api/debts',
      tontines: '/api/tontines'
    }
  });
});

// Gestion des erreurs 404
app.use((req, res) => {
  res.status(404).json({ message: 'Route non trouvée' });
});

// Gestion des erreurs globales
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    message: 'Erreur serveur',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Port
const PORT = process.env.PORT || 5000;

// Démarrer le serveur
app.listen(PORT, () => {
  console.log(`🚀 Serveur démarré sur le port ${PORT}`);
  console.log(`📡 API disponible sur http://localhost:${PORT}`);
});

