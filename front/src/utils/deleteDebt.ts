import { debtAPI } from '../services/api';

/**
 * Supprime une dette par son nom de créancier
 * @param creditorName - Nom du créancier (insensible à la casse)
 * @returns true si la dette a été supprimée, false sinon
 */
export const deleteDebtByCreditorName = async (creditorName: string): Promise<boolean> => {
  try {
    // Récupérer toutes les dettes
    const allDebts = await debtAPI.getAll();
    
    // Trouver la dette correspondante (insensible à la casse)
    const searchName = creditorName.toLowerCase();
    const debtToDelete = allDebts.find((debt: any) => {
      const debtCreditorName = (debt.creditorName || debt.description || '').toLowerCase();
      return debtCreditorName.includes(searchName);
    });

    if (!debtToDelete) {
      console.warn(`Aucune dette trouvée pour "${creditorName}"`);
      return false;
    }

    // Supprimer la dette
    const debtId = debtToDelete._id || debtToDelete.id;
    if (!debtId) {
      console.error('ID de dette introuvable');
      return false;
    }

    await debtAPI.delete(debtId);
    console.log(`✅ Dette "${debtToDelete.creditorName || debtToDelete.description}" supprimée avec succès`);
    return true;
  } catch (error) {
    console.error('Erreur lors de la suppression de la dette:', error);
    return false;
  }
};



