import React from 'react';
import { ExclamationTriangleIcon, ArrowPathIcon } from '@heroicons/react/24/outline';

interface ErrorStateProps {
  error: string;
  onRetry: () => void;
}

/**
 * Composant d'état d'erreur avec possibilité de réessayer
 */
export const ErrorState: React.FC<ErrorStateProps> = ({ error, onRetry }) => {
  return (
    <div className="flex items-center justify-center min-h-[300px] p-6">
      <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-6 max-w-md text-center">
        <ExclamationTriangleIcon className="w-12 h-12 text-red-400 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-red-400 mb-2">Erreur de chargement</h3>
        <p className="text-sm text-gray-400 mb-4">{error}</p>
        <button
          onClick={onRetry}
          className="flex items-center gap-2 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded-md transition-colors mx-auto"
          aria-label="Réessayer le chargement"
        >
          <ArrowPathIcon className="w-5 h-5" />
          Réessayer
        </button>
      </div>
    </div>
  );
};



