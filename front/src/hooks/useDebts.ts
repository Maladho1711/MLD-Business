import { useState, useEffect, useCallback } from 'react';
import { debtAPI } from '../services/api';
import type { Debt } from '../components/finance/types';

interface UseDebtsReturn {
  debts: Debt[];
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

/**
 * Hook personnalisé pour gérer le chargement et la mise à jour des dettes
 * Gère automatiquement le chargement initial, les erreurs et fournit une fonction de rafraîchissement
 */
export const useDebts = (token: string | null): UseDebtsReturn => {
  const [debts, setDebts] = useState<Debt[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Convertit les données de l'API au format frontend
   */
  const formatDebtFromAPI = useCallback((d: {
    _id?: string;
    id?: string;
    description?: string;
    amount: number;
    date: string;
    creditorName?: string;
    status?: string;
    remainingAmount?: number;
    paidDate?: string;
    paymentHistory?: Array<{ amount: number; date: string; type?: string }>;
    priority?: string;
  }): Debt => ({
    id: d._id || d.id || '',
    description: d.description || '',
    amount: d.amount,
    date: d.date,
    creditorName: d.creditorName,
    status: (d.status || 'active') as 'active' | 'paid',
    remainingAmount: d.remainingAmount !== undefined ? d.remainingAmount : d.amount,
    paidDate: d.paidDate,
    paymentHistory: (d.paymentHistory || []).map((p) => ({
      amount: p.amount,
      date: p.date,
      type: (p.type || 'payment') as 'payment' | 'increase',
    })),
    priority: (d.priority || 'medium') as 'low' | 'medium' | 'high' | 'urgent',
  }), []);

  /**
   * Charge les dettes depuis l'API
   */
  const loadDebts = useCallback(async () => {
    if (!token) {
      setIsLoading(false);
      return;
    }

    try {
      setError(null);
      setIsLoading(true);
      const data = await debtAPI.getAll();
      const formattedDebts = data.map(formatDebtFromAPI);
      setDebts(formattedDebts);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur lors du chargement des dettes';
      setError(errorMessage);
      console.error('Erreur lors du chargement des dettes:', err);
    } finally {
      setIsLoading(false);
    }
  }, [token, formatDebtFromAPI]);

  // Chargement initial
  useEffect(() => {
    loadDebts();
  }, [loadDebts]);

  return {
    debts,
    isLoading,
    error,
    refetch: loadDebts,
  };
};



