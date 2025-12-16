import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Tontine from '../models/Tontine.js';

// Charger les variables d'environnement
dotenv.config();

// Fonction pour calculer le reste à déposer
const calculateRemaining = (tontine) => {
  const start = new Date(tontine.startDate);
  const end = new Date(tontine.endDate);
  
  // Calculer le nombre de mois entre startDate et endDate
  const monthsCount = Math.ceil(
    (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 30)
  );
  
  // Montant total attendu
  const totalExpected = tontine.monthlyAmount * monthsCount;
  
  // Montant attendu basé sur les mois versés
  const expectedFromMonthsPaid = tontine.monthsPaid > 0 
    ? tontine.monthlyAmount * tontine.monthsPaid 
    : tontine.totalDeposited;
  
  // Reste à déposer
  const remaining = Math.max(0, totalExpected - expectedFromMonthsPaid);
  
  return {
    monthsCount,
    totalExpected,
    expectedFromMonthsPaid,
    remaining
  };
};

// Fonction principale
const main = async () => {
  try {
    // Connexion à MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connecté à MongoDB\n');

    // Rechercher la tontine "madame barry 01" (insensible à la casse)
    const tontine = await Tontine.findOne({
      name: { $regex: /madame barry 01/i }
    });

    if (!tontine) {
      console.log('❌ Tontine "madame barry 01" non trouvée');
      console.log('\n📋 Tontines disponibles:');
      const allTontines = await Tontine.find({}).select('name');
      allTontines.forEach(t => console.log(`  - ${t.name}`));
      process.exit(1);
    }

    console.log('📊 Informations de la tontine:');
    console.log(`   Nom: ${tontine.name}`);
    console.log(`   Montant mensuel: ${tontine.monthlyAmount?.toLocaleString('fr-FR')} GNF`);
    console.log(`   Date de début: ${new Date(tontine.startDate).toLocaleDateString('fr-FR')}`);
    console.log(`   Date de fin: ${new Date(tontine.endDate).toLocaleDateString('fr-FR')}`);
    console.log(`   Mois versés: ${tontine.monthsPaid || 0}`);
    console.log(`   Total déposé: ${tontine.totalDeposited?.toLocaleString('fr-FR')} GNF`);
    console.log('');

    // Calculer le reste
    const calculation = calculateRemaining(tontine);

    console.log('🧮 Calcul du reste à déposer:');
    console.log(`   Nombre total de mois: ${calculation.monthsCount}`);
    console.log(`   Montant total attendu: ${calculation.totalExpected.toLocaleString('fr-FR')} GNF`);
    console.log(`   Montant attendu (basé sur mois versés): ${calculation.expectedFromMonthsPaid.toLocaleString('fr-FR')} GNF`);
    console.log('');
    console.log('💰 RESTE À DÉPOSER:');
    console.log(`   ${calculation.remaining.toLocaleString('fr-FR')} GNF`);
    console.log('');

    // Calculer le nombre de mois restants
    const monthsRemaining = calculation.monthsCount - (tontine.monthsPaid || 0);
    console.log(`📅 Mois restants à payer: ${monthsRemaining}`);
    console.log(`💵 Montant par mois: ${tontine.monthlyAmount?.toLocaleString('fr-FR')} GNF`);

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur:', error.message);
    process.exit(1);
  }
};

main();






