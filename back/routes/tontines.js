import express from 'express';
import Tontine from '../models/Tontine.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Toutes les routes nécessitent une authentification
router.use(authenticate);

// GET toutes les tontines de l'utilisateur
router.get('/', async (req, res) => {
  try {
    const tontines = await Tontine.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(tontines);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET une tontine par ID
router.get('/:id', async (req, res) => {
  try {
    const tontine = await Tontine.findOne({ _id: req.params.id, userId: req.userId });
    if (!tontine) {
      return res.status(404).json({ message: 'Tontine non trouvée' });
    }
    res.json(tontine);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST créer une nouvelle tontine
router.post('/', async (req, res) => {
  try {
    // Exclure les anciens champs qui ne sont plus utilisés et nettoyer les données
    const { cycleAmount, frequency, ...tontineData } = req.body;
    
    // Créer la tontine avec seulement les champs valides
    const tontine = new Tontine({
      name: tontineData.name,
      monthlyAmount: tontineData.monthlyAmount,
      amountToTake: tontineData.amountToTake || 0,
      startDate: tontineData.startDate,
      endDate: tontineData.endDate,
      myTurnDate: tontineData.myTurnDate || undefined,
      hasTaken: false,
      monthlyDepositHistory: [],
      monthlyDepositDates: [],
      totalDeposited: tontineData.monthsPaid > 0 ? tontineData.monthlyAmount * tontineData.monthsPaid : 0,
      monthsPaid: tontineData.monthsPaid || 0,
      userId: req.userId
    });
    
    const savedTontine = await tontine.save({ validateBeforeSave: true });
    res.status(201).json(savedTontine);
  } catch (error) {
    console.error('Erreur lors de la création de la tontine:', error);
    res.status(400).json({ message: error.message });
  }
});

// PUT mettre à jour une tontine
router.put('/:id', async (req, res) => {
  try {
    const tontine = await Tontine.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!tontine) {
      return res.status(404).json({ message: 'Tontine non trouvée' });
    }
    res.json(tontine);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE supprimer une tontine
router.delete('/:id', async (req, res) => {
  try {
    const tontine = await Tontine.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!tontine) {
      return res.status(404).json({ message: 'Tontine non trouvée' });
    }
    res.json({ message: 'Tontine supprimée avec succès' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

