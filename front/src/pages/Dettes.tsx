import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import DebtManager from '../components/finance/DebtManager';
import { useAuth } from '../contexts/AuthContext';
import { useDebts, useDebtStatistics } from '../hooks';
import {
  EvolutionCard,
  LoadingState,
  ErrorState,
  ErrorBoundary,
} from '../components/debts';
import { deleteDebtByCreditorName } from '../utils/deleteDebt';
import mldBusinessLogo from '../assets/mldbusiness.png';

/**
 * Page principale de gestion des dettes
 * 
 * Fonctionnalités :
 * - Affichage des statistiques en temps réel
 * - Gestion complète des dettes (création, modification, paiement)
 * - Suivi de l'évolution des dettes
 * - Gestion d'erreurs robuste
 * - États de chargement
 * 
 * @component
 */
const Dettes: React.FC = () => {
  const { token } = useAuth();
  const { debts, isLoading, error, refetch } = useDebts(token);
  const { totalToPay, todayStats, evolutionPercentage, allMovements } = useDebtStatistics(debts);

  // Supprimer automatiquement la dette "ibrahima JEJR" au chargement (une seule fois)
  const hasDeletedRef = useRef(false);
  useEffect(() => {
    if (token && !isLoading && debts.length > 0 && !hasDeletedRef.current) {
      const deleteIbrahimaDebt = async () => {
        // Vérifier si la dette existe encore
        const ibrahimaDebt = debts.find(debt => {
          const creditorName = (debt.creditorName || debt.description || '').toLowerCase();
          return creditorName.includes('ibrahima') && creditorName.includes('jejr');
        });

        if (ibrahimaDebt) {
          hasDeletedRef.current = true; // Marquer comme en cours de suppression
          const deleted = await deleteDebtByCreditorName('ibrahima JEJR');
          if (deleted) {
            // Rafraîchir les dettes après suppression
            await refetch();
          }
        }
      };
      deleteIbrahimaDebt();
    }
  }, [token, isLoading, debts, refetch]);

  // Filtrer les mouvements d'aujourd'hui pour l'affichage
  const todayMovements = React.useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return allMovements.filter(m => {
      const movementDate = new Date(m.date);
      movementDate.setHours(0, 0, 0, 0);
      return movementDate >= today;
    });
  }, [allMovements]);

  return (
    <ErrorBoundary>
      <div className="flex min-h-screen w-full bg-gradient-to-br from-gray-900 via-gray-900 to-gray-950 text-gray-100">
        <main className="flex-1 w-full px-3 sm:px-4 lg:px-6 xl:px-8 pb-8">
          {/* HEADER */}
          <HeaderSection />

          {/* Carte Évolution des Dettes */}
          <div className="mb-3">
            {isLoading ? (
              <LoadingState />
            ) : error ? (
              <ErrorState error={error} onRetry={refetch} />
            ) : (
              <EvolutionCard
                totalToPay={totalToPay}
                todayStats={todayStats}
                evolutionPercentage={evolutionPercentage}
                movements={todayMovements}
              />
            )}
          </div>

          {/* Gestionnaire de Dettes */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-6"
          >
            <DebtManager />
          </motion.div>
        </main>
      </div>
    </ErrorBoundary>
  );
};

/**
 * Composant d'en-tête réutilisable
 */
const HeaderSection: React.FC = () => {
  return (
    <div className="mb-6 mt-16 sm:mt-12 lg:mt-0">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="bg-gradient-to-br from-gray-800 via-gray-800 to-gray-900 rounded-2xl p-5 sm:p-6 mb-6 border border-gray-700 backdrop-blur-sm shadow-xl"
        style={{ opacity: 0.9 }}
        role="banner"
      >
        <div className="text-center">
          <div className="flex items-center justify-center gap-4 mb-4">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              whileHover={{ scale: 1.1, rotate: 5 }}
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-2xl border-2 border-blue-400/60 backdrop-blur-sm"
              style={{ opacity: 1 }}
              role="img"
              aria-label="Logo MLD Business"
            >
              <img
                src={mldBusinessLogo}
                alt="MLD Business Logo"
                className="w-full h-full object-cover brightness-110 contrast-110"
              />
            </motion.div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-blue-400">
              Gestion des Dettes
            </h1>
          </div>
          <p className="text-sm text-gray-400 flex items-center justify-center gap-2">
            <span
              className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse"
              aria-hidden="true"
            />
            Suivez et gérez toutes vos dettes et remboursements en temps réel
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default Dettes;
