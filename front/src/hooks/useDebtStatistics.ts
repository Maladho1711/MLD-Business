import { useMemo } from 'react';
import type { Debt } from '../components/finance/types';

interface DebtMovement {
  amount: number;
  date: string;
  creditorName?: string;
  type: 'payment' | 'increase';
  debtId: string;
}

interface PeriodStats {
  totalPaid: number;
  totalIncreased: number;
  netChange: number;
  movements: DebtMovement[];
}

interface UseDebtStatisticsReturn {
  totalToPay: number;
  allMovements: DebtMovement[];
  todayStats: PeriodStats;
  evolutionPercentage: number;
}

/**
 * Hook pour calculer les statistiques des dettes
 * Optimisé avec useMemo pour éviter les recalculs inutiles
 */
export const useDebtStatistics = (debts: Debt[]): UseDebtStatisticsReturn => {
  // Calculer le total à payer (dettes actives uniquement)
  const totalToPay = useMemo(() => {
    return debts
      .filter(d => d.status === 'active')
      .reduce((sum, d) => {
        const amount = d.remainingAmount !== undefined && d.remainingAmount !== null
          ? d.remainingAmount
          : (d.amount || 0);
        return sum + amount;
      }, 0);
  }, [debts]);

  // Calculer tous les mouvements basés sur l'historique réel
  const allMovements = useMemo(() => {
    const baseDate = new Date();
    baseDate.setHours(0, 0, 0, 0);

    const movements: DebtMovement[] = [];

    debts.forEach(debt => {
      // Traiter l'historique des paiements et augmentations
      if (debt.paymentHistory && debt.paymentHistory.length > 0) {
        debt.paymentHistory.forEach(payment => {
          const paymentDate = new Date(payment.date);
          paymentDate.setHours(0, 0, 0, 0);

          // Inclure tous les mouvements d'aujourd'hui ou après
          if (paymentDate >= baseDate) {
            const transactionType = payment.type || 'payment';
            // 'creation' et 'increase' sont des augmentations
            // 'payment' est un paiement (qui diminue la dette)
            const isIncrease = transactionType === 'increase' || transactionType === 'creation';

            movements.push({
              amount: payment.amount,
              date: payment.date,
              creditorName: debt.creditorName || debt.description,
              type: isIncrease ? 'increase' : 'payment',
              debtId: debt.id,
            });
          }
        });
      }

      // Si une dette a été créée aujourd'hui ou après (sans historique ou avec historique vide)
      const debtDate = new Date(debt.date);
      debtDate.setHours(0, 0, 0, 0);
      if (debtDate >= baseDate) {
        // Vérifier si la création n'est pas déjà dans l'historique
        const hasCreationInHistory = debt.paymentHistory?.some(
          p => p.type === 'creation' && new Date(p.date).setHours(0, 0, 0, 0) >= baseDate.getTime()
        );
        
        if (!hasCreationInHistory) {
          movements.push({
            amount: debt.amount || 0,
            date: debt.date,
            creditorName: debt.creditorName || debt.description,
            type: 'increase',
            debtId: debt.id,
          });
        }
      }
    });

    // Trier par date décroissante
    return movements.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [debts]);

  // Calculer les statistiques pour une période donnée
  // LOGIQUE CORRIGÉE : Les paiements DIMINUENT la dette (affichage vert)
  // Les augmentations AUGMENTENT la dette (affichage rouge)
  const calculatePeriodStats = useMemo(() => {
    return (startDate: Date): PeriodStats => {
      const filteredMovements = allMovements.filter(m => {
        const movementDate = new Date(m.date);
        movementDate.setHours(0, 0, 0, 0);
        return movementDate >= startDate;
      });

      // LOGIQUE CORRIGÉE : Les paiements DIMINUENT la dette
      const totalPaid = filteredMovements
        .filter(m => m.type === 'payment')
        .reduce((sum, m) => sum + m.amount, 0);

      // Augmentations (bouton "Augmenter") AUGMENTENT la dette
      const totalIncreased = filteredMovements
        .filter(m => m.type === 'increase')
        .reduce((sum, m) => sum + m.amount, 0);

      // Net change : augmentations - paiements (positif = augmentation nette, négatif = diminution nette)
      const netChange = totalIncreased - totalPaid;

      return {
        totalPaid, // Total des paiements (diminue la dette)
        totalIncreased, // Total des augmentations (augmente la dette)
        netChange, // Changement net (positif = augmentation, négatif = diminution)
        movements: filteredMovements,
      };
    };
  }, [allMovements]);

  // Statistiques d'aujourd'hui
  const todayStats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return calculatePeriodStats(today);
  }, [calculatePeriodStats]);

  // Pourcentage d'évolution
  // Calcul basé sur le total à payer hier vs aujourd'hui
  const evolutionPercentage = useMemo(() => {
    if (totalToPay === 0 || todayStats.netChange === 0) return 0;
    // Le pourcentage représente le changement relatif par rapport au total
    // Si netChange est positif, c'est une augmentation (rouge)
    // Si netChange est négatif, c'est une diminution (vert)
    const yesterdayTotal = totalToPay - todayStats.netChange;
    if (yesterdayTotal <= 0) {
      // Si pas de dette hier et qu'on a une augmentation aujourd'hui
      return todayStats.netChange > 0 ? 100 : 0;
    }
    return (todayStats.netChange / yesterdayTotal) * 100;
  }, [totalToPay, todayStats.netChange]);

  return {
    totalToPay,
    allMovements,
    todayStats,
    evolutionPercentage,
  };
};

