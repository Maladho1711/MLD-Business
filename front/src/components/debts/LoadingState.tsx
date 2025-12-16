import React from 'react';
import { motion } from 'framer-motion';
import { ChartBarIcon } from '@heroicons/react/24/outline';

/**
 * Composant d'état de chargement pour les dettes
 */
export const LoadingState: React.FC = () => {
  return (
    <div className="flex items-center justify-center min-h-[300px] p-6">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="text-center"
        role="status"
        aria-label="Chargement des dettes"
      >
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-16 h-16 mx-auto mb-4"
        >
          <ChartBarIcon className="w-full h-full text-blue-400" />
        </motion.div>
        <p className="text-blue-400 font-semibold">Chargement des dettes...</p>
      </motion.div>
    </div>
  );
};



