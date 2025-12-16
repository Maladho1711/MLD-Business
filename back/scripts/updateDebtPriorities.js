import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Debt from '../models/Debt.js';

dotenv.config();

const updateDebtPriorities = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connecté à MongoDB\n');

    // Récupérer toutes les dettes
    const debts = await Debt.find({});
    console.log(`📊 Nombre total de dettes: ${debts.length}\n`);

    let updatedCount = 0;
    let skippedCount = 0;

    for (const debt of debts) {
      let needsUpdate = false;
      let newPriority = debt.priority;
      
      // Convertir "high" en "urgent" pour n'avoir que 3 niveaux
      if (debt.priority === 'high') {
        newPriority = 'urgent';
        needsUpdate = true;
      }
      
      // Si pas de priorité ou priorité invalide, définir une priorité par défaut
      const validPriorities = ['low', 'medium', 'urgent'];
      if (!debt.priority || !validPriorities.includes(debt.priority)) {
        // Définir une priorité par défaut basée sur le montant restant
        const remainingAmount = debt.remainingAmount || debt.amount || 0;
        
        if (remainingAmount >= 3000000) {
          // Montant élevé = urgente
          newPriority = 'urgent';
        } else if (remainingAmount >= 1000000) {
          // Montant moyen = medium
          newPriority = 'medium';
        } else {
          // Montant faible = low
          newPriority = 'low';
        }
        needsUpdate = true;
      }

      if (needsUpdate) {
        debt.priority = newPriority;
        await debt.save();
        
        const remainingAmount = debt.remainingAmount || debt.amount || 0;
        const priorityName = 
          newPriority === 'low' ? 'Basse' :
          newPriority === 'medium' ? 'Moyenne' :
          newPriority === 'urgent' ? 'Urgente' : newPriority;
        
        console.log(`✅ Dette "${debt.creditorName || debt.description}" mise à jour: ${priorityName} (${remainingAmount.toLocaleString('fr-FR')} GNF)`);
        updatedCount++;
      } else {
        skippedCount++;
      }
    }

    console.log('\n📊 Résumé:');
    console.log(`   ✅ Dettes mises à jour: ${updatedCount}`);
    console.log(`   ⏭️  Dettes déjà à jour: ${skippedCount}`);
    console.log(`   📋 Total: ${debts.length}`);

    // Afficher la répartition des priorités
    const priorityCounts = await Debt.aggregate([
      {
        $group: {
          _id: '$priority',
          count: { $sum: 1 }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    console.log('\n📊 Répartition des priorités:');
    priorityCounts.forEach(p => {
      const priorityName = 
        p._id === 'low' ? 'Basse' :
        p._id === 'medium' ? 'Moyenne' :
        p._id === 'high' ? 'Élevée' :
        p._id === 'urgent' ? 'Urgente' : p._id;
      console.log(`   ${priorityName}: ${p.count}`);
    });

    await mongoose.connection.close();
    console.log('\n✅ Mise à jour terminée!');
    process.exit(0);

  } catch (error) {
    console.error('❌ Erreur lors de la mise à jour des priorités:', error);
    process.exit(1);
  }
};

updateDebtPriorities();

