import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlusIcon,
  XMarkIcon,
  CurrencyDollarIcon,
  CalendarIcon,
  CheckCircleIcon,
  PencilIcon,
  TrashIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  BanknotesIcon,
} from "@heroicons/react/24/outline";
import { tontineAPI } from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { formatCurrency, formatDate } from "../utils/formatters";
import mldBusinessLogo from "../assets/mldbusiness.png";

interface Tontine {
  id: string;
  name: string;
  monthlyAmount: number; // Montant mensuel à déposer
  amountToTake: number; // Montant à prendre quand c'est mon tour
  startDate: string;
  endDate: string;
  myTurnDate?: string; // Date où c'est mon tour
  hasTaken: boolean; // Si j'ai déjà pris
  monthlyDepositHistory: number[]; // Historique des dépôts
  monthlyDepositDates: string[]; // Dates des dépôts
  totalDeposited: number; // Total déposé
  monthsPaid: number; // Nombre de mois déjà versés
  monthlyPaymentDay?: number; // Jour du mois pour le paiement mensuel (1-31)
}

interface TontinesProps {
}

const Tontines: React.FC<TontinesProps> = () => {
  const { token } = useAuth();
  const [tontines, setTontines] = useState<Tontine[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showDepositForm, setShowDepositForm] = useState<{ visible: boolean; tontineId: string | null }>({
    visible: false,
    tontineId: null,
  });
  const [editingTontine, setEditingTontine] = useState<Tontine | null>(null);
  const [expandedTontines, setExpandedTontines] = useState<Set<string>>(new Set());

  // Formulaire nouvelle tontine
  const [newTontine, setNewTontine] = useState({
    name: "",
    monthlyAmount: 0,
    amountToTake: 0,
    startDate: new Date().toISOString().slice(0, 10),
    endDate: "",
    myTurnDate: "",
    monthsPaid: 0, // Nombre de mois déjà versés
    monthlyPaymentDay: undefined as number | undefined, // Jour du mois pour le paiement (1-31)
  });

  // Formulaire dépôt
  const [depositAmount, setDepositAmount] = useState<number>(0);

  // Charger les tontines
  useEffect(() => {
    if (!token) return;

    const loadTontines = async () => {
      try {
        const data = await tontineAPI.getAll();
        const formattedTontines = data.map((t: any) => ({
          id: t._id || t.id || '',
          name: t.name,
          monthlyAmount: t.monthlyAmount || t.cycleAmount || 0,
          amountToTake: t.amountToTake || 0,
          startDate: t.startDate ? new Date(t.startDate).toISOString().slice(0, 10) : '',
          endDate: t.endDate ? new Date(t.endDate).toISOString().slice(0, 10) : '',
          myTurnDate: t.myTurnDate ? new Date(t.myTurnDate).toISOString().slice(0, 10) : '',
          hasTaken: t.hasTaken || false,
          monthlyDepositHistory: t.monthlyDepositHistory || [],
          monthlyDepositDates: (t.monthlyDepositDates || []).map((d: string) => 
            new Date(d).toISOString().slice(0, 10)
          ),
          totalDeposited: t.totalDeposited || 0,
          monthsPaid: t.monthsPaid || 0,
          monthlyPaymentDay: t.monthlyPaymentDay || undefined,
        }));
        setTontines(formattedTontines);
      } catch (error) {
        console.error("Erreur lors du chargement des tontines:", error);
      }
    };

    loadTontines();
  }, [token]);

  // Fonction pour vérifier si le paiement est dû aujourd'hui
  const isPaymentDueToday = (tontine: Tontine): boolean => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Trouver la date du dernier versement ou la date de début
    let lastPaymentDate: Date;
    if (tontine.monthlyDepositDates.length > 0) {
      const lastDateStr = tontine.monthlyDepositDates[tontine.monthlyDepositDates.length - 1];
      lastPaymentDate = new Date(lastDateStr);
    } else {
      lastPaymentDate = new Date(tontine.startDate);
    }
    lastPaymentDate.setHours(0, 0, 0, 0);

    // Calculer la date du prochain versement (1 mois après le dernier)
    const nextPaymentDate = new Date(lastPaymentDate);
    nextPaymentDate.setMonth(nextPaymentDate.getMonth() + 1);
    nextPaymentDate.setHours(0, 0, 0, 0);

    // Vérifier si le paiement est dû aujourd'hui
    return nextPaymentDate.getTime() === today.getTime();
  };

  // Calculer les statistiques
  const stats = useMemo(() => {
    const activeTontines = tontines.filter(t => {
      const endDate = new Date(t.endDate);
      return endDate >= new Date();
    });
    
    const inactiveTontines = tontines.filter(t => {
      const endDate = new Date(t.endDate);
      return endDate < new Date();
    });

    // Exclure les paiements d'aujourd'hui déjà payés (sauf finadev)
    const totalMonthlyToDeposit = activeTontines.reduce((sum, t) => {
      const isFinadev = t.name.toLowerCase().includes('finadev');
      const paymentDueToday = isPaymentDueToday(t);
      
      // Si le paiement est dû aujourd'hui et que ce n'est pas finadev, on l'exclut
      if (paymentDueToday && !isFinadev) {
        return sum;
      }
      return sum + t.monthlyAmount;
    }, 0);
    const totalDeposited = tontines.reduce((sum, t) => sum + t.totalDeposited, 0);
    const totalToTake = tontines
      .filter(t => t.hasTaken)
      .reduce((sum, t) => sum + t.amountToTake, 0);
    // Calculer le reste à déposer en utilisant la même logique que calculateRemaining
    // pour garantir la cohérence, surtout pour Finadev
    const totalRemaining = activeTontines.reduce((sum, t) => {
      const start = new Date(t.startDate);
      const end = new Date(t.endDate);
      const monthsCount = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 30));
      const totalExpected = t.monthlyAmount * monthsCount;
      // Utiliser totalDeposited comme source de vérité principale (montant réellement déposé)
      // Si totalDeposited n'est pas disponible ou est 0, utiliser monthsPaid * monthlyAmount comme fallback
      // Même logique que calculateRemaining pour garantir la cohérence
      const actualDeposited = t.totalDeposited > 0 
        ? t.totalDeposited 
        : (t.monthsPaid > 0 ? t.monthlyAmount * t.monthsPaid : 0);
      return sum + Math.max(0, totalExpected - actualDeposited);
    }, 0);

    // Calculer les tontines prises et non prises
    const prisCount = tontines.filter(t => t.hasTaken).length;
    const nonPrisCount = tontines.filter(t => !t.hasTaken).length;

    // Calculer le total à prendre ce mois (pour les tontines où c'est mon tour et que je n'ai pas encore pris)
    const totalToTakeThisMonth = tontines
      .filter(t => {
        const isMyTurn = t.myTurnDate && new Date(t.myTurnDate) <= new Date() && !t.hasTaken;
        return isMyTurn;
      })
      .reduce((sum, t) => sum + (t.amountToTake || 0), 0);

    return {
      total: tontines.length,
      active: activeTontines.length,
      inactive: inactiveTontines.length,
      pris: prisCount,
      nonPris: nonPrisCount,
      totalToTakeThisMonth,
      totalMonthlyToDeposit,
      totalDeposited,
      totalToTake,
      totalRemaining,
    };
  }, [tontines]);

  // Calculer combien il reste à déposer pour une tontine
  const calculateRemaining = (tontine: Tontine): number => {
    const start = new Date(tontine.startDate);
    const end = new Date(tontine.endDate);
    const monthsCount = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 30));
    const totalExpected = tontine.monthlyAmount * monthsCount;
    // Utiliser totalDeposited comme source de vérité principale (montant réellement déposé)
    // Si totalDeposited n'est pas disponible ou est 0, utiliser monthsPaid * monthlyAmount comme fallback
    const actualDeposited = tontine.totalDeposited > 0 
      ? tontine.totalDeposited 
      : (tontine.monthsPaid > 0 ? tontine.monthlyAmount * tontine.monthsPaid : 0);
    return Math.max(0, totalExpected - actualDeposited);
  };

  // Ajouter une tontine
  const handleAddTontine = async () => {
    // Validation
    if (!newTontine.name || !newTontine.name.trim()) {
      alert("Veuillez entrer un nom pour la tontine");
      return;
    }
    if (newTontine.monthlyAmount <= 0) {
      alert("Le montant mensuel doit être supérieur à 0");
      return;
    }
    if (!newTontine.startDate) {
      alert("Veuillez sélectionner une date de début");
      return;
    }
    if (!newTontine.endDate) {
      alert("Veuillez sélectionner une date de fin");
      return;
    }
    if (new Date(newTontine.endDate) < new Date(newTontine.startDate)) {
      alert("La date de fin doit être après la date de début");
      return;
    }

    try {
      // Formater les dates pour MongoDB (ISO string)
      const startDateISO = new Date(newTontine.startDate).toISOString();
      const endDateISO = new Date(newTontine.endDate).toISOString();
      const myTurnDateISO = newTontine.myTurnDate ? new Date(newTontine.myTurnDate).toISOString() : undefined;

      const tontineData: any = {
        name: newTontine.name.trim(),
        monthlyAmount: Number(newTontine.monthlyAmount),
        amountToTake: Number(newTontine.amountToTake) || 0,
        startDate: startDateISO,
        endDate: endDateISO,
      };

      // Pour la création, initialiser les champs par défaut
      if (!editingTontine) {
        tontineData.hasTaken = false;
        tontineData.monthlyDepositHistory = [];
        tontineData.monthlyDepositDates = [];
        tontineData.totalDeposited = newTontine.monthsPaid > 0 ? newTontine.monthlyAmount * newTontine.monthsPaid : 0;
        tontineData.monthsPaid = Number(newTontine.monthsPaid) || 0;
      } else {
        // Pour la modification, préserver les données existantes
        tontineData.totalDeposited = editingTontine.totalDeposited;
        tontineData.monthsPaid = editingTontine.monthsPaid;
      }

      // Ajouter myTurnDate seulement s'il est défini
      if (myTurnDateISO) {
        tontineData.myTurnDate = myTurnDateISO;
      }

      // Ajouter monthlyPaymentDay seulement s'il est défini
      if (newTontine.monthlyPaymentDay && newTontine.monthlyPaymentDay >= 1 && newTontine.monthlyPaymentDay <= 31) {
        tontineData.monthlyPaymentDay = Number(newTontine.monthlyPaymentDay);
      }

      if (editingTontine) {
        // Modifier une tontine existante
        console.log("Modification de la tontine avec les données:", tontineData);
        await tontineAPI.update(editingTontine.id, tontineData);
      } else {
        // Créer une nouvelle tontine
        console.log("Création de la tontine avec les données:", tontineData);
        const response = await tontineAPI.create(tontineData);
        console.log("Réponse de l'API:", response);
      }

      // Recharger
      const data = await tontineAPI.getAll();
      const formattedTontines = data.map((t: any) => ({
        id: t._id || t.id || '',
        name: t.name,
        monthlyAmount: t.monthlyAmount || t.cycleAmount || 0,
        amountToTake: t.amountToTake || 0,
        startDate: t.startDate ? new Date(t.startDate).toISOString().slice(0, 10) : '',
        endDate: t.endDate ? new Date(t.endDate).toISOString().slice(0, 10) : '',
        myTurnDate: t.myTurnDate ? new Date(t.myTurnDate).toISOString().slice(0, 10) : '',
        hasTaken: t.hasTaken || false,
        monthlyDepositHistory: t.monthlyDepositHistory || [],
        monthlyDepositDates: (t.monthlyDepositDates || []).map((d: string) => 
          new Date(d).toISOString().slice(0, 10)
        ),
        totalDeposited: t.totalDeposited || 0,
        monthsPaid: t.monthsPaid || 0,
        monthlyPaymentDay: t.monthlyPaymentDay || undefined,
      }));
      setTontines(formattedTontines);
      setShowAddForm(false);
      setEditingTontine(null);
      setNewTontine({
        name: "",
        monthlyAmount: 0,
        amountToTake: 0,
        startDate: new Date().toISOString().slice(0, 10),
        endDate: "",
        myTurnDate: "",
        monthsPaid: 0,
        monthlyPaymentDay: undefined,
      });
      alert(editingTontine ? "Tontine modifiée avec succès !" : "Tontine créée avec succès !");
    } catch (error: any) {
      console.error("Erreur lors de l'ajout de la tontine:", error);
      alert(`Erreur lors de la création: ${error.message || "Erreur inconnue"}`);
    }
  };

  // Verser le montant mensuel automatiquement (depuis le formulaire)
  const handleAddDeposit = async () => {
    if (!showDepositForm.tontineId) return;

    try {
      const tontine = tontines.find(t => t.id === showDepositForm.tontineId);
      if (!tontine || tontine.monthlyAmount <= 0) return;

      // Utiliser automatiquement le montant mensuel
      const depositAmount = tontine.monthlyAmount;
      const today = new Date().toISOString().slice(0, 10);

      const updatedDepositHistory = [...tontine.monthlyDepositHistory, depositAmount];
      const updatedDepositDates = [...tontine.monthlyDepositDates, today];
      const updatedTotalDeposited = tontine.totalDeposited + depositAmount;
      const updatedMonthsPaid = tontine.monthsPaid + 1;

      await tontineAPI.update(tontine.id, {
        monthlyDepositHistory: updatedDepositHistory,
        monthlyDepositDates: updatedDepositDates,
        totalDeposited: updatedTotalDeposited,
        monthsPaid: updatedMonthsPaid,
      });

      // Recharger
      const data = await tontineAPI.getAll();
      const formattedTontines = data.map((t: any) => ({
        id: t._id || t.id || '',
        name: t.name,
        monthlyAmount: t.monthlyAmount || t.cycleAmount || 0,
        amountToTake: t.amountToTake || 0,
        startDate: t.startDate ? new Date(t.startDate).toISOString().slice(0, 10) : '',
        endDate: t.endDate ? new Date(t.endDate).toISOString().slice(0, 10) : '',
        myTurnDate: t.myTurnDate ? new Date(t.myTurnDate).toISOString().slice(0, 10) : '',
        hasTaken: t.hasTaken || false,
        monthlyDepositHistory: t.monthlyDepositHistory || [],
        monthlyDepositDates: (t.monthlyDepositDates || []).map((d: string) => 
          new Date(d).toISOString().slice(0, 10)
        ),
        totalDeposited: t.totalDeposited || 0,
        monthsPaid: t.monthsPaid || 0,
        monthlyPaymentDay: t.monthlyPaymentDay || undefined,
      }));
      setTontines(formattedTontines);
      setShowDepositForm({ visible: false, tontineId: null });
      alert(`Versement de ${formatCurrency(depositAmount)} effectué avec succès !`);
    } catch (error) {
      console.error("Erreur lors du versement:", error);
      alert("Erreur lors du versement.");
    }
  };

  // Payer le montant mensuel automatiquement (bouton direct)
  const handleQuickPayment = async (tontineId: string) => {
    try {
      const tontine = tontines.find(t => t.id === tontineId);
      if (!tontine || tontine.monthlyAmount <= 0) {
        alert("Impossible d'effectuer le paiement. Vérifiez le montant mensuel.");
        return;
      }

      // Confirmation
      if (!confirm(`Voulez-vous effectuer le paiement mensuel de ${formatCurrency(tontine.monthlyAmount)} pour ${tontine.name} ?`)) {
        return;
      }

      // Utiliser automatiquement le montant mensuel
      const depositAmount = tontine.monthlyAmount;
      const today = new Date().toISOString().slice(0, 10);

      const updatedDepositHistory = [...tontine.monthlyDepositHistory, depositAmount];
      const updatedDepositDates = [...tontine.monthlyDepositDates, today];
      const updatedTotalDeposited = tontine.totalDeposited + depositAmount;
      const updatedMonthsPaid = tontine.monthsPaid + 1;

      await tontineAPI.update(tontine.id, {
        monthlyDepositHistory: updatedDepositHistory,
        monthlyDepositDates: updatedDepositDates,
        totalDeposited: updatedTotalDeposited,
        monthsPaid: updatedMonthsPaid,
      });

      // Recharger
      const data = await tontineAPI.getAll();
      const formattedTontines = data.map((t: any) => ({
        id: t._id || t.id || '',
        name: t.name,
        monthlyAmount: t.monthlyAmount || t.cycleAmount || 0,
        amountToTake: t.amountToTake || 0,
        startDate: t.startDate ? new Date(t.startDate).toISOString().slice(0, 10) : '',
        endDate: t.endDate ? new Date(t.endDate).toISOString().slice(0, 10) : '',
        myTurnDate: t.myTurnDate ? new Date(t.myTurnDate).toISOString().slice(0, 10) : '',
        hasTaken: t.hasTaken || false,
        monthlyDepositHistory: t.monthlyDepositHistory || [],
        monthlyDepositDates: (t.monthlyDepositDates || []).map((d: string) => 
          new Date(d).toISOString().slice(0, 10)
        ),
        totalDeposited: t.totalDeposited || 0,
        monthsPaid: t.monthsPaid || 0,
        monthlyPaymentDay: t.monthlyPaymentDay || undefined,
      }));
      setTontines(formattedTontines);
      alert(`✅ Paiement mensuel de ${formatCurrency(depositAmount)} effectué avec succès pour ${tontine.name} !`);
    } catch (error) {
      console.error("Erreur lors du paiement:", error);
      alert("Erreur lors du paiement mensuel.");
    }
  };

  // Vérifier si le paiement a déjà été fait aujourd'hui
  const isPaymentMadeToday = (tontine: Tontine): boolean => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return tontine.monthlyDepositDates.some((date: string) => {
      const paymentDate = new Date(date);
      paymentDate.setHours(0, 0, 0, 0);
      return paymentDate.getTime() === today.getTime();
    });
  };

  // Calculer le nombre de jours restants avant le prochain versement
  const calculateDaysUntilNextPayment = (tontine: Tontine): number => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Si une date de paiement mensuel est définie, l'utiliser
    if (tontine.monthlyPaymentDay && tontine.monthlyPaymentDay >= 1 && tontine.monthlyPaymentDay <= 31) {
      // Calculer la prochaine date de paiement basée sur le jour du mois
      const currentYear = today.getFullYear();
      const currentMonth = today.getMonth();
      
      // Créer la date de paiement pour ce mois
      let nextPaymentDate = new Date(currentYear, currentMonth, tontine.monthlyPaymentDay);
      nextPaymentDate.setHours(0, 0, 0, 0);

      // Si la date de ce mois est passée, prendre le mois suivant
      if (nextPaymentDate.getTime() < today.getTime()) {
        nextPaymentDate = new Date(currentYear, currentMonth + 1, tontine.monthlyPaymentDay);
        nextPaymentDate.setHours(0, 0, 0, 0);
      }

      // Vérifier si un paiement a été fait aujourd'hui (si aujourd'hui est le jour de paiement)
      const isPaymentDayToday = today.getDate() === tontine.monthlyPaymentDay;
      const paymentMadeToday = isPaymentDayToday && tontine.monthlyDepositDates.some((date: string) => {
        const paymentDate = new Date(date);
        paymentDate.setHours(0, 0, 0, 0);
        return paymentDate.getTime() === today.getTime();
      });

      // Si le paiement d'aujourd'hui a été fait, le prochain est le mois suivant
      if (paymentMadeToday) {
        nextPaymentDate = new Date(currentYear, currentMonth + 1, tontine.monthlyPaymentDay);
        nextPaymentDate.setHours(0, 0, 0, 0);
      }

      // Calculer la différence en jours
      const diffTime = nextPaymentDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return Math.max(0, diffDays);
    }

    // Sinon, utiliser l'ancienne logique basée sur les dates de paiement
    let lastPaymentDate: Date;
    let hasPaymentHistory = false;
    
    if (tontine.monthlyDepositDates.length > 0) {
      const lastDateStr = tontine.monthlyDepositDates[tontine.monthlyDepositDates.length - 1];
      lastPaymentDate = new Date(lastDateStr);
      hasPaymentHistory = true;
    } else {
      lastPaymentDate = new Date(tontine.startDate);
    }
    lastPaymentDate.setHours(0, 0, 0, 0);

    // Vérifier si le dernier paiement a été fait aujourd'hui
    const paymentMadeToday = hasPaymentHistory && lastPaymentDate.getTime() === today.getTime();

    // Calculer la date du prochain versement
    let nextPaymentDate: Date;
    if (paymentMadeToday) {
      // Si le paiement d'aujourd'hui a déjà été fait, le prochain est dans 1 mois à partir d'aujourd'hui
      nextPaymentDate = new Date(today);
      nextPaymentDate.setMonth(nextPaymentDate.getMonth() + 1);
    } else if (!hasPaymentHistory) {
      // Si aucun paiement n'a encore été fait, le premier paiement est à la date de début
      // Si la date de début est aujourd'hui ou dans le passé, le prochain paiement est dans 1 mois
      if (lastPaymentDate.getTime() <= today.getTime()) {
        nextPaymentDate = new Date(today);
        nextPaymentDate.setMonth(nextPaymentDate.getMonth() + 1);
      } else {
        // Si la date de début est dans le futur, le premier paiement est à la date de début
        nextPaymentDate = lastPaymentDate;
      }
    } else {
      // Sinon, calculer à partir du dernier paiement
      nextPaymentDate = new Date(lastPaymentDate);
      nextPaymentDate.setMonth(nextPaymentDate.getMonth() + 1);
    }
    nextPaymentDate.setHours(0, 0, 0, 0);

    // Calculer la différence en jours
    const diffTime = nextPaymentDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    // S'assurer que le résultat n'est jamais négatif
    return Math.max(0, diffDays);
  };

  // Vérifier si le bouton "Payer" doit être affiché (3 jours avant et pas encore payé aujourd'hui)
  const shouldShowPaymentButton = (tontine: Tontine): boolean => {
    const daysUntilNext = calculateDaysUntilNextPayment(tontine);
    const paymentMadeToday = isPaymentMadeToday(tontine);
    
    // Afficher seulement si on est dans les 3 jours avant le paiement ET que le paiement n'a pas été fait aujourd'hui
    return daysUntilNext <= 3 && !paymentMadeToday;
  };

  // Marquer comme "j'ai pris"
  const handleMarkAsTaken = async (tontineId: string) => {
    try {
      await tontineAPI.update(tontineId, { hasTaken: true });
      
      // Recharger
      const data = await tontineAPI.getAll();
      const formattedTontines = data.map((t: any) => ({
        id: t._id || t.id || '',
        name: t.name,
        monthlyAmount: t.monthlyAmount || t.cycleAmount || 0,
        amountToTake: t.amountToTake || 0,
        startDate: t.startDate ? new Date(t.startDate).toISOString().slice(0, 10) : '',
        endDate: t.endDate ? new Date(t.endDate).toISOString().slice(0, 10) : '',
        myTurnDate: t.myTurnDate ? new Date(t.myTurnDate).toISOString().slice(0, 10) : '',
        hasTaken: t.hasTaken || false,
        monthlyDepositHistory: t.monthlyDepositHistory || [],
        monthlyDepositDates: (t.monthlyDepositDates || []).map((d: string) => 
          new Date(d).toISOString().slice(0, 10)
        ),
        totalDeposited: t.totalDeposited || 0,
        monthsPaid: t.monthsPaid || 0,
        monthlyPaymentDay: t.monthlyPaymentDay || undefined,
      }));
      setTontines(formattedTontines);
    } catch (error) {
      console.error("Erreur lors de la mise à jour:", error);
    }
  };

  // Éditer une tontine
  const handleEditTontine = (tontine: Tontine) => {
    setEditingTontine(tontine);
    setNewTontine({
      name: tontine.name,
      monthlyAmount: tontine.monthlyAmount,
      amountToTake: tontine.amountToTake,
      startDate: tontine.startDate,
      endDate: tontine.endDate,
      myTurnDate: tontine.myTurnDate || "",
      monthsPaid: tontine.monthsPaid || 0,
      monthlyPaymentDay: tontine.monthlyPaymentDay,
    });
    setShowAddForm(true);
  };

  // Supprimer une tontine
  const handleDeleteTontine = async (id: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cette tontine ?")) return;

    try {
      await tontineAPI.delete(id);
      setTontines(tontines.filter(t => t.id !== id));
    } catch (error) {
      console.error("Erreur lors de la suppression:", error);
    }
  };

  return (
    <div className="flex min-h-screen w-full bg-gray-900 text-gray-100">
      <main className="flex-1 w-full p-4 sm:p-6">
        {/* HEADER */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-6"
        >
          <div className="bg-gradient-to-br from-gray-800/80 via-gray-800/60 to-gray-800/80 rounded-2xl p-6 mb-6 border border-gray-700/50 backdrop-blur-xl shadow-2xl shadow-black/20">
            <div className="text-center mb-6">
              <div className="flex items-center justify-center gap-4 mb-4">
                <div className="w-20 h-20 rounded-2xl overflow-hidden bg-gradient-to-br from-blue-500/20 to-blue-600/10 flex items-center justify-center shadow-lg shadow-blue-500/20 border border-blue-500/30">
                  <img
                    src={mldBusinessLogo}
                    alt="MLD Business Logo"
                    className="w-full h-full object-cover"
                  />
                </div>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold bg-gradient-to-r from-blue-400 via-blue-300 to-blue-500 bg-clip-text text-transparent drop-shadow-lg">
                  Gestion des Tontines
                </h1>
              </div>
              <p className="text-sm sm:text-base text-gray-300 flex items-center justify-center gap-2">
                <span className="w-2 h-2 bg-blue-400 rounded-full animate-pulse shadow-lg shadow-blue-400/50"></span>
                Suivez vos dépôts mensuels et votre tour de prendre
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <motion.button
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowAddForm(true)}
                className="bg-gradient-to-r from-blue-400 to-blue-500 text-gray-900 px-6 py-3 rounded-xl text-sm font-bold hover:from-blue-500 hover:to-blue-600 hover:shadow-xl hover:shadow-blue-500/40 transition-all flex items-center gap-2 shadow-lg shadow-blue-500/20"
              >
                <PlusIcon className="w-5 h-5" />
                Ajouter une Tontine
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* STATISTIQUES */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-5">
          {/* Total Tontines - Carte améliorée avec toutes les statistiques */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4, scale: 1.02 }}
            className="bg-gradient-to-br from-gray-800/95 to-gray-900/95 rounded-xl p-5 shadow-xl border border-gray-700/50 hover:border-blue-400/40 transition-all backdrop-blur-xl group relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-blue-400/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-gray-300 uppercase tracking-wide font-bold">Tontines</p>
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-400/30 to-blue-500/20 flex items-center justify-center group-hover:from-blue-400/40 group-hover:to-blue-500/30 transition-all shadow-lg border border-blue-400/30">
                  <span className="text-2xl">👥</span>
                </div>
              </div>
              <div className="space-y-3">
                <div className="bg-gradient-to-r from-blue-500/10 to-blue-600/5 rounded-lg p-3 border border-blue-500/20">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-400 font-medium">Total</span>
                    <p className="text-2xl sm:text-3xl font-black text-blue-400 drop-shadow-lg">{stats.total}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-gradient-to-r from-blue-500/10 to-blue-600/5 rounded-lg p-2.5 border border-blue-500/20">
                    <p className="text-[10px] text-gray-400 mb-1 font-medium">Prises</p>
                    <p className="text-lg sm:text-xl font-extrabold text-blue-400">{stats.pris}</p>
                  </div>
                  <div className="bg-gradient-to-r from-blue-500/10 to-blue-600/5 rounded-lg p-2.5 border border-blue-500/20">
                    <p className="text-[10px] text-gray-400 mb-1 font-medium">Non Prises</p>
                    <p className="text-lg sm:text-xl font-extrabold text-blue-400">{stats.nonPris}</p>
                  </div>
                </div>
                <div className="bg-gradient-to-r from-blue-500/10 to-blue-600/5 rounded-lg p-3 border border-blue-500/20">
                  <p className="text-[10px] text-gray-400 mb-1.5 font-medium">À Déposer/Mois</p>
                  <p className="text-base sm:text-lg font-extrabold text-blue-400 break-words leading-tight">{formatCurrency(stats.totalMonthlyToDeposit)}</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Total Déposé */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            whileHover={{ y: -4, scale: 1.02 }}
            className="bg-gradient-to-br from-gray-800/95 to-gray-900/95 rounded-xl p-5 shadow-xl border border-gray-700/50 hover:border-green-400/40 transition-all backdrop-blur-xl group relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-green-400/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-gray-300 uppercase tracking-wide font-bold">Total Déposé</p>
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-400/30 to-green-500/20 flex items-center justify-center group-hover:from-green-400/40 group-hover:to-green-500/30 transition-all shadow-lg border border-green-400/30">
                  <span className="text-2xl">💰</span>
                </div>
              </div>
              <div className="bg-gradient-to-r from-green-500/10 to-green-600/5 rounded-lg p-4 border border-green-500/20">
                <p className="text-2xl sm:text-3xl font-black text-green-400 drop-shadow-lg mb-1 break-words">
                  {formatCurrency(stats.totalDeposited)}
                </p>
                <p className="text-xs text-gray-400 font-medium">Toutes tontines confondues</p>
              </div>
            </div>
          </motion.div>

          {/* Reste à Déposer */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            whileHover={{ y: -4, scale: 1.02 }}
            className="bg-gradient-to-br from-gray-800/95 to-gray-900/95 rounded-xl p-5 shadow-xl border border-gray-700/50 hover:border-red-400/40 transition-all backdrop-blur-xl group relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-red-400/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-gray-300 uppercase tracking-wide font-bold">Reste à Déposer</p>
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-400/30 to-red-500/20 flex items-center justify-center group-hover:from-red-400/40 group-hover:to-red-500/30 transition-all shadow-lg border border-red-400/30">
                  <span className="text-2xl">📊</span>
                </div>
              </div>
              <div className="bg-gradient-to-r from-red-500/10 to-red-600/5 rounded-lg p-4 border border-red-500/20">
                <p className="text-2xl sm:text-3xl font-black text-red-400 drop-shadow-lg mb-1 break-words">
                  {formatCurrency(stats.totalRemaining)}
                </p>
                <p className="text-xs text-gray-400 font-medium">Tontines actives</p>
              </div>
            </div>
          </motion.div>

          {/* À Prendre ce Mois - Affichée uniquement si montant > 0 */}
          {stats.totalToTakeThisMonth > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              whileHover={{ y: -4, scale: 1.02 }}
              className="bg-gradient-to-br from-gray-800/95 to-gray-900/95 rounded-xl p-5 shadow-xl border border-gray-700/50 hover:border-green-400/40 transition-all backdrop-blur-xl group relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-green-400/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm text-gray-300 uppercase tracking-wide font-bold">À Prendre ce Mois</p>
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-400/30 to-green-500/20 flex items-center justify-center group-hover:from-green-400/40 group-hover:to-green-500/30 transition-all shadow-lg border border-green-400/30">
                    <BanknotesIcon className="w-6 h-6 text-green-400" />
                  </div>
                </div>
                <div className="bg-gradient-to-r from-green-500/10 to-green-600/5 rounded-lg p-4 border border-green-500/20">
                  <p className="text-2xl sm:text-3xl font-black text-green-400 drop-shadow-lg mb-1 break-words">
                    {formatCurrency(stats.totalToTakeThisMonth)}
                  </p>
                  <p className="text-xs text-gray-400 font-medium">Montant disponible</p>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* MODAL AJOUT/MODIFICATION TONTINE */}
        <AnimatePresence>
          {showAddForm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
              onClick={() => {
                setShowAddForm(false);
                setEditingTontine(null);
                setNewTontine({
                  name: "",
                  monthlyAmount: 0,
                  amountToTake: 0,
                  startDate: new Date().toISOString().slice(0, 10),
                  endDate: "",
                  myTurnDate: "",
                  monthsPaid: 0,
                  monthlyPaymentDay: undefined,
                });
              }}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={e => e.stopPropagation()}
                className="bg-gradient-to-br from-gray-800/95 to-gray-900/95 rounded-2xl p-6 shadow-2xl border border-blue-500/30 backdrop-blur-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto"
              >
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-2xl font-bold text-blue-400">{editingTontine ? "Modifier la Tontine" : "Nouvelle Tontine"}</h2>
                  <button
                    onClick={() => {
                      setShowAddForm(false);
                      setEditingTontine(null);
                      setNewTontine({
                        name: "",
                        monthlyAmount: 0,
                        amountToTake: 0,
                        startDate: new Date().toISOString().slice(0, 10),
                        endDate: "",
                        myTurnDate: "",
                        monthsPaid: 0,
                        monthlyPaymentDay: undefined,
                      });
                    }}
                    className="text-gray-400 hover:text-gray-200 transition-colors"
                  >
                    <XMarkIcon className="w-6 h-6" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Nom de la tontine</label>
                    <input
                      type="text"
                      value={newTontine.name}
                      onChange={(e) => setNewTontine({ ...newTontine, name: e.target.value })}
                      className="w-full rounded-xl bg-gray-700/50 border border-gray-600 px-4 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 text-gray-200"
                      placeholder="Ex: Tontine Famille 2024"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Montant mensuel à déposer (GNF)</label>
                    <input
                      type="number"
                      value={newTontine.monthlyAmount || ""}
                      onChange={(e) => setNewTontine({ ...newTontine, monthlyAmount: Number(e.target.value) })}
                      className="w-full rounded-xl bg-gray-700/50 border border-gray-600 px-4 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 text-gray-200"
                      placeholder="50000"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Montant à prendre (GNF)</label>
                    <input
                      type="number"
                      value={newTontine.amountToTake || ""}
                      onChange={(e) => setNewTontine({ ...newTontine, amountToTake: Number(e.target.value) })}
                      className="w-full rounded-xl bg-gray-700/50 border border-gray-600 px-4 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 text-gray-200"
                      placeholder="600000"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Date de début</label>
                    <input
                      type="date"
                      value={newTontine.startDate}
                      onChange={(e) => setNewTontine({ ...newTontine, startDate: e.target.value })}
                      className="w-full rounded-xl bg-gray-700/50 border border-gray-600 px-4 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 text-gray-200"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Date de fin</label>
                    <input
                      type="date"
                      value={newTontine.endDate}
                      onChange={(e) => setNewTontine({ ...newTontine, endDate: e.target.value })}
                      className="w-full rounded-xl bg-gray-700/50 border border-gray-600 px-4 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 text-gray-200"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Mon tour de prendre (optionnel)</label>
                    <input
                      type="date"
                      value={newTontine.myTurnDate}
                      onChange={(e) => setNewTontine({ ...newTontine, myTurnDate: e.target.value })}
                      className="w-full rounded-xl bg-gray-700/50 border border-gray-600 px-4 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 text-gray-200"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Nombre de mois déjà versés</label>
                    <input
                      type="number"
                      value={newTontine.monthsPaid || ""}
                      onChange={(e) => setNewTontine({ ...newTontine, monthsPaid: Number(e.target.value) })}
                      className="w-full rounded-xl bg-gray-700/50 border border-gray-600 px-4 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 text-gray-200"
                      placeholder="0"
                      min="0"
                    />
                    <p className="text-xs text-gray-500 mt-1">Indiquez combien de mois vous avez déjà versés</p>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Jour de paiement mensuel (optionnel)</label>
                    <input
                      type="number"
                      value={newTontine.monthlyPaymentDay || ""}
                      onChange={(e) => setNewTontine({ ...newTontine, monthlyPaymentDay: e.target.value ? Number(e.target.value) : undefined })}
                      className="w-full rounded-xl bg-gray-700/50 border border-gray-600 px-4 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 text-gray-200"
                      placeholder="Ex: 5 (pour le 5 de chaque mois)"
                      min="1"
                      max="31"
                    />
                    <p className="text-xs text-gray-500 mt-1">Jour du mois pour le paiement mensuel (1-31). Laissez vide pour utiliser la date de début.</p>
                  </div>
                </div>

                <div className="flex justify-end gap-3 mt-6">
                  <button
                    onClick={() => setShowAddForm(false)}
                    className="px-4 py-2 bg-gray-700 text-gray-200 rounded-xl font-semibold hover:bg-gray-600 transition"
                  >
                    Annuler
                  </button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleAddTontine}
                    className="bg-gradient-to-r from-blue-400 to-blue-500 text-gray-900 px-6 py-2 rounded-xl font-bold hover:from-blue-500 hover:to-blue-600 transition-all"
                  >
                    {editingTontine ? "Modifier" : "Créer"}
                  </motion.button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* LISTE DES TONTINES - Responsive avec cartes plus grandes pour chiffres complets */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {tontines.map((tontine) => {
            const remaining = calculateRemaining(tontine);
            const isExpanded = expandedTontines.has(tontine.id);
            const isMyTurn = tontine.myTurnDate && new Date(tontine.myTurnDate) <= new Date() && !tontine.hasTaken;
            const daysUntilNext = calculateDaysUntilNextPayment(tontine);

            return (
              <motion.div
                key={tontine.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.02, y: -4 }}
                className="bg-gradient-to-br from-gray-800/95 via-gray-800/90 to-gray-900/95 rounded-xl p-4 sm:p-5 shadow-xl border border-gray-700/50 hover:border-blue-500/60 hover:shadow-2xl hover:shadow-blue-500/20 transition-all duration-300 backdrop-blur-sm group relative overflow-hidden"
              >
                {/* Effet de brillance au survol */}
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
                {/* Header Tontine avec bouton de déroulement */}
                <div className="relative z-10">
                  <div className="flex items-start justify-between mb-3 pb-3 border-b border-gray-700/50 gap-2">
                    <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-gradient-to-br from-blue-400/30 to-blue-500/20 flex items-center justify-center text-xl sm:text-2xl border border-blue-400/30 shadow-md shadow-blue-500/20 group-hover:shadow-lg group-hover:shadow-blue-500/30 transition-all flex-shrink-0">
                        👥
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-sm sm:text-base font-extrabold bg-gradient-to-r from-blue-400 via-blue-300 to-blue-400 bg-clip-text text-transparent truncate drop-shadow-lg">
                            {tontine.name}
                          </h3>
                        </div>
                        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                          <span className="px-1.5 sm:px-2 py-0.5 bg-gray-700/60 text-gray-300 rounded text-[9px] sm:text-[10px] font-semibold border border-gray-600/60">
                            {formatDate(tontine.startDate)} - {formatDate(tontine.endDate)}
                          </span>
                          {isMyTurn && (
                            <motion.span
                              initial={{ scale: 0.9 }}
                              animate={{ scale: [1, 1.1, 1] }}
                              transition={{ duration: 2, repeat: Infinity }}
                              className="px-2 sm:px-3 py-1 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-full text-[10px] sm:text-xs font-extrabold border-2 border-green-400 shadow-lg shadow-green-500/50 animate-pulse"
                            >
                              🎯 Mon Tour
                            </motion.span>
                          )}
                          {tontine.hasTaken && (
                            <motion.span
                              initial={{ scale: 0.9 }}
                              animate={{ scale: 1 }}
                              className="px-2 sm:px-3 py-1 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-full text-[10px] sm:text-xs font-extrabold border-2 border-blue-400 shadow-lg shadow-blue-500/50"
                            >
                              ✅ Pris
                            </motion.span>
                          )}
                        </div>
                      </div>
                    </div>
                    {/* Bouton de déroulement en haut */}
                    <motion.button
                      whileHover={{ scale: 1.1, y: -1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        const newExpanded = new Set(expandedTontines);
                        if (isExpanded) {
                          newExpanded.delete(tontine.id);
                        } else {
                          newExpanded.add(tontine.id);
                        }
                        setExpandedTontines(newExpanded);
                      }}
                      className={`p-1.5 sm:p-2 rounded-lg transition-all border flex-shrink-0 ${
                        isExpanded
                          ? 'text-blue-400 hover:text-blue-300 hover:bg-blue-500/20 border-blue-500/30'
                          : 'text-gray-400 hover:text-gray-200 hover:bg-gray-700/40 border-transparent hover:border-gray-600/50'
                      }`}
                      title={isExpanded ? "Masquer les détails" : "Afficher les détails"}
                    >
                      {isExpanded ? (
                        <ChevronUpIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                      ) : (
                        <ChevronDownIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                      )}
                    </motion.button>
                  </div>
                </div>

                {/* Statistiques essentielles - Affichage minimal par défaut - Responsive avec chiffres complets */}
                <div className="relative z-10">
                  <div className="bg-gradient-to-br from-gray-700/50 via-gray-800/40 to-gray-700/50 rounded-xl p-3 sm:p-4 border border-gray-600/40 mb-3 shadow-inner backdrop-blur-sm">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-2">
                      <div className="bg-gradient-to-br from-green-500/10 to-green-600/5 rounded-lg p-2.5 sm:p-3 border border-green-500/20 min-w-0">
                        <p className="text-[9px] sm:text-[10px] text-gray-400 mb-1.5 uppercase tracking-wider font-semibold">Mensuel</p>
                        <p className="text-sm sm:text-base font-extrabold text-green-400 break-words leading-tight">{formatCurrency(tontine.monthlyAmount)}</p>
                      </div>
                      <div className={`bg-gradient-to-br ${daysUntilNext <= 7 ? 'from-red-500/10 to-red-600/5 border-red-500/20' : daysUntilNext <= 15 ? 'from-yellow-500/10 to-yellow-600/5 border-yellow-500/20' : 'from-blue-500/10 to-blue-600/5 border-blue-500/20'} rounded-lg p-2.5 sm:p-3 border min-w-0`}>
                        <p className="text-[9px] sm:text-[10px] text-gray-400 mb-1.5 uppercase tracking-wider font-semibold">Prochain versement</p>
                        <p className={`text-sm sm:text-base font-extrabold break-words leading-tight ${daysUntilNext <= 7 ? 'text-red-400' : daysUntilNext <= 15 ? 'text-yellow-400' : 'text-blue-400'}`}>
                          {daysUntilNext > 0 ? `${daysUntilNext} jour${daysUntilNext > 1 ? 's' : ''}` : 'Aujourd\'hui'}
                        </p>
                      </div>
                      <div className="bg-gradient-to-br from-red-500/10 to-red-600/5 rounded-lg p-2.5 sm:p-3 border border-red-500/20 min-w-0">
                        <p className="text-[9px] sm:text-[10px] text-gray-400 mb-1.5 uppercase tracking-wider font-semibold">Reste</p>
                        <p className="text-sm sm:text-base font-extrabold text-red-400 break-words leading-tight">{formatCurrency(remaining)}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Boutons d'action en bas - Responsive */}
                <div className="relative z-10 flex items-center justify-between gap-1 sm:gap-1.5 pt-3 border-t border-gray-700/50">
                  {/* Bouton Prendre - Affiché uniquement si c'est mon tour et que je n'ai pas encore pris */}
                  {isMyTurn && !tontine.hasTaken ? (
                    <motion.button
                      whileHover={{ scale: 1.02, y: -1 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(`Voulez-vous confirmer que vous avez pris la tontine "${tontine.name}" d'un montant de ${formatCurrency(tontine.amountToTake)} ?`)) {
                          handleMarkAsTaken(tontine.id);
                        }
                      }}
                      className="bg-gradient-to-r from-blue-500 via-blue-600 to-blue-500 text-white px-2 sm:px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-bold hover:from-blue-600 hover:via-blue-700 hover:to-blue-600 transition-all flex items-center justify-center gap-1 sm:gap-1.5 shadow-md shadow-blue-500/40 flex-1 hover:shadow-lg hover:shadow-blue-500/50 animate-pulse"
                      title={`Prendre la tontine - ${formatCurrency(tontine.amountToTake)}`}
                    >
                      <BanknotesIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      <span className="hidden xs:inline">Prendre</span>
                    </motion.button>
                  ) : shouldShowPaymentButton(tontine) ? (
                    <motion.button
                      whileHover={{ scale: 1.02, y: -1 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleQuickPayment(tontine.id)}
                      className="bg-gradient-to-r from-green-400 via-green-500 to-green-400 text-gray-900 px-2 sm:px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-bold hover:from-green-500 hover:via-green-600 hover:to-green-500 transition-all flex items-center justify-center gap-1 sm:gap-1.5 shadow-md shadow-green-500/30 flex-1 hover:shadow-lg hover:shadow-green-500/40"
                      title={`Payer ${formatCurrency(tontine.monthlyAmount)} maintenant`}
                    >
                      <CurrencyDollarIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      <span className="hidden xs:inline">Payer</span>
                    </motion.button>
                  ) : (
                    <div className="flex-1"></div>
                  )}
                  <motion.button
                    whileHover={{ scale: 1.1, y: -1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEditTontine(tontine);
                    }}
                    className="p-1.5 sm:p-2 text-blue-400 hover:text-blue-300 hover:bg-blue-500/20 rounded-lg transition-all border border-transparent hover:border-blue-500/30"
                    title="Modifier la tontine"
                  >
                    <PencilIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.1, y: -1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteTontine(tontine.id);
                    }}
                    className="p-1.5 sm:p-2 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-lg transition-all border border-transparent hover:border-red-500/30"
                    title="Supprimer la tontine"
                  >
                    <TrashIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </motion.button>
                </div>

                {/* Détails (affichés/masqués) */}
                {isExpanded && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}
                    className="relative z-10"
                  >
                    {/* Statistiques détaillées - Grille complète */}
                    <div className="mb-4 mt-4 pt-4 border-t border-gray-700/50">
                      <h4 className="text-sm font-bold text-gray-300 mb-3 uppercase tracking-wide">Statistiques détaillées</h4>
                      <div className="bg-gradient-to-br from-gray-700/50 via-gray-800/40 to-gray-700/50 rounded-xl p-3 border border-gray-600/40 mb-4 shadow-inner backdrop-blur-sm">
                        <div className="grid grid-cols-2 gap-2">
                          <div className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 rounded-lg p-2 border border-blue-500/20">
                            <p className="text-[9px] text-gray-400 mb-0.5 uppercase tracking-wider font-semibold">Mois versés</p>
                            <p className="text-sm font-extrabold text-blue-400">{tontine.monthsPaid || 0}</p>
                          </div>
                          <div className="bg-gradient-to-br from-green-500/10 to-green-600/5 rounded-lg p-2 border border-green-500/20">
                            <p className="text-[9px] text-gray-400 mb-0.5 uppercase tracking-wider font-semibold">À prendre</p>
                            <p className="text-sm font-extrabold text-green-400">{formatCurrency(tontine.amountToTake)}</p>
                          </div>
                          <div className={`bg-gradient-to-br ${daysUntilNext <= 7 ? 'from-red-500/10 to-red-600/5 border-red-500/20' : daysUntilNext <= 15 ? 'from-yellow-500/10 to-yellow-600/5 border-yellow-500/20' : 'from-blue-500/10 to-blue-600/5 border-blue-500/20'} rounded-lg p-2 border`}>
                            <p className="text-[9px] text-gray-400 mb-0.5 uppercase tracking-wider font-semibold">Prochain versement</p>
                            <p className={`text-sm font-extrabold ${daysUntilNext <= 7 ? 'text-red-400' : daysUntilNext <= 15 ? 'text-yellow-400' : 'text-blue-400'}`}>
                              {daysUntilNext > 0 ? `${daysUntilNext} jour${daysUntilNext > 1 ? 's' : ''}` : 'Aujourd\'hui'}
                            </p>
                          </div>
                          {tontine.myTurnDate && !tontine.hasTaken && (
                            <div className="bg-gradient-to-br from-green-500/10 to-green-600/5 rounded-lg p-2 border border-green-500/20">
                              <p className="text-[9px] text-gray-400 mb-0.5 uppercase tracking-wider font-semibold">Mon tour</p>
                              <p className="text-xs font-extrabold text-green-400">{formatDate(tontine.myTurnDate)}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Informations complètes */}
                    <div className="space-y-2.5 mb-4">
                      <h4 className="text-sm font-bold text-gray-300 mb-3 uppercase tracking-wide">Informations complètes</h4>
                      <div className="flex justify-between items-center p-3.5 bg-gradient-to-r from-gray-700/30 to-gray-800/20 rounded-xl border border-gray-600/30 hover:border-gray-500/50 transition-all">
                        <span className="text-sm text-gray-400 font-medium">Date de début:</span>
                        <span className="text-sm font-bold text-gray-200">{formatDate(tontine.startDate)}</span>
                      </div>
                      <div className="flex justify-between items-center p-3.5 bg-gradient-to-r from-gray-700/30 to-gray-800/20 rounded-xl border border-gray-600/30 hover:border-gray-500/50 transition-all">
                        <span className="text-sm text-gray-400 font-medium">Date de fin:</span>
                        <span className="text-sm font-bold text-gray-200">{formatDate(tontine.endDate)}</span>
                      </div>
                      <div className="flex justify-between items-center p-3.5 bg-gradient-to-r from-purple-500/10 to-purple-600/5 rounded-xl border border-purple-500/20 hover:border-purple-500/40 transition-all">
                        <span className="text-sm text-gray-400 font-medium">Montant mensuel:</span>
                        <span className="text-sm font-bold text-purple-400">{formatCurrency(tontine.monthlyAmount)}</span>
                      </div>
                      <div className="flex justify-between items-center p-3.5 bg-gradient-to-r from-green-500/10 to-green-600/5 rounded-xl border border-green-500/20 hover:border-green-500/40 transition-all">
                        <span className="text-sm text-gray-400 font-medium">Montant à prendre:</span>
                        <span className="text-sm font-bold text-green-400">{formatCurrency(tontine.amountToTake)}</span>
                      </div>
                      <div className="flex justify-between items-center p-3.5 bg-gradient-to-r from-cyan-500/10 to-cyan-600/5 rounded-xl border border-cyan-500/20 hover:border-cyan-500/40 transition-all">
                        <span className="text-sm text-gray-400 font-medium">Total déposé:</span>
                        <span className="text-sm font-bold text-cyan-400">{formatCurrency(tontine.totalDeposited)}</span>
                      </div>
                      <div className="flex justify-between items-center p-3.5 bg-gradient-to-r from-red-500/10 to-red-600/5 rounded-xl border border-red-500/20 hover:border-red-500/40 transition-all">
                        <span className="text-sm text-gray-400 font-medium">Reste à déposer:</span>
                        <span className="text-sm font-bold text-red-400">{formatCurrency(remaining)}</span>
                      </div>
                      <div className="flex justify-between items-center p-3.5 bg-gradient-to-r from-purple-500/10 to-purple-600/5 rounded-xl border border-purple-500/20 hover:border-purple-500/40 transition-all">
                        <span className="text-sm text-gray-400 font-medium">Mois versés:</span>
                        <span className="text-sm font-bold text-purple-400">{tontine.monthsPaid || 0}</span>
                      </div>
                      {tontine.myTurnDate && !tontine.hasTaken && (
                        <div className="flex justify-between items-center p-3.5 bg-gradient-to-r from-green-500/10 to-green-600/5 rounded-xl border border-green-500/20 hover:border-green-500/40 transition-all">
                          <span className="text-sm text-gray-400 font-medium">Mon tour:</span>
                          <span className="text-sm font-bold text-green-400">{formatDate(tontine.myTurnDate)}</span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-4">
                        <div className="flex flex-wrap gap-2">
                          {!(showDepositForm.visible && showDepositForm.tontineId === tontine.id) && (
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => {
                                setShowDepositForm({ visible: true, tontineId: tontine.id });
                              }}
                              className="bg-gradient-to-r from-green-400 to-green-500 text-gray-900 px-4 py-2 rounded-xl text-sm font-bold hover:from-green-500 hover:to-green-600 transition-all flex items-center gap-2"
                            >
                              <PlusIcon className="w-4 h-4" />
                              Verser
                            </motion.button>
                          )}
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => {
                              handleEditTontine(tontine);
                              setShowAddForm(true);
                            }}
                            className="bg-gradient-to-r from-blue-400 to-blue-500 text-gray-900 px-4 py-2 rounded-xl text-sm font-bold hover:from-blue-500 hover:to-blue-600 transition-all flex items-center gap-2"
                          >
                            <PencilIcon className="w-4 h-4" />
                            Modifier la tontine
                          </motion.button>
                          {isMyTurn && !tontine.hasTaken && (
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => handleMarkAsTaken(tontine.id)}
                              className="bg-gradient-to-r from-blue-400 to-blue-500 text-gray-900 px-4 py-2 rounded-xl text-sm font-bold hover:from-blue-500 hover:to-blue-600 transition-all flex items-center gap-2"
                            >
                              <CheckCircleIcon className="w-4 h-4" />
                              J'ai pris
                            </motion.button>
                          )}
                        </div>

                        {/* Formulaire Versement - Intégré */}
                        <AnimatePresence>
                          {showDepositForm.visible && showDepositForm.tontineId === tontine.id && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              className="bg-gradient-to-br from-gray-700/40 to-gray-800/30 rounded-xl p-4 border border-green-500/30 overflow-hidden"
                            >
                              <div className="space-y-4">
                                <h3 className="text-lg font-bold text-green-400">Verser le montant mensuel</h3>
                                <div className="bg-gray-700/50 rounded-xl p-4 border border-gray-600">
                                  <div className="flex justify-between items-center mb-2">
                                    <span className="text-sm text-gray-400">Montant à verser :</span>
                                    <span className="text-lg font-bold text-green-400">{formatCurrency(tontine.monthlyAmount)}</span>
                                  </div>
                                  <div className="flex justify-between items-center">
                                    <span className="text-sm text-gray-400">Jours restants avant le prochain versement :</span>
                                    <span className={`text-lg font-bold ${calculateDaysUntilNextPayment(tontine) <= 7 ? 'text-red-400' : calculateDaysUntilNextPayment(tontine) <= 15 ? 'text-yellow-400' : 'text-blue-400'}`}>
                                      {(() => {
                                        const days = calculateDaysUntilNextPayment(tontine);
                                        return days > 0 ? `${days} jour${days > 1 ? 's' : ''}` : 'Aujourd\'hui';
                                      })()}
                                    </span>
                                  </div>
                                </div>
                                <div className="flex justify-end gap-3">
                                  <button
                                    onClick={() => setShowDepositForm({ visible: false, tontineId: null })}
                                    className="px-4 py-2 bg-gray-700 text-gray-200 rounded-xl font-semibold hover:bg-gray-600 transition"
                                  >
                                    Annuler
                                  </button>
                                  <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={handleAddDeposit}
                                    className="bg-gradient-to-r from-green-400 to-green-500 text-gray-900 px-6 py-2 rounded-xl font-bold hover:from-green-500 hover:to-green-600 transition-all"
                                  >
                                    Verser {formatCurrency(tontine.monthlyAmount)}
                                  </motion.button>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>


                        {tontine.monthlyDepositHistory.length > 0 && (
                          <div>
                            <p className="text-sm font-semibold text-gray-300 mb-2">Historique des dépôts</p>
                            <div className="space-y-2">
                              {tontine.monthlyDepositHistory.map((amount, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-center justify-between p-2 bg-gray-700/30 rounded-lg"
                                >
                                  <span className="text-sm text-gray-300">
                                    {tontine.monthlyDepositDates[idx] ? formatDate(tontine.monthlyDepositDates[idx]) : 'Date inconnue'}
                                  </span>
                                  <span className="text-sm font-bold text-green-400">{formatCurrency(amount)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                    </div>
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </div>

      </main>
    </div>
  );
};

export default Tontines;
