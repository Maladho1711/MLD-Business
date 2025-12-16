import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    PlusIcon,
    TrashIcon,
    PencilIcon,
    CurrencyDollarIcon,
    ChevronDownIcon,
    ChevronUpIcon,
    ArrowUpIcon,
    ArrowDownIcon,
    ClockIcon,
    ExclamationCircleIcon,
    XMarkIcon,
    CalendarIcon,
    CheckCircleIcon,
    ArchiveBoxIcon,
} from "@heroicons/react/24/outline";
import type { Debt, DebtPriority } from "./types";
import { formatCurrency, formatDate } from "../../utils/formatters";
import { debtAPI } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { DebtForm } from "../debts/DebtForm";

interface DebtManagerProps {
    initialDebts?: Debt[];
    className?: string;
    title?: string;
}

const DebtManager: React.FC<DebtManagerProps> = ({
    initialDebts = [],
    className = "",
    title = "Gestion des Dettes"
}) => {
    const { token } = useAuth();
    const [debts, setDebts] = useState<Debt[]>([]);
    const [showForm, setShowForm] = useState(false);
    const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
    const [filterStatus, setFilterStatus] = useState<"all" | "active" | "paid">("all");
    const [paymentAmount, setPaymentAmount] = useState<number>(0);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [selectedDebtForPayment, setSelectedDebtForPayment] = useState<Debt | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [expandedHistories, setExpandedHistories] = useState<Set<string>>(new Set());
    const [showIncreaseModal, setShowIncreaseModal] = useState(false);
    const [increaseAmount, setIncreaseAmount] = useState<number>(0);
    const [selectedDebtForIncrease, setSelectedDebtForIncrease] = useState<Debt | null>(null);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
    const [showPaidHistory, setShowPaidHistory] = useState(false);
    const [priorityDropdownOpen, setPriorityDropdownOpen] = useState<string | null>(null);

    // Fonction utilitaire pour corriger le type d'une transaction basé sur sa description et son montant
    const correctTransactionType = (entry: any, debtAmount: number = 0, isFirstTransaction: boolean = false): 'payment' | 'increase' | 'creation' => {
        const description = (entry.description || '').toLowerCase();
        const currentType = (entry.type?.toLowerCase?.() || entry.type || '').trim();

        // PRIORITÉ 1 : Si le type est déjà correctement défini et valide, le conserver
        if (currentType === 'payment' || currentType === 'paiement') {
            return 'payment';
        }
        if (currentType === 'increase' || currentType === 'augmentation') {
            return 'increase';
        }
        if (currentType === 'creation' || currentType === 'création') {
            return 'creation';
        }

        // PRIORITÉ 2 : Si c'est la première transaction et qu'elle n'a pas de type, c'est une création
        if (isFirstTransaction && !currentType) {
            return 'creation';
        }

        // PRIORITÉ 3 : Si la description contient des mots-clés explicites, utiliser ces indices
        if (description.includes('paiement') || description.includes('payé') || 
            description.includes('remboursement') || description.includes('versement')) {
            return 'payment';
        }
        
        if (description.includes('augmentation') || description.includes('augment') ||
            description.includes('ajout')) {
            return 'increase';
        }

        if (description.includes('création') || description.includes('creation') ||
            description.includes('initial')) {
            return 'creation';
        }

        // PRIORITÉ 4 : Si le montant de la transaction est très proche du montant initial de la dette,
        // c'est probablement une création ou une augmentation majeure
        if (debtAmount > 0 && isFirstTransaction) {
            const amountRatio = entry.amount / debtAmount;
            if (amountRatio >= 0.9 && amountRatio <= 1.1) {
                return 'creation';
            }
        }

        // PRIORITÉ 5 : Par défaut, si aucune indication et que ce n'est pas la première transaction,
        // ne pas faire d'hypothèse - laisser le type vide pour que l'affichage utilise la description
        // Mais pour éviter les erreurs, si vraiment aucun indice, ne pas retourner 'payment' par défaut
        // car cela pourrait masquer des augmentations non détectées
        // Retourner 'payment' seulement si c'est vraiment le cas le plus probable
        // Sinon, retourner le type vide et laisser la description décider
        if (isFirstTransaction) {
            return 'creation';
        }
        // Ne pas forcer 'payment' par défaut - laisser la description décider
        return 'payment'; // Par défaut temporaire, mais devrait être amélioré avec plus de contexte
    };

    // Fonction pour corriger l'historique d'une dette
    // DÉSACTIVÉE : Cette fonction modifie les types et cause des problèmes
    // On préserve maintenant les types exacts tels qu'ils sont dans la base de données
    const correctDebtHistory = async (debt: any): Promise<boolean> => {
        // DÉSACTIVÉ - Ne plus modifier les types automatiquement
        // Les types doivent être préservés exactement tels qu'ils sont dans la base
        return false;
    };

    // Charger les dettes depuis l'API
    useEffect(() => {
        if (!token) return;

        const loadDebts = async () => {
            try {
                setIsLoading(true);

                // Récupération des données perdues - Vérifier toutes les sources possibles
                const storedDebts = localStorage.getItem("debts");
                const backupDebts = localStorage.getItem("debts_backup");
                const recoveredDebts = localStorage.getItem("debts_recovered");

                // Priorité : debts_recovered > debts_backup > debts
                let debtsToMigrate: any[] = [];
                let source = '';

                if (recoveredDebts) {
                    try {
                        debtsToMigrate = JSON.parse(recoveredDebts);
                        source = 'recovered';
                    } catch (e) {
                        console.error("Erreur parsing recovered debts:", e);
                    }
                } else if (backupDebts) {
                    try {
                        debtsToMigrate = JSON.parse(backupDebts);
                        source = 'backup';
                    } catch (e) {
                        console.error("Erreur parsing backup debts:", e);
                    }
                } else if (storedDebts) {
                    try {
                        debtsToMigrate = JSON.parse(storedDebts);
                        source = 'localStorage';
                    } catch (e) {
                        console.error("Erreur parsing stored debts:", e);
                    }
                }

                // Migrer les données vers l'API si elles existent
                if (debtsToMigrate.length > 0) {
                    console.log(`🔄 Migration de ${debtsToMigrate.length} dettes depuis ${source}`);

                    // Sauvegarder une copie de sécurité avant migration
                    localStorage.setItem("debts_backup", JSON.stringify(debtsToMigrate));

                    const existingDebts = await debtAPI.getAll();
                    let migratedCount = 0;
                    let errorCount = 0;

                    // Migrer chaque dette vers l'API
                    for (const debt of debtsToMigrate) {
                        try {
                            // Vérifier si la dette existe déjà
                            const exists = existingDebts.some((d: any) =>
                                (d.description === debt.description || d.creditorName === debt.creditorName) &&
                                d.amount === debt.amount &&
                                Math.abs(new Date(d.date).getTime() - new Date(debt.date).getTime()) < 86400000 // 1 jour de tolérance
                            );

                            if (!exists) {
                                await debtAPI.create({
                                    description: debt.description || debt.creditorName || '',
                                    amount: debt.amount,
                                    date: debt.date,
                                    creditorName: debt.creditorName,
                                    status: debt.status || 'active',
                                    remainingAmount: debt.remainingAmount || debt.amount,
                                    paidDate: debt.paidDate,
                                    paymentHistory: debt.paymentHistory || [],
                                    priority: debt.priority || 'medium'
                                });
                                migratedCount++;
                                console.log(`✓ Dette "${debt.creditorName || debt.description}" migrée`);
                            } else {
                                console.log(`⊘ Dette "${debt.creditorName || debt.description}" déjà existante`);
                            }
                        } catch (error) {
                            console.error(`✗ Erreur lors de la migration de "${debt.creditorName || debt.description}":`, error);
                            errorCount++;
                        }
                    }

                    console.log(`✅ Migration terminée: ${migratedCount} migrées, ${errorCount} erreurs`);

                    // Ne supprimer que si la migration a réussi (pas d'erreurs)
                    if (errorCount === 0 && migratedCount > 0) {
                        localStorage.removeItem("debts");
                        localStorage.removeItem("debts_recovered");
                        // Garder la sauvegarde pendant 30 jours
                        console.log("💾 Sauvegarde conservée dans debts_backup");
                    }
                }

                // Charger toutes les dettes depuis l'API
                const data = await debtAPI.getAll();
                // Convertir les données de l'API au format frontend
                let formattedDebts = data.map((d: any) => ({
                    id: d._id || d.id || '',
                    description: d.description || '',
                    amount: d.amount,
                    date: d.date,
                    creditorName: d.creditorName,
                    status: d.status || 'active',
                    remainingAmount: d.remainingAmount || d.amount,
                    paidDate: d.paidDate,
                    // PRÉSERVER LE TYPE EXACTEMENT TEL QU'IL EST DANS LA BASE DE DONNÉES
                    // PRÉSERVER LE TYPE EXACT - Ne pas le modifier
                    paymentHistory: (d.paymentHistory || []).map((entry: any) => ({
                        amount: entry.amount,
                        date: entry.date,
                        type: entry.type, // Préserver le type exact tel qu'il est dans la base
                        description: entry.description
                    })),
                    priority: d.priority || 'medium'
                }));

                // NE PAS CORRIGER L'HISTORIQUE AU CHARGEMENT - Préserver les types exacts
                // La fonction correctDebtHistory modifie les types, donc on la désactive
                let anyCorrection = false;
                
                // Si des corrections ont été faites, recharger toutes les dettes
                if (anyCorrection) {
                    console.log('✅ Corrections effectuées, rechargement des dettes...');
                    const correctedData = await debtAPI.getAll();
                    formattedDebts = correctedData.map((d: any) => ({
                        id: d._id || d.id || '',
                        description: d.description || '',
                        amount: d.amount,
                        date: d.date,
                        creditorName: d.creditorName,
                        status: d.status || 'active',
                        remainingAmount: d.remainingAmount || d.amount,
                        paidDate: d.paidDate,
                        // PRÉSERVER LE TYPE EXACT - Ne pas le modifier
                        paymentHistory: (d.paymentHistory || []).map((entry: any) => ({
                            amount: entry.amount,
                            date: entry.date,
                            type: entry.type, // Préserver le type exact tel qu'il est dans la base
                            description: entry.description
                        })),
                        priority: d.priority || 'medium'
                    }));
                }

                // La correction spéciale pour Ibrahima JEJR est maintenant intégrée dans correctDebtHistory
                // qui s'applique à toutes les dettes, donc plus besoin de logique séparée

                setDebts(formattedDebts);
            } catch (error) {
                console.error("Erreur lors du chargement des dettes:", error);
            } finally {
                setIsLoading(false);
            }
        };

        loadDebts();
    }, [token]);

    // Fonction améliorée pour créer ou modifier une dette
    const handleDebtSubmit = async (formData: {
        creditorName: string;
        amount: number;
        date: string;
        priority: DebtPriority;
        description?: string;
    }) => {
        if (!token) {
            setSubmitError('Vous devez être connecté pour créer une dette');
            return;
        }

        setIsSubmitting(true);
        setSubmitError(null);

        try {
            if (editingDebt) {
                // Modifier une dette existante
                const updatedDebt = await debtAPI.update(editingDebt.id, {
                    amount: formData.amount,
                    date: new Date(formData.date).toISOString(),
                    creditorName: formData.creditorName.trim(),
                    description: formData.description?.trim() || formData.creditorName.trim(),
                    remainingAmount: editingDebt.status === 'active' 
                        ? (editingDebt.remainingAmount || formData.amount) 
                        : editingDebt.remainingAmount,
                    priority: formData.priority,
                });

                // Mettre à jour l'état local
                setDebts(debts.map(debt => 
                    debt.id === editingDebt.id 
                        ? {
                            ...debt,
                            ...updatedDebt,
                            id: updatedDebt._id || updatedDebt.id || debt.id
                        }
                        : debt
                ));
                
                setEditingDebt(null);
            } else {
                // Créer une nouvelle dette
                const creationDate = new Date(formData.date).toISOString();
                
                const newDebt = await debtAPI.create({
                    description: formData.description?.trim() || formData.creditorName.trim(),
                    amount: formData.amount,
                    date: creationDate,
                    creditorName: formData.creditorName.trim(),
                    status: 'active',
                    remainingAmount: formData.amount,
                    paymentHistory: [{
                        amount: formData.amount,
                        date: creationDate,
                        type: 'creation' as const,
                        description: `Création de la dette - ${formatCurrency(formData.amount)}`
                    }],
                    priority: formData.priority,
                });

                // Formater la nouvelle dette
                const newDebtFormatted: Debt = {
                    id: newDebt._id || newDebt.id || '',
                    description: newDebt.description || formData.creditorName.trim(),
                    amount: newDebt.amount,
                    date: newDebt.date,
                    creditorName: newDebt.creditorName || formData.creditorName.trim(),
                    status: 'active',
                    remainingAmount: newDebt.remainingAmount || formData.amount,
                    paymentHistory: newDebt.paymentHistory || [],
                    priority: (newDebt.priority || 'medium') as DebtPriority,
                };

                // Ajouter à la liste
                setDebts([...debts, newDebtFormatted]);
            }

            // Recharger les dettes depuis l'API pour avoir les données à jour
            try {
                const updatedData = await debtAPI.getAll();
                const updatedDebts = updatedData.map((d: any) => ({
                    id: d._id || d.id || '',
                    description: d.description || '',
                    amount: d.amount,
                    date: d.date,
                    creditorName: d.creditorName,
                    status: d.status || 'active',
                    remainingAmount: d.remainingAmount !== undefined ? d.remainingAmount : d.amount,
                    paidDate: d.paidDate,
                    paymentHistory: (d.paymentHistory || []).map((entry: any) => ({
                        amount: entry.amount,
                        date: entry.date,
                        type: entry.type, // Préserver le type exact tel qu'il est dans la base
                        description: entry.description
                    })),
                    priority: (d.priority || 'medium') as DebtPriority,
                }));
                setDebts(updatedDebts);
            } catch (reloadError) {
                console.error("Erreur lors du rechargement des dettes:", reloadError);
                // Continuer même si le rechargement échoue
            }

            // Afficher un message de succès
            setSubmitSuccess(editingDebt 
                ? 'Dette modifiée avec succès' 
                : 'Dette créée avec succès');
            setSubmitError(null);
            
            // Fermer le formulaire après un court délai
            setTimeout(() => {
                setShowForm(false);
                setEditingDebt(null);
                setSubmitSuccess(null);
            }, 500);
        } catch (error) {
            const errorMessage = error instanceof Error 
                ? error.message 
                : 'Une erreur est survenue lors de la création de la dette';
            setSubmitError(errorMessage);
            console.error("Erreur lors de l'ajout/modification de la dette:", error);
            // Ne pas re-lancer l'erreur pour permettre à l'utilisateur de réessayer
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleFullPayment = async (debt: Debt) => {
        if (!debt || !token) return;
        
        const currentRemaining = debt.remainingAmount || debt.amount;
        if (currentRemaining <= 0) return;

        try {
            const paymentDate = new Date().toISOString();
            const paymentHistory = debt.paymentHistory || [];
            const newEntry = {
                amount: currentRemaining,
                date: paymentDate,
                type: 'payment' as const,
                description: `Paiement total de ${formatCurrency(currentRemaining)}`
            };
            
            const updatedHistory = [...paymentHistory, newEntry];

            await debtAPI.update(debt.id, {
                amount: debt.amount,
                remainingAmount: 0,
                status: 'paid' as const,
                paidDate: paymentDate,
                paymentHistory: updatedHistory
            });
            
            // Recharger les dettes
            const data = await debtAPI.getAll();
            const formattedDebts = data.map((d: any) => ({
                id: d._id || d.id || '',
                description: d.description || '',
                amount: d.amount,
                date: d.date,
                creditorName: d.creditorName,
                status: d.status || 'active',
                remainingAmount: d.remainingAmount || d.amount,
                paidDate: d.paidDate,
                paymentHistory: (d.paymentHistory || []).map((entry: any) => ({
                    amount: entry.amount,
                    date: entry.date,
                    type: entry.type,
                    description: entry.description
                })),
                priority: d.priority || 'medium'
            }));
            setDebts(formattedDebts);
            
            setSubmitSuccess('Dette payée intégralement avec succès');
            setTimeout(() => setSubmitSuccess(null), 3000);
        } catch (error) {
            console.error("Erreur lors du paiement total:", error);
            setSubmitError('Erreur lors du paiement total');
            setTimeout(() => setSubmitError(null), 3000);
        }
    };

    const handlePriorityChange = async (debt: Debt, newPriority: DebtPriority) => {
        if (!debt || !token || debt.priority === newPriority) return;

        // Optimistic update : Mise à jour immédiate de l'interface (sans attendre l'API)
        const previousPriority = debt.priority;
        setDebts(prevDebts => prevDebts.map(d => 
            d.id === debt.id 
                ? { ...d, priority: newPriority }
                : d
        ));
        
        // Fermer le dropdown immédiatement pour feedback instantané
        setPriorityDropdownOpen(null);

        // Mise à jour API en arrière-plan (non-bloquant)
        try {
            await debtAPI.update(debt.id, {
                priority: newPriority
            });
            
            // Message de succès discret
            const priorityNames: Record<DebtPriority, string> = {
                urgent: 'Urgente',
                medium: 'Moyen',
                low: 'Basse'
            };
            
            setSubmitSuccess(`Priorité : ${priorityNames[newPriority]}`);
            setTimeout(() => setSubmitSuccess(null), 2000);
        } catch (error) {
            console.error("Erreur lors de la mise à jour de la priorité:", error);
            // Revenir à l'état précédent en cas d'erreur
            setDebts(prevDebts => prevDebts.map(d => 
                d.id === debt.id 
                    ? { ...d, priority: previousPriority }
                    : d
            ));
            setSubmitError('Erreur lors de la modification de la priorité');
            setTimeout(() => setSubmitError(null), 3000);
        }
    };

    const handlePartialPayment = async () => {
        if (!selectedDebtForPayment || paymentAmount <= 0 || !token) return;

        try {
            const paymentDate = new Date().toISOString();
            // LOGIQUE CORRIGÉE : Le paiement DIMINUE la dette
            const currentRemaining = selectedDebtForPayment.remainingAmount || selectedDebtForPayment.amount;
            const newRemaining = Math.max(0, currentRemaining - paymentAmount); // Diminue la dette restante
            const paymentHistory = selectedDebtForPayment.paymentHistory || [];
            const newEntry = {
                amount: paymentAmount,
                date: paymentDate,
                type: 'payment' as const, // Type 'payment' pour diminuer la dette
                description: `Paiement de ${formatCurrency(paymentAmount)}`
            };
            
            console.log('🟢 Création paiement (diminue la dette):', newEntry);
            
            const updatedHistory = [...paymentHistory, newEntry];

            await debtAPI.update(selectedDebtForPayment.id, {
                amount: selectedDebtForPayment.amount, // Le montant total ne change pas lors d'un paiement
                remainingAmount: newRemaining,
                status: newRemaining <= 0 ? 'paid' : 'active', // Marquer comme payée si le reste est 0
                paidDate: newRemaining <= 0 ? paymentDate : undefined,
                paymentHistory: updatedHistory
            });
            
            console.log('✅ Paiement sauvegardé dans l\'API');

            // Recharger les dettes
            const data = await debtAPI.getAll();
            const formattedDebts = data.map((d: any) => ({
                id: d._id || d.id || '',
                description: d.description || '',
                amount: d.amount,
                date: d.date,
                creditorName: d.creditorName,
                status: d.status || 'active',
                remainingAmount: d.remainingAmount || d.amount,
                paidDate: d.paidDate,
                // Préserver le type dans l'historique des paiements
                // PRÉSERVER LE TYPE EXACT - Ne pas le modifier
                paymentHistory: (d.paymentHistory || []).map((entry: any) => ({
                    amount: entry.amount,
                    date: entry.date,
                    type: entry.type, // Préserver le type exact tel qu'il est dans la base
                    description: entry.description
                })),
                priority: d.priority || 'medium'
            }));
            
            // NE PAS CORRIGER L'HISTORIQUE - Préserver les types exacts
            // La fonction correctDebtHistory modifie les types, donc on la désactive
            // for (const debt of formattedDebts) {
            //     await correctDebtHistory(debt);
            // }
            
            // Recharger après correction
            const finalData = await debtAPI.getAll();
            const finalDebts = finalData.map((d: any) => ({
                id: d._id || d.id || '',
                description: d.description || '',
                amount: d.amount,
                date: d.date,
                creditorName: d.creditorName,
                status: d.status || 'active',
                remainingAmount: d.remainingAmount || d.amount,
                paidDate: d.paidDate,
                // PRÉSERVER LE TYPE EXACT - Ne pas le modifier
                paymentHistory: (d.paymentHistory || []).map((entry: any) => ({
                    amount: entry.amount,
                    date: entry.date,
                    type: entry.type, // Préserver le type exact tel qu'il est dans la base
                    description: entry.description
                })),
                priority: d.priority || 'medium'
            }));
            setDebts(finalDebts);

            setShowPaymentModal(false);
            setPaymentAmount(0);
            setSelectedDebtForPayment(null);
        } catch (error) {
            console.error("Erreur lors du paiement:", error);
        }
    };

    const handleIncreaseDebt = async () => {
        if (!selectedDebtForIncrease || increaseAmount <= 0 || !token) return;

        try {
            const increaseDate = new Date().toISOString();
            const currentRemaining = selectedDebtForIncrease.remainingAmount || selectedDebtForIncrease.amount;
            const newRemaining = currentRemaining + increaseAmount;
            const newTotalAmount = selectedDebtForIncrease.amount + increaseAmount;
            const paymentHistory = selectedDebtForIncrease.paymentHistory || [];
            const newEntry = {
                amount: increaseAmount,
                date: increaseDate,
                type: 'increase' as const, // FORCER le type 'increase'
                description: `Augmentation de ${formatCurrency(increaseAmount)}`
            };
            
            console.log('🔴 Création augmentation:', JSON.stringify(newEntry, null, 2));
            console.log('🔴 Type de la nouvelle entrée:', newEntry.type);
            
            const updatedHistory = [...paymentHistory, newEntry];

            await debtAPI.update(selectedDebtForIncrease.id, {
                amount: newTotalAmount,
                remainingAmount: newRemaining,
                paymentHistory: updatedHistory
            });
            
            console.log('✅ Augmentation sauvegardée dans l\'API');
            console.log('✅ Vérification après sauvegarde - Dernière entrée:', JSON.stringify(updatedHistory[updatedHistory.length - 1], null, 2));

            // Recharger les dettes
            const data = await debtAPI.getAll();
            let formattedDebts = data.map((d: any) => ({
                id: d._id || d.id || '',
                description: d.description || '',
                amount: d.amount,
                date: d.date,
                creditorName: d.creditorName,
                status: d.status || 'active',
                remainingAmount: d.remainingAmount || d.amount,
                paidDate: d.paidDate,
                paymentHistory: (d.paymentHistory || []).map((entry: any) => {
                    // PRÉSERVER LE TYPE EXACT - Ne pas le modifier
                    return {
                        amount: entry.amount,
                        date: entry.date,
                        type: entry.type, // Préserver le type exact tel qu'il est dans la base
                        description: entry.description
                    };
                }),
                priority: d.priority || 'medium'
            }));
            
            // NE PAS CORRIGER L'HISTORIQUE - Préserver les types exacts
            // La fonction correctDebtHistory modifie les types, donc on la désactive
            // for (const debt of formattedDebts) {
            //     await correctDebtHistory(debt);
            // }
            
            // Recharger après correction pour avoir les données finales
            const finalData = await debtAPI.getAll();
            const finalDebts = finalData.map((d: any) => ({
                id: d._id || d.id || '',
                description: d.description || '',
                amount: d.amount,
                date: d.date,
                creditorName: d.creditorName,
                status: d.status || 'active',
                remainingAmount: d.remainingAmount || d.amount,
                paidDate: d.paidDate,
                        // PRÉSERVER LE TYPE EXACT - Ne pas le modifier
                        paymentHistory: (d.paymentHistory || []).map((entry: any) => ({
                            amount: entry.amount,
                            date: entry.date,
                            type: entry.type, // Préserver le type exact tel qu'il est dans la base
                            description: entry.description
                        })),
                priority: d.priority || 'medium'
            }));
            setDebts(finalDebts);

            setShowIncreaseModal(false);
            setIncreaseAmount(0);
            setSelectedDebtForIncrease(null);
        } catch (error) {
            console.error("Erreur lors de l'augmentation:", error);
        }
    };


    // Fonction helper pour déterminer intelligemment le type de transaction
    const determineTransactionType = (
        entry: { type?: string; amount: number; description?: string; date: string },
        debt: Debt,
        allHistoryEntries: Array<{ amount: number; date: string; type?: string }>
    ): 'payment' | 'increase' | 'creation' => {
        // PRIORITÉ ABSOLUE : Si le type est déjà défini, l'utiliser directement
        // C'est la source de vérité - ne jamais surcharger le type défini
        if (entry.type === 'payment' || entry.type === 'Payment') {
            return 'payment';
        }
        if (entry.type === 'increase' || entry.type === 'Increase') {
            return 'increase';
        }
        if (entry.type === 'creation' || entry.type === 'Creation') {
            return 'creation';
        }

        // Seulement si le type n'est PAS défini, utiliser des heuristiques
        // PRIORITÉ 2 : Analyser la description pour des mots-clés
        const description = (entry.description || '').toLowerCase();
        if (description.includes('paiement') || description.includes('payé') ||
            description.includes('rembours') || description.includes('versement')) {
            return 'payment';
        }

        if (description.includes('augmentation') || description.includes('augment') ||
            description.includes('ajout') || description.includes('nouveau')) {
            return 'increase';
        }

        // PRIORITÉ 3 : Corrections spécifiques pour certains créanciers
        const creditorName = (debt.creditorName || '').toLowerCase();
        const isKoto = creditorName.includes('koto');

        // Pour Koto : toutes les transactions sont généralement des augmentations
        if (isKoto) {
            return 'increase';
        }

        // PRIORITÉ 4 : Analyser le contexte
        // Si le montant est très proche du montant initial de la dette,
        // c'est probablement une augmentation (nouvelle dette ou augmentation majeure)
        const debtAmount = debt.amount || 0;
        const amountRatio = debtAmount > 0 ? entry.amount / debtAmount : 0;

        // Si le montant de la transaction représente plus de 80% du montant initial,
        // c'est probablement une augmentation (nouvelle dette ou augmentation majeure)
        if (amountRatio >= 0.8 && amountRatio <= 1.2) {
            // Vérifier si c'est proche de la date de création
            const debtDate = new Date(debt.date);
            const entryDate = new Date(entry.date);
            const daysDiff = Math.abs((entryDate.getTime() - debtDate.getTime()) / (1000 * 60 * 60 * 24));

            if (daysDiff <= 7) {
                // Probablement la création ou une augmentation majeure
                return 'increase';
            }
        }

        // Par défaut : considérer comme un paiement (le type le plus courant)
        return 'payment';
    };

    const toggleHistory = (debtId: string) => {
        setExpandedHistories(prev => {
            const newSet = new Set(prev);
            if (newSet.has(debtId)) {
                newSet.delete(debtId);
            } else {
                newSet.add(debtId);
            }
            return newSet;
        });
    };

    const handleCancelForm = () => {
        setShowForm(false);
        setEditingDebt(null);
        setSubmitError(null);
    };


    const removeDebt = async (id: string) => {
        if (!token) return;

        try {
            await debtAPI.delete(id);
            setDebts(debts.filter(debt => debt.id !== id));
        } catch (error) {
            console.error("Erreur lors de la suppression:", error);
        }
    };

    const totalDebt = debts.reduce((sum, debt) =>
        debt.status === 'active' ? sum + (debt.remainingAmount || debt.amount) : sum, 0
    );

    const totalPaid = debts.reduce((sum, debt) =>
        debt.status === 'paid' ? sum + debt.amount : sum, 0
    );

    const filteredDebts = debts
        .filter(debt => {
            // Masquer les dettes payées par défaut (elles sont dans l'historique)
            // Elles ne sont visibles que si l'utilisateur sélectionne explicitement le filtre "paid"
            if (filterStatus === "all") {
                return debt.status !== 'paid'; // Exclure les dettes payées
            }
            return debt.status === filterStatus;
        })
        .sort((a, b) => {
            // Ordre de priorité : urgent (3) > medium (2) > low (1)
            const priorityOrder = { urgent: 3, medium: 2, low: 1 };
            const priorityA = priorityOrder[a.priority || 'medium'];
            const priorityB = priorityOrder[b.priority || 'medium'];

            // Trier par priorité décroissante (urgent en premier)
            if (priorityB !== priorityA) {
                return priorityB - priorityA;
            }

            // Si même priorité, trier par montant restant décroissant
            const amountA = a.remainingAmount || a.amount || 0;
            const amountB = b.remainingAmount || b.amount || 0;
            return amountB - amountA;
        });

    const activeDebtsCount = debts.filter(d => d.status === 'active').length;
    const paidDebtsCount = debts.filter(d => d.status === 'paid').length;

    return (
        <div className={`${className || ""}`}>
            {/* Bouton Ajouter une dette et Filtres */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        onClick={() => setFilterStatus("all")}
                        className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${filterStatus === "all"
                            ? "bg-blue-600 text-white"
                            : "bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-gray-200"
                            }`}
                    >
                        Toutes ({debts.length})
                    </button>
                    <button
                        onClick={() => setFilterStatus("active")}
                        className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${filterStatus === "active"
                            ? "bg-blue-600 text-white"
                            : "bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-gray-200"
                            }`}
                    >
                        Actives ({activeDebtsCount})
                    </button>
                    <button
                        onClick={() => setFilterStatus("paid")}
                        className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${filterStatus === "paid"
                            ? "bg-blue-600 text-white"
                            : "bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-gray-200"
                            }`}
                    >
                        Payées ({paidDebtsCount})
                    </button>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => {
                            setShowPaidHistory(!showPaidHistory);
                        }}
                        className="bg-gradient-to-r from-purple-600 to-purple-500 text-white px-4 py-2 rounded-lg text-sm font-bold hover:from-purple-700 hover:to-purple-600 hover:shadow-lg hover:shadow-purple-500/30 transition-all flex items-center gap-2 shadow-md shadow-purple-500/20"
                    >
                        <ArchiveBoxIcon className="w-5 h-5" />
                        {showPaidHistory ? "Fermer" : "Historique Payées"}
                    </button>
                    <button
                        onClick={() => {
                            setEditingDebt(null);
                            setSubmitError(null);
                            setShowForm(!showForm);
                        }}
                        className="bg-gradient-to-r from-blue-600 to-blue-500 text-white px-4 py-2 rounded-lg text-sm font-bold hover:from-blue-700 hover:to-blue-600 hover:shadow-lg hover:shadow-blue-500/30 transition-all flex items-center gap-2 shadow-md shadow-blue-500/20"
                    >
                        <PlusIcon className="w-5 h-5" />
                        {showForm ? "Annuler" : "Nouvelle Dette"}
                    </button>
                </div>
            </div>

            {/* Historique des dettes payées */}
            {showPaidHistory && (
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="mb-6 bg-gradient-to-br from-gray-800/95 to-gray-900/95 rounded-2xl p-6 border border-gray-700/50 shadow-xl backdrop-blur-sm"
                >
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-3">
                            <ArchiveBoxIcon className="w-6 h-6 text-purple-400" />
                            <h2 className="text-xl font-bold text-gray-200">
                                Historique des Dettes Payées
                            </h2>
                            <span className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-lg text-sm font-semibold border border-purple-500/30">
                                {debts.filter(d => d.status === 'paid').length}
                            </span>
                        </div>
                        <button
                            onClick={() => setShowPaidHistory(false)}
                            className="p-2 text-gray-400 hover:text-gray-200 hover:bg-gray-700/50 rounded-lg transition-colors"
                        >
                            <XMarkIcon className="w-5 h-5" />
                        </button>
                    </div>

                    {debts.filter(d => d.status === 'paid').length === 0 ? (
                        <div className="text-center py-12">
                            <ArchiveBoxIcon className="w-16 h-16 text-gray-600 mx-auto mb-4 opacity-50" />
                            <p className="text-gray-400 font-semibold">Aucune dette payée enregistrée</p>
                        </div>
                    ) : (
                        <div className="space-y-3 max-h-96 overflow-y-auto custom-scrollbar">
                            {debts
                                .filter(d => d.status === 'paid')
                                .sort((a, b) => {
                                    // Trier par date de paiement (plus récent en premier)
                                    const dateA = a.paidDate ? new Date(a.paidDate).getTime() : 0;
                                    const dateB = b.paidDate ? new Date(b.paidDate).getTime() : 0;
                                    return dateB - dateA;
                                })
                                .map((debt) => (
                                    <motion.div
                                        key={debt.id}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        className="bg-gray-700/30 rounded-lg p-4 border border-gray-600/30 hover:border-gray-500/50 transition-all"
                                    >
                                        <div className="flex items-center justify-between gap-4">
                                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                                <div className="p-2 bg-green-500/20 rounded-lg">
                                                    <CheckCircleIcon className="w-5 h-5 text-green-400" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h3 className="font-bold text-gray-200 truncate">
                                                        {debt.creditorName || debt.description}
                                                    </h3>
                                                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                                                        <span className="flex items-center gap-1">
                                                            <CalendarIcon className="w-3.5 h-3.5" />
                                                            {debt.paidDate ? formatDate(debt.paidDate) : formatDate(debt.date)}
                                                        </span>
                                                        {debt.paidDate && (
                                                            <>
                                                                <span>•</span>
                                                                <span>Payée le {formatDate(debt.paidDate)}</span>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <div className="text-lg font-bold text-green-400">
                                                    {formatCurrency(debt.amount)}
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                    Montant total
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                        </div>
                    )}
                </motion.div>
            )}

            {/* Formulaire Modal amélioré */}
            {showForm && (
                <DebtForm
                    debt={editingDebt}
                    onSubmit={handleDebtSubmit}
                    onCancel={handleCancelForm}
                    isLoading={isSubmitting}
                />
            )}

            {/* Message d'erreur global */}
            {submitError && (
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="fixed top-4 right-4 bg-red-500/90 text-white px-4 py-3 rounded-lg shadow-lg z-50 flex items-center gap-2 max-w-md"
                >
                    <ExclamationCircleIcon className="w-5 h-5 shrink-0" />
                    <p className="text-sm font-semibold">{submitError}</p>
                    <button
                        onClick={() => setSubmitError(null)}
                        className="ml-auto text-white/80 hover:text-white"
                    >
                        <XMarkIcon className="w-5 h-5" />
                    </button>
                </motion.div>
            )}

            {/* Message de succès */}
            {submitSuccess && (
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="fixed top-4 right-4 bg-green-500/90 text-white px-4 py-3 rounded-lg shadow-lg z-50 flex items-center gap-2 max-w-md"
                >
                    <CheckCircleIcon className="w-5 h-5 shrink-0" />
                    <p className="text-sm font-semibold">{submitSuccess}</p>
                    <button
                        onClick={() => setSubmitSuccess(null)}
                        className="ml-auto text-white/80 hover:text-white"
                    >
                        <XMarkIcon className="w-5 h-5" />
                    </button>
                </motion.div>
            )}

            {/* Liste des dettes - Style professionnel aligné */}
            {filteredDebts.length === 0 ? (
                <div className="rounded-2xl border border-gray-700/50 shadow-xl bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm p-16 sm:p-20">
                    <div className="flex flex-col items-center gap-5">
                        <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ type: "spring", stiffness: 200, damping: 15 }}
                            className="w-24 h-24 rounded-full bg-gradient-to-br from-gray-700/50 to-gray-800/50 flex items-center justify-center border border-gray-600/50 shadow-2xl"
                        >
                            <CurrencyDollarIcon className="w-12 h-12 text-gray-500" />
                        </motion.div>
                        <div className="text-center">
                            <p className="text-xl font-bold text-gray-300 mb-2">Aucune dette {filterStatus !== "all" ? filterStatus === "active" ? "active" : "payée" : ""} enregistrée</p>
                            <p className="text-sm text-gray-500">Cliquez sur "Nouvelle Dette" pour commencer à gérer vos dettes</p>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="space-y-3">
                    {filteredDebts.map((debt) => {
                        const isUrgent = debt.priority === 'urgent';
                        const isMedium = debt.priority === 'medium';

                        return (
                            <motion.div
                                key={debt.id}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                whileHover={{ scale: 1.01, y: -2 }}
                                className={`bg-gradient-to-br from-gray-800/40 to-gray-900/40 rounded-xl p-5 border-2 transition-all duration-300 group relative overflow-hidden backdrop-blur-sm shadow-lg hover:shadow-xl ${debt.status === "paid"
                                    ? "border-green-500/40 hover:border-green-500/60 hover:shadow-green-500/10"
                                    : isUrgent
                                        ? "border-red-500/60 hover:border-red-500/80 hover:shadow-xl hover:shadow-red-500/30"
                                        : isMedium
                                            ? "border-yellow-500/40 hover:border-yellow-500/60 hover:shadow-lg hover:shadow-yellow-500/15"
                                                : "border-gray-600/40 hover:border-gray-500/60 hover:shadow-lg"
                                    }`}
                            >
                                {/* Barre de priorité urgente avec gradient */}
                                {isUrgent && (
                                    <motion.div
                                        className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-red-500 to-red-600 rounded-l-xl"
                                animate={{
                                            opacity: [0.6, 1, 0.6],
                                        boxShadow: [
                                            "0 0 0px rgba(239, 68, 68, 0)",
                                                "0 0 15px rgba(239, 68, 68, 0.9)",
                                            "0 0 0px rgba(239, 68, 68, 0)"
                                        ]
                                }}
                                transition={{
                                            duration: 2,
                                            repeat: Infinity,
                                            ease: "easeInOut"
                                        }}
                                    />
                                )}
                                
                                {/* Barre de priorité moyenne */}
                                {isMedium && !isUrgent && (
                                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-yellow-500 to-yellow-600 rounded-l-xl opacity-50" />
                                )}

                                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
                                    {/* Section gauche : Icône et informations */}
                                    <div className="flex items-center gap-3 flex-1 min-w-0 w-full sm:w-auto">
                                        {/* Icône avatar améliorée */}
                                        <div className={`p-3 rounded-xl shrink-0 relative border-2 shadow-md transition-all duration-300 ${debt.status === "paid"
                                            ? "bg-gradient-to-br from-green-500/25 to-green-600/15 border-green-500/40"
                                    : isUrgent
                                                ? "bg-gradient-to-br from-red-500/25 to-red-600/15 border-red-500/50 group-hover:shadow-red-500/30"
                                        : isMedium
                                                    ? "bg-gradient-to-br from-yellow-500/25 to-yellow-600/15 border-yellow-500/40"
                                                        : "bg-gradient-to-br from-blue-500/25 to-blue-600/15 border-blue-500/40"
                                            }`}>
                                            {debt.status === "paid" ? (
                                                <CheckCircleIcon className="w-6 h-6 text-green-400" />
                                            ) : isUrgent ? (
                                                <ExclamationCircleIcon className="w-6 h-6 text-red-400" />
                                            ) : isMedium ? (
                                                <CurrencyDollarIcon className="w-6 h-6 text-yellow-400" />
                                            ) : (
                                                <CurrencyDollarIcon className="w-6 h-6 text-blue-400" />
                                            )}
                                            {/* Badge de priorité amélioré */}
                                                {isUrgent && (
                                                    <motion.div
                                                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full border-2 border-gray-900 bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center shadow-lg"
                                                        animate={{
                                                            scale: [1, 1.3, 1],
                                                        opacity: [1, 0.9, 1],
                                                        boxShadow: [
                                                            "0 0 0px rgba(239, 68, 68, 0)",
                                                            "0 0 10px rgba(239, 68, 68, 0.8)",
                                                            "0 0 0px rgba(239, 68, 68, 0)"
                                                        ]
                                                        }}
                                                        transition={{
                                                            duration: 1.5,
                                                            repeat: Infinity,
                                                            ease: "easeInOut"
                                                        }}
                                                    >
                                                    <span className="text-[9px] font-black text-white">!</span>
                                                    </motion.div>
                                                )}
                                                    </div>

                                        {/* Informations de la dette */}
                                            <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-2 flex-wrap">
                                                <h3 className="font-bold text-base sm:text-lg text-gray-200 truncate">
                                                    {debt.creditorName || debt.description || "Non spécifié"}
                                                </h3>
                                            </div>
                                            
                                            {/* Badges et sélecteurs en ligne visible */}
                                            <div className="flex items-center gap-2 flex-wrap">
                                                {/* Badge statut */}
                                                <span
                                                    className={`px-2.5 py-1 text-xs font-semibold rounded-full shrink-0 ${debt.status === "paid"
                                                        ? "bg-green-500/20 text-green-300 border border-green-500/40"
                                                        : "bg-blue-500/20 text-blue-300 border border-blue-500/40"
                                                    }`}
                                                >
                                                    {debt.status === "paid" ? "Payée" : "Active"}
                                                </span>

                                                {/* Sélecteur de priorité - Dropdown visible en dehors de la carte */}
                                                <div className="relative" style={{ zIndex: 1000 }}>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setPriorityDropdownOpen(priorityDropdownOpen === debt.id ? null : debt.id);
                                                        }}
                                                        className={`px-3 py-1.5 text-sm font-bold rounded-lg shrink-0 border-2 transition-all cursor-pointer hover:scale-110 hover:shadow-xl active:scale-95 ${
                                                            debt.priority === 'urgent'
                                                                ? 'bg-red-500/30 text-red-300 border-red-500/60 hover:bg-red-500/40 hover:border-red-500/80 hover:shadow-red-500/50'
                                                                : debt.priority === 'medium'
                                                                    ? 'bg-yellow-500/30 text-yellow-400 border-yellow-500/60 hover:bg-yellow-500/40 hover:border-yellow-500/80 hover:shadow-yellow-500/50'
                                                                    : 'bg-blue-500/30 text-blue-400 border-blue-500/60 hover:bg-blue-500/40 hover:border-blue-500/80 hover:shadow-blue-500/50'
                                                        }`}
                                                        title="Cliquez pour modifier la priorité"
                                                    >
                                                        <span className="flex items-center gap-2">
                                                            <span className="text-base">
                                                                {debt.priority === 'urgent' ? '🔴' : debt.priority === 'medium' ? '🟡' : '🔵'}
                                                            </span>
                                                            <span className="font-bold hidden sm:inline">
                                                                {debt.priority === 'urgent' ? 'URGENTE' :
                                                                 debt.priority === 'medium' ? 'MOYEN' : 'BASSE'}
                                                            </span>
                                                            <span className="font-bold sm:hidden">
                                                                {debt.priority === 'urgent' ? 'U' :
                                                                 debt.priority === 'medium' ? 'M' : 'B'}
                                                            </span>
                                                            <ChevronDownIcon className={`w-4 h-4 transition-transform ${priorityDropdownOpen === debt.id ? 'rotate-180' : ''}`} />
                                                        </span>
                                                    </button>
                                                    
                                                    {/* Dropdown de priorité - Positionné en dehors de la carte avec position fixe */}
                                                    {priorityDropdownOpen === debt.id && (
                                                        <>
                                                            {/* Overlay pour fermer le dropdown */}
                                                            <div 
                                                                className="fixed inset-0 z-[999]" 
                                                                onClick={() => setPriorityDropdownOpen(null)}
                                                            />
                                                            <div 
                                                                className="fixed z-[1000] bg-gray-800 border-2 border-gray-700 rounded-xl shadow-2xl p-2 min-w-[160px] sm:min-w-[180px]"
                                                                style={{ 
                                                                    top: '50%',
                                                                    left: '50%',
                                                                    transform: 'translate(-50%, -50%)',
                                                                    maxWidth: '90vw',
                                                                }}
                                                                onClick={(e) => e.stopPropagation()}
                                                            >
                                                                <div className="text-[10px] text-gray-400 uppercase tracking-wider mb-2 px-2 font-bold">
                                                                    Modifier la priorité
                                                                </div>
                                                                {/* Afficher dans l'ordre : Urgente, Moyen, Basse */}
                                                                {(['urgent', 'medium', 'low'] as DebtPriority[]).map((priority) => (
                                                                    <button
                                                                        key={priority}
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            handlePriorityChange(debt, priority);
                                                                            setPriorityDropdownOpen(null);
                                                                        }}
                                                                        className={`w-full text-left px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-bold rounded-lg transition-all hover:scale-105 hover:shadow-md flex items-center gap-2 mb-1 last:mb-0 ${
                                                                            debt.priority === priority
                                                                                ? 'bg-gray-700/80 ring-2 ring-offset-2 ring-offset-gray-800'
                                                                                : 'hover:bg-gray-700/50'
                                                                        } ${
                                                                            priority === 'urgent'
                                                                                ? `text-red-300 ${debt.priority === priority ? 'ring-red-500' : 'hover:text-red-200'}`
                                                                                : priority === 'medium'
                                                                                    ? `text-yellow-300 ${debt.priority === priority ? 'ring-yellow-500' : 'hover:text-yellow-200'}`
                                                                                    : `text-blue-300 ${debt.priority === priority ? 'ring-blue-500' : 'hover:text-blue-200'}`
                                                                        }`}
                                                                    >
                                                                        <span className="text-base sm:text-lg">
                                                                            {priority === 'urgent' ? '🔴' : priority === 'medium' ? '🟡' : '🔵'}
                                                                        </span>
                                                                        <span className="flex-1 whitespace-nowrap">
                                                                            {priority === 'urgent' ? 'Urgente' :
                                                                             priority === 'medium' ? 'Moyen' : 'Basse'}
                                                                        </span>
                                                                        {debt.priority === priority && (
                                                                            <span className="text-sm">✓</span>
                                                                        )}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                                        </div>
                                            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-1 sm:gap-3 mt-1 text-xs text-gray-400">
                                                <span className="flex items-center gap-1">
                                                    <CalendarIcon className="w-3.5 h-3.5" />
                                                    {formatDate(debt.date)}
                                                </span>
                                                {/* Dernier paiement */}
                                                {debt.paymentHistory && debt.paymentHistory.length > 0 && debt.status === 'active' && (
                                                    <>
                                                        <span className="hidden sm:inline">•</span>
                                                        <span className="flex items-center gap-1 text-xs">
                                                            <ClockIcon className="w-3.5 h-3.5" />
                                                            <span className="hidden sm:inline">Dernier paiement: </span>
                                                            <span className="sm:hidden">Dernier: </span>
                                                            {formatCurrency(debt.paymentHistory[debt.paymentHistory.length - 1].amount)}
                                                            <span className="hidden md:inline"> le {formatDate(debt.paymentHistory[debt.paymentHistory.length - 1].date)}</span>
                                                        </span>
                                                    </>
                                                )}
                                                    </div>
                                                        </div>
                                                    </div>

                                    {/* Section droite : Montant et actions - Responsive */}
                                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 shrink-0 w-full sm:w-auto">
                                        {/* Montant amélioré */}
                                        <div className="text-right sm:text-right w-full sm:w-auto min-w-[120px]">
                                            <div className={`text-lg sm:text-xl font-extrabold mb-1 ${debt.status === 'active'
                                                ? isUrgent ? "text-red-400" : isMedium ? "text-yellow-400" : "text-blue-400"
                                                : "text-green-400"
                                                }`}>
                                                {debt.status === 'active'
                                                    ? formatCurrency(debt.remainingAmount || debt.amount)
                                                    : formatCurrency(debt.amount)
                                                }
                                            </div>
                                            <div className={`text-xs font-semibold px-2 py-0.5 rounded-md inline-block ${debt.status === 'active'
                                                ? isUrgent ? "bg-red-500/20 text-red-300" : isMedium ? "bg-yellow-500/20 text-yellow-300" : "bg-blue-500/20 text-blue-300"
                                                : "bg-green-500/20 text-green-300"
                                                }`}>
                                                {debt.status === 'active' ? "À payer" : "Payée"}
                                            </div>
                                    </div>

                                        {/* Boutons d'action - Responsive */}
                                        <div className="flex items-center gap-2 flex-wrap justify-end sm:justify-start">
                                            {/* Bouton historique (toujours visible) */}
                                        <button
                                            onClick={() => toggleHistory(debt.id)}
                                                className="p-2.5 text-gray-400 hover:text-gray-200 hover:bg-gray-700/60 rounded-lg transition-all duration-200 border border-gray-600/30 hover:border-gray-500/50"
                                                title="Voir l'historique"
                                            >
                                                <ClockIcon className="w-5 h-5" />
                                        </button>

                                            {/* Boutons d'action pour dettes actives */}
                                            {debt.status === "active" && (
                                                <>
                                                    {/* Bouton Payer (partiel) - Vert */}
                                                    <button
                                                        onClick={() => {
                                                            setSelectedDebtForPayment(debt);
                                                            setPaymentAmount(0);
                                                            setShowPaymentModal(true);
                                                        }}
                                                        className="p-2 sm:p-2.5 bg-green-500/20 text-green-400 hover:text-green-300 hover:bg-green-500/30 rounded-lg transition-all duration-200 border border-green-500/40 hover:border-green-500/60 hover:shadow-md hover:shadow-green-500/25 font-semibold"
                                                        title="Paiement partiel"
                                                    >
                                                        <ArrowDownIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                                                    </button>
                                                    
                                                    {/* Bouton Augmenter - Rouge/Orange */}
                                                    <button
                                                        onClick={() => {
                                                            setSelectedDebtForIncrease(debt);
                                                            setIncreaseAmount(0);
                                                            setShowIncreaseModal(true);
                                                        }}
                                                        className="p-2 sm:p-2.5 bg-orange-500/20 text-orange-400 hover:text-orange-300 hover:bg-orange-500/30 rounded-lg transition-all duration-200 border border-orange-500/40 hover:border-orange-500/60 hover:shadow-md hover:shadow-orange-500/25 font-semibold"
                                                        title="Augmenter la dette"
                                                    >
                                                        <ArrowUpIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                                                    </button>
                                                    
                                                    {/* Bouton Payer Total - Vert foncé avec icône CheckCircle */}
                                                    <button
                                                        onClick={() => handleFullPayment(debt)}
                                                        className="p-2 sm:p-2.5 bg-green-600/30 text-green-300 hover:text-green-200 hover:bg-green-600/40 rounded-lg transition-all duration-200 border border-green-600/50 hover:border-green-500/70 hover:shadow-lg hover:shadow-green-500/30 font-bold"
                                                        title="Payer la totalité"
                                                    >
                                                        <CheckCircleIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Historique expandable - sous la ligne principale */}

                                {/* Section historique dépliable - classée par nature */}
                                {expandedHistories.has(debt.id) && (
                                    <div className="mt-3 pt-3 border-t border-gray-700/50">
                                        <div className="space-y-4 max-h-64 overflow-y-auto custom-scrollbar">
                                            {debt.paymentHistory && debt.paymentHistory.length > 0 ? (() => {
                                                // Fonction pour déterminer le type de transaction
                                                const getTransactionType = (entry: any, allHistory: any[]) => {
                                                                const rawType = entry.type;
                                                                const entryType = rawType ? String(rawType).toLowerCase().trim() : '';
                                                                const description = entry.description ? String(entry.description).toLowerCase().trim() : '';
                                                                
                                                    const sortedHistory = [...allHistory].sort((a, b) => 
                                                                    new Date(a.date).getTime() - new Date(b.date).getTime()
                                                                );
                                                                const firstEntry = sortedHistory[0];
                                                                const isFirstByDate = firstEntry && firstEntry.date === entry.date && firstEntry.amount === entry.amount;
                                                                
                                                                if (isFirstByDate || 
                                                                    entryType === 'creation' || entryType === 'création' ||
                                                                    (description && (description.includes('création') || description.includes('creation') || description.includes('initial')))) {
                                                        return 'creation';
                                                                }
                                                                
                                                    if (entryType === 'increase' || 
                                                        (description && (description.includes('augmentation') || description.includes('augment')))) {
                                                        return 'increase';
                                                    }
                                                    
                                                    if (entryType === 'payment' || entryType === 'paiement' ||
                                                        (description && (description.includes('paiement') || description.includes('payé')))) {
                                                        return 'payment';
                                                    }
                                                    
                                                    return 'other';
                                                };
                                                
                                                // Grouper les transactions par type
                                                const grouped = debt.paymentHistory.reduce((acc, entry) => {
                                                    const type = getTransactionType(entry, debt.paymentHistory);
                                                    if (!acc[type]) {
                                                        acc[type] = [];
                                                    }
                                                    acc[type].push(entry);
                                                    return acc;
                                                }, {} as Record<string, typeof debt.paymentHistory>);
                                                
                                                // Définir l'ordre d'affichage et les titres
                                                const sections = [
                                                    { key: 'creation', title: '🟣 Création', color: 'purple' },
                                                    { key: 'increase', title: '🔴 Augmentations', color: 'red' },
                                                    { key: 'payment', title: '🟢 Paiements', color: 'green' },
                                                    { key: 'other', title: '⚪ Autres', color: 'gray' }
                                                ];
                                                
                                                // Trouver la dernière transaction (la plus récente de toutes)
                                                const allTransactions = debt.paymentHistory.map((e: any) => ({
                                                    ...e,
                                                    dateTime: new Date(e.date).getTime()
                                                }));
                                                const lastTransaction = allTransactions.reduce((latest: any, current: any) => 
                                                    current.dateTime > (latest?.dateTime || 0) ? current : latest
                                                , null);
                                                
                                                // Fonction pour rendre une transaction
                                                const renderTransaction = (entry: any, idx: number, type: string, isLast: boolean) => {
                                                    const isCreation = type === 'creation';
                                                    const isPayment = type === 'payment';
                                                    const isIncrease = type === 'increase';
                                                    
                                                    // Vérifier si c'est la dernière transaction globale
                                                    const isMostRecent = lastTransaction && 
                                                        new Date(entry.date).getTime() === lastTransaction.dateTime &&
                                                        entry.amount === lastTransaction.amount;
                                                    
                                                    let bgColor, borderColor, textColor, amountColor, dateColor, icon, sign;
                                                                
                                                    if (isPayment) {
                                                        bgColor = isMostRecent ? 'bg-green-500/20' : 'bg-green-500/10';
                                                        borderColor = isMostRecent ? 'border-green-500/60 border-2' : 'border-green-500/30 border-2';
                                                                    textColor = 'text-green-300';
                                                                    amountColor = 'text-green-400';
                                                                    dateColor = 'text-green-300/70';
                                                                    icon = <ArrowDownIcon className="w-4 h-4 text-green-400" />;
                                                                    sign = '−';
                                                    } else if (isIncrease) {
                                                        bgColor = isMostRecent ? 'bg-red-500/20' : 'bg-red-500/10';
                                                        borderColor = isMostRecent ? 'border-red-500/60 border-2' : 'border-red-500/30 border-2';
                                                                    textColor = 'text-red-300';
                                                                    amountColor = 'text-red-400';
                                                                    dateColor = 'text-red-300/70';
                                                                    icon = <ArrowUpIcon className="w-4 h-4 text-red-400" />;
                                                                    sign = '+';
                                                    } else if (isCreation) {
                                                        bgColor = isMostRecent ? 'bg-purple-500/20' : 'bg-purple-500/10';
                                                        borderColor = isMostRecent ? 'border-purple-500/60 border-2' : 'border-purple-500/30 border-2';
                                                                    textColor = 'text-purple-300';
                                                                    amountColor = 'text-purple-400';
                                                                    dateColor = 'text-gray-400';
                                                                    icon = <CurrencyDollarIcon className="w-4 h-4 text-purple-400" />;
                                                                    sign = '';
                                                    } else {
                                                        bgColor = isMostRecent ? 'bg-gray-500/20' : 'bg-gray-500/10';
                                                        borderColor = isMostRecent ? 'border-gray-500/60 border-2' : 'border-gray-500/30 border-2';
                                                        textColor = 'text-gray-300';
                                                        amountColor = 'text-gray-400';
                                                        dateColor = 'text-gray-400';
                                                        icon = <CurrencyDollarIcon className="w-4 h-4 text-gray-400" />;
                                                                    sign = '';
                                                                }
                                                                
                                                                return (
                                                        <motion.div
                                                                        key={`${entry.date}-${entry.amount}-${idx}`}
                                                            initial={isMostRecent ? { scale: 1, opacity: 1 } : false}
                                                            animate={isMostRecent ? { 
                                                                scale: [1, 1.02, 1],
                                                                boxShadow: [
                                                                    "0 0 0px rgba(59, 130, 246, 0)",
                                                                    "0 0 10px rgba(59, 130, 246, 0.5)",
                                                                    "0 0 0px rgba(59, 130, 246, 0)"
                                                                ]
                                                            } : {}}
                                                            transition={isMostRecent ? {
                                                                duration: 2,
                                                                repeat: Infinity,
                                                                ease: "easeInOut"
                                                            } : {}}
                                                            className={`flex items-center gap-3 p-2.5 rounded-lg transition-all relative ${bgColor} ${borderColor} ${
                                                                isMostRecent ? 'ring-2 ring-blue-400/50 shadow-lg' : ''
                                                            }`}
                                                                    >
                                                            {isMostRecent && (
                                                                <span className="absolute -top-2 -right-2 bg-blue-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                                                                    NOUVEAU
                                                                </span>
                                                            )}
                                                            <div className="shrink-0">{icon}</div>
                                                                        <div className="flex-1 min-w-0">
                                                                <div className={`text-xs truncate font-semibold ${textColor}`}>
                                                                    {entry.description || (isPayment ? 'Paiement' : isIncrease ? 'Augmentation' : isCreation ? 'Dette initiale' : 'Transaction')}
                                                                                </div>
                                                                                </div>
                                                            <div className={`text-xs whitespace-nowrap shrink-0 font-medium ${dateColor}`}>
                                                                            {formatDate(entry.date)}
                                                                        </div>
                                                                        <div className={`text-sm font-bold shrink-0 ${amountColor}`}>
                                                                            {sign}{formatCurrency(entry.amount)}
                                                                        </div>
                                                        </motion.div>
                                                                );
                                                };
                                                
                                                return sections.map(section => {
                                                    const transactions = grouped[section.key] || [];
                                                    if (transactions.length === 0) return null;
                                                    
                                                    // Trier par date (plus récent en premier)
                                                    const sortedTransactions = [...transactions].sort((a, b) => 
                                                        new Date(b.date).getTime() - new Date(a.date).getTime()
                                                    );
                                                    
                                                    return (
                                                        <div key={section.key} className="space-y-2">
                                                            <div className={`text-xs font-bold uppercase tracking-wider px-2 py-1 rounded-md ${
                                                                section.color === 'purple' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40' :
                                                                section.color === 'red' ? 'bg-red-500/20 text-red-300 border border-red-500/40' :
                                                                section.color === 'green' ? 'bg-green-500/20 text-green-300 border border-green-500/40' :
                                                                'bg-gray-500/20 text-gray-300 border border-gray-500/40'
                                                            }`}>
                                                                {section.title} ({sortedTransactions.length})
                                                            </div>
                                                            <div className="space-y-1 pl-2">
                                                                {sortedTransactions.map((entry, idx) => 
                                                                    renderTransaction(entry, idx, section.key, idx === 0)
                                                        )}
                                                    </div>
                                    </div>
                                                    );
                                                }).filter(Boolean);
                                            })() : (
                                                <div className="text-center py-4 text-sm text-gray-500">
                                                    Aucun historique disponible
                                        </div>
                                    )}
                                    </div>
                                </div>
                                )}
                            </motion.div>
                        );
                    })}
                </div>
            )}

            {/* Modal d'augmentation de dette */}
            <AnimatePresence>
                {showIncreaseModal && selectedDebtForIncrease && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
                        onClick={() => setShowIncreaseModal(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-gray-800 rounded-2xl p-6 shadow-2xl border border-gray-700 w-full max-w-md"
                        >
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-xl font-bold text-gray-200">Augmenter la dette</h3>
                                <button
                                    onClick={() => setShowIncreaseModal(false)}
                                    className="text-gray-400 hover:text-gray-200"
                                >
                                    <XMarkIcon className="w-6 h-6" />
                                </button>
                            </div>
                            <div className="mb-4">
                                <p className="text-sm text-gray-400 mb-2">
                                    Montant actuel dû: <span className="font-bold text-gray-200">{formatCurrency(selectedDebtForIncrease.remainingAmount || selectedDebtForIncrease.amount)}</span>
                                </p>
                                <label className="block text-sm font-semibold text-gray-300 mb-2">
                                    Montant à ajouter (GNF)
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    step="1000"
                                    value={increaseAmount || ""}
                                    onChange={(e) => setIncreaseAmount(Number(e.target.value))}
                                    className="w-full rounded-xl bg-gray-700/50 border border-gray-600 px-4 py-3 text-gray-200 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="0"
                                    autoFocus
                                />
                            </div>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowIncreaseModal(false)}
                                    className="flex-1 bg-gray-700/50 text-gray-300 px-4 py-3 rounded-xl font-semibold hover:bg-gray-700 transition-all"
                                >
                                    Annuler
                                </button>
                                <button
                                    onClick={handleIncreaseDebt}
                                    disabled={increaseAmount <= 0}
                                    className="flex-1 bg-gradient-to-r from-red-600 to-red-500 text-white px-4 py-3 rounded-xl font-bold hover:from-red-700 hover:to-red-600 hover:shadow-lg hover:shadow-red-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md shadow-red-500/20"
                                >
                                    Augmenter
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Modal de paiement partiel */}
            <AnimatePresence>
                {showPaymentModal && selectedDebtForPayment && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
                        onClick={() => setShowPaymentModal(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-gray-800 rounded-2xl p-6 shadow-2xl border border-gray-700 w-full max-w-md"
                        >
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-xl font-bold text-gray-200">Paiement Partiel</h3>
                                <button
                                    onClick={() => setShowPaymentModal(false)}
                                    className="text-gray-400 hover:text-gray-200"
                                >
                                    <XMarkIcon className="w-6 h-6" />
                                </button>
                            </div>
                            <div className="space-y-4">
                                <div>
                                    <p className="text-sm text-gray-400 mb-1">Dette: {selectedDebtForPayment.description}</p>
                                    <p className="text-sm text-gray-400 mb-1">
                                        Montant total: <span className="text-red-400 font-semibold">{formatCurrency(selectedDebtForPayment.amount)}</span>
                                    </p>
                                    <p className="text-sm text-gray-400">
                                        Reste à payer: <span className="text-gray-200 font-semibold">{formatCurrency(selectedDebtForPayment.remainingAmount || selectedDebtForPayment.amount)}</span>
                                    </p>
                                </div>
                                <div>
                                    <label className="block text-sm text-gray-400 mb-2">Montant du paiement (GNF)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        max={selectedDebtForPayment.remainingAmount || selectedDebtForPayment.amount}
                                        step="1000"
                                        value={paymentAmount || ""}
                                        onChange={e => setPaymentAmount(Number(e.target.value))}
                                        className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-gray-200"
                                        placeholder="0"
                                    />
                                </div>
                                <div className="flex gap-3 pt-2">
                                    <button
                                        onClick={() => setShowPaymentModal(false)}
                                        className="flex-1 bg-gray-700/50 text-gray-300 px-4 py-2 rounded-lg font-semibold hover:bg-gray-700 transition"
                                    >
                                        Annuler
                                    </button>
                                    <button
                                        onClick={handlePartialPayment}
                                        className="flex-1 bg-gradient-to-r from-green-600 to-green-500 text-white px-4 py-2 rounded-lg font-bold hover:from-green-700 hover:to-green-600 hover:shadow-lg hover:shadow-green-500/30 transition shadow-md shadow-green-500/20"
                                    >
                                        Enregistrer
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default DebtManager;
