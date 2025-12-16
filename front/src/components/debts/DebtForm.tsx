import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  XMarkIcon,
  CurrencyDollarIcon,
  CalendarIcon,
  FlagIcon,
  ExclamationCircleIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';
import type { Debt, DebtPriority } from '../finance/types';

interface DebtFormData {
  creditorName: string;
  amount: number;
  date: string;
  priority: DebtPriority;
  description?: string;
}

interface DebtFormErrors {
  creditorName?: string;
  amount?: string;
  date?: string;
}

interface DebtFormProps {
  debt?: Debt | null;
  onSubmit: (data: DebtFormData) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

/**
 * Composant de formulaire pour créer ou modifier une dette
 * Avec validation complète et feedback utilisateur
 */
export const DebtForm: React.FC<DebtFormProps> = ({
  debt,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const [formData, setFormData] = useState<DebtFormData>({
    creditorName: debt?.creditorName || '',
    amount: debt?.amount || 0,
    date: debt?.date ? new Date(debt.date).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
    priority: (debt?.priority || 'medium') as DebtPriority,
    description: debt?.description || '',
  });

  const [errors, setErrors] = useState<DebtFormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // Validation en temps réel
  const validateField = (name: string, value: string | number): string | undefined => {
    switch (name) {
      case 'creditorName':
        if (!value || (typeof value === 'string' && value.trim().length === 0)) {
          return 'Le nom du créancier est requis';
        }
        if (typeof value === 'string' && value.trim().length < 2) {
          return 'Le nom doit contenir au moins 2 caractères';
        }
        if (typeof value === 'string' && value.trim().length > 100) {
          return 'Le nom ne peut pas dépasser 100 caractères';
        }
        return undefined;

      case 'amount':
        // Convertir en nombre entier
        let numValue: number;
        if (typeof value === 'string') {
          numValue = parseInt(value, 10);
        } else {
          numValue = Math.floor(Number(value));
        }
        
        // Vérifier si c'est un nombre valide
        if (isNaN(numValue) || !isFinite(numValue)) {
          return 'Le montant doit être un nombre valide';
        }
        
        if (numValue <= 0) {
          return 'Le montant doit être supérieur à 0';
        }
        
        // Vérifier si c'est un nombre entier (pas de décimales)
        if (numValue % 1 !== 0) {
          return 'Le montant doit être un nombre entier';
        }
        
        if (numValue > 1000000000) {
          return 'Le montant est trop élevé (max: 1 000 000 000 GNF)';
        }
        
        return undefined;

      case 'date':
        if (!value) {
          return 'La date est requise';
        }
        const selectedDate = new Date(value as string);
        const today = new Date();
        today.setHours(23, 59, 59, 999);
        if (selectedDate > today) {
          return 'La date ne peut pas être dans le futur';
        }
        // Vérifier que la date n'est pas trop ancienne (plus de 10 ans)
        const tenYearsAgo = new Date();
        tenYearsAgo.setFullYear(tenYearsAgo.getFullYear() - 10);
        if (selectedDate < tenYearsAgo) {
          return 'La date ne peut pas être antérieure à 10 ans';
        }
        return undefined;

      default:
        return undefined;
    }
  };

  // Valider tous les champs
  const validateForm = (): boolean => {
    const newErrors: DebtFormErrors = {};
    
    const creditorNameError = validateField('creditorName', formData.creditorName);
    if (creditorNameError) newErrors.creditorName = creditorNameError;

    const amountError = validateField('amount', formData.amount);
    if (amountError) newErrors.amount = amountError;

    const dateError = validateField('date', formData.date);
    if (dateError) newErrors.date = dateError;

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Gérer les changements de champs
  const handleChange = (name: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Valider le champ si déjà touché
    // Pour le montant, ne pas valider si c'est 0 (champ vide)
    if (touched[name]) {
      // Si c'est le montant et qu'il est à 0, ne pas valider encore
      if (name === 'amount' && (value === 0 || value === '')) {
        setErrors(prev => {
          const newErrors = { ...prev };
          delete newErrors.amount;
          return newErrors;
        });
      } else {
        const error = validateField(name, value);
        setErrors(prev => ({ ...prev, [name]: error }));
      }
    }
  };

  // Gérer le blur (champ touché)
  const handleBlur = (name: string) => {
    setTouched(prev => ({ ...prev, [name]: true }));
    const error = validateField(name, formData[name as keyof DebtFormData] as string | number);
    setErrors(prev => ({ ...prev, [name]: error }));
  };

  // Gérer la soumission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Marquer tous les champs comme touchés
    setTouched({
      creditorName: true,
      amount: true,
      date: true,
    });

    // Valider le formulaire
    const isValid = validateForm();
    
    if (!isValid) {
      console.log('Formulaire invalide:', errors);
      return;
    }

    try {
      console.log('Soumission du formulaire:', formData);
      await onSubmit(formData);
    } catch (error) {
      console.error('Erreur lors de la soumission:', error);
      // Ne pas re-lancer l'erreur pour éviter de fermer le formulaire
    }
  };

  // Vérifier si le formulaire est valide (pour l'affichage du bouton)
  const isFormValid = React.useMemo(() => {
    // Vérifier que tous les champs requis sont remplis
    const hasRequiredFields = 
      formData.creditorName.trim().length >= 2 && 
      formData.amount > 0 && 
      formData.date.length > 0;
    
    // Vérifier qu'il n'y a pas d'erreurs (seulement pour les champs touchés)
    const hasNoErrors = Object.keys(errors).every(key => {
      // Si le champ n'a pas été touché, on ne compte pas son erreur
      return !touched[key] || !errors[key as keyof DebtFormErrors];
    });
    
    return hasRequiredFields && hasNoErrors;
  }, [formData, errors, touched]);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 overflow-y-auto"
        onClick={onCancel}
      >
        <motion.div
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -50, opacity: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          onClick={(e) => e.stopPropagation()}
          className="sticky top-0 sm:top-4 md:top-6 mx-auto bg-gradient-to-br from-gray-800/95 to-gray-900/95 rounded-xl sm:rounded-2xl p-4 sm:p-6 md:p-8 lg:p-10 border border-gray-700/50 shadow-2xl backdrop-blur-sm w-full max-w-[95vw] sm:max-w-2xl md:max-w-3xl lg:max-w-4xl min-h-fit max-h-[95vh] overflow-y-auto mt-4 sm:mt-6"
        >
          <form onSubmit={handleSubmit}>
            {/* En-tête */}
            <div className="flex items-center justify-between mb-4 sm:mb-6 gap-3">
              <div className="flex-1 min-w-0">
                <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-200">
                  {debt ? 'Modifier la dette' : 'Nouvelle dette'}
                </h3>
                <p className="text-xs sm:text-sm text-gray-400 mt-1">
                  {debt ? 'Modifiez les informations de la dette' : 'Remplissez les informations ci-dessous'}
                </p>
              </div>
              <button
                type="button"
                onClick={onCancel}
                className="p-2 sm:p-2.5 text-gray-400 hover:text-gray-200 hover:bg-gray-700/50 rounded-lg transition-colors shrink-0"
                aria-label="Fermer"
              >
                <XMarkIcon className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </div>

            {/* Champs du formulaire */}
            <div className="space-y-4 sm:space-y-5">
              {/* Nom du créancier */}
              <div className="space-y-2">
                <label
                  htmlFor="creditorName"
                  className="block text-xs sm:text-sm font-semibold text-gray-300 flex items-center gap-2"
                >
                  <span className="w-1.5 h-1.5 bg-blue-400 rounded-full shrink-0" />
                  Nom du créancier *
                </label>
                <div className="relative">
                  <input
                    id="creditorName"
                    type="text"
                    className={`w-full rounded-xl bg-gray-800/80 border px-3 sm:px-4 py-2.5 sm:py-3.5 text-sm outline-none text-gray-200 placeholder-gray-500 transition-all shadow-sm ${
                      errors.creditorName
                        ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                        : touched.creditorName && !errors.creditorName
                          ? 'border-green-500 focus:border-green-500 focus:ring-2 focus:ring-green-500/20'
                          : 'border-gray-600/50 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
                    }`}
                    placeholder="Ex: Mamadou Diallo"
                    value={formData.creditorName}
                    onChange={(e) => handleChange('creditorName', e.target.value)}
                    onBlur={() => handleBlur('creditorName')}
                    required
                    disabled={isLoading}
                    maxLength={100}
                  />
                  {touched.creditorName && !errors.creditorName && formData.creditorName && (
                    <CheckCircleIcon className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-green-500" />
                  )}
                </div>
                <AnimatePresence>
                  {errors.creditorName && (
                    <motion.p
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="text-xs text-red-400 flex items-center gap-1"
                    >
                      <ExclamationCircleIcon className="w-4 h-4" />
                      {errors.creditorName}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              {/* Montant et Date */}
              <div className="grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2">
                {/* Montant */}
                <div className="space-y-2">
                  <label
                    htmlFor="amount"
                    className="block text-xs sm:text-sm font-semibold text-gray-300 flex items-center gap-2"
                  >
                    <span className="w-1.5 h-1.5 bg-red-400 rounded-full shrink-0" />
                    Montant (GNF) *
                  </label>
                  <div className="relative">
                    <CurrencyDollarIcon className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-gray-500" />
                    <input
                      id="amount"
                      type="number"
                      min="1"
                      max="1000000000"
                      step="1"
                      className={`w-full rounded-xl bg-gray-800/80 border pl-10 sm:pl-12 pr-3 sm:pr-4 py-2.5 sm:py-3.5 text-sm outline-none text-gray-200 placeholder-gray-500 transition-all shadow-sm ${
                        errors.amount
                          ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                          : touched.amount && !errors.amount
                            ? 'border-green-500 focus:border-green-500 focus:ring-2 focus:ring-green-500/20'
                            : 'border-gray-600/50 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
                      }`}
                      placeholder="500000"
                      value={formData.amount > 0 ? formData.amount : ''}
                      onChange={(e) => {
                        const inputValue = e.target.value;
                        // Permettre la saisie vide temporairement
                        if (inputValue === '') {
                          setFormData(prev => ({ ...prev, amount: 0 }));
                          // Supprimer l'erreur si le champ est vide
                          if (touched.amount) {
                            setErrors(prev => {
                              const newErrors = { ...prev };
                              delete newErrors.amount;
                              return newErrors;
                            });
                          }
                        } else {
                          // Utiliser parseInt pour les nombres entiers
                          const numValue = parseInt(inputValue, 10);
                          if (!isNaN(numValue) && numValue >= 0) {
                            handleChange('amount', numValue);
                          }
                        }
                      }}
                      onBlur={() => {
                        handleBlur('amount');
                        // Si le montant est 0 après le blur, afficher l'erreur
                        if (formData.amount === 0) {
                          setErrors(prev => ({
                            ...prev,
                            amount: 'Le montant doit être supérieur à 0'
                          }));
                        }
                      }}
                      required
                      disabled={isLoading}
                    />
                    {touched.amount && !errors.amount && formData.amount > 0 && (
                      <CheckCircleIcon className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-green-500" />
                    )}
                  </div>
                  <AnimatePresence>
                    {errors.amount && touched.amount && (
                      <motion.p
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="text-xs text-red-400 flex items-center gap-1"
                      >
                        <ExclamationCircleIcon className="w-4 h-4" />
                        {errors.amount}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                {/* Date */}
                <div className="space-y-2">
                  <label
                    htmlFor="date"
                    className="block text-xs sm:text-sm font-semibold text-gray-300 flex items-center gap-2"
                  >
                    <CalendarIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 shrink-0" />
                    Date d'émission *
                  </label>
                  <div className="relative">
                    <CalendarIcon className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-gray-500 pointer-events-none" />
                    <input
                      id="date"
                      type="date"
                      className={`w-full rounded-xl bg-gray-800/80 border pl-10 sm:pl-12 pr-3 sm:pr-4 py-2.5 sm:py-3.5 text-sm outline-none text-gray-200 placeholder-gray-500 transition-all shadow-sm cursor-pointer ${
                        errors.date
                          ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                          : touched.date && !errors.date
                            ? 'border-green-500 focus:border-green-500 focus:ring-2 focus:ring-green-500/20'
                            : 'border-gray-600/50 focus:border-gray-500 focus:ring-2 focus:ring-gray-500/20'
                      }`}
                      value={formData.date}
                      onChange={(e) => handleChange('date', e.target.value)}
                      onBlur={() => handleBlur('date')}
                      required
                      disabled={isLoading}
                      max={new Date().toISOString().slice(0, 10)}
                    />
                    {touched.date && !errors.date && formData.date && (
                      <CheckCircleIcon className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-green-500" />
                    )}
                  </div>
                  <AnimatePresence>
                    {errors.date && (
                      <motion.p
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="text-xs text-red-400 flex items-center gap-1"
                      >
                        <ExclamationCircleIcon className="w-4 h-4" />
                        {errors.date}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Priorité */}
              <div className="space-y-2">
                <label
                  htmlFor="priority"
                  className="block text-xs sm:text-sm font-semibold text-gray-300 flex items-center gap-2"
                >
                  <FlagIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 shrink-0" />
                  Priorité
                </label>
                <select
                  id="priority"
                  className="w-full rounded-xl bg-gray-800/80 border border-gray-600/50 px-3 sm:px-4 py-2.5 sm:py-3.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-gray-200 transition-all shadow-sm cursor-pointer"
                  value={formData.priority}
                  onChange={(e) => handleChange('priority', e.target.value as DebtPriority)}
                  disabled={isLoading}
                >
                  <option value="urgent" className="bg-gray-800">🔴 Urgente</option>
                  <option value="medium" className="bg-gray-800">🟡 Moyen</option>
                  <option value="low" className="bg-gray-800">🔵 Basse</option>
                </select>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row justify-end gap-3 mt-5 sm:mt-6 pt-5 sm:pt-6 border-t border-gray-700/50">
              <button
                type="button"
                onClick={onCancel}
                className="w-full sm:w-auto px-5 sm:px-6 py-2.5 sm:py-3 bg-gray-700/50 text-gray-300 rounded-xl text-sm sm:text-base font-semibold hover:bg-gray-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isLoading}
              >
                Annuler
              </button>
              <button
                type="submit"
                className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-blue-500 text-white px-5 sm:px-6 py-2.5 sm:py-3 rounded-xl text-sm sm:text-base font-bold hover:from-blue-700 hover:to-blue-600 hover:shadow-lg hover:shadow-blue-500/30 transition-all shadow-md shadow-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                    />
                    {debt ? 'Modification...' : 'Création...'}
                  </>
                ) : (
                  debt ? 'Modifier' : 'Créer la dette'
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

