import express from 'express';
import Debt from '../models/Debt.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Toutes les routes nécessitent une authentification
router.use(authenticate);

// GET toutes les dettes de l'utilisateur
router.get('/', async (req, res) => {
  try {
    const debts = await Debt.find({ userId: req.userId }).sort({ date: -1 });
    res.json(debts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET une dette par ID
router.get('/:id', async (req, res) => {
  try {
    const debt = await Debt.findOne({ _id: req.params.id, userId: req.userId });
    if (!debt) {
      return res.status(404).json({ message: 'Dette non trouvée' });
    }
    res.json(debt);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST créer une nouvelle dette
router.post('/', async (req, res) => {
  try {
    const debtData = {
      ...req.body,
      userId: req.userId,
      remainingAmount: req.body.remainingAmount || req.body.amount
    };
    const debt = new Debt(debtData);
    const savedDebt = await debt.save();
    res.status(201).json(savedDebt);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT mettre à jour une dette
router.put('/:id', async (req, res) => {
  try {
    const debt = await Debt.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!debt) {
      return res.status(404).json({ message: 'Dette non trouvée' });
    }
    res.json(debt);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE supprimer une dette
router.delete('/:id', async (req, res) => {
  try {
    const debt = await Debt.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!debt) {
      return res.status(404).json({ message: 'Dette non trouvée' });
    }
    res.json({ message: 'Dette supprimée avec succès' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

