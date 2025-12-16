import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  CurrencyDollarIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  ChartBarIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  Bars3Icon,
} from '@heroicons/react/24/outline';
import { formatCurrency } from '../../utils/formatters';
import type { DebtMovement, PeriodStats } from './types';

interface EvolutionCardProps {
  totalToPay: number;
  todayStats: PeriodStats;
  evolutionPercentage: number;
  movements: DebtMovement[];
}

/**
 * Composant pour afficher l'évolution des dettes
 * Affiche le total à payer, les augmentations, les paiements et les derniers mouvements
 */
export const EvolutionCard: React.FC<EvolutionCardProps> = ({
  totalToPay,
  todayStats,
  evolutionPercentage,
  movements,
}) => {
  const { netChange, totalPaid, totalIncreased } = todayStats;
  
  // LOGIQUE CORRIGÉE : netChange peut être positif (augmentation) ou négatif (diminution)
  const isIncrease = netChange > 0;
  const isDecrease = netChange < 0;
  const isStable = netChange === 0;

  // Calculer le total d'hier pour comparaison
  const yesterdayTotal = useMemo(() => {
    if (totalToPay === 0 && netChange === 0) return 0;
    const calculated = totalToPay - netChange;
    return calculated > 0 ? calculated : 0;
  }, [totalToPay, netChange]);

  // Formater le pourcentage correctement
  const formattedPercentage = useMemo(() => {
    if (yesterdayTotal === 0 || netChange === 0) return 0;
    const percentage = (Math.abs(netChange) / yesterdayTotal) * 100;
    return Math.min(percentage, 999); // Limiter à 999% pour éviter les affichages aberrants
  }, [yesterdayTotal, netChange]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={{ y: -1, scale: 1.002 }}
      className={`bg-gradient-to-br from-gray-800/95 via-gray-800/90 to-gray-900/95 rounded-lg p-3 shadow-lg border-2 transition-all duration-200 backdrop-blur-sm group relative overflow-hidden ${
        isIncrease
          ? 'border-red-500/50 hover:border-red-500/60 hover:shadow-xl hover:shadow-red-500/30'
          : isDecrease
            ? 'border-blue-500/50 hover:border-blue-500/60 hover:shadow-xl hover:shadow-blue-500/30'
            : 'border-blue-500/40 hover:border-blue-500/50 hover:shadow-xl hover:shadow-blue-500/20'
      }`}
      role="region"
      aria-label="Évolution des dettes"
    >
      {/* Effet de brillance animé - Plus subtil */}
      <div
        className={`absolute inset-0 opacity-0 group-hover:opacity-[0.02] transition-opacity duration-500 ${
          isIncrease
            ? 'bg-gradient-to-br from-red-500 via-red-600 to-transparent'
            : 'bg-gradient-to-br from-blue-500 via-blue-600 to-transparent'
        }`}
        aria-hidden="true"
      />

      {/* Motif de fond */}
      <div className="absolute top-0 right-0 w-24 h-24 opacity-[0.03]" aria-hidden="true">
        <motion.div
          animate={{ rotate: [0, 360] }}
          transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
          className={`w-full h-full rounded-full blur-2xl ${
            isIncrease ? 'bg-red-500' : 'bg-blue-500'
          }`}
        />
      </div>

      {/* Barre de progression globale en haut */}
      {totalToPay > 0 && (
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-gray-700/50 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: '100%' }}
            transition={{ duration: 1, ease: 'easeOut' }}
            className={`h-full ${
              isIncrease 
                ? 'bg-gradient-to-r from-red-500 via-red-600 to-red-500' 
                : 'bg-gradient-to-r from-blue-500 via-blue-600 to-blue-500'
            }`}
          />
        </div>
      )}

      <div className="relative z-10 pt-0.5">
        {/* En-tête compact */}
        <div className="flex items-center justify-between mb-3 gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <motion.div
              whileHover={{ rotate: 360, scale: 1.05 }}
              transition={{ duration: 0.4 }}
              className={`w-8 h-8 rounded-lg flex items-center justify-center border-2 transition-all shadow-md flex-shrink-0 ${
                isIncrease
                  ? 'bg-gradient-to-br from-red-500/30 to-red-600/20 border-red-500/60'
                  : 'bg-gradient-to-br from-blue-500/30 to-blue-600/20 border-blue-500/60'
              }`}
              aria-hidden="true"
            >
              {isIncrease ? (
                <ArrowTrendingUpIcon className="w-4 h-4 text-red-300" aria-hidden="true" />
              ) : (
                <ArrowTrendingDownIcon className="w-4 h-4 text-blue-300" aria-hidden="true" />
              )}
            </motion.div>
            <div className="flex-1 min-w-0">
              <h2 className="text-xs sm:text-sm font-black text-blue-400 uppercase tracking-wider truncate">
                Évolution des Dettes
              </h2>
            </div>
          </div>
        </div>

        {/* Section principale : Informations consolidées */}
        <div className="space-y-2.5">
          {/* Montant Total - Compact */}
          <div
            className={`rounded-lg p-3 border-2 transition-all duration-200 relative overflow-hidden ${
              isIncrease
                ? 'bg-gradient-to-br from-red-500/20 via-red-500/10 to-red-500/5 border-red-500/50 shadow-lg shadow-red-500/20 hover:border-red-500/60'
                : 'bg-gradient-to-br from-blue-500/20 via-blue-500/10 to-blue-500/5 border-blue-500/50 shadow-lg shadow-blue-500/20 hover:border-blue-500/60'
            }`}
          >
            {/* Indicateur visuel animé */}
            {netChange !== 0 && (
              <motion.div
                className={`absolute top-2 right-2 ${
                  isIncrease ? 'text-red-400' : 'text-blue-400'
                }`}
                animate={isIncrease ? { 
                  scale: [1, 1.15, 1],
                  rotate: [0, 10, -10, 0]
                } : {
                  scale: [1, 1.15, 1],
                  rotate: [0, -10, 10, 0]
                }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                {isIncrease ? (
                  <ArrowUpIcon className="w-4 h-4" />
                ) : (
                  <ArrowDownIcon className="w-4 h-4" />
                )}
              </motion.div>
            )}

            <div className="relative z-10">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <div className={`p-1.5 rounded-lg ${
                    isIncrease 
                      ? 'bg-red-500/30' 
                      : 'bg-blue-500/30'
                  }`}>
                  <CurrencyDollarIcon
                      className={`w-4 h-4 ${
                        isIncrease ? 'text-red-300' : 'text-blue-300'
                    }`}
                    aria-hidden="true"
                  />
                  </div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                    Total à Payer
                  </p>
                </div>
              </div>
              
              <motion.p
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                className={`text-2xl sm:text-3xl font-black mb-2 tracking-tight ${
                  isIncrease ? 'text-red-300' : 'text-blue-300'
                }`}
              >
                {formatCurrency(totalToPay)}
              </motion.p>
              
              {/* Indicateur de changement */}
              {netChange !== 0 && (
                <div className={`flex items-center gap-2 p-2 rounded-lg ${
                  isIncrease 
                    ? 'bg-red-500/20 border border-red-500/40' 
                    : 'bg-blue-500/20 border border-blue-500/40'
                }`}>
                  <div className={`flex items-center gap-1 ${isIncrease ? 'text-red-300' : 'text-blue-300'}`}>
                    {isIncrease ? (
                      <ArrowUpIcon className="w-3.5 h-3.5" />
                    ) : (
                      <ArrowDownIcon className="w-3.5 h-3.5" />
                    )}
                    <span className="text-xs font-bold">
                      {isIncrease ? '+' : ''}{formatCurrency(Math.abs(netChange))}
                  </span>
                  </div>
                  {formattedPercentage > 0 && (
                    <span className={`text-[10px] font-semibold ml-auto ${
                      isIncrease ? 'text-red-300' : 'text-blue-300'
                    }`}>
                      {formattedPercentage.toFixed(1)}%
                  </span>
                  )}
                </div>
              )}
              {isStable && totalToPay > 0 && (
                <div className="flex items-center gap-1.5 p-2 rounded-lg bg-blue-500/10 border border-blue-500/30">
                  <ChartBarIcon className="w-3.5 h-3.5 text-blue-400" />
                  <span className="text-xs font-semibold text-blue-300">
                    Aucun changement
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Statistiques détaillées - Compactes */}
          <div className="grid grid-cols-2 gap-2">
            {/* Augmentations */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              whileHover={{ scale: 1.01 }}
              className={`rounded-lg p-2.5 border-2 transition-all duration-200 ${
                totalIncreased > 0
                  ? 'bg-gradient-to-br from-red-500/15 to-red-500/5 border-red-500/40 shadow-md shadow-red-500/10 hover:border-red-500/50'
                  : 'bg-gray-700/30 border-gray-600/40'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1.5">
                <div className={`p-1 rounded-lg ${
                  totalIncreased > 0 ? 'bg-red-500/30' : 'bg-gray-600/30'
                }`}>
                  <ArrowUpIcon className={`w-3.5 h-3.5 ${
                    totalIncreased > 0 ? 'text-red-300' : 'text-gray-400'
                  }`} />
                </div>
                <span className="text-[10px] font-bold uppercase text-gray-400 tracking-wide">
                  Augmentations
                </span>
              </div>
              <p
                className={`text-base font-black ${
                  totalIncreased > 0 ? 'text-red-300' : 'text-gray-500'
                }`}
              >
                {totalIncreased > 0 ? '+' : ''}
                {formatCurrency(totalIncreased)}
              </p>
            </motion.div>
            
            {/* Paiements */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              whileHover={{ scale: 1.01 }}
              className={`rounded-lg p-2.5 border-2 transition-all duration-200 ${
                totalPaid > 0
                  ? 'bg-gradient-to-br from-blue-500/15 to-blue-500/5 border-blue-500/40 shadow-md shadow-blue-500/10 hover:border-blue-500/50'
                  : 'bg-gray-700/30 border-gray-600/40'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1.5">
                <div className={`p-1 rounded-lg ${
                  totalPaid > 0 ? 'bg-blue-500/30' : 'bg-gray-600/30'
                }`}>
                  <ArrowDownIcon className={`w-3.5 h-3.5 ${
                    totalPaid > 0 ? 'text-blue-300' : 'text-gray-400'
                  }`} />
                </div>
                <span className="text-[10px] font-bold uppercase text-gray-400 tracking-wide">
                  Paiements
                </span>
              </div>
              <p
                className={`text-base font-black ${
                  totalPaid > 0 ? 'text-blue-300' : 'text-gray-500'
                }`}
              >
                {totalPaid > 0 ? '-' : ''}
                {formatCurrency(totalPaid)}
              </p>
            </motion.div>
          </div>
        </div>

        {/* Liste des derniers mouvements */}
        <MovementsList movements={movements} netChange={netChange} />
      </div>
    </motion.div>
  );
};

/**
 * Composant pour afficher la liste des mouvements
 */
const MovementsList: React.FC<{ movements: DebtMovement[]; netChange: number }> = ({
  movements,
  netChange,
}) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const filteredMovements = movements.filter(payment => {
    const paymentDate = new Date(payment.date);
    paymentDate.setHours(0, 0, 0, 0);
    return paymentDate >= today;
  });

  if (filteredMovements.length === 0) {
    return (
      <div className="pt-3 border-t border-gray-700/50">
        <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50 text-center">
          <ChartBarIcon className="w-8 h-8 text-gray-500 mx-auto mb-2 opacity-50" aria-hidden="true" />
          <p className="text-xs text-gray-400 font-semibold">Aucun mouvement aujourd&apos;hui</p>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-3 border-t border-gray-700/50">
      <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
        <div className="flex items-center gap-1.5">
          <div className="p-1 rounded-lg bg-blue-500/20">
          <ChartBarIcon className="w-3.5 h-3.5 text-blue-400" aria-hidden="true" />
          </div>
          <p className="text-xs text-blue-400 font-black uppercase tracking-wider">
            Derniers mouvements
          </p>
        </div>
        <div
          className={`px-2 py-1 rounded-lg text-xs font-black border-2 ${
            netChange > 0
              ? 'bg-red-500/20 text-red-300 border-red-500/40'
              : netChange < 0
                ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                : 'bg-blue-500/20 text-blue-300 border-blue-500/40'
          }`}
          aria-label={`${filteredMovements.length} mouvement${filteredMovements.length > 1 ? 's' : ''}`}
        >
          {filteredMovements.length}
        </div>
      </div>
      <div className="space-y-1.5 max-h-48 overflow-y-auto custom-scrollbar pr-1">
        {filteredMovements.slice(0, 4).map((payment, idx) => {
          // LOGIQUE CORRIGÉE : Les paiements diminuent la dette (bleu), les augmentations l'augmentent (rouge)
          const isIncrease = payment.type === 'increase';
          const isPayment = payment.type === 'payment';
          const natureLabel = payment.type === 'payment' ? 'Paiement' : payment.type === 'increase' ? 'Augmentation' : 'Transaction';

          return (
            <motion.div
              key={`${payment.debtId}-${payment.date}-${idx}`}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.08, type: 'spring', stiffness: 120 }}
              whileHover={{ scale: 1.01, x: 2 }}
              className={`flex items-center justify-between p-2 rounded-lg transition-all cursor-pointer border-2 gap-2 ${
                isIncrease
                  ? 'bg-gradient-to-r from-red-500/15 to-red-500/5 border-red-500/40 hover:border-red-500/50 hover:from-red-500/20 hover:to-red-500/10'
                  : isPayment
                    ? 'bg-gradient-to-r from-blue-500/15 to-blue-500/5 border-blue-500/40 hover:border-blue-500/50 hover:from-blue-500/20 hover:to-blue-500/10'
                    : 'bg-gray-500/10 border-gray-500/30 hover:border-gray-500/40'
              }`}
              role="listitem"
              tabIndex={0}
            >
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <div className={`p-1.5 rounded-lg shrink-0 ${
                  isIncrease 
                    ? 'bg-red-500/30' 
                    : isPayment 
                      ? 'bg-blue-500/30' 
                      : 'bg-gray-500/30'
                }`}>
                {isIncrease ? (
                    <ArrowUpIcon
                      className="w-4 h-4 text-red-300"
                    aria-hidden="true"
                  />
                ) : isPayment ? (
                    <ArrowDownIcon
                      className="w-4 h-4 text-blue-300"
                    aria-hidden="true"
                  />
                ) : (
                    <CurrencyDollarIcon
                      className="w-4 h-4 text-gray-400"
                    aria-hidden="true"
                  />
                )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border ${
                        isIncrease
                          ? 'bg-red-500/25 text-red-300 border-red-500/50'
                          : isPayment
                            ? 'bg-blue-500/25 text-blue-300 border-blue-500/50'
                            : 'bg-gray-500/20 text-gray-300 border-gray-500/40'
                      }`}
                    >
                      {natureLabel}
                    </span>
                  </div>
                  <p className="text-gray-200 truncate font-bold text-xs mb-0.5">
                    {payment.creditorName || 'Dette'}
                  </p>
                  <p className="text-gray-400 text-[10px]">
                    {new Date(payment.date).toLocaleDateString('fr-FR', { 
                      day: '2-digit', 
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span
                  className={`font-black text-sm ${
                    isIncrease ? 'text-red-300' : isPayment ? 'text-blue-300' : 'text-gray-300'
                  }`}
                >
                  {isIncrease ? '+' : isPayment ? '−' : ''}
                  {formatCurrency(payment.amount)}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

