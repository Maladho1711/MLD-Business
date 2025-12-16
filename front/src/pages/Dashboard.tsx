import React, { useMemo, useState, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  PlusIcon,
  XMarkIcon,
  TruckIcon,
  ChartBarIcon,
  CurrencyDollarIcon,
  BanknotesIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  CalendarIcon,
  FireIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from "@heroicons/react/24/outline";
import type { Tontine } from "../components/finance/types";
import { resetAllData } from "../utils/resetData";
import { motoAPI, tontineAPI, debtAPI } from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import mldBusinessLogo from "../assets/mldbusiness.png";
import { formatCurrency, formatDate } from "../utils/formatters";

type Transaction = {
  id: string;
  date: string;
  amount: number;
  category: string;
  note?: string;
};

type Moto = {
  id: string;
  name?: string;
  status: "Active" | "Inactive";
  investment?: number;
  dailyRate?: number;
  daysPerWeek?: number;
  weeklyRevenueHistory?: number[];
  hidden?: boolean;
  location?: string;
  type?: "deux_pneus" | "tricycle";
};

type Debt = {
  id: string;
  creditorName?: string;
  amount?: number;
  remainingAmount?: number;
  status?: string;
  date?: string;
  priority?: string;
};

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
interface DashboardProps {
}

const Dashboard: React.FC<DashboardProps> = () => {
  const { token } = useAuth();
  
  useEffect(() => {
    resetAllData();
  }, []);

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [motos, setMotos] = useState<Moto[]>([]);
  const [tontines, setTontines] = useState<Tontine[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [showUrgentDebtsDetails, setShowUrgentDebtsDetails] = useState(false);
  const [form, setForm] = useState<{
    date: string;
    amount: string;
    category: string;
    transactionType: string;
    selectedMoto: string;
    selectedTontine: string;
    selectedDebt: string;
    note: string;
  }>({
    date: new Date().toISOString().slice(0, 10), // Date d'aujourd'hui par défaut
    amount: "",
    category: "",
    transactionType: "other", // Par défaut "Autre" pour faciliter l'ajout de revenus/dépenses personnels
    selectedMoto: "",
    selectedTontine: "",
    selectedDebt: "",
    note: "",
  });

  // Charger les transactions depuis localStorage
  useEffect(() => {
    const stored = localStorage.getItem("dashboard_transactions");
    if (stored) {
      try {
        setTransactions(JSON.parse(stored));
      } catch {
        setTransactions([]);
      }
    }
  }, []);

  // Charger les motos
  useEffect(() => {
    if (!token) return;
    const loadMotos = async () => {
      try {
        const data = await motoAPI.getAll();
        const formattedMotos = data.map((m: {
          _id?: string;
          id?: string;
          name: string;
          dailyRate: number;
          daysPerWeek?: number;
          status?: "Active" | "Inactive";
          weeklyRevenueHistory?: number[];
          hidden?: boolean;
          location?: string;
          type?: "deux_pneus" | "tricycle";
        }) => ({
          id: m._id || m.id || "",
          name: m.name,
          status: m.status || "Active",
          dailyRate: m.dailyRate || 0,
          daysPerWeek: m.daysPerWeek || 0,
          weeklyRevenueHistory: m.weeklyRevenueHistory || [],
          hidden: m.hidden || false,
          location: m.location || "Non spécifié",
          type: m.type || "deux_pneus",
        }));
        setMotos(formattedMotos);
      } catch (error) {
        console.error("Erreur lors du chargement des motos:", error);
      }
    };
    loadMotos();
  }, [token]);

  // Charger les tontines
  useEffect(() => {
    if (!token) return;
    const loadTontines = async () => {
      try {
        const data = await tontineAPI.getAll();
        const formattedTontines = data.map((t: {
          _id?: string;
          id?: string;
          name: string;
          cycleAmount: number;
          frequency: string;
          status?: string;
          monthlyAmount?: number;
          monthlyDepositDates?: string[];
          startDate?: string;
          endDate?: string;
          hasTaken?: boolean;
          myTurnDate?: string;
          totalAmount?: number;
          amountToTake?: number;
          totalDeposited?: number;
          monthsPaid?: number;
        }) => ({
          id: t._id || t.id || '',
          name: t.name,
          cycleAmount: t.cycleAmount,
          frequency: t.frequency,
          status: t.status || 'pending',
          monthlyAmount: t.monthlyAmount || t.cycleAmount || 0,
          monthlyDepositDates: t.monthlyDepositDates || [],
          startDate: t.startDate,
          endDate: t.endDate || '',
          hasTaken: t.hasTaken || false,
          myTurnDate: t.myTurnDate,
          totalAmount: t.totalAmount,
          amountToTake: t.amountToTake,
          totalDeposited: t.totalDeposited || 0,
          monthsPaid: t.monthsPaid || 0,
        }));
        setTontines(formattedTontines);
      } catch (error) {
        console.error("Erreur lors du chargement des tontines:", error);
      }
    };
    loadTontines();
  }, [token]);

  // Charger les dettes
  useEffect(() => {
    if (!token) return;
    const loadDebts = async () => {
      try {
        const data = await debtAPI.getAll();
        const formattedDebts = data.map((d: {
          _id?: string;
          id?: string;
          creditorName?: string;
          amount?: number;
          remainingAmount?: number;
          status?: string;
          date?: string;
          priority?: string;
        }) => ({
          id: d._id || d.id || "",
          creditorName: d.creditorName,
          amount: d.amount,
          remainingAmount: d.remainingAmount,
          status: d.status,
          date: d.date,
          priority: d.priority,
        }));
        setDebts(formattedDebts);
      } catch (error) {
        console.error("Erreur lors du chargement des dettes:", error);
      }
    };
    loadDebts();
  }, [token]);

  // Sauvegarder les transactions
  useEffect(() => {
    localStorage.setItem("dashboard_transactions", JSON.stringify(transactions));
  }, [transactions]);

  // Helper pour déterminer si une tontine est active (même logique que Tontines.tsx)
  // Une tontine est active si sa date de fin est dans le futur
  // Fallback sur le statut si endDate n'est pas disponible
  const isTontineActive = (t: any) => {
    // Si endDate est disponible, utiliser la logique basée sur la date
    if (t.endDate) {
      try {
        const endDate = new Date(t.endDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        endDate.setHours(0, 0, 0, 0);
        return endDate >= today;
      } catch (error) {
        console.error('Erreur lors de la vérification de la date de fin de la tontine:', t.name, error);
        // En cas d'erreur, fallback sur le statut
        return t.status === 'active';
      }
    }
    // Si pas de date de fin, utiliser le statut comme fallback
    return t.status === 'active';
  };

  // Calculer le début et la fin de la semaine actuelle (lundi à dimanche)
  const getWeekBounds = (date: Date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Ajuster pour lundi = 1
    const monday = new Date(d.setDate(diff));
    monday.setHours(0, 0, 0, 0);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);
    return { start: monday, end: sunday };
  };

  // Calcul du solde actuel - COMMENCE À ZÉRO AUJOURD'HUI
  // Montre uniquement l'argent détenu concrètement à partir d'aujourd'hui
  const currentBalance = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // 1. Solde des transactions manuelles à partir d'aujourd'hui uniquement
    const transactionBalance = transactions
      .filter(t => {
        const txDate = new Date(t.date);
        txDate.setHours(0, 0, 0, 0);
        return txDate >= today;
      })
      .reduce((sum, t) => sum + t.amount, 0);
    
    // 2. Revenus des motos à partir d'aujourd'hui uniquement
    const totalMotoRevenues = motos
      .filter(m => !m.hidden && m.status === "Active")
      .reduce((sum, moto) => {
        if (moto.weeklyRevenueHistory && moto.weeklyRevenueHistory.length > 0 && moto.weeklyRevenueDates) {
          // Filtrer les revenus à partir d'aujourd'hui
          const todayRevenues = moto.weeklyRevenueHistory.filter((rev, idx) => {
            if (moto.weeklyRevenueDates && moto.weeklyRevenueDates[idx]) {
              const revenueDate = new Date(moto.weeklyRevenueDates[idx]);
              revenueDate.setHours(0, 0, 0, 0);
              return revenueDate >= today;
            }
            return false;
          });
          return sum + todayRevenues.reduce((revSum, rev) => revSum + (rev || 0), 0);
        }
        return sum;
      }, 0);
    
    // 3. Dépôts tontines à partir d'aujourd'hui uniquement
    const totalTontineDeposits = tontines
      .filter(isTontineActive)
      .reduce((sum, t) => {
        if (t.monthlyDepositDates && t.monthlyDepositDates.length > 0) {
          // Filtrer les dates de dépôt à partir d'aujourd'hui
          const todayDeposits = t.monthlyDepositDates.filter(dateStr => {
            const depositDate = new Date(dateStr);
            depositDate.setHours(0, 0, 0, 0);
            return depositDate >= today;
          });
          // Chaque dépôt = monthlyAmount
          const monthlyAmount = t.monthlyAmount || t.cycleAmount || 0;
          return sum + (todayDeposits.length * monthlyAmount);
        }
        return sum;
      }, 0);
    
    // 4. Coûts des pannes à partir d'aujourd'hui uniquement
    const totalPanneCosts = motos
      .filter(m => !m.hidden && m.status === "Active")
      .reduce((sum, moto) => {
        if (moto.weeklyPanneCostHistory && moto.weeklyPanneCostHistory.length > 0 && moto.weeklyPanneDates) {
          // Filtrer les pannes à partir d'aujourd'hui
          const todayPannes = moto.weeklyPanneCostHistory.filter((cost, idx) => {
            if (moto.weeklyPanneDates && moto.weeklyPanneDates[idx]) {
              const panneDate = new Date(moto.weeklyPanneDates[idx]);
              panneDate.setHours(0, 0, 0, 0);
              return panneDate >= today;
            }
            return false;
          });
          return sum + todayPannes.reduce((costSum, cost) => costSum + (cost || 0), 0);
        }
        return sum;
      }, 0);
    
    // Solde = Transactions (à partir d'aujourd'hui) + Revenus motos (à partir d'aujourd'hui) - Dépôts tontines (à partir d'aujourd'hui) - Coûts pannes (à partir d'aujourd'hui)
    // COMMENCE À ZÉRO AUJOURD'HUI
    return transactionBalance + totalMotoRevenues - totalTontineDeposits - totalPanneCosts;
  }, [transactions, motos, tontines, debts]);

  // Calculer le revenu hebdomadaire réel basé sur l'historique des motos
  const weeklyIncome = useMemo(() => {
    const activeMotos = motos.filter(m => !m.hidden && m.status === "Active");
    let total = 0;
    
    activeMotos.forEach(moto => {
      // Utiliser le dernier revenu hebdomadaire de l'historique si disponible
      if (moto.weeklyRevenueHistory && moto.weeklyRevenueHistory.length > 0) {
        const lastWeeklyRevenue = moto.weeklyRevenueHistory[moto.weeklyRevenueHistory.length - 1];
        total += lastWeeklyRevenue || 0;
      } else {
        // Sinon, calculer basé sur dailyRate * daysPerWeek
        const dailyRate = moto.dailyRate || 0;
        const daysPerWeek = moto.daysPerWeek || 0;
        total += dailyRate * daysPerWeek;
      }
    });
    
    return total;
  }, [motos]);

  // Statistiques par localisation et type
  const motosStats = useMemo(() => {
    const activeMotos = motos.filter(m => !m.hidden && m.status === "Active");
    
    // Motos à Pita
    const pitaMotos = activeMotos.filter(m => m.location === "Pita" && m.type !== "tricycle");
    const pitaWeeklyTotal = pitaMotos.length * 150000;
    
    // Motos à Conakry
    const conakryMotos = activeMotos.filter(m => m.location === "Conakry" && m.type !== "tricycle");
    let conakryWeeklyTotal = 0;
    if (conakryMotos.length > 0) {
      conakryWeeklyTotal = 240000 + (conakryMotos.length - 1) * 210000;
    }
    
    // Tricycles (toutes localisations)
    const tricycles = activeMotos.filter(m => m.type === "tricycle");
    // Pour les tricycles, on utilise le calcul: dailyRate * daysPerWeek
    const tricyclesWeeklyTotal = tricycles.reduce((sum, t) => {
      // Si l'historique existe et contient des données, utiliser le dernier revenu
      if (t.weeklyRevenueHistory && t.weeklyRevenueHistory.length > 0) {
        return sum + (t.weeklyRevenueHistory[t.weeklyRevenueHistory.length - 1] || 0);
      }
      // Sinon, utiliser le calcul: dailyRate * daysPerWeek
      const dailyRate = t.dailyRate || 0;
      const daysPerWeek = t.daysPerWeek || 0;
      return sum + (dailyRate * daysPerWeek);
    }, 0);
    
    return {
      pita: {
        count: pitaMotos.length,
        weeklyTotal: pitaWeeklyTotal,
      },
      conakry: {
        count: conakryMotos.length,
        weeklyTotal: conakryWeeklyTotal,
      },
      tricycles: {
        count: tricycles.length,
        weeklyTotal: tricyclesWeeklyTotal,
      },
    };
  }, [motos]);

  const activeMotos = useMemo(() => {
    return motos.filter(m => m.status === "Active" && !m.hidden).length;
  }, [motos]);

  const dailyIncome = useMemo(() => {
    return motos
      .filter(m => !m.hidden && m.status === "Active")
      .reduce((sum, m) => sum + (m.dailyRate || 0), 0);
  }, [motos]);

  // Revenu total hebdomadaire (calculé automatiquement : tarif journalier × jours par semaine)
  const totalWeeklyRevenue = useMemo(() => {
    const activeMotos = motos.filter(m => !m.hidden && m.status === "Active");

    // Calculer le revenu total automatiquement : tarif journalier × jours par semaine pour chaque moto active
    const total = activeMotos.reduce((sum, moto) => {
      // S'assurer que les valeurs sont valides et numériques
      const dailyRate = Number(moto.dailyRate) || 0;
      const daysPerWeek = Number(moto.daysPerWeek) || 0;
      const weeklyRevenue = dailyRate * daysPerWeek;
      return sum + weeklyRevenue;
    }, 0);

    return total;
  }, [motos]);

  const totalDebts = useMemo(() => {
    return debts
      .filter(d => d.status === 'active')
      .reduce((sum, debt) => sum + (debt.remainingAmount || debt.amount || 0), 0);
  }, [debts]);

  const monthlyTontinePayment = useMemo(() => {
    // Utiliser la même logique que Tontines.tsx : tontines actives = celles dont la date de fin est dans le futur
    const activeTontinesList = tontines.filter(isTontineActive);
    
    // Utiliser directement monthlyAmount (ou cycleAmount si monthlyAmount n'est pas disponible)
    return activeTontinesList.reduce((sum, t) => {
      const monthlyAmount = t.monthlyAmount || t.cycleAmount || 0;
      return sum + monthlyAmount;
    }, 0);
  }, [tontines]);

  const activeTontines = useMemo(() => {
    return tontines.filter(isTontineActive).length;
  }, [tontines]);

  // Statistiques des tontines groupées
  const tontinesStats = useMemo(() => {
    const active = tontines.filter(isTontineActive);
    
    // Tontines actives - montant mensuel total
    // Utiliser directement monthlyAmount (ou cycleAmount si monthlyAmount n'est pas disponible)
    const activeMonthlyTotal = active.reduce((sum, t) => {
      const monthlyAmount = t.monthlyAmount || t.cycleAmount || 0;
      return sum + monthlyAmount;
    }, 0);
    
    // Tontines prises
    const taken = active.filter(t => t.hasTaken);
    const takenTotal = taken.reduce((sum, t) => sum + (t.amountToTake || t.totalAmount || t.cycleAmount || 0), 0);
    
    // Tontines non prises
    const notTaken = active.filter(t => !t.hasTaken);
    const notTakenTotal = notTaken.reduce((sum, t) => sum + (t.amountToTake || t.totalAmount || t.cycleAmount || 0), 0);
    
    return {
      active: {
        count: active.length,
        monthlyTotal: activeMonthlyTotal,
      },
      taken: {
        count: taken.length,
        total: takenTotal,
      },
      notTaken: {
        count: notTaken.length,
        total: notTakenTotal,
      },
    };
  }, [tontines]);

  const activeDebtsCount = useMemo(() => {
    return debts.filter(d => d.status === 'active').length;
  }, [debts]);

  // Tontines à prendre ce mois
  const tontinesToTake = useMemo(() => {
    return tontines.filter(t => {
      const isMyTurn = t.myTurnDate && new Date(t.myTurnDate) <= new Date() && !t.hasTaken;
      return isMyTurn && isTontineActive(t);
    });
  }, [tontines]);

  // Calculer les prochains versements et le temps restant
  const nextPaymentsInfo = useMemo(() => {
    const activeTontinesList = tontines.filter(isTontineActive);
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const paymentsInfo: Array<{
      tontineName: string;
      nextPaymentDate: Date;
      daysRemaining: number;
      amount: number;
    }> = [];

    activeTontinesList.forEach(tontine => {
      let nextPaymentDate: Date | null = null;

      // Si on a des dates de dépôt mensuels, trouver la prochaine
      if (tontine.monthlyDepositDates && tontine.monthlyDepositDates.length > 0) {
        const futureDates = tontine.monthlyDepositDates
          .map(dateStr => new Date(dateStr))
          .filter(date => {
            date.setHours(0, 0, 0, 0);
            return date >= now;
          })
          .sort((a, b) => a.getTime() - b.getTime());

        if (futureDates.length > 0) {
          nextPaymentDate = futureDates[0];
        }
      }

      // Si pas de date trouvée, calculer à partir de la date de début
      if (!nextPaymentDate && tontine.startDate) {
        const startDate = new Date(tontine.startDate);
        startDate.setHours(0, 0, 0, 0);
        
        // Calculer le prochain versement (mensuel)
        const monthsSinceStart = Math.floor(
          (now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24 * 30)
        );
        nextPaymentDate = new Date(startDate);
        nextPaymentDate.setMonth(startDate.getMonth() + monthsSinceStart + 1);
        nextPaymentDate.setHours(0, 0, 0, 0);

        // Si la date calculée est dans le passé, prendre le mois suivant
        if (nextPaymentDate < now) {
          nextPaymentDate.setMonth(nextPaymentDate.getMonth() + 1);
        }
      }

      if (nextPaymentDate) {
        const daysRemaining = Math.ceil((nextPaymentDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        paymentsInfo.push({
          tontineName: tontine.name,
          nextPaymentDate,
          daysRemaining,
          amount: tontine.monthlyAmount || tontine.cycleAmount || 0,
        });
      }
    });

    // Trier par date de versement (plus proche en premier)
    paymentsInfo.sort((a, b) => a.daysRemaining - b.daysRemaining);

    return paymentsInfo;
  }, [tontines]);

  // Dettes urgentes
  const urgentDebts = useMemo(() => {
    return debts.filter(d => d.status === 'active' && (d.priority === 'urgent' || d.priority === 'high'));
  }, [debts]);

  // Statistiques des dettes groupées
  const debtsStats = useMemo(() => {
    // Dettes actives
    const active = debts.filter(d => d.status === 'active');
    const activeTotal = active.reduce((sum, d) => sum + (d.remainingAmount || d.amount || 0), 0);
    
    // Dettes payées
    const paid = debts.filter(d => d.status === 'paid');
    const paidTotal = paid.reduce((sum, d) => sum + (d.amount || 0), 0);
    
    // Dettes urgentes/haute priorité
    const urgent = active.filter(d => d.priority === 'urgent' || d.priority === 'high');
    const urgentTotal = urgent.reduce((sum, d) => sum + (d.remainingAmount || d.amount || 0), 0);
    
    return {
      active: {
        count: active.length,
        total: activeTotal,
      },
      paid: {
        count: paid.length,
        total: paidTotal,
      },
      urgent: {
        count: urgent.length,
        total: urgentTotal,
      },
    };
  }, [debts]);

  // Revenus et dépenses du mois - Calcul basé sur les vraies données
  const monthlyStats = useMemo(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    // 1. Revenus des transactions du mois
    const monthlyTransactions = transactions.filter(t => {
      const txDate = new Date(t.date);
      return txDate >= startOfMonth;
    });
    const transactionRevenues = monthlyTransactions.filter(t => t.amount > 0).reduce((sum, t) => sum + t.amount, 0);
    
    // 2. Revenus réels des motos (basés sur l'historique hebdomadaire du mois en cours)
    const activeMotos = motos.filter(m => !m.hidden && m.status === "Active");
    let motoRevenues = 0;
    
    activeMotos.forEach(moto => {
      if (moto.weeklyRevenueHistory && moto.weeklyRevenueHistory.length > 0) {
        // Compter les revenus hebdomadaires du mois en cours
        // On suppose environ 4 semaines par mois
        const weeksInMonth = 4;
        const recentWeeks = moto.weeklyRevenueHistory.slice(-weeksInMonth);
        const monthlyMotoRevenue = recentWeeks.reduce((sum, rev) => sum + (rev || 0), 0);
        motoRevenues += monthlyMotoRevenue;
      } else {
        // Si pas d'historique, estimer: dailyRate * daysPerWeek * 4 semaines
        const dailyRate = moto.dailyRate || 0;
        const daysPerWeek = moto.daysPerWeek || 0;
        motoRevenues += dailyRate * daysPerWeek * 4;
      }
    });
    
    // 3. Total des revenus = transactions + revenus motos
    const revenues = transactionRevenues + motoRevenues;
    
    // 4. Dépenses du mois (transactions négatives + tontines + dettes)
    const transactionExpenses = Math.abs(monthlyTransactions.filter(t => t.amount < 0).reduce((sum, t) => sum + t.amount, 0));
    
    // Dépenses tontines du mois (montants mensuels des tontines actives)
    // Utiliser la même logique que Tontines.tsx : tontines actives = celles dont la date de fin est dans le futur
    const activeTontinesList = tontines.filter(isTontineActive);
    
    const tontineExpenses = activeTontinesList.reduce((sum, t) => {
      // Utiliser directement monthlyAmount (ou cycleAmount si monthlyAmount n'est pas disponible)
      const monthlyAmount = t.monthlyAmount || t.cycleAmount || 0;
      return sum + monthlyAmount;
    }, 0);
    
    // Dépenses dettes (paiements effectués ce mois)
    // LOGIQUE INVERSÉE : Les paiements AUGMENTENT la dette, donc ils ne sont pas des dépenses
    // On ne compte que les transactions de type "dette" dans les transactions
    // Les paiements de dettes augmentent la dette, donc ne sont pas comptés comme dépenses ici
    const debtExpenses = 0;
    
    const expenses = transactionExpenses + tontineExpenses + debtExpenses;
    
    return { revenues, expenses, net: revenues - expenses };
  }, [transactions, motos, tontines, debts]);

  // Statistiques des transactions groupées - Basées sur les vraies données
  const transactionsStats = useMemo(() => {
    // 1. Revenus réels des motos (basés sur l'historique hebdomadaire + montant déjà travaillé)
    const realMotoRevenues = motos
      .filter(m => !m.hidden && m.status === "Active")
      .reduce((sum, moto) => {
        // Revenus de l'historique hebdomadaire
        const historyRevenue = moto.weeklyRevenueHistory?.reduce((revSum, rev) => revSum + (rev || 0), 0) || 0;
        // Montant déjà travaillé (avant inscription)
        const workedAmount = moto.totalWorkedAmount || 0;
        return sum + historyRevenue + workedAmount;
      }, 0);
    
    // 2. Dépenses réelles des tontines (total déposé dans les tontines actives)
    const realTontineExpenses = tontines
      .filter(isTontineActive)
      .reduce((sum, t) => sum + (t.totalDeposited || 0), 0);
    
    // 3. Transactions manuelles (revenus et dépenses)
    const manualRevenues = transactions.filter(t => t.amount > 0);
    const manualRevenuesTotal = manualRevenues.reduce((sum, t) => sum + t.amount, 0);
    
    const manualExpenses = transactions.filter(t => t.amount < 0);
    const manualExpensesTotal = Math.abs(manualExpenses.reduce((sum, t) => sum + t.amount, 0));
    
    // 4. Revenus totaux = revenus motos réels + transactions manuelles (hors motos)
    const manualRevenuesNonMoto = manualRevenues.filter(t => 
      !t.category.toLowerCase().includes('moto') && 
      !t.category.toLowerCase().includes('revenu')
    );
    const manualRevenuesNonMotoTotal = manualRevenuesNonMoto.reduce((sum, t) => sum + t.amount, 0);
    const totalRevenues = realMotoRevenues + manualRevenuesNonMotoTotal;
    
    // 5. Dépenses totales = dépenses tontines réelles + transactions manuelles (hors tontines)
    const manualExpensesNonTontine = manualExpenses.filter(t => 
      !t.category.toLowerCase().includes('tontine')
    );
    const manualExpensesNonTontineTotal = Math.abs(manualExpensesNonTontine.reduce((sum, t) => sum + t.amount, 0));
    const totalExpenses = realTontineExpenses + manualExpensesNonTontineTotal;
    
    // 6. Dépenses dettes (transactions manuelles uniquement, car les paiements augmentent la dette)
    const debtExpenses = manualExpenses.filter(t => t.category.toLowerCase().includes('dette'));
    const debtExpensesTotal = Math.abs(debtExpenses.reduce((sum, t) => sum + t.amount, 0));
    
    // 7. Autres transactions (transactions manuelles uniquement)
    const otherTransactions = transactions.filter(t => 
      !t.category.toLowerCase().includes('moto') && 
      !t.category.toLowerCase().includes('revenu') &&
      !t.category.toLowerCase().includes('tontine') &&
      !t.category.toLowerCase().includes('dette')
    );
    const otherTotal = otherTransactions.reduce((sum, t) => sum + t.amount, 0);
    
    return {
      revenues: {
        count: manualRevenues.length, // Nombre de transactions manuelles
        total: totalRevenues, // Total incluant revenus motos réels
      },
      expenses: {
        count: manualExpenses.length, // Nombre de transactions manuelles
        total: totalExpenses, // Total incluant dépenses tontines réelles
      },
      motoRevenues: {
        count: motos.filter(m => !m.hidden && m.status === "Active" && 
          ((m.weeklyRevenueHistory && m.weeklyRevenueHistory.length > 0) || (m.totalWorkedAmount && m.totalWorkedAmount > 0))
        ).length, // Nombre de motos avec revenus
        total: realMotoRevenues, // Revenus réels des motos
      },
      tontineExpenses: {
        count: tontines.filter(isTontineActive).length, // Nombre de tontines actives
        total: realTontineExpenses, // Dépenses réelles des tontines
      },
      debtExpenses: {
        count: debtExpenses.length,
        total: debtExpensesTotal,
      },
      other: {
        count: otherTransactions.length,
        total: otherTotal,
      },
    };
  }, [transactions, motos, tontines]);

  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    let amountNum = Number(form.amount);
    if (!form.date || Number.isNaN(amountNum) || amountNum <= 0) return;

    let category = "";
    let note = form.note.trim() || "";

    if (form.transactionType === "revenue_moto") {
      const selectedMoto = motos.find(m => m.id === form.selectedMoto);
      category = `Revenu Hebdomadaire - ${selectedMoto?.name || "Moto"}`;
      if (!note) note = `Revenu hebdomadaire pour ${selectedMoto?.name || "la moto"}`;
      // Les revenus motos sont toujours positifs
      amountNum = Math.abs(amountNum);
    } else if (form.transactionType === "tontine") {
      const selectedTontine = tontines.find(t => t.id === form.selectedTontine);
      category = `Tontine - ${selectedTontine?.name || "Tontine"}`;
      if (!note) note = `Paiement tontine: ${selectedTontine?.name || ""}`;
      // Les tontines sont des dépenses (négatives)
      amountNum = -Math.abs(amountNum);
    } else if (form.transactionType === "debt") {
      const selectedDebt = debts.find(d => d.id === form.selectedDebt);
      category = `Dette - ${selectedDebt?.creditorName || "Dette"}`;
      if (!note) note = `Paiement dette: ${selectedDebt?.creditorName || ""}`;
      // Les dettes sont des dépenses (négatives)
      amountNum = -Math.abs(amountNum);
    } else {
      // Pour "other", déterminer si c'est un revenu ou une dépense
      category = form.category.trim();
      if (!category) return;
      
      // Si c'est une catégorie de revenu, montant positif
      if (["Revenu Supplémentaire", "Vente", "Autre Revenu"].includes(category)) {
        amountNum = Math.abs(amountNum);
      } else {
        // Sinon, c'est une dépense (négative)
        amountNum = -Math.abs(amountNum);
      }
    }

    if (!category) return;

    // S'assurer que la date est >= aujourd'hui
    const transactionDate = new Date(form.date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    transactionDate.setHours(0, 0, 0, 0);
    
    // Si la date est dans le passé, utiliser aujourd'hui
    const finalDate = transactionDate < today ? today : transactionDate;

    const newTx: Transaction = {
      id: uuidv4(),
      date: finalDate.toISOString(),
      amount: amountNum,
      category: category,
      note: note || undefined,
    };
    setTransactions(prev => [newTx, ...prev]);
    setForm({
      date: new Date().toISOString().slice(0, 10), // Réinitialiser à aujourd'hui
      amount: "",
      category: "",
      transactionType: "other", // Réinitialiser à "Autre" pour faciliter les prochaines transactions
      selectedMoto: "",
      selectedTontine: "",
      selectedDebt: "",
      note: ""
    });
    setShowTransactionModal(false);
  };

  return (
    <div className="flex min-h-screen w-full bg-gray-900 text-gray-100">
      <main className="flex-1 w-full px-3 sm:px-4 lg:px-6 xl:px-8 py-4 sm:py-6">
        {/* HEADER PROFESSIONNEL */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-6 sm:mb-8"
        >
          <div className="bg-gradient-to-br from-gray-800 via-gray-800 to-gray-900 rounded-3xl p-6 sm:p-8 shadow-2xl border-2 border-gray-700/50 backdrop-blur-sm">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4 flex-1">
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-2xl border-2 border-blue-400/60"
                >
                  <img
                    src={mldBusinessLogo}
                    alt="MLD Business Logo"
                    className="w-full h-full object-cover brightness-110 contrast-110"
                  />
                </motion.div>
                <div>
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-blue-400 mb-2">
                    Tableau de Bord
                  </h1>
                  <p className="text-sm text-gray-400 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse"></span>
                    Vue d&apos;ensemble complète de vos finances et activités
                  </p>
                </div>
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowTransactionModal(true)}
                className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-5 py-3 rounded-xl text-sm font-bold hover:from-blue-600 hover:to-blue-700 transition-all duration-300 shadow-xl hover:shadow-blue-500/30 flex items-center justify-center gap-2"
              >
                <PlusIcon className="w-5 h-5" />
                <span className="hidden sm:inline">Nouvelle Transaction</span>
                <span className="sm:hidden">Transaction</span>
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* KPI CARDS - VUE D'ENSEMBLE */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-6">
          {/* Solde Actuel */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ scale: 1.02, y: -4 }}
            transition={{ duration: 0.3 }}
            className={`bg-gradient-to-br from-gray-800/95 via-gray-800/90 to-gray-900/95 rounded-2xl p-6 shadow-2xl border-2 transition-all relative overflow-hidden backdrop-blur-xl group ${
              currentBalance >= 0 
                ? "border-blue-500/50 hover:border-blue-500" 
                : "border-red-500/50 hover:border-red-500"
            }`}
          >
            {/* Effet de brillance animé */}
            <div className={`absolute inset-0 bg-gradient-to-br ${
              currentBalance >= 0 
                ? "from-blue-500/10 via-transparent to-transparent" 
                : "from-red-500/10 via-transparent to-transparent"
            } opacity-0 group-hover:opacity-100 transition-opacity duration-500`} aria-hidden="true"></div>
            
            <div className={`absolute top-0 right-0 w-32 h-32 rounded-full -mr-16 -mt-16 ${
              currentBalance >= 0 ? "bg-blue-500/10" : "bg-red-500/10"
            }`} aria-hidden="true"></div>
            
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Solde Actuel</p>
                  <p className="text-[10px] text-gray-500">Toutes entrées et sorties</p>
                </div>
                <div className={`p-3 rounded-xl ${
                  currentBalance >= 0 ? "bg-blue-500/20" : "bg-red-500/20"
                }`}>
                  <ChartBarIcon className={`w-7 h-7 ${
                    currentBalance >= 0 ? "text-blue-400" : "text-red-400"
                  }`} />
                </div>
              </div>
              <p className={`text-3xl sm:text-4xl font-black mb-3 ${
                currentBalance >= 0 ? "text-blue-400" : "text-red-400"
              }`}>
                {formatCurrency(currentBalance)}
              </p>
              {(() => {
                // Calculer les entrées de la semaine en cours (lundi à dimanche)
                // Les sorties commencent à zéro aujourd'hui
                const now = new Date();
                const weekBounds = getWeekBounds(now);
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                
                const transactionBalance = transactions
                  .filter(t => {
                    const txDate = new Date(t.date);
                    txDate.setHours(0, 0, 0, 0);
                    return txDate >= weekBounds.start && txDate <= weekBounds.end;
                  })
                  .reduce((sum, t) => sum + t.amount, 0);
                
                const totalMotoRevenues = motos
                  .filter(m => !m.hidden && m.status === "Active")
                  .reduce((sum, moto) => {
                    if (moto.weeklyRevenueHistory && moto.weeklyRevenueHistory.length > 0 && moto.weeklyRevenueDates) {
                      const weekRevenues = moto.weeklyRevenueHistory.filter((rev, idx) => {
                        if (moto.weeklyRevenueDates && moto.weeklyRevenueDates[idx]) {
                          const revenueDate = new Date(moto.weeklyRevenueDates[idx]);
                          revenueDate.setHours(0, 0, 0, 0);
                          return revenueDate >= weekBounds.start && revenueDate <= weekBounds.end;
                        }
                        return false;
                      });
                      return sum + weekRevenues.reduce((revSum, rev) => revSum + (rev || 0), 0);
                    }
                    return sum;
                  }, 0);
                
                // Sorties : à partir d'aujourd'hui uniquement (commence à zéro)
                const totalTontineDeposits = tontines
                  .filter(isTontineActive)
                  .reduce((sum, t) => {
                    if (t.monthlyDepositDates && t.monthlyDepositDates.length > 0) {
                      const todayDeposits = t.monthlyDepositDates.filter(dateStr => {
                        const depositDate = new Date(dateStr);
                        depositDate.setHours(0, 0, 0, 0);
                        return depositDate >= today;
                      });
                      const monthlyAmount = t.monthlyAmount || t.cycleAmount || 0;
                      return sum + (todayDeposits.length * monthlyAmount);
                    }
                    return sum;
                  }, 0);
                
                // Sorties : à partir d'aujourd'hui uniquement (commence à zéro)
                const totalPanneCosts = motos
                  .filter(m => !m.hidden && m.status === "Active")
                  .reduce((sum, moto) => {
                    if (moto.weeklyPanneCostHistory && moto.weeklyPanneCostHistory.length > 0 && moto.weeklyPanneDates) {
                      const todayPannes = moto.weeklyPanneCostHistory.filter((cost, idx) => {
                        if (moto.weeklyPanneDates && moto.weeklyPanneDates[idx]) {
                          const panneDate = new Date(moto.weeklyPanneDates[idx]);
                          panneDate.setHours(0, 0, 0, 0);
                          return panneDate >= today;
                        }
                        return false;
                      });
                      return sum + todayPannes.reduce((costSum, cost) => costSum + (cost || 0), 0);
                    }
                    return sum;
                  }, 0);
                
                const totalEntries = transactionBalance + totalMotoRevenues;
                const totalExits = totalTontineDeposits + totalPanneCosts;
                
                return (
                  <div className="space-y-1.5 pt-3 border-t border-gray-700/50">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-gray-500">Entrées:</span>
                      <span className="text-green-400 font-bold">{formatCurrency(totalEntries)}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-gray-500">Sorties:</span>
                      <span className="text-red-400 font-bold">{formatCurrency(totalExits)}</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          </motion.div>

          {/* Revenus Mensuels */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ scale: 1.02, y: -4 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-5 shadow-xl border-2 border-green-500/50 hover:border-green-500 transition-all relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/10 rounded-full -mr-16 -mt-16"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Revenus Mensuels</p>
                <div className="p-2.5 bg-green-500/20 rounded-xl">
                  <ArrowTrendingUpIcon className="w-6 h-6 text-green-400" />
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-black text-green-400">{formatCurrency(monthlyStats.revenues)}</p>
            </div>
          </motion.div>

          {/* Dépenses Mensuelles */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ scale: 1.02, y: -4 }}
            transition={{ duration: 0.3, delay: 0.2 }}
            className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-5 shadow-xl border-2 border-red-500/50 hover:border-red-500 transition-all relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/10 rounded-full -mr-16 -mt-16"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Dépenses Mensuelles</p>
                <div className="p-2.5 bg-red-500/20 rounded-xl">
                  <ArrowTrendingDownIcon className="w-6 h-6 text-red-400" />
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-black text-red-400">{formatCurrency(monthlyStats.expenses)}</p>
            </div>
          </motion.div>

        </div>

        {/* STATISTIQUES DÉTAILLÉES */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {/* Revenus */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.4 }}
            whileHover={{ y: -4, scale: 1.02 }}
            className="bg-gradient-to-br from-gray-800/95 to-gray-900/95 rounded-xl p-4 shadow-xl border border-gray-700/50 hover:border-green-400/40 transition-all backdrop-blur-xl group relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-green-400/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold">Revenus</p>
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-400/20 to-green-500/10 flex items-center justify-center group-hover:from-green-400/30 group-hover:to-green-500/20 transition-all shadow-lg">
                  <span className="text-lg">💰</span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-300 font-medium">Journalier:</span>
                  <p className="text-xl sm:text-2xl font-extrabold text-green-400 drop-shadow-lg">{dailyIncome.toLocaleString()} GNF</p>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-gray-700/50">
                  <span className="text-xs text-gray-300 font-medium">Hebdomadaire:</span>
                  <p className="text-xl sm:text-2xl font-extrabold text-green-400 drop-shadow-lg">{totalWeeklyRevenue.toLocaleString()} GNF</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Paiement Mensuel Tontines */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.6 }}
            className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-5 shadow-xl border-2 border-blue-500/30"
          >
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-bold text-gray-400 uppercase">Tontines/Mois</p>
              <BanknotesIcon className="w-5 h-5 text-blue-400" />
            </div>
            <p className="text-xl font-black text-blue-400">{formatCurrency(monthlyTontinePayment)}</p>
          </motion.div>

          {/* Dettes Total */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.7 }}
            className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-5 shadow-xl border-2 border-red-500/30"
          >
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-bold text-gray-400 uppercase">Dettes Total</p>
              <ArrowTrendingDownIcon className="w-5 h-5 text-red-400" />
            </div>
            <p className="text-xl font-black text-red-400">{formatCurrency(totalDebts)}</p>
          </motion.div>
        </div>

        {/* SECTIONS D'ACTIVITÉS */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* MOTOS */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.5 }}
            className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-6 shadow-xl border-2 border-blue-500/30"
          >
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-500/20 rounded-xl">
                  <TruckIcon className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-blue-400">Motos</h2>
                  <p className="text-xs text-gray-400">{activeMotos} active{activeMotos > 1 ? "s" : ""}</p>
                </div>
              </div>
            </div>
            <div className="space-y-3">
              {/* Motos à Pita */}
              {motosStats.pita.count > 0 && (
                <div className="bg-gradient-to-r from-blue-500/20 to-blue-600/10 rounded-xl p-4 border-2 border-blue-500/40">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-blue-400"></div>
                      <p className="font-bold text-gray-200">Motos à Pita</p>
                    </div>
                    <p className="text-sm font-black text-blue-400">{motosStats.pita.count}</p>
                  </div>
                  <p className="text-lg font-black text-blue-300">{formatCurrency(motosStats.pita.weeklyTotal)}/semaine</p>
                </div>
              )}

              {/* Motos à Conakry */}
              {motosStats.conakry.count > 0 && (
                <div className="bg-gradient-to-r from-blue-500/20 to-blue-600/10 rounded-xl p-4 border-2 border-blue-500/40">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-blue-400"></div>
                      <p className="font-bold text-gray-200">Motos à Conakry</p>
                    </div>
                    <p className="text-sm font-black text-blue-400">{motosStats.conakry.count}</p>
                  </div>
                  <p className="text-lg font-black text-blue-300">{formatCurrency(motosStats.conakry.weeklyTotal)}/semaine</p>
                </div>
              )}

              {/* Tricycles */}
              {motosStats.tricycles.count > 0 && (
                <div className="bg-gradient-to-r from-blue-500/20 to-blue-600/10 rounded-xl p-4 border-2 border-blue-500/40">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-blue-400"></div>
                      <p className="font-bold text-gray-200">Tricycles</p>
                    </div>
                    <p className="text-sm font-black text-blue-400">{motosStats.tricycles.count}</p>
                  </div>
                  <p className="text-lg font-black text-blue-300">{formatCurrency(motosStats.tricycles.weeklyTotal)}/semaine</p>
                </div>
              )}

              {activeMotos === 0 && (
                <p className="text-center text-gray-500 text-sm py-4">Aucune moto active</p>
              )}
            </div>
          </motion.div>

          {/* TONTINES */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.6 }}
            className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-6 shadow-xl border-2 border-blue-500/30"
          >
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-500/20 rounded-xl">
                  <BanknotesIcon className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-blue-400">Tontines</h2>
                  <p className="text-xs text-gray-400">{activeTontines} active{activeTontines > 1 ? "s" : ""}</p>
                </div>
              </div>
            </div>
            <div className="space-y-3">
              {/* Tontines Actives */}
              {tontinesStats.active.count > 0 && (
                <div className="bg-gradient-to-r from-blue-500/20 to-blue-600/10 rounded-xl p-4 border-2 border-blue-500/40">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-blue-400"></div>
                      <p className="font-bold text-gray-200">Tontines Actives</p>
                    </div>
                    <p className="text-sm font-black text-blue-400">{tontinesStats.active.count}</p>
                  </div>
                  <p className="text-lg font-black text-blue-300">{formatCurrency(tontinesStats.active.monthlyTotal)}/mois</p>
                </div>
              )}

              {/* Tontines à prendre ce mois */}
              {tontinesToTake.length > 0 && (
                <div className="bg-gradient-to-r from-green-500/20 to-green-600/10 rounded-xl p-4 border-2 border-green-500/40">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
                      <p className="font-bold text-gray-200">Tontines à Prendre</p>
                    </div>
                    <p className="text-sm font-black text-green-400">{tontinesToTake.length}</p>
                  </div>
                  <p className="text-lg font-black text-green-300">
                    {formatCurrency(tontinesToTake.reduce((sum, t) => sum + (t.amountToTake || t.totalAmount || t.cycleAmount || 0), 0))}
                  </p>
                </div>
              )}

              {/* Prochains Versements */}
              {nextPaymentsInfo.length > 0 && (
                <div className="bg-gradient-to-r from-amber-500/20 to-amber-600/10 rounded-xl p-4 border-2 border-amber-500/40">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <ClockIcon className="w-5 h-5 text-amber-400" />
                      <p className="font-bold text-gray-200">Prochains Versements</p>
                    </div>
                    <span className="text-xs text-amber-300 bg-amber-500/20 px-2 py-1 rounded-full border border-amber-500/30 font-bold">
                      {nextPaymentsInfo.length}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {nextPaymentsInfo.slice(0, 3).map((payment, idx) => {
                      const isUrgent = payment.daysRemaining <= 3;
                      const isToday = payment.daysRemaining === 0;
                      
                      return (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.1 }}
                          className={`flex items-center justify-between p-2.5 rounded-lg border ${
                            isToday
                              ? "bg-red-500/20 border-red-500/40"
                              : isUrgent
                                ? "bg-amber-500/15 border-amber-500/30"
                                : "bg-gray-700/20 border-amber-500/20"
                          }`}
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-200 truncate mb-0.5">{payment.tontineName}</p>
                            <div className="flex items-center gap-2">
                              <p className={`text-xs font-medium ${
                                isToday
                                  ? "text-red-300"
                                  : isUrgent
                                    ? "text-amber-300"
                                    : "text-gray-400"
                              }`}>
                                {isToday
                                  ? "Aujourd'hui"
                                  : payment.daysRemaining === 1
                                    ? "Demain"
                                    : `Dans ${payment.daysRemaining} jours`}
                              </p>
                              {isUrgent && (
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
                              )}
                            </div>
                          </div>
                          <div className="text-right ml-3">
                            <p className={`text-sm font-black ${
                              isToday
                                ? "text-red-300"
                                : isUrgent
                                  ? "text-amber-300"
                                  : "text-amber-300"
                            }`}>
                              {formatCurrency(payment.amount)}
                            </p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                  {nextPaymentsInfo.length > 3 && (
                    <p className="text-xs text-gray-400 text-center mt-2 pt-2 border-t border-amber-500/20">
                      +{nextPaymentsInfo.length - 3} autre{nextPaymentsInfo.length - 3 > 1 ? "s" : ""}
                    </p>
                  )}
                </div>
              )}

              {activeTontines === 0 && (
                <p className="text-center text-gray-500 text-sm py-4">Aucune tontine active</p>
              )}
            </div>
          </motion.div>

          {/* DETTES */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.7 }}
            className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-6 shadow-xl border-2 border-red-500/30"
          >
            <div className="flex items-center justify-between mb-5 pb-4 border-b border-gray-700/30">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-red-500/20 rounded-xl">
                  <ArrowTrendingDownIcon className="w-6 h-6 text-red-400" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-red-400">Dettes</h2>
                  <p className="text-xs text-gray-400">{activeDebtsCount} active{activeDebtsCount > 1 ? "s" : ""}</p>
                </div>
              </div>
            </div>
            <div className="space-y-4">
              {/* Dettes Actives */}
              {debtsStats.active.count > 0 && (
                <div className="bg-gradient-to-r from-red-500/20 to-red-600/10 rounded-xl p-4 border-2 border-red-500/40 hover:border-red-500/60 transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-red-400 animate-pulse"></div>
                      <p className="font-bold text-gray-200">Dettes Actives</p>
                    </div>
                    <p className="text-sm font-black text-red-400">{debtsStats.active.count}</p>
                  </div>
                  <p className="text-lg font-black text-red-300">{formatCurrency(debtsStats.active.total)}</p>
                </div>
              )}

              {/* Dettes Payées */}
              {debtsStats.paid.count > 0 && (
                <div className="bg-gradient-to-r from-green-500/20 to-green-600/10 rounded-xl p-4 border-2 border-green-500/40 hover:border-green-500/60 transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-400"></div>
                      <p className="font-bold text-gray-200">Dettes Payées</p>
                    </div>
                    <p className="text-sm font-black text-green-400">{debtsStats.paid.count}</p>
                  </div>
                  <p className="text-lg font-black text-green-300">{formatCurrency(debtsStats.paid.total)}</p>
                </div>
              )}

              {/* Dettes Urgentes - Statistique */}
              {debtsStats.urgent.count > 0 && (
                <div className="bg-gradient-to-r from-red-500/20 to-red-600/10 rounded-xl p-4 border-2 border-red-500/40 hover:border-red-500/60 transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-red-400 animate-pulse"></div>
                      <p className="font-bold text-gray-200">Dettes Urgentes</p>
                    </div>
                    <p className="text-sm font-black text-red-400">{debtsStats.urgent.count}</p>
                  </div>
                  <p className="text-lg font-black text-red-300">{formatCurrency(debtsStats.urgent.total)}</p>
                </div>
              )}

              {/* Liste détaillée des Dettes Urgentes */}
              {urgentDebts.length > 0 && (
                <div className="pt-2 border-t border-gray-700/30">
                  <motion.button
                    onClick={() => setShowUrgentDebtsDetails(!showUrgentDebtsDetails)}
                    className="flex items-center justify-between w-full gap-2 mb-3 p-2 rounded-lg hover:bg-gray-800/50 transition-all"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="flex items-center gap-2">
                      <ExclamationTriangleIcon className="w-5 h-5 text-red-400" />
                      <h3 className="text-sm font-black text-red-400">Détails des Dettes Urgentes</h3>
                      <span className="text-xs text-gray-400 bg-red-500/20 px-2 py-0.5 rounded-full border border-red-500/30">
                        {urgentDebts.length}
                      </span>
                    </div>
                    <motion.div
                      animate={{ rotate: showUrgentDebtsDetails ? 180 : 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <ChevronDownIcon className="w-5 h-5 text-red-400" />
                    </motion.div>
                  </motion.button>
                  <AnimatePresence>
                    {showUrgentDebtsDetails && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-2">
                          {urgentDebts.map((debt, idx) => (
                            <motion.div
                              key={debt.id}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: idx * 0.05 }}
                              whileHover={{ scale: 1.02, x: 4 }}
                              className="bg-gray-800/50 rounded-xl p-3 border border-red-500/30 hover:border-red-500/50 hover:bg-gray-800/70 transition-all"
                            >
                              <div className="flex items-center justify-between">
                                <p className="font-bold text-sm text-gray-200">{debt.creditorName || "Dette"}</p>
                                <p className="text-sm text-red-400 font-black">{formatCurrency(debt.remainingAmount || debt.amount || 0)}</p>
                              </div>
                              {debt.priority && (
                                <p className="text-xs text-red-300/70 mt-1">
                                  Priorité: {debt.priority === 'urgent' ? 'Urgente' : 'Haute'}
                                </p>
                              )}
                            </motion.div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {activeDebtsCount === 0 && debtsStats.paid.count === 0 && (
                <p className="text-center text-gray-500 text-sm py-4">Aucune dette</p>
              )}
            </div>
          </motion.div>
        </div>


        {/* TRANSACTIONS */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.6 }}
          className="bg-gradient-to-br from-gray-800/95 via-gray-800/90 to-gray-900/95 rounded-2xl p-6 sm:p-8 shadow-2xl border-2 border-gray-700/50 hover:border-blue-500/30 transition-all duration-300 mb-6 backdrop-blur-xl relative overflow-hidden group"
        >
          {/* Effet de brillance animé */}
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" aria-hidden="true"></div>
          
          <div className="relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-blue-600/10 flex items-center justify-center border border-blue-500/30 shadow-lg">
                  <ChartBarIcon className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <h2 className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-blue-400 via-blue-300 to-blue-500 bg-clip-text text-transparent">
                    Transactions
                  </h2>
                  <p className="text-xs text-gray-400 mt-0.5">À partir d&apos;aujourd&apos;hui</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {(() => {
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  const todayTransactions = transactions.filter(transaction => {
                    const transactionDate = new Date(transaction.date);
                    transactionDate.setHours(0, 0, 0, 0);
                    return transactionDate >= today;
                  });
                  return (
                    <span className="text-xs text-blue-300 bg-blue-500/20 px-4 py-2 rounded-full border border-blue-500/30 font-bold backdrop-blur-sm">
                      {todayTransactions.length} transaction{todayTransactions.length > 1 ? "s" : ""}
                    </span>
                  );
                })()}
              </div>
            </div>
            <div className="space-y-2.5">
              {(() => {
                // Filtrer les transactions à partir d'aujourd'hui
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                
                const todayTransactions = transactions.filter(transaction => {
                  const transactionDate = new Date(transaction.date);
                  transactionDate.setHours(0, 0, 0, 0);
                  return transactionDate >= today;
                });

                if (todayTransactions.length === 0) {
                  return (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-center py-16 px-4 bg-gray-800/30 rounded-xl border border-gray-700/50"
                    >
                      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-700/50 mb-4 border border-gray-600/50">
                        <ChartBarIcon className="w-8 h-8 text-gray-500" />
                      </div>
                      <p className="text-gray-300 text-base font-semibold mb-2">Aucune transaction aujourd&apos;hui</p>
                      <p className="text-gray-500 text-sm">Les transactions d&apos;aujourd&apos;hui et après seront affichées ici</p>
                    </motion.div>
                  );
                }

                return todayTransactions.slice(0, 10).map((transaction, idx) => (
                  <motion.div
                    key={transaction.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    whileHover={{ scale: 1.02, x: 4 }}
                    className={`flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 rounded-xl transition-all duration-300 border-2 gap-3 sm:gap-0 ${
                      transaction.amount > 0
                        ? "bg-gradient-to-r from-green-500/10 to-green-600/5 border-green-500/30 hover:border-green-500/50 hover:bg-green-500/15"
                        : "bg-gradient-to-r from-red-500/10 to-red-600/5 border-red-500/30 hover:border-red-500/50 hover:bg-red-500/15"
                    } backdrop-blur-sm shadow-lg hover:shadow-xl`}
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <div
                        className={`w-14 h-14 rounded-xl flex items-center justify-center border-2 shadow-md ${
                          transaction.amount > 0
                            ? "bg-green-500/20 border-green-500/40"
                            : "bg-red-500/20 border-red-500/40"
                        }`}
                      >
                        {transaction.amount > 0 ? (
                          <ArrowTrendingUpIcon className="w-7 h-7 text-green-400" />
                        ) : (
                          <ArrowTrendingDownIcon className="w-7 h-7 text-red-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-base text-gray-100 mb-1 truncate">{transaction.category}</p>
                        <div className="flex items-center gap-2">
                          <p className="text-sm text-gray-400">
                            {formatDate(transaction.date)}
                          </p>
                        </div>
                        {transaction.note && (
                          <p className="text-xs text-gray-500 mt-1.5 line-clamp-1">{transaction.note}</p>
                        )}
                      </div>
                    </div>
                    <div className="text-right sm:pl-4">
                      <p
                        className={`text-lg sm:text-xl font-black ${
                          transaction.amount > 0 ? "text-green-400" : "text-red-400"
                        }`}
                      >
                        {transaction.amount > 0 ? "+" : ""}
                        {formatCurrency(transaction.amount)}
                      </p>
                    </div>
                  </motion.div>
                ));
              })()}
            </div>
          </div>
        </motion.div>

        {/* MODAL NOUVELLE TRANSACTION */}
        <AnimatePresence>
          {showTransactionModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
              onClick={() => setShowTransactionModal(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-gray-800 rounded-2xl p-6 shadow-2xl border-2 border-gray-700 w-full max-w-md mx-4"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-2xl font-black text-blue-400">Nouvelle Transaction</h3>
                  <button
                    onClick={() => setShowTransactionModal(false)}
                    className="text-gray-400 hover:text-gray-200 transition"
                  >
                    <XMarkIcon className="w-6 h-6" />
                  </button>
                </div>
                <form onSubmit={handleAddTransaction} className="space-y-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-2 font-semibold">Date</label>
                    <input
                      type="date"
                      value={form.date}
                      min={new Date().toISOString().slice(0, 10)}
                      onChange={e => {
                        const selectedDate = new Date(e.target.value);
                        const today = new Date();
                        today.setHours(0, 0, 0, 0);
                        selectedDate.setHours(0, 0, 0, 0);
                        // Si la date sélectionnée est dans le passé, utiliser aujourd'hui
                        const finalDate = selectedDate < today ? today : selectedDate;
                        setForm(s => ({ ...s, date: finalDate.toISOString().slice(0, 10) }));
                      }}
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 transition"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">Les transactions commencent à partir d&apos;aujourd&apos;hui</p>
                  </div>
                  
                  <div>
                    <label className="block text-sm text-gray-400 mb-2 font-semibold">Type de Transaction</label>
                    <select
                      value={form.transactionType}
                      onChange={e => setForm(s => ({ ...s, transactionType: e.target.value, selectedMoto: "", selectedTontine: "", selectedDebt: "", category: "", amount: "" }))}
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 transition"
                      required
                    >
                      <option value="other">Revenu/Dépense Personnel</option>
                      <option value="revenue_moto">Revenu Hebdomadaire (Moto)</option>
                      <option value="tontine">Tontine</option>
                      <option value="debt">Dette</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm text-gray-400 mb-2 font-semibold">
                      Montant {form.transactionType === "other" && form.category && (
                        <span className={`ml-2 text-xs font-medium ${
                          ["Revenu Supplémentaire", "Vente", "Autre Revenu"].includes(form.category)
                            ? "text-green-400"
                            : "text-red-400"
                        }`}>
                          ({["Revenu Supplémentaire", "Vente", "Autre Revenu"].includes(form.category) ? "Revenu" : "Dépense"})
                        </span>
                      )}
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        step="1"
                        min="0"
                        placeholder={form.transactionType === "other" && form.category && ["Revenu Supplémentaire", "Vente", "Autre Revenu"].includes(form.category)
                          ? "Ex: 500000 (sera positif)"
                          : form.transactionType === "other" && form.category && ["Dépense Personnelle", "Carburant", "Maintenance", "Alimentation", "Transport", "Autre Dépense"].includes(form.category)
                            ? "Ex: 120000 (sera négatif)"
                            : form.transactionType === "revenue_moto"
                              ? "Ex: 150000 (revenu)"
                              : form.transactionType === "tontine" || form.transactionType === "debt"
                                ? "Ex: 100000 (dépense)"
                                : "Ex: 500000"}
                        value={form.amount}
                        onChange={e => {
                          let value = e.target.value;
                          // Si c'est une catégorie de revenu, forcer positif
                          if (form.transactionType === "other" && form.category && ["Revenu Supplémentaire", "Vente", "Autre Revenu"].includes(form.category)) {
                            value = value.replace(/^-/, '');
                          }
                          setForm(s => ({ ...s, amount: value }));
                        }}
                        className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 transition"
                        required
                      />
                    </div>
                    {form.transactionType === "other" && form.category && form.amount && Number(form.amount) > 0 && (
                      <p className={`text-xs mt-1.5 font-semibold ${
                        ["Revenu Supplémentaire", "Vente", "Autre Revenu"].includes(form.category)
                          ? "text-green-400"
                          : "text-red-400"
                      }`}>
                        {["Revenu Supplémentaire", "Vente", "Autre Revenu"].includes(form.category)
                          ? `+${formatCurrency(Number(form.amount))}`
                          : `-${formatCurrency(Number(form.amount))}`}
                      </p>
                    )}
                  </div>

                  {form.transactionType === "revenue_moto" && (
                    <div>
                      <label className="block text-sm text-gray-400 mb-2 font-semibold">Sélectionner la Moto</label>
                      <select
                        value={form.selectedMoto}
                        onChange={e => setForm(s => ({ ...s, selectedMoto: e.target.value }))}
                        className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 transition"
                        required
                      >
                        <option value="">Choisir une moto</option>
                        {motos.filter(m => m.status === "Active").map((moto) => (
                          <option key={moto.id} value={moto.id}>
                            {moto.name || `Moto ${moto.id}`}
                          </option>
                        ))}
                      </select>
                      {motos.filter(m => m.status === "Active").length === 0 && (
                        <p className="text-xs text-yellow-400 mt-1">Aucune moto active. Créez-en une dans la page Transport.</p>
                      )}
                    </div>
                  )}

                  {form.transactionType === "tontine" && (
                    <div>
                      <label className="block text-sm text-gray-400 mb-2 font-semibold">Sélectionner la Tontine</label>
                      <select
                        value={form.selectedTontine}
                        onChange={e => setForm(s => ({ ...s, selectedTontine: e.target.value }))}
                        className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 transition"
                        required
                      >
                        <option value="">Choisir une tontine</option>
                        {tontines.filter(isTontineActive).map((tontine) => (
                          <option key={tontine.id} value={tontine.id}>
                            {tontine.name || `Tontine ${tontine.id}`}
                          </option>
                        ))}
                      </select>
                      {tontines.filter(isTontineActive).length === 0 && (
                        <p className="text-xs text-yellow-400 mt-1">Aucune tontine active. Créez-en une dans la page Tontines.</p>
                      )}
                    </div>
                  )}

                  {form.transactionType === "debt" && (
                    <div>
                      <label className="block text-sm text-gray-400 mb-2 font-semibold">Sélectionner la Dette</label>
                      <select
                        value={form.selectedDebt}
                        onChange={e => setForm(s => ({ ...s, selectedDebt: e.target.value }))}
                        className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 transition"
                        required
                      >
                        <option value="">Choisir une dette</option>
                        {debts.filter(d => d.status === "active").map((debt) => (
                          <option key={debt.id} value={debt.id}>
                            {debt.creditorName || `Dette ${debt.id}`}
                          </option>
                        ))}
                      </select>
                      {debts.filter(d => d.status === "active").length === 0 && (
                        <p className="text-xs text-yellow-400 mt-1">Aucune dette active. Créez-en une dans la page Dettes.</p>
                      )}
                    </div>
                  )}

                  {form.transactionType === "other" && (
                    <div>
                      <label className="block text-sm text-gray-400 mb-2 font-semibold">Catégorie</label>
                      <select
                        value={form.category}
                        onChange={e => setForm(s => ({ ...s, category: e.target.value }))}
                        className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 transition"
                      >
                        <option value="">Sélectionner une catégorie</option>
                        <optgroup label="Revenus">
                          <option value="Revenu Supplémentaire">Revenu Supplémentaire</option>
                          <option value="Vente">Vente</option>
                          <option value="Autre Revenu">Autre Revenu</option>
                        </optgroup>
                        <optgroup label="Dépenses">
                          <option value="Dépense Personnelle">Dépense Personnelle</option>
                          <option value="Carburant">Carburant</option>
                          <option value="Maintenance">Maintenance</option>
                          <option value="Alimentation">Alimentation</option>
                          <option value="Transport">Transport</option>
                          <option value="Autre Dépense">Autre Dépense</option>
                        </optgroup>
                      </select>
                      {!form.category && (
                        <div className="mt-2">
                          <input
                            type="text"
                            placeholder="Ou saisissez une catégorie personnalisée"
                            value={form.category}
                            onChange={e => setForm(s => ({ ...s, category: e.target.value }))}
                            className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 transition"
                          />
                        </div>
                      )}
                    </div>
                  )}
                  <div>
                    <label className="block text-sm text-gray-400 mb-2 font-semibold">Note (optionnel)</label>
                    <input
                      type="text"
                      placeholder="Description de la transaction"
                      value={form.note}
                      onChange={e => setForm(s => ({ ...s, note: e.target.value }))}
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 transition"
                    />
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowTransactionModal(false)}
                      className="flex-1 bg-gray-700 text-gray-200 px-4 py-2.5 rounded-lg font-bold hover:bg-gray-600 transition"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 text-white px-4 py-2.5 rounded-lg font-bold hover:from-blue-600 hover:to-blue-700 transition"
                    >
                      Ajouter
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default Dashboard;
