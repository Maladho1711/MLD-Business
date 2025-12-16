import express from 'express';
import Moto from '../models/Moto.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Toutes les routes nécessitent une authentification
router.use(authenticate);

// GET toutes les motos de l'utilisateur
router.get('/', async (req, res) => {
  try {
    const motos = await Moto.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(motos);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET une moto par ID
router.get('/:id', async (req, res) => {
  try {
    const moto = await Moto.findOne({ _id: req.params.id, userId: req.userId });
    if (!moto) {
      return res.status(404).json({ message: 'Moto non trouvée' });
    }
    res.json(moto);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST créer une nouvelle moto
router.post('/', async (req, res) => {
  try {
    const moto = new Moto({
      ...req.body,
      userId: req.userId
    });
    const savedMoto = await moto.save();
    res.status(201).json(savedMoto);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT mettre à jour une moto
router.put('/:id', async (req, res) => {
  try {
    const moto = await Moto.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!moto) {
      return res.status(404).json({ message: 'Moto non trouvée' });
    }
    res.json(moto);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE supprimer une moto
router.delete('/:id', async (req, res) => {
  try {
    const moto = await Moto.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!moto) {
      return res.status(404).json({ message: 'Moto non trouvée' });
    }
    res.json({ message: 'Moto supprimée avec succès' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

