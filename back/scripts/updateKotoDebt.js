import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Debt from '../models/Debt.js';
import connectDB from '../config/database.js';

// Charger les variables d'environnement
dotenv.config();

// Fonction principale
const main = async () => {
  try {
    // Connexion à MongoDB
    await connectDB();
    console.log('✅ Connecté à MongoDB\n');

    // Rechercher la dette de "Koto Amadou Yero" (insensible à la casse)
    const debt = await Debt.findOne({
      creditorName: { $regex: /koto.*amadou.*yero/i }
    });

    if (!debt) {
      console.log('❌ Dette de "Koto Amadou Yero" non trouvée');
      console.log('\n📋 Dettes disponibles:');
      const allDebts = await Debt.find({}).select('creditorName description amount');
      allDebts.forEach(d => console.log(`  - ${d.creditorName || d.description}: ${d.amount?.toLocaleString('fr-FR')} GNF`));
      await mongoose.connection.close();
      process.exit(1);
    }

    console.log('📊 Informations de la dette actuelle:');
    console.log(`   Créancier: ${debt.creditorName}`);
    console.log(`   Description: ${debt.description}`);
    console.log(`   Montant total: ${debt.amount?.toLocaleString('fr-FR')} GNF`);
    console.log(`   Montant restant: ${debt.remainingAmount?.toLocaleString('fr-FR')} GNF`);
    console.log(`   Statut: ${debt.status}`);
    console.log(`   Nombre d'entrées dans l'historique: ${debt.paymentHistory?.length || 0}`);
    console.log('');

    // Montant cible
    const targetAmount = 2850000;

    // Vérifier s'il existe déjà une entrée de création dans l'historique
    const existingCreation = debt.paymentHistory?.find(entry => 
      entry.type === 'creation' || 
      (entry.description && entry.description.toLowerCase().includes('création'))
    );

    // Date pour la nouvelle entrée (utiliser la date de création de la dette ou maintenant)
    const creationDate = debt.date || new Date();

    if (existingCreation) {
      // Mettre à jour l'entrée de création existante
      console.log('🔄 Mise à jour de l\'entrée de création existante...');
      existingCreation.amount = targetAmount;
      existingCreation.date = creationDate;
      existingCreation.type = 'creation';
      existingCreation.description = `Création de la dette - ${targetAmount.toLocaleString('fr-FR')} GNF`;
    } else {
      // Ajouter une nouvelle entrée de création au début de l'historique
      console.log('➕ Ajout d\'une nouvelle entrée de création...');
      const newCreationEntry = {
        amount: targetAmount,
        date: creationDate,
        type: 'creation',
        description: `Création de la dette - ${targetAmount.toLocaleString('fr-FR')} GNF`
      };
      
      // Mettre l'entrée de création au début de l'historique
      debt.paymentHistory = debt.paymentHistory || [];
      debt.paymentHistory.unshift(newCreationEntry);
    }

    // Mettre à jour le montant total et le montant restant
    debt.amount = targetAmount;
    // Si la dette est active, mettre à jour le montant restant
    if (debt.status === 'active') {
      // Calculer le montant restant en fonction des paiements dans l'historique
      let calculatedRemaining = targetAmount;
      debt.paymentHistory.forEach(entry => {
        if (entry.type === 'payment' || entry.type === 'paiement') {
          calculatedRemaining -= entry.amount;
        } else if (entry.type === 'increase' || entry.type === 'augmentation') {
          calculatedRemaining += entry.amount;
        }
      });
      debt.remainingAmount = Math.max(0, calculatedRemaining);
    }

    // Sauvegarder les modifications
    await debt.save();

    console.log('✅ Dette mise à jour avec succès!\n');
    console.log('📊 Nouvelles informations:');
    console.log(`   Montant total: ${debt.amount.toLocaleString('fr-FR')} GNF`);
    console.log(`   Montant restant: ${debt.remainingAmount.toLocaleString('fr-FR')} GNF`);
    console.log(`   Nombre d'entrées dans l'historique: ${debt.paymentHistory.length}`);
    console.log('\n📜 Historique des paiements:');
    debt.paymentHistory.forEach((entry, index) => {
      const dateStr = new Date(entry.date).toLocaleDateString('fr-FR');
      const typeStr = entry.type || 'N/A';
      const descStr = entry.description || 'Sans description';
      console.log(`   ${index + 1}. [${typeStr}] ${entry.amount.toLocaleString('fr-FR')} GNF - ${descStr} (${dateStr})`);
    });

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur:', error.message);
    console.error(error.stack);
    await mongoose.connection.close();
    process.exit(1);
  }
};

main();


