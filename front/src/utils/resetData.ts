// Fonction pour réinitialiser toutes les données à zéro
export const resetAllData = () => {
  // Réinitialiser les transactions
  localStorage.setItem('dashboard_transactions', JSON.stringify([]));
  
  // Réinitialiser les motos
  localStorage.setItem('motos', JSON.stringify([]));
  
  // Réinitialiser les dettes
  localStorage.setItem('debts', JSON.stringify([]));
  
  // Réinitialiser les tontines
  localStorage.setItem('tontines', JSON.stringify([]));
  
  console.log('✅ Toutes les données ont été réinitialisées');
};

