import React, { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlusIcon,
  XMarkIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CurrencyDollarIcon,
  ChevronRightIcon,
  // PencilIcon, // Masqué - bouton modifier désactivé
  // TrashIcon, // Masqué - bouton supprimer désactivé
} from "@heroicons/react/24/outline";
import { motoAPI } from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import logoImage from "../assets/WhatsApp Image 2025-12-01 à 15.45.22_4360c079.jpg";
import mldBusinessLogo from "../assets/mldbusiness.png";

interface Moto {
  id: string;
  name: string;
  dailyRate: number;
  daysPerWeek: number;
  investment: number;
  driverName: string;
  location: string;
  type: "deux_pneus" | "tricycle";
  purchaseDate: string;
  status: "Active" | "Inactive";
  weeklyRevenueHistory: number[];
  weeklyRevenueDates?: string[];
  weeklyPanneHistory: string[];
  weeklyPanneCostHistory?: number[]; // Coût des pannes
  weeklyPanneDates?: string[]; // Dates des pannes
  hidden?: boolean;
  totalWorkedAmount?: number; // Montant déjà travaillé (pas dans l'historique)
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
interface TransportProps {
}

// Interface pour les données de l'API
interface MotoFromAPI {
  _id?: string;
  id?: string;
  name: string;
  dailyRate: number;
  daysPerWeek: number;
  investment: number;
  driverName: string;
  location?: string;
  type?: "deux_pneus" | "tricycle";
  purchaseDate?: string;
  status?: "Active" | "Inactive";
  weeklyRevenueHistory?: number[];
  weeklyRevenueDates?: string[];
  weeklyPanneHistory?: string[];
  weeklyPanneCostHistory?: number[]; // Coût des pannes
  weeklyPanneDates?: string[]; // Dates des pannes
  hidden?: boolean;
  totalWorkedAmount?: number;
}

const Transport: React.FC<TransportProps> = () => {
  const { token } = useAuth();
  const [motos, setMotos] = useState<Moto[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date()); // Pour forcer la mise à jour quotidienne

  const [showRevenuForm, setShowRevenuForm] = useState<{ visible: boolean; motoId: string | null }>({
    visible: false,
    motoId: null,
  });
  const [showPanneForm, setShowPanneForm] = useState<{ visible: boolean; motoId: string | null }>({
    visible: false,
    motoId: null,
  });
  const [showAddMotoForm, setShowAddMotoForm] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());
  const [collapsedLocations, setCollapsedLocations] = useState<Set<string>>(new Set());

  const [revenue, setRevenue] = useState<number>(0);
  const [revenueDate, setRevenueDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [panne, setPanne] = useState<string>("");
  const [panneCost, setPanneCost] = useState<number>(0);
  const [panneDate, setPanneDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [editingMoto, setEditingMoto] = useState<Moto | null>(null);
  const [editingWeeklyRevenue, setEditingWeeklyRevenue] = useState<number>(0);
  const [editingWorkedAmount, setEditingWorkedAmount] = useState<number>(0);
  const [editingPanne, setEditingPanne] = useState<string>("");
  const [editingPanneCost, setEditingPanneCost] = useState<number>(0);
  const [expandedMotos, setExpandedMotos] = useState<Set<string>>(new Set());
  const [newMoto, setNewMoto] = useState<Partial<Moto> & { alreadyWorked?: number }>({
    name: "",
    dailyRate: 0,
    daysPerWeek: 0,
    investment: 0,
    alreadyWorked: 0,
    driverName: "",
    location: "",
    purchaseDate: new Date().toISOString().slice(0, 10),
    status: "Active",
  });

  // Charger les motos depuis l'API
  useEffect(() => {
    if (!token) return;
    const loadMotos = async () => {
      try {
        const data = await motoAPI.getAll() as MotoFromAPI[];
        // Convertir les données de l'API au format frontend
        const formattedMotos: Moto[] = data.map((m) => ({
          id: m._id || m.id || "",
          name: m.name,
          dailyRate: m.dailyRate,
          daysPerWeek: m.daysPerWeek,
          investment: m.investment,
          driverName: m.driverName,
          location: m.location || "Non spécifié",
          type: m.type || "deux_pneus",
          purchaseDate: m.purchaseDate ? new Date(m.purchaseDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
          status: m.status || "Active",
          weeklyRevenueHistory: m.weeklyRevenueHistory || [],
          weeklyRevenueDates: m.weeklyRevenueDates || [],
          weeklyPanneHistory: m.weeklyPanneHistory || [],
          weeklyPanneCostHistory: m.weeklyPanneCostHistory || [],
          weeklyPanneDates: m.weeklyPanneDates || [],
          hidden: m.hidden || false,
          totalWorkedAmount: m.totalWorkedAmount || 0,
        }));
        setMotos(formattedMotos);
      } catch (error) {
        console.error("Erreur lors du chargement des motos:", error);
      }
    };
    loadMotos();
  }, [token]);

  // Mettre à jour la date chaque jour pour forcer le recalcul des périodes
  useEffect(() => {
    const updateDate = () => {
      setCurrentDate(new Date());
    };
    // Mettre à jour immédiatement
    updateDate();
    // Mettre à jour chaque jour à minuit
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    const msUntilMidnight = tomorrow.getTime() - now.getTime();

    const timeoutId = setTimeout(() => {
      updateDate();
      // Ensuite, mettre à jour toutes les 24 heures
      const intervalId = setInterval(updateDate, 24 * 60 * 60 * 1000);

      return () => clearInterval(intervalId);
    }, msUntilMidnight);

    return () => clearTimeout(timeoutId);
  }, []);

  // Supprimer la dernière transaction de tous les tricycles (une seule fois)
  useEffect(() => {
    if (!token || motos.length === 0) return;

    const deleteKey = 'lastTricycleTransactionDeleted';
    const hasDeleted = localStorage.getItem(deleteKey);

    if (!hasDeleted) {
      const deleteLastTricycleTransaction = async () => {
        try {
          const tricycles = motos.filter(m => m.type === "tricycle" && !m.hidden);
          
          if (tricycles.length === 0) {
            localStorage.setItem(deleteKey, 'true');
            return;
          }

          const updatePromises = tricycles.map(async (tricycle) => {
            // Trouver la dernière transaction (revenu ou panne la plus récente)
            let lastRevenueDate: Date | null = null;
            let lastRevenueIndex = -1;
            let lastPanneDate: Date | null = null;
            let lastPanneIndex = -1;

            // Trouver le dernier revenu
            if (tricycle.weeklyRevenueHistory && tricycle.weeklyRevenueHistory.length > 0) {
              if (tricycle.weeklyRevenueDates && tricycle.weeklyRevenueDates.length > 0) {
                // Utiliser les dates réelles
                tricycle.weeklyRevenueDates.forEach((dateStr, idx) => {
                  const date = new Date(dateStr);
                  if (!lastRevenueDate || date > lastRevenueDate) {
                    lastRevenueDate = date;
                    lastRevenueIndex = idx;
                  }
                });
              } else {
                // Pas de dates, prendre le dernier élément
                lastRevenueIndex = tricycle.weeklyRevenueHistory.length - 1;
              }
            }

            // Trouver la dernière panne
            if (tricycle.weeklyPanneDates && tricycle.weeklyPanneDates.length > 0) {
              tricycle.weeklyPanneDates.forEach((dateStr, idx) => {
                const date = new Date(dateStr);
                if (!lastPanneDate || date > lastPanneDate) {
                  lastPanneDate = date;
                  lastPanneIndex = idx;
                }
              });
            }

            // Déterminer quelle transaction est la plus récente
            let isRevenue = false;
            let indexToRemove = -1;

            if (lastRevenueDate && lastPanneDate) {
              if (lastRevenueDate >= lastPanneDate) {
                isRevenue = true;
                indexToRemove = lastRevenueIndex;
              } else {
                isRevenue = false;
                indexToRemove = lastPanneIndex;
              }
            } else if (lastRevenueDate) {
              isRevenue = true;
              indexToRemove = lastRevenueIndex;
            } else if (lastPanneDate) {
              isRevenue = false;
              indexToRemove = lastPanneIndex;
            } else if (tricycle.weeklyRevenueHistory && tricycle.weeklyRevenueHistory.length > 0) {
              // Pas de dates, supprimer le dernier revenu par défaut
              isRevenue = true;
              indexToRemove = tricycle.weeklyRevenueHistory.length - 1;
            }

            if (indexToRemove === -1) {
              return tricycle; // Rien à supprimer
            }

            // Créer les nouveaux tableaux sans la dernière transaction
            let updatedRevenueHistory = [...tricycle.weeklyRevenueHistory];
            let updatedRevenueDates = [...(tricycle.weeklyRevenueDates || [])];
            let updatedPanneHistory = [...tricycle.weeklyPanneHistory];
            let updatedPanneCostHistory = [...(tricycle.weeklyPanneCostHistory || [])];
            let updatedPanneDates = [...(tricycle.weeklyPanneDates || [])];

            if (isRevenue) {
              // Supprimer le dernier revenu
              if (indexToRemove >= 0 && indexToRemove < updatedRevenueHistory.length) {
                updatedRevenueHistory.splice(indexToRemove, 1);
                if (updatedRevenueDates.length > indexToRemove) {
                  updatedRevenueDates.splice(indexToRemove, 1);
                }
                // Supprimer aussi la panne correspondante si elle existe au même index
                if (updatedPanneHistory.length > indexToRemove) {
                  updatedPanneHistory.splice(indexToRemove, 1);
                }
                if (updatedPanneCostHistory.length > indexToRemove) {
                  updatedPanneCostHistory.splice(indexToRemove, 1);
                }
                if (updatedPanneDates.length > indexToRemove) {
                  updatedPanneDates.splice(indexToRemove, 1);
                }
              }
            } else {
              // Supprimer la dernière panne
              if (indexToRemove >= 0 && indexToRemove < updatedPanneDates.length) {
                updatedPanneDates.splice(indexToRemove, 1);
                if (updatedPanneHistory.length > indexToRemove) {
                  updatedPanneHistory.splice(indexToRemove, 1);
                }
                if (updatedPanneCostHistory.length > indexToRemove) {
                  updatedPanneCostHistory.splice(indexToRemove, 1);
                }
              }
            }

            const updatedMoto = {
              ...tricycle,
              weeklyRevenueHistory: updatedRevenueHistory,
              weeklyRevenueDates: updatedRevenueDates,
              weeklyPanneHistory: updatedPanneHistory,
              weeklyPanneCostHistory: updatedPanneCostHistory,
              weeklyPanneDates: updatedPanneDates,
            };

            await motoAPI.update(tricycle.id, updatedMoto);
            return updatedMoto;
          });

          const updatedMotos = await Promise.all(updatePromises);
          
          // Mettre à jour les tricycles dans l'état
          setMotos(prev => prev.map(m => {
            const updated = updatedMotos.find(um => um.id === m.id);
            return updated || m;
          }));

          localStorage.setItem(deleteKey, 'true');
          console.log(`✅ Dernière transaction supprimée pour ${tricycles.length} tricycle(s)`);
        } catch (error) {
          console.error("Erreur lors de la suppression de la dernière transaction des tricycles:", error);
        }
      };

      deleteLastTricycleTransaction();
    }
  }, [motos, token]);

  // Réinitialiser automatiquement l'historique des revenus chaque lundi (dimanche soir)
  useEffect(() => {
    if (!token || motos.length === 0) return;

    const checkAndResetHistory = async () => {
      const now = new Date();
      const dayOfWeek = now.getDay(); // 0 = dimanche, 1 = lundi, etc.
      const hour = now.getHours();

      // Vérifier si c'est lundi (1) ou dimanche soir après 23h (0 après 23h)
      const isMonday = dayOfWeek === 1;
      const isSundayNight = dayOfWeek === 0 && hour >= 23;

      // Vérifier si on a déjà réinitialisé aujourd'hui
      const lastResetKey = 'lastRevenueHistoryReset';
      const lastResetDate = localStorage.getItem(lastResetKey);
      const today = new Date().toISOString().split('T')[0]; // Format YYYY-MM-DD

      // Réinitialiser aujourd'hui (première fois) ou chaque lundi/dimanche soir
      if (lastResetDate !== today && (isMonday || isSundayNight)) {
        try {
          // Réinitialiser l'historique des revenus et pannes de toutes les motos
          const updatePromises = motos.map(async (moto) => {
            const updatedMoto = {
              ...moto,
              weeklyRevenueHistory: [],
              weeklyRevenueDates: [],
              weeklyPanneHistory: [],
              weeklyPanneCostHistory: [],
              weeklyPanneDates: [],
            };
            await motoAPI.update(moto.id, updatedMoto);
            return updatedMoto;
          });

          const updatedMotos = await Promise.all(updatePromises);
          setMotos(updatedMotos);

          // Enregistrer la date de réinitialisation
          localStorage.setItem(lastResetKey, today);
        } catch (error) {
          console.error("Erreur lors de la réinitialisation automatique de l'historique:", error);
        }
      }
    };

    // Réinitialiser l'historique aujourd'hui - supprimer toutes les transactions, garder seulement l'inscription
    const resetHistoryKey = 'historyResetToday';
    const hasResetToday = localStorage.getItem(resetHistoryKey);
    const today = new Date().toISOString().split('T')[0];

    if (!hasResetToday) {
      const resetNow = async () => {
        try {
          // Supprimer toutes les transactions de l'historique pour toutes les motos
          // L'inscription (purchaseDate) est conservée car elle n'est pas dans l'historique
          const updatePromises = motos.map(async (moto) => {
            const updatedMoto = {
              ...moto,
              weeklyRevenueHistory: [],
              weeklyRevenueDates: [],
              weeklyPanneHistory: [],
              weeklyPanneCostHistory: [],
              weeklyPanneDates: [],
            };
            await motoAPI.update(moto.id, updatedMoto);
            return updatedMoto;
          });

          const updatedMotos = await Promise.all(updatePromises);
          setMotos(updatedMotos);
          // Marquer comme effectué pour aujourd'hui
          localStorage.setItem(resetHistoryKey, today);
        } catch (error) {
          console.error("Erreur lors de la réinitialisation de l'historique:", error);
        }
      };
      resetNow();
    }

    // Vérifier toutes les heures pour détecter le passage au lundi
    const interval = setInterval(checkAndResetHistory, 60 * 60 * 1000); // Toutes les heures
    return () => clearInterval(interval);
  }, [motos, token]);

  // Statistiques
  const visibleMotos = useMemo(() => motos.filter(m => !m.hidden), [motos]);
  const totalActive = useMemo(() => visibleMotos.filter(m => m.status === "Active").length, [visibleMotos]);
  const totalInactive = useMemo(() => visibleMotos.filter(m => m.status === "Inactive").length, [visibleMotos]);

  // Statistiques par localisation et type
  const motosStatsByLocationAndType = useMemo(() => {
    const stats = {
      pita: {
        tvs125: { active: 0, inactive: 0, total: 0 },
        tricycle: { active: 0, inactive: 0, total: 0 }
      },
      conakry: {
        tvs125: { active: 0, inactive: 0, total: 0 },
        tricycle: { active: 0, inactive: 0, total: 0 }
      },
      other: {
        tvs125: { active: 0, inactive: 0, total: 0 },
        tricycle: { active: 0, inactive: 0, total: 0 }
      }
    };

    visibleMotos.forEach(moto => {
      const location = (moto.location || "Non spécifié").toLowerCase();
      const isTricycle = moto.type === "tricycle";
      const isActive = moto.status === "Active";
      
      let locationKey: "pita" | "conakry" | "other";
      if (location.includes("pita")) {
        locationKey = "pita";
      } else if (location.includes("conakry")) {
        locationKey = "conakry";
      } else {
        locationKey = "other";
      }

      const typeKey = isTricycle ? "tricycle" : "tvs125";
      stats[locationKey][typeKey].total++;
      if (isActive) {
        stats[locationKey][typeKey].active++;
      } else {
        stats[locationKey][typeKey].inactive++;
      }
    });

    return stats;
  }, [visibleMotos]);

  // Calculer la moto la plus performante basé sur le ROI et la plus récente basé sur la date d'achat
  const { mostPerformant, mostRecent } = useMemo(() => {
    if (visibleMotos.length === 0) return { mostPerformant: null, mostRecent: null };

    const motosWithROI = visibleMotos.map(moto => {
      const historyRevenue = moto.weeklyRevenueHistory.reduce((a, b) => a + b, 0);
      const totalRevenue = historyRevenue + (moto.totalWorkedAmount || 0);
      const totalPanneCost = moto.weeklyPanneCostHistory
        ? moto.weeklyPanneCostHistory.reduce((sum, cost) => sum + (cost || 0), 0)
        : 0;
      const profit = totalRevenue - moto.investment - totalPanneCost;
      const roi = moto.investment > 0 ? (profit / moto.investment) * 100 : 0;

      return { moto, roi, profit };
    });

    const sortedByROI = [...motosWithROI].sort((a, b) => b.roi - a.roi);

    // Trouver la moto la plus récente (dernière achetée)
    // D'abord, chercher spécifiquement "ktsb 06" ou une moto se terminant par "06"
    let mostRecentMoto = visibleMotos.find(m =>
      m.name.toLowerCase().includes('ktsb 06') ||
      m.name.toLowerCase().endsWith(' 06') ||
      m.name.toLowerCase().includes('06') && m.name.toLowerCase().includes('ktsb')
    );

    // Si "ktsb 06" n'est pas trouvée, utiliser la date d'achat ou l'ID comme critère
    if (!mostRecentMoto) {
      // Trier toutes les motos par date d'achat (plus récent en premier)
      // Si les dates sont égales ou invalides, utiliser l'ID (généralement incrémental dans MongoDB)
      const sortedByDate = [...visibleMotos].sort((a, b) => {
        try {
          const dateA = new Date(a.purchaseDate).getTime();
          const dateB = new Date(b.purchaseDate).getTime();

          // Si les deux dates sont valides et différentes, trier par date
          if (!isNaN(dateA) && !isNaN(dateB) && dateA !== dateB) {
            return dateB - dateA; // Plus récent en premier
          }

          // Sinon, utiliser l'ID comme critère (les IDs MongoDB sont généralement incrémentaux)
          // Comparer les IDs comme strings pour avoir un ordre déterministe
          return b.id.localeCompare(a.id);
        } catch {
          // En cas d'erreur, utiliser l'ID
          return b.id.localeCompare(a.id);
        }
      });

      mostRecentMoto = sortedByDate[0];
    }

    const mostRecentWithROI = mostRecentMoto
      ? motosWithROI.find(m => m.moto.id === mostRecentMoto!.id)
      : null;

    return {
      mostPerformant: sortedByROI[0] || null,
      mostRecent: mostRecentWithROI || null,
    };
  }, [visibleMotos]);

  // Revenu journalier total (somme des tarifs journaliers de toutes les motos actives)
  const totalDailyRevenue = useMemo(() => {
    return visibleMotos
      .filter(m => m.status === "Active")
      .reduce((sum, m) => sum + m.dailyRate, 0);
  }, [visibleMotos]);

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

  // Calculer le début et la fin de la semaine dernière (lundi au dimanche précédent)
  // Utilisé pour calculer les revenus/pannes de la semaine dernière qui se réinitialise chaque dimanche soir
  const getLastWeekBounds = useCallback((date: Date) => {
    const currentWeek = getWeekBounds(date);
    // La semaine dernière commence 7 jours avant le lundi de cette semaine
    const lastWeekMonday = new Date(currentWeek.start);
    lastWeekMonday.setDate(currentWeek.start.getDate() - 7);
    lastWeekMonday.setHours(0, 0, 0, 0);

    // Le dimanche de la semaine dernière est 6 jours après le lundi
    const lastWeekSunday = new Date(lastWeekMonday);
    lastWeekSunday.setDate(lastWeekMonday.getDate() + 6);
    lastWeekSunday.setHours(23, 59, 59, 999);

    return { start: lastWeekMonday, end: lastWeekSunday };
  }, []);

  // Revenu total de la semaine dernière (lundi au dimanche précédent)
  // Pour les tricycles : semaine en cours (lundi actuel au dimanche prochain)
  // Pour les autres : semaine dernière (lundi au dimanche précédent)
  // Se réinitialise automatiquement chaque dimanche à 0H (quand on passe au lundi)
  const totalWeeklyProfit = useMemo(() => {
    const now = currentDate;
    const startDate = new Date('2025-12-01');
    const lastWeekBounds = getLastWeekBounds(now);
    const currentWeekBounds = getWeekBounds(now);

    return visibleMotos.reduce((sum, moto) => {
      if (moto.weeklyRevenueHistory.length === 0) return sum;

      // Pour les tricycles : utiliser la semaine en cours
      // Pour les autres : utiliser la semaine dernière
      const isTricycle = moto.type === "tricycle";
      let weekStart: Date;
      let weekEnd: Date;

      if (isTricycle) {
        // Semaine en cours pour les tricycles
        weekStart = currentWeekBounds.start;
        weekEnd = currentWeekBounds.end;
      } else {
        // Semaine dernière pour les autres
        weekStart = lastWeekBounds.start < startDate ? startDate : lastWeekBounds.start;
        weekEnd = lastWeekBounds.end;
      }

      // Filtrer les revenus selon la période appropriée
      const weekRevenues = moto.weeklyRevenueHistory.filter((_, idx) => {
        let revenueDate: Date;
        if (!moto.weeklyRevenueDates || !moto.weeklyRevenueDates[idx]) {
          const purchaseDate = new Date(moto.purchaseDate);
          revenueDate = new Date(purchaseDate);
          revenueDate.setDate(purchaseDate.getDate() + ((idx + 1) * 7));
        } else {
          revenueDate = new Date(moto.weeklyRevenueDates[idx]);
        }
        revenueDate.setHours(0, 0, 0, 0);

        // Vérifier que la date est dans la période appropriée
        return revenueDate >= weekStart && revenueDate <= weekEnd;
      });

      // Somme des revenus
      return sum + weekRevenues.reduce((a, b) => a + b, 0);
    }, 0);
  }, [visibleMotos, currentDate, getLastWeekBounds]);

  // Revenu total hebdomadaire (calculé automatiquement : tarif journalier × jours par semaine)
  const totalWeeklyRevenue = useMemo(() => {
    const activeMotos = visibleMotos.filter(m => m.status === "Active");

    // Calculer le revenu total automatiquement : tarif journalier × jours par semaine pour chaque moto active
    const total = activeMotos.reduce((sum, moto) => {
      // S'assurer que les valeurs sont valides et numériques
      const dailyRate = Number(moto.dailyRate) || 0;
      const daysPerWeek = Number(moto.daysPerWeek) || 0;
      const weeklyRevenue = dailyRate * daysPerWeek;

      // Log de débogage pour chaque moto
      console.log(`📊 ${moto.name} (${moto.type === "tricycle" ? "Tricycle" : "TVS-125"}): ${dailyRate.toLocaleString()} GNF/jour × ${daysPerWeek} jours = ${weeklyRevenue.toLocaleString()} GNF/semaine`);

      return sum + weeklyRevenue;
    }, 0);

    // Log du total
    console.log(`💰 Revenu hebdomadaire total: ${total.toLocaleString()} GNF (${activeMotos.length} moto(s) active(s))`);

    return total;
  }, [visibleMotos]);

  const totalInvestment = useMemo(() => visibleMotos.reduce((sum, m) => sum + m.investment, 0), [visibleMotos]);

  // Calcul du ROI total (Retour sur Investissement)
  const totalROI = useMemo(() => {
    if (totalInvestment === 0) return {
      percentage: 0,
      amount: 0,
      totalRevenue: 0,
      totalPanneCost: 0
    };

    // Calculer les revenus totaux (historique + montant déjà travaillé)
    const totalRevenue = visibleMotos.reduce((sum, moto) => {
      const historyRevenue = moto.weeklyRevenueHistory.reduce((a, b) => a + b, 0);
      const workedAmount = moto.totalWorkedAmount || 0;
      return sum + historyRevenue + workedAmount;
    }, 0);

    // Calculer les coûts totaux des pannes
    const totalPanneCost = visibleMotos.reduce((sum, moto) => {
      if (moto.weeklyPanneCostHistory && moto.weeklyPanneCostHistory.length > 0) {
        const motoPanneCost = moto.weeklyPanneCostHistory.reduce((a, b) => a + (b || 0), 0);
        return sum + motoPanneCost;
      }
      return sum;
    }, 0);

    // Profit total = Revenus - Investissement - Coûts des pannes
    const totalProfit = totalRevenue - totalInvestment - totalPanneCost;

    // ROI en pourcentage
    const roiPercentage = (totalProfit / totalInvestment) * 100;

    return {
      percentage: roiPercentage,
      amount: totalProfit,
      totalRevenue: totalRevenue,
      totalPanneCost: totalPanneCost
    };
  }, [visibleMotos, totalInvestment]);

  // Calculer les dates de début et de fin d'investissement
  const investmentDates = useMemo(() => {
    if (visibleMotos.length === 0) {
      return { firstDate: null, lastDate: null };
    }

    const dates = visibleMotos
      .map(m => new Date(m.purchaseDate))
      .filter(date => !isNaN(date.getTime()))
      .sort((a, b) => a.getTime() - b.getTime());

    // Date de fin fixée au 23 novembre 2025
    const lastPurchaseDate = new Date('2025-11-23');

    return {
      firstDate: dates.length > 0 ? dates[0] : null,
      lastDate: lastPurchaseDate,
    };
  }, [visibleMotos]);

  // Analyse mensuelle - Calcul dynamique du mois actuel
  const now = currentDate;


  // Pannes total de la semaine dernière (lundi au dimanche précédent)
  // Pour les tricycles : semaine en cours (lundi actuel au dimanche prochain)
  // Pour les autres : semaine dernière (lundi au dimanche précédent)
  // Se réinitialise automatiquement chaque dimanche à 0H (quand on passe au lundi)
  const lastWeekPanneTotal = useMemo(() => {
    const now = currentDate;
    const startDate = new Date('2025-12-01');
    const lastWeekBounds = getLastWeekBounds(now);
    const currentWeekBounds = getWeekBounds(now);

    return visibleMotos.reduce((sum, moto) => {
      // Vérifier s'il y a des pannes à traiter
      if (!moto.weeklyPanneHistory || moto.weeklyPanneHistory.length === 0) return sum;
      // Ne pas exclure si weeklyPanneCostHistory est vide ou undefined, on vérifiera individuellement

      // Pour les tricycles : utiliser la semaine en cours
      // Pour les autres : utiliser la semaine dernière
      const isTricycle = moto.type === "tricycle";
      let weekStart: Date;
      let weekEnd: Date;

      if (isTricycle) {
        // Semaine en cours pour les tricycles
        weekStart = currentWeekBounds.start;
        weekEnd = currentWeekBounds.end;
      } else {
        // Semaine dernière pour les autres
        weekStart = lastWeekBounds.start < startDate ? startDate : lastWeekBounds.start;
        weekEnd = lastWeekBounds.end;
      }

      // Filtrer les pannes selon la période appropriée
      // Itérer sur weeklyPanneHistory pour s'assurer de capturer toutes les pannes
      let weekPanneCost = 0;
      moto.weeklyPanneHistory.forEach((panneDesc, idx) => {
        // Récupérer le coût correspondant (peut être 0 ou undefined)
        const cost = moto.weeklyPanneCostHistory && moto.weeklyPanneCostHistory[idx] 
          ? moto.weeklyPanneCostHistory[idx] 
          : 0;
        
        // Ignorer les pannes sans coût
        if (!cost || cost === 0) return;
        
        let panneDate: Date;
        // PRIORITÉ : weeklyPanneDates (pour pannes ajoutées séparément) > weeklyRevenueDates > calcul par défaut
        if (moto.weeklyPanneDates && moto.weeklyPanneDates[idx]) {
          // Utiliser la date spécifique de la panne
          // Si c'est une string ISO, extraire juste la date (YYYY-MM-DD) pour éviter les problèmes de fuseau horaire
          const dateStr = moto.weeklyPanneDates[idx];
          if (dateStr.includes('T')) {
            // C'est une date ISO, extraire juste la partie date
            panneDate = new Date(dateStr.split('T')[0] + 'T00:00:00');
          } else {
            // C'est déjà juste une date
            panneDate = new Date(dateStr + 'T00:00:00');
          }
        } else if (moto.weeklyRevenueDates && moto.weeklyRevenueDates[idx]) {
          // Si pas de date spécifique de panne, utiliser la date du revenu correspondant
          const dateStr = moto.weeklyRevenueDates[idx];
          if (dateStr.includes('T')) {
            panneDate = new Date(dateStr.split('T')[0] + 'T00:00:00');
          } else {
            panneDate = new Date(dateStr + 'T00:00:00');
          }
        } else {
          // Calcul par défaut : date d'achat + (idx + 1) semaines
          const purchaseDate = new Date(moto.purchaseDate);
          panneDate = new Date(purchaseDate);
          panneDate.setDate(purchaseDate.getDate() + ((idx + 1) * 7));
        }
        panneDate.setHours(0, 0, 0, 0);

        // Normaliser weekStart et weekEnd aussi pour comparaison cohérente
        const normalizedWeekStart = new Date(weekStart);
        normalizedWeekStart.setHours(0, 0, 0, 0);
        const normalizedWeekEnd = new Date(weekEnd);
        normalizedWeekEnd.setHours(0, 0, 0, 0);
        normalizedWeekEnd.setDate(normalizedWeekEnd.getDate() + 1); // Ajouter 1 jour pour inclure le dernier jour
        normalizedWeekEnd.setMilliseconds(-1); // Retirer 1ms pour avoir 23:59:59.999 du dernier jour

        // Comparer les timestamps pour une comparaison fiable
        const panneTimestamp = panneDate.getTime();
        const weekStartTimestamp = normalizedWeekStart.getTime();
        const weekEndTimestamp = normalizedWeekEnd.getTime();

        // Vérifier que la date est dans la période appropriée
        if (panneTimestamp >= weekStartTimestamp && panneTimestamp <= weekEndTimestamp) {
          weekPanneCost += cost || 0;
        }
      });

      // Ajouter les coûts de pannes
      return sum + weekPanneCost;
    }, 0);
  }, [visibleMotos, currentDate, getLastWeekBounds, getWeekBounds]);

  // Profit total de la semaine dernière (revenu - pannes)
  const lastWeekProfitTotal = useMemo(() => {
    return totalWeeklyProfit - lastWeekPanneTotal;
  }, [totalWeeklyProfit, lastWeekPanneTotal]);

  // Fonction pour réduire/agrandir une section de type
  const toggleSection = (sectionKey: string) => {
    setCollapsedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(sectionKey)) {
        newSet.delete(sectionKey);
      } else {
        newSet.add(sectionKey);
      }
      return newSet;
    });
  };

  // Fonction pour réduire/agrandir une localisation
  const toggleLocation = (location: string) => {
    setCollapsedLocations(prev => {
      const newSet = new Set(prev);
      if (newSet.has(location)) {
        newSet.delete(location);
      } else {
        newSet.add(location);
      }
      return newSet;
    });
  };

  // Grouper et trier les motos selon le critère choisi
  const motosByLocationAndType = useMemo(() => {
    const grouped: { [location: string]: { [type: string]: Moto[] } } = {};
    visibleMotos.forEach(moto => {
      const location = moto.location || "Non spécifié";
      const type = moto.type || "deux_pneus";

      if (!grouped[location]) {
        grouped[location] = {};
      }
      if (!grouped[location][type]) {
        grouped[location][type] = [];
      }
      grouped[location][type].push(moto);
    });

    // Trier les motos dans chaque groupe par nom
    Object.keys(grouped).forEach(location => {
      Object.keys(grouped[location]).forEach(type => {
        grouped[location][type].sort((a, b) => a.name.localeCompare(b.name));
      });
    });

    // Trier les localisations et types
    const sorted: { [location: string]: { [type: string]: Moto[] } } = {};
    const sortedLocations = Object.keys(grouped).sort();

    sortedLocations.forEach(location => {
      sorted[location] = {};
      const sortedTypes = Object.keys(grouped[location]).sort((a, b) => {
        if (a === "deux_pneus" && b === "tricycle") return -1;
        if (a === "tricycle" && b === "deux_pneus") return 1;
        return a.localeCompare(b);
      });

      sortedTypes.forEach(type => {
        sorted[location][type] = grouped[location][type];
      });
    });

    return sorted;
  }, [visibleMotos]);

  const handleAddRevenue = async () => {
    if (!showRevenuForm.motoId) return;
    const moto = motos.find(m => m.id === showRevenuForm.motoId);
    if (!moto) return;

    try {
      // Utiliser la date sélectionnée par l'utilisateur ou la date actuelle
      const selectedDate = revenueDate ? new Date(revenueDate).toISOString() : new Date().toISOString();
      const updatedMoto = {
        ...moto,
        weeklyRevenueHistory: [...moto.weeklyRevenueHistory, revenue],
        weeklyRevenueDates: [...(moto.weeklyRevenueDates || []), selectedDate],
        weeklyPanneHistory: [...moto.weeklyPanneHistory, "Aucune"],
        weeklyPanneCostHistory: [...(moto.weeklyPanneCostHistory || []), 0],
        weeklyPanneDates: [...(moto.weeklyPanneDates || []), selectedDate],
        totalWorkedAmount: moto.totalWorkedAmount || 0,
      };
      await motoAPI.update(moto.id, updatedMoto);
      setMotos(prev =>
        prev.map(m =>
          m.id === showRevenuForm.motoId ? updatedMoto : m
        )
      );
      setShowRevenuForm({ visible: false, motoId: null });
      setRevenue(0);
      setRevenueDate(new Date().toISOString().slice(0, 10));
      setPanne("");
      setPanneCost(0);
    } catch (error) {
      console.error("Erreur lors de l'ajout du revenu:", error);
      console.error("Erreur lors de l'ajout du revenu:", error);
    }
  };

  const handleAddPanne = async () => {
    if (!showPanneForm.motoId || !panne.trim()) return;
    const moto = motos.find(m => m.id === showPanneForm.motoId);
    if (!moto) return;

    try {
      // Utiliser la date sélectionnée par l'utilisateur ou la date actuelle
      // S'assurer que la date est stockée au format ISO en préservant le jour exact (éviter les problèmes de fuseau horaire)
      let selectedDate: string;
      if (panneDate) {
        // Si panneDate est déjà au format YYYY-MM-DD, créer une date locale puis convertir en ISO
        // Cela garantit que la date reste la même même après conversion
        const dateParts = panneDate.split('-');
        if (dateParts.length === 3) {
          const year = parseInt(dateParts[0]);
          const month = parseInt(dateParts[1]) - 1; // Les mois commencent à 0 en JavaScript
          const day = parseInt(dateParts[2]);
          const localDate = new Date(year, month, day, 12, 0, 0); // Utiliser midi pour éviter les problèmes de fuseau horaire
          selectedDate = localDate.toISOString();
        } else {
          selectedDate = new Date(panneDate).toISOString();
        }
      } else {
        const now = new Date();
        selectedDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0).toISOString();
      }
      // Ajouter uniquement la panne, sans revenu de 0
      const updatedMoto = {
        ...moto,
        weeklyPanneHistory: [...moto.weeklyPanneHistory, panne],
        weeklyPanneCostHistory: [...(moto.weeklyPanneCostHistory || []), panneCost || 0],
        weeklyPanneDates: [...(moto.weeklyPanneDates || []), selectedDate],
        totalWorkedAmount: moto.totalWorkedAmount || 0,
      };
      await motoAPI.update(moto.id, updatedMoto);
      setMotos(prev =>
        prev.map(m =>
          m.id === showPanneForm.motoId ? updatedMoto : m
        )
      );
      setShowPanneForm({ visible: false, motoId: null });
      setPanne("");
      setPanneCost(0);
      setPanneDate(new Date().toISOString().slice(0, 10));
    } catch (error) {
      console.error("Erreur lors de l'ajout de la panne:", error);
    }
  };


  const toggleMotoDetails = (id: string) => {
    setExpandedMotos(prev => {
      const newSet = new Set(prev);
      const isExpanding = !newSet.has(id);
      
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      
      // Scroll automatique vers les détails quand on les ouvre
      if (isExpanding) {
        setTimeout(() => {
          const element = document.getElementById(`moto-details-${id}`);
          if (element) {
            element.scrollIntoView({ 
              behavior: 'smooth', 
              block: 'nearest',
              inline: 'nearest'
            });
          }
        }, 100);
      }
      
      return newSet;
    });
  };

  const toggleMotoStatus = async (id: string) => {
    const moto = motos.find(m => m.id === id);
    if (!moto) return;

    try {
      const newStatus: "Active" | "Inactive" = moto.status === "Active" ? "Inactive" : "Active";
      const updatedMoto: Moto = {
        ...moto,
        status: newStatus
      };
      await motoAPI.update(id, updatedMoto);
      setMotos(prev =>
        prev.map(m =>
          m.id === id ? updatedMoto : m
        )
      );
    } catch (error) {
      console.error("Erreur lors du changement de statut:", error);
      console.error("Erreur lors du changement de statut:", error);
    }
  };

  // Fonctions masquées - boutons modifier et supprimer désactivés
  /*
  const handleDeleteMoto = async (id: string) => {
    const moto = motos.find(m => m.id === id);
    if (!moto) return;

    // Confirmation avant suppression
    const confirmDelete = window.confirm(
      `Êtes-vous sûr de vouloir supprimer ${moto.name} (${moto.type === "tricycle" ? "Tricycle" : "TVS-125"}) ?\n\nCette action est irréversible.`
    );

    if (!confirmDelete) return;

    try {
      await motoAPI.delete(id);
      setMotos(prev => prev.filter(m => m.id !== id));
    } catch (error) {
      console.error("Erreur lors de la suppression:", error);
      alert("Erreur lors de la suppression de la moto/tricycle. Veuillez réessayer.");
    }
  };

  const handleEditMoto = (moto: Moto) => {
    setEditingMoto(moto);
    setEditingWeeklyRevenue(0);
    setEditingWorkedAmount(0);
    setEditingPanne("");
    setEditingPanneCost(0);
  };
  */

  const handleAddMoto = async () => {
    if (
      !newMoto.name ||
      !newMoto.driverName ||
      !newMoto.purchaseDate ||
      newMoto.dailyRate === 0 ||
      newMoto.daysPerWeek === 0 ||
      newMoto.investment === 0
    )
      return;

    const alreadyWorked = newMoto.alreadyWorked || 0;

    // Construire l'historique vide : pas de revenu hebdomadaire ajouté automatiquement lors de la création
    const revenueHistory: number[] = [];
    const revenueDates: string[] = [];
    const panneHistory: string[] = [];
    const panneCostHistory: number[] = [];
    const panneDates: string[] = [];

    const motoData = {
      name: newMoto.name,
      dailyRate: newMoto.dailyRate || 0,
      daysPerWeek: newMoto.daysPerWeek || 0,
      investment: newMoto.investment || 0,
      driverName: newMoto.driverName || "",
      location: newMoto.location || "Pita",
      type: newMoto.type || "deux_pneus",
      purchaseDate: newMoto.purchaseDate || new Date().toISOString().slice(0, 10),
      status: newMoto.status || "Active",
      weeklyRevenueHistory: revenueHistory,
      weeklyRevenueDates: revenueDates,
      weeklyPanneHistory: panneHistory,
      weeklyPanneCostHistory: panneCostHistory,
      weeklyPanneDates: panneDates,
      totalWorkedAmount: alreadyWorked, // Stocké séparément, pas dans l'historique
    };

    try {
      await motoAPI.create(motoData);

      // Recharger toutes les motos depuis l'API au lieu d'ajouter manuellement
      // Cela évite les problèmes d'affichage et garantit la synchronisation
      const data = await motoAPI.getAll() as MotoFromAPI[];
      const formattedMotos: Moto[] = data.map((m) => ({
        id: m._id || m.id || "",
        name: m.name,
        dailyRate: m.dailyRate,
        daysPerWeek: m.daysPerWeek,
        investment: m.investment,
        driverName: m.driverName,
        location: m.location || "Non spécifié",
        type: m.type || "deux_pneus",
        purchaseDate: m.purchaseDate ? new Date(m.purchaseDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
        status: m.status || "Active",
        weeklyRevenueHistory: m.weeklyRevenueHistory || [],
        weeklyRevenueDates: m.weeklyRevenueDates || [],
        weeklyPanneHistory: m.weeklyPanneHistory || [],
        weeklyPanneCostHistory: m.weeklyPanneCostHistory || [],
        weeklyPanneDates: m.weeklyPanneDates || [],
        totalWorkedAmount: m.totalWorkedAmount || 0,
        hidden: m.hidden || false,
      }));
      setMotos(formattedMotos);

      setNewMoto({
        name: "",
        dailyRate: 0,
        daysPerWeek: 0,
        investment: 0,
        alreadyWorked: 0,
        driverName: "",
        location: "Pita",
        type: "deux_pneus",
        purchaseDate: new Date().toISOString().slice(0, 10),
        status: "Active",
      });
      setShowAddMotoForm(false);
    } catch (error) {
      console.error("Erreur lors de l'ajout de la moto:", error);
      console.error("Erreur lors de l'ajout de la moto:", error);
    }
  };

  const handleUpdateMoto = async () => {
    if (!editingMoto) return;

    try {
      // Préserver l'historique existant - ne pas ajouter le montant déjà travaillé à l'historique
      let updatedRevenueHistory = [...editingMoto.weeklyRevenueHistory];
      let updatedRevenueDates = [...(editingMoto.weeklyRevenueDates || [])];
      let updatedPanneHistory = [...editingMoto.weeklyPanneHistory];
      let updatedPanneCostHistory = [...(editingMoto.weeklyPanneCostHistory || [])];
      let updatedPanneDates = [...(editingMoto.weeklyPanneDates || [])];
      const currentDate = new Date().toISOString();

      // Le montant déjà travaillé est stocké séparément, pas dans l'historique
      const totalWorkedAmount = editingWorkedAmount || editingMoto.totalWorkedAmount || 0;

      // Si un revenu hebdomadaire a été ajouté, l'ajouter à l'historique
      if (editingWeeklyRevenue > 0) {
        updatedRevenueHistory = [...updatedRevenueHistory, editingWeeklyRevenue];
        updatedRevenueDates = [...updatedRevenueDates, currentDate];
        updatedPanneHistory = [...updatedPanneHistory, editingPanne || "Aucune"];
        updatedPanneCostHistory = [...updatedPanneCostHistory, editingPanneCost || 0];
        updatedPanneDates = [...updatedPanneDates, currentDate];
      }

      // Préparer les données pour la sauvegarde
      const updatedData = {
        name: editingMoto.name,
        dailyRate: Number(editingMoto.dailyRate),
        daysPerWeek: Number(editingMoto.daysPerWeek),
        investment: Number(editingMoto.investment),
        driverName: editingMoto.driverName,
        location: editingMoto.location,
        type: editingMoto.type,
        purchaseDate: editingMoto.purchaseDate,
        status: editingMoto.status,
        weeklyRevenueHistory: updatedRevenueHistory,
        weeklyRevenueDates: updatedRevenueDates,
        weeklyPanneHistory: updatedPanneHistory,
        weeklyPanneCostHistory: updatedPanneCostHistory,
        weeklyPanneDates: updatedPanneDates,
        totalWorkedAmount: totalWorkedAmount, // Stocké séparément, pas dans l'historique
        hidden: editingMoto.hidden || false,
      };

      // Sauvegarder dans la base de données
      const savedMoto = await motoAPI.update(editingMoto.id, updatedData);

      // Formater la réponse pour l'interface
      const formattedMoto: Moto = {
        id: savedMoto._id || savedMoto.id,
        name: savedMoto.name,
        dailyRate: savedMoto.dailyRate,
        daysPerWeek: savedMoto.daysPerWeek,
        investment: savedMoto.investment,
        driverName: savedMoto.driverName,
        location: savedMoto.location || "Non spécifié",
        type: savedMoto.type || "deux_pneus",
        purchaseDate: savedMoto.purchaseDate ? new Date(savedMoto.purchaseDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
        status: savedMoto.status || "Active",
        weeklyRevenueHistory: savedMoto.weeklyRevenueHistory || [],
        weeklyRevenueDates: savedMoto.weeklyRevenueDates
          ? savedMoto.weeklyRevenueDates.map((d: string | Date) => typeof d === 'string' ? d : new Date(d).toISOString())
          : [],
        weeklyPanneHistory: savedMoto.weeklyPanneHistory || [],
        weeklyPanneCostHistory: savedMoto.weeklyPanneCostHistory || [],
        weeklyPanneDates: savedMoto.weeklyPanneDates || [],
        totalWorkedAmount: savedMoto.totalWorkedAmount || 0,
        hidden: savedMoto.hidden || false,
      };

      // Mettre à jour l'état local
      setMotos(prev =>
        prev.map(m =>
          m.id === editingMoto.id ? formattedMoto : m
        )
      );

      // Réinitialiser le formulaire
      setEditingMoto(null);
      setEditingWeeklyRevenue(0);
      setEditingWorkedAmount(0);
      setEditingPanne("");
      setEditingPanneCost(0);
    } catch (error) {
      console.error("Erreur lors de la mise à jour de la moto:", error);
      // Vous pouvez ajouter ici une notification d'erreur pour l'utilisateur si nécessaire
    }
  };

  const calculateROI = (moto: Moto): number => {
    if (moto.investment === 0) return 0;
    // Inclure le montant déjà travaillé dans le calcul du ROI
    const historyRevenue = moto.weeklyRevenueHistory.reduce((a, b) => a + b, 0);
    const totalRevenue = historyRevenue + (moto.totalWorkedAmount || 0);
    // Calculer le total des coûts de pannes
    const totalPanneCost = moto.weeklyPanneCostHistory
      ? moto.weeklyPanneCostHistory.reduce((sum, cost) => sum + (cost || 0), 0)
      : 0;
    // Le profit = revenus - investissement - coûts de pannes
    const profit = totalRevenue - moto.investment - totalPanneCost;
    return (profit / moto.investment) * 100;
  };

  const calculateRentabilityDate = (moto: Moto): { date: Date; months: number } => {
    // Inclure le montant déjà travaillé dans le calcul du reste
    const historyRevenue = moto.weeklyRevenueHistory.reduce((a, b) => a + b, 0);
    const totalRevenue = historyRevenue + (moto.totalWorkedAmount || 0);
    // Calculer le total des coûts de pannes
    const totalPanneCost = moto.weeklyPanneCostHistory
      ? moto.weeklyPanneCostHistory.reduce((sum, cost) => sum + (cost || 0), 0)
      : 0;
    // Le reste = investissement - revenus + coûts de pannes
    const remaining = Math.max(0, moto.investment - totalRevenue + totalPanneCost);

    // Si déjà rentabilisé, retourner la date actuelle
    if (remaining <= 0) {
      return { date: new Date(now), months: 0 };
    }

    // Calculer le revenu hebdomadaire moyen réel
    let weeklyRevenue = 0;
    if (moto.weeklyRevenueHistory.length > 0) {
      // Utiliser la moyenne des revenus hebdomadaires enregistrés
      weeklyRevenue = moto.weeklyRevenueHistory.reduce((a, b) => a + b, 0) / moto.weeklyRevenueHistory.length;
    }

    // Si pas de revenu enregistré, utiliser le revenu théorique
    if (weeklyRevenue === 0) {
      weeklyRevenue = moto.dailyRate * moto.daysPerWeek;
    }

    // Si toujours pas de revenu, retourner une date très lointaine
    if (weeklyRevenue === 0) {
      return { date: new Date(now.getFullYear() + 10, 0, 1), months: 999 };
    }

    // Calculer le nombre de semaines nécessaires
    const weeksNeeded = Math.ceil(remaining / weeklyRevenue);
    // Convertir en mois (approximation : 4.33 semaines par mois)
    const monthsNeeded = Math.ceil(weeksNeeded / 4.33);

    const rentabilityDate = new Date(now);
    rentabilityDate.setMonth(rentabilityDate.getMonth() + monthsNeeded);

    return { date: rentabilityDate, months: monthsNeeded };
  };

  const formatMonthYear = (date: Date): string => {
    const months = [
      "janvier",
      "février",
      "mars",
      "avril",
      "mai",
      "juin",
      "juillet",
      "août",
      "septembre",
      "octobre",
      "novembre",
      "décembre",
    ];
    return `${months[date.getMonth()]} ${date.getFullYear()}`;
  };

  return (
    <div className="flex min-h-screen w-full bg-gradient-to-br from-gray-900 via-gray-900 to-gray-950 text-gray-100">
      <main className="flex-1 w-full px-3 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-5 lg:py-6">
        {/* HEADER */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-4 sm:mb-5 lg:mb-6"
        >
          <div className="bg-gradient-to-br from-gray-800/80 via-gray-800/60 to-gray-800/80 rounded-xl sm:rounded-2xl p-4 sm:p-5 lg:p-6 mb-4 sm:mb-5 lg:mb-6 border border-gray-700/50 backdrop-blur-xl shadow-2xl shadow-black/20">
            {/* Titre centré avec logos */}
            <div className="text-center mb-4 sm:mb-5 lg:mb-6">
              <div className="flex items-center justify-center gap-2 sm:gap-3 lg:gap-4 mb-3 sm:mb-4">
                <div className="w-12 h-12 sm:w-16 sm:h-16 lg:w-20 lg:h-20 rounded-xl sm:rounded-2xl overflow-hidden bg-gradient-to-br from-cyan-500/20 to-cyan-600/10 flex items-center justify-center shadow-lg shadow-cyan-500/20 border border-cyan-500/30">
                  <img
                    src={mldBusinessLogo}
                    alt="MLD Business Logo"
                    className="w-full h-full object-cover"
                  />
                </div>
                <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-extrabold bg-gradient-to-r from-cyan-400 via-cyan-300 to-cyan-500 bg-clip-text text-transparent drop-shadow-lg px-2">
                  Gestion du Transport
                </h1>
                <div className="w-12 h-12 sm:w-16 sm:h-16 lg:w-20 lg:h-20 rounded-xl sm:rounded-2xl overflow-hidden bg-gradient-to-br from-cyan-500/20 to-cyan-600/10 flex items-center justify-center shadow-lg shadow-cyan-500/20 border border-cyan-500/30">
                  <img
                    src={logoImage}
                    alt="WhatsApp Logo"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <p className="text-xs sm:text-sm md:text-base text-gray-300 flex items-center justify-center gap-2 px-2">
                <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-cyan-400 rounded-full animate-pulse shadow-lg shadow-cyan-400/50"></span>
                <span className="text-center">Suivez vos motos et leur rentabilité en temps réel</span>
              </p>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              <motion.button
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowAddMotoForm(true)}
                className="bg-gradient-to-r from-cyan-400 to-cyan-500 text-gray-900 px-4 sm:px-5 lg:px-6 py-2 sm:py-2.5 lg:py-3 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold hover:from-cyan-500 hover:to-cyan-600 hover:shadow-xl hover:shadow-cyan-500/40 transition-all flex items-center gap-1.5 sm:gap-2 shadow-lg shadow-cyan-500/20 w-full sm:w-auto"
                aria-label="Ajouter une nouvelle moto"
              >
                <PlusIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="whitespace-nowrap">Ajouter une Moto</span>
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* STATISTIQUES */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-5 mb-4 sm:mb-5 lg:mb-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4, scale: 1.02 }}
            className="bg-gradient-to-br from-gray-800/95 to-gray-900/95 rounded-xl sm:rounded-2xl p-3 sm:p-4 lg:p-5 shadow-xl border border-gray-700/50 hover:border-cyan-400/40 transition-all backdrop-blur-xl group relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-cyan-400/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-2 sm:mb-3">
                <p className="text-[10px] sm:text-xs text-gray-400 uppercase tracking-wide font-semibold">Motos</p>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-gradient-to-br from-cyan-400/20 to-cyan-500/10 flex items-center justify-center group-hover:from-cyan-400/30 group-hover:to-cyan-500/20 transition-all shadow-lg">
                  <span className="text-base sm:text-lg">🏍️</span>
                </div>
              </div>
              <div className="space-y-1.5 sm:space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] sm:text-xs text-gray-300 font-medium">Actives:</span>
                  <p className="text-lg sm:text-xl lg:text-2xl font-extrabold text-cyan-400 drop-shadow-lg">{totalActive}</p>
                </div>
                <div className="flex justify-between items-center pt-1.5 sm:pt-2 border-t border-gray-700/50">
                  <span className="text-[10px] sm:text-xs text-gray-300 font-medium">Inactives:</span>
                  <p className="text-lg sm:text-xl lg:text-2xl font-extrabold text-gray-400">{totalInactive}</p>
                </div>
                
                {/* Pita */}
                {(motosStatsByLocationAndType.pita.tvs125.total > 0 || motosStatsByLocationAndType.pita.tricycle.total > 0) && (
                  <div className="pt-1.5 sm:pt-2 border-t border-gray-700/50">
                    <p className="text-[10px] sm:text-xs text-gray-400 font-semibold mb-1 sm:mb-1.5">📍 Pita:</p>
                    {motosStatsByLocationAndType.pita.tvs125.total > 0 && (
                      <div className="flex justify-between items-center text-[10px] sm:text-xs mb-0.5 sm:mb-1">
                        <span className="text-gray-400">🏍️ TVS-125:</span>
                        <span className="text-gray-300 font-medium">
                          {motosStatsByLocationAndType.pita.tvs125.active}/{motosStatsByLocationAndType.pita.tvs125.total}
                        </span>
                      </div>
                    )}
                    {motosStatsByLocationAndType.pita.tricycle.total > 0 && (
                      <div className="flex justify-between items-center text-[10px] sm:text-xs">
                        <span className="text-gray-400">🛺 Tricycle:</span>
                        <span className="text-gray-300 font-medium">
                          {motosStatsByLocationAndType.pita.tricycle.active}/{motosStatsByLocationAndType.pita.tricycle.total}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Conakry */}
                {(motosStatsByLocationAndType.conakry.tvs125.total > 0 || motosStatsByLocationAndType.conakry.tricycle.total > 0) && (
                  <div className="pt-1.5 sm:pt-2 border-t border-gray-700/50">
                    <p className="text-[10px] sm:text-xs text-gray-400 font-semibold mb-1 sm:mb-1.5">📍 Conakry:</p>
                    {motosStatsByLocationAndType.conakry.tvs125.total > 0 && (
                      <div className="flex justify-between items-center text-[10px] sm:text-xs mb-0.5 sm:mb-1">
                        <span className="text-gray-400">🏍️ TVS-125:</span>
                        <span className="text-gray-300 font-medium">
                          {motosStatsByLocationAndType.conakry.tvs125.active}/{motosStatsByLocationAndType.conakry.tvs125.total}
                        </span>
                      </div>
                    )}
                    {motosStatsByLocationAndType.conakry.tricycle.total > 0 && (
                      <div className="flex justify-between items-center text-[10px] sm:text-xs">
                        <span className="text-gray-400">🛺 Tricycle:</span>
                        <span className="text-gray-300 font-medium">
                          {motosStatsByLocationAndType.conakry.tricycle.active}/{motosStatsByLocationAndType.conakry.tricycle.total}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Autres localisations */}
                {(motosStatsByLocationAndType.other.tvs125.total > 0 || motosStatsByLocationAndType.other.tricycle.total > 0) && (
                  <div className="pt-1.5 sm:pt-2 border-t border-gray-700/50">
                    <p className="text-[10px] sm:text-xs text-gray-400 font-semibold mb-1 sm:mb-1.5">📍 Autres:</p>
                    {motosStatsByLocationAndType.other.tvs125.total > 0 && (
                      <div className="flex justify-between items-center text-[10px] sm:text-xs mb-0.5 sm:mb-1">
                        <span className="text-gray-400">🏍️ TVS-125:</span>
                        <span className="text-gray-300 font-medium">
                          {motosStatsByLocationAndType.other.tvs125.active}/{motosStatsByLocationAndType.other.tvs125.total}
                        </span>
                      </div>
                    )}
                    {motosStatsByLocationAndType.other.tricycle.total > 0 && (
                      <div className="flex justify-between items-center text-[10px] sm:text-xs">
                        <span className="text-gray-400">🛺 Tricycle:</span>
                        <span className="text-gray-300 font-medium">
                          {motosStatsByLocationAndType.other.tricycle.active}/{motosStatsByLocationAndType.other.tricycle.total}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {mostPerformant && (
                  <div className="flex justify-between items-center pt-1.5 sm:pt-2 border-t border-gray-700/50">
                    <span className="text-[10px] sm:text-xs text-gray-300 font-medium">⭐ Meilleure:</span>
                    <div className="text-right">
                      <p className="text-[10px] sm:text-xs font-bold text-green-400 truncate max-w-[100px] sm:max-w-none">{mostPerformant.moto.name}</p>
                      <p className="text-[10px] sm:text-xs text-gray-400">{mostPerformant.roi.toFixed(1)}%</p>
                    </div>
                  </div>
                )}
                {mostRecent && mostRecent.moto.id !== mostPerformant?.moto.id && (
                  <div className="flex justify-between items-center pt-1.5 sm:pt-2 border-t border-gray-700/50">
                    <span className="text-[10px] sm:text-xs text-gray-300 font-medium">🆕 Plus récente:</span>
                    <div className="text-right">
                      <p className="text-[10px] sm:text-xs font-bold text-blue-400 truncate max-w-[100px] sm:max-w-none">{mostRecent.moto.name}</p>
                      <p className="text-[10px] sm:text-xs text-gray-400">{mostRecent.roi.toFixed(1)}%</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            whileHover={{ y: -4, scale: 1.02 }}
            className="bg-gradient-to-br from-gray-800/95 to-gray-900/95 rounded-xl sm:rounded-2xl p-3 sm:p-4 lg:p-5 shadow-xl border border-gray-700/50 hover:border-green-400/40 transition-all backdrop-blur-xl group relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-green-400/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-2 sm:mb-3">
                <p className="text-[10px] sm:text-xs text-gray-400 uppercase tracking-wide font-semibold">Revenus</p>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-gradient-to-br from-green-400/20 to-green-500/10 flex items-center justify-center group-hover:from-green-400/30 group-hover:to-green-500/20 transition-all shadow-lg">
                  <span className="text-base sm:text-lg">💰</span>
                </div>
              </div>
              <div className="space-y-1.5 sm:space-y-2">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-[10px] sm:text-xs text-gray-300 font-medium">Journalier:</span>
                  <p className="text-base sm:text-lg lg:text-xl xl:text-2xl font-extrabold text-green-400 drop-shadow-lg text-right break-words">{totalDailyRevenue.toLocaleString()} GNF</p>
                </div>
                <div className="flex justify-between items-center pt-1.5 sm:pt-2 border-t border-gray-700/50 gap-2">
                  <span className="text-[10px] sm:text-xs text-gray-300 font-medium">Hebdomadaire:</span>
                  <p className="text-base sm:text-lg lg:text-xl xl:text-2xl font-extrabold text-green-400 drop-shadow-lg text-right break-words">{totalWeeklyRevenue.toLocaleString()} GNF</p>
                </div>
                <div className="flex justify-between items-center pt-1.5 sm:pt-2 border-t border-gray-700/50 gap-2">
                  <span className="text-[10px] sm:text-xs text-gray-300 font-medium">Mensuel:</span>
                  <p className="text-base sm:text-lg lg:text-xl xl:text-2xl font-extrabold text-green-400 drop-shadow-lg text-right break-words">{Math.round(totalWeeklyRevenue * 4.33).toLocaleString()} GNF</p>
                </div>
                <div className="flex justify-between items-center pt-1.5 sm:pt-2 border-t border-gray-700/50 gap-2">
                  <span className="text-[10px] sm:text-xs text-gray-300 font-medium">Annuel:</span>
                  <p className="text-base sm:text-lg lg:text-xl xl:text-2xl font-extrabold text-green-400 drop-shadow-lg text-right break-words">{Math.round(totalWeeklyRevenue * 4.33 * 12).toLocaleString()} GNF</p>
                </div>
              </div>
            </div>
          </motion.div>
          {/* Carte ROI Total */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            whileHover={{ y: -4, scale: 1.02 }}
            className="bg-gradient-to-br from-gray-800/95 to-gray-900/95 rounded-xl sm:rounded-2xl p-3 sm:p-4 lg:p-5 shadow-xl border border-gray-700/50 hover:border-green-400/40 transition-all backdrop-blur-xl group relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-green-400/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-2 sm:mb-3">
                <p className="text-[10px] sm:text-xs text-gray-400 uppercase tracking-wide font-semibold">ROI Total</p>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-gradient-to-br from-green-400/20 to-green-500/10 flex items-center justify-center group-hover:from-green-400/30 group-hover:to-green-500/20 transition-all shadow-lg">
                  <span className="text-base sm:text-lg">📊</span>
                </div>
              </div>
              <p className={`text-xl sm:text-2xl lg:text-3xl font-extrabold mb-1 sm:mb-2 drop-shadow-lg ${totalROI.percentage >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {totalROI.percentage >= 0 ? '+' : ''}{totalROI.percentage.toFixed(2)}%
              </p>
              <p className={`text-base sm:text-lg lg:text-xl font-bold mb-2 sm:mb-3 ${totalROI.amount >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {totalROI.amount >= 0 ? '+' : ''}{totalROI.amount.toLocaleString()} GNF
              </p>
              <div className="space-y-1 sm:space-y-1.5 mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-gray-700/50">
                <div className="flex justify-between items-center text-[10px] sm:text-xs gap-2">
                  <span className="text-gray-500">Revenus totaux:</span>
                  <span className="text-gray-300 font-medium text-right break-words">
                    {totalROI.totalRevenue.toLocaleString()} GNF
                  </span>
                </div>
                <div className="flex justify-between items-center text-[10px] sm:text-xs gap-2">
                  <span className="text-gray-500">Investissement:</span>
                  <span className="text-gray-300 font-medium text-right break-words">
                    {totalInvestment.toLocaleString()} GNF
                  </span>
                </div>
                <div className="flex justify-between items-center text-[10px] sm:text-xs pt-1 border-t border-gray-700/30 gap-2">
                  <span className="text-gray-400 font-semibold">Profit net:</span>
                  <span className={`font-bold text-right break-words ${totalROI.amount >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {totalROI.amount >= 0 ? '+' : ''}{totalROI.amount.toLocaleString()} GNF
                  </span>
                </div>
                {investmentDates.firstDate && investmentDates.lastDate && (
                  <>
                    <div className="flex justify-between items-center text-[10px] sm:text-xs pt-1.5 sm:pt-2 border-t border-gray-700/30 gap-2">
                      <span className="text-gray-500">Début:</span>
                      <span className="text-gray-300 font-medium text-right">
                        {investmentDates.firstDate.toLocaleDateString('fr-FR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric'
                        })}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[10px] sm:text-xs gap-2">
                      <span className="text-gray-500">Dernier achat:</span>
                      <span className="text-gray-300 font-medium text-right">
                        {investmentDates.lastDate.toLocaleDateString('fr-FR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric'
                        })}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        </div>

        {/* ANALYSE MENSUELLE */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-gradient-to-br from-gray-800/90 to-gray-900/90 rounded-xl sm:rounded-2xl p-4 sm:p-5 lg:p-6 shadow-2xl border border-gray-700/50 mb-4 sm:mb-5 lg:mb-6 backdrop-blur-xl"
        >
          <div className="flex items-center gap-2 sm:gap-3 lg:gap-4 mb-4 sm:mb-5 lg:mb-6">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-gradient-to-br from-cyan-400/20 to-cyan-500/10 flex items-center justify-center border border-cyan-400/30 shadow-lg">
              <span className="text-xl sm:text-2xl">📈</span>
            </div>
            <h2 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold bg-gradient-to-r from-cyan-400 via-cyan-300 to-cyan-500 bg-clip-text text-transparent drop-shadow-lg">
              Analyse des Revenus et Pannes de la semaine dernière
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-5">
            <motion.div
              whileHover={{ y: -4, scale: 1.02 }}
              className="bg-gradient-to-br from-green-500/15 to-green-600/10 rounded-xl sm:rounded-2xl p-4 sm:p-5 border border-green-500/30 shadow-xl backdrop-blur-sm relative overflow-hidden group"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-green-400/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <div className="relative z-10">
                <p className="text-[10px] sm:text-xs text-gray-300 mb-2 sm:mb-3 uppercase tracking-wide font-semibold">Revenu total de la semaine dernière</p>
                <p className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-green-400 drop-shadow-lg break-words">{totalWeeklyProfit.toLocaleString()} GNF</p>
              </div>
            </motion.div>
            <motion.div
              whileHover={{ y: -4, scale: 1.02 }}
              className="bg-gradient-to-br from-gray-700/40 to-gray-800/30 rounded-xl sm:rounded-2xl p-4 sm:p-5 border border-gray-600/40 shadow-xl backdrop-blur-sm relative overflow-hidden group"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-gray-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <div className="relative z-10">
                <p className="text-[10px] sm:text-xs text-gray-300 mb-2 sm:mb-3 uppercase tracking-wide font-semibold">Pannes total de la semaine dernière</p>
                <p className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-red-400 drop-shadow-lg break-words">{lastWeekPanneTotal.toLocaleString()} GNF</p>
              </div>
            </motion.div>
            <motion.div
              whileHover={{ y: -4, scale: 1.02 }}
              className="bg-gradient-to-br from-cyan-500/15 to-cyan-600/10 rounded-xl sm:rounded-2xl p-4 sm:p-5 border border-cyan-500/30 shadow-xl backdrop-blur-sm relative overflow-hidden group"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-400/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <div className="relative z-10">
                <p className="text-[10px] sm:text-xs text-gray-300 mb-2 sm:mb-3 uppercase tracking-wide font-semibold">Profit total de la semaine dernière</p>
                <p className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-cyan-400 drop-shadow-lg break-words">{lastWeekProfitTotal.toLocaleString()} GNF</p>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* MOTOS PAR LOCALISATION ET TYPE */}
        {Object.entries(motosByLocationAndType).map(([location, types]) => {
          const isLocationCollapsed = collapsedLocations.has(location);

          return (
            <motion.div
              key={location}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 sm:mb-6 lg:mb-8"
            >
              <div className="bg-gradient-to-r from-gray-800/60 to-gray-800/40 rounded-xl sm:rounded-2xl p-3 sm:p-4 lg:p-5 mb-3 sm:mb-4 lg:mb-5 border border-gray-700/50 backdrop-blur-sm shadow-lg">
                <button
                  onClick={() => toggleLocation(location)}
                  className="w-full flex items-center justify-between hover:bg-gray-700/30 rounded-lg sm:rounded-xl p-2 sm:p-3 transition-all duration-200"
                  aria-label={`${isLocationCollapsed ? 'Afficher' : 'Masquer'} les motos à ${location}`}
                >
                  <h2 className="text-base sm:text-lg md:text-xl lg:text-2xl font-bold bg-gradient-to-r from-cyan-400 to-cyan-300 bg-clip-text text-transparent flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                    <span className="text-lg sm:text-xl lg:text-2xl shrink-0">📍</span>
                    <span className="truncate">Motos à {location}</span>
                    <span className="px-2 sm:px-2.5 py-0.5 sm:py-1 bg-cyan-500/20 text-cyan-300 rounded-lg text-xs sm:text-sm font-bold border border-cyan-500/30 shrink-0">
                      {Object.values(types).flat().length}
                    </span>
                  </h2>
                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    {isLocationCollapsed ? (
                      <ChevronRightIcon className="w-5 h-5 sm:w-6 sm:h-6 text-gray-400" />
                    ) : (
                      <ChevronDownIcon className="w-5 h-5 sm:w-6 sm:h-6 text-gray-400" />
                    )}
                  </div>
                </button>
              </div>

              <AnimatePresence>
                {!isLocationCollapsed && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="overflow-hidden"
                  >
                    {Object.entries(types).map(([type, typeMotos]) => {
                      const sectionKey = `${location}-${type}`;
                      const isCollapsed = collapsedSections.has(sectionKey);

                      return (
                        <motion.div
                          key={sectionKey}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="mb-4 sm:mb-5 lg:mb-6"
                        >
                          <div className="bg-gray-800/40 rounded-lg sm:rounded-xl p-3 sm:p-4 mb-3 sm:mb-4 border border-gray-700/40 shadow-lg backdrop-blur-sm">
                            <button
                              onClick={() => toggleSection(sectionKey)}
                              className="w-full flex items-center justify-between hover:bg-gray-700/40 rounded-lg p-2 sm:p-3 transition-all group"
                              aria-label={`${isCollapsed ? 'Afficher' : 'Masquer'} les ${type === "deux_pneus" ? "TVS-125" : "Tricycles"}`}
                            >
                              <h3 className="text-sm sm:text-base md:text-lg font-semibold text-gray-200 flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                                <span className="text-lg sm:text-xl group-hover:scale-110 transition-transform shrink-0">
                                  {type === "deux_pneus" ? "🏍️" : "🛺"}
                                </span>
                                <span className="bg-gradient-to-r from-gray-200 to-gray-300 bg-clip-text text-transparent truncate">
                                  {type === "deux_pneus" ? "TVS-125" : "Tricycle"}
                                </span>
                                <span className="px-2 sm:px-2.5 py-0.5 sm:py-1 bg-gray-700/50 text-gray-300 rounded-lg text-xs sm:text-sm font-medium border border-gray-600/50 shrink-0">
                                  {typeMotos.length}
                                </span>
                              </h3>
                              {isCollapsed ? (
                                <ChevronRightIcon className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 group-hover:text-cyan-400 transition-colors shrink-0 ml-2" />
                              ) : (
                                <ChevronDownIcon className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 group-hover:text-cyan-400 transition-colors shrink-0 ml-2" />
                              )}
                            </button>
                          </div>

                          <AnimatePresence>
                            {!isCollapsed && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.3 }}
                                className="overflow-hidden"
                              >
                                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4 auto-rows-max">
                                  {typeMotos.map(moto => {
                                    // Calculs automatiques basés sur l'historique réel + montant déjà travaillé
                                    const historyRevenue = moto.weeklyRevenueHistory.reduce((a, b) => a + b, 0);
                                    const totalRevenue = historyRevenue + (moto.totalWorkedAmount || 0);
                                    // Calculer le total des coûts de pannes
                                    const totalPanneCost = moto.weeklyPanneCostHistory
                                      ? moto.weeklyPanneCostHistory.reduce((sum, cost) => sum + (cost || 0), 0)
                                      : 0;
                                    // Le reste = investissement - revenus + coûts de pannes
                                    const remaining = Math.max(0, moto.investment - totalRevenue + totalPanneCost);
                                    // Le profit = revenus - investissement - coûts de pannes
                                    const profit = totalRevenue - moto.investment - totalPanneCost;
                                    const roi = calculateROI(moto);
                                    const rentability = calculateRentabilityDate(moto);

                                    // Pour les tricycles : semaine en cours (lundi actuel au dimanche prochain)
                                    // Pour les autres : semaine dernière (lundi au dimanche précédent)
                                    const isTricycle = moto.type === "tricycle";
                                    let weekStart: Date;
                                    let weekEnd: Date;

                                    if (isTricycle) {
                                      // Semaine en cours pour les tricycles (lundi actuel au dimanche prochain)
                                      const currentWeekBounds = getWeekBounds(currentDate);
                                      weekStart = currentWeekBounds.start;
                                      weekEnd = currentWeekBounds.end;
                                    } else {
                                      // Semaine dernière pour les autres (lundi au dimanche précédent)
                                      const startDate = new Date('2025-12-01');
                                      const lastWeekBounds = getLastWeekBounds(currentDate);
                                      weekStart = lastWeekBounds.start < startDate ? startDate : lastWeekBounds.start;
                                      weekEnd = lastWeekBounds.end;
                                    }

                                    const lastWeekRevenue = moto.weeklyRevenueHistory.reduce((sum, rev, idx) => {
                                      let revenueDate: Date;
                                      if (moto.weeklyRevenueDates && moto.weeklyRevenueDates[idx]) {
                                        revenueDate = new Date(moto.weeklyRevenueDates[idx]);
                                      } else {
                                        // Si pas de date, utiliser la date d'achat + (idx + 1) semaines
                                        const purchaseDate = new Date(moto.purchaseDate);
                                        revenueDate = new Date(purchaseDate);
                                        revenueDate.setDate(purchaseDate.getDate() + ((idx + 1) * 7));
                                      }
                                      revenueDate.setHours(0, 0, 0, 0);

                                      // Vérifier si le revenu est dans la période appropriée
                                      if (revenueDate >= weekStart && revenueDate <= weekEnd) {
                                        return sum + rev;
                                      }
                                      return sum;
                                    }, 0);

                                    // Calculer les pannes selon le type de moto
                                    const lastWeekPanneDescriptions: string[] = [];
                                    let lastWeekPanneTotalCost = 0;

                                    moto.weeklyPanneHistory.forEach((panneDesc, idx) => {
                                      // Utiliser la même logique de date que pour les revenus
                                      // PRIORITÉ : weeklyPanneDates (pour pannes ajoutées séparément) > weeklyRevenueDates > calcul par défaut
                                      let panneDate: Date;
                                      if (moto.weeklyPanneDates && moto.weeklyPanneDates[idx]) {
                                        // Utiliser la date de la panne si elle existe (pour pannes ajoutées séparément)
                                        panneDate = new Date(moto.weeklyPanneDates[idx]);
                                      } else if (moto.weeklyRevenueDates && moto.weeklyRevenueDates[idx]) {
                                        // Sinon, utiliser la date du revenu correspondant
                                        panneDate = new Date(moto.weeklyRevenueDates[idx]);
                                      } else {
                                        // Sinon, calculer une date par défaut
                                        const purchaseDate = new Date(moto.purchaseDate);
                                        panneDate = new Date(purchaseDate);
                                        panneDate.setDate(purchaseDate.getDate() + ((idx + 1) * 7));
                                      }
                                      panneDate.setHours(0, 0, 0, 0);

                                      if (panneDate >= weekStart && panneDate <= weekEnd) {
                                        if (panneDesc && panneDesc !== "Aucune") {
                                          lastWeekPanneDescriptions.push(panneDesc);
                                          // Ajouter le coût de la panne
                                          const panneCost = moto.weeklyPanneCostHistory && moto.weeklyPanneCostHistory[idx]
                                            ? moto.weeklyPanneCostHistory[idx]
                                            : 0;
                                          lastWeekPanneTotalCost += panneCost;
                                        }
                                      }
                                    });

                                    // Afficher seulement le montant total en rouge et les noms en h3/h4
                                    const hasPannes = lastWeekPanneDescriptions.length > 0 && lastWeekPanneTotalCost > 0;

                                    // Calcul du pourcentage de récupération (éviter division par zéro)
                                    const recoveryPercentage = moto.investment > 0
                                      ? Math.min((totalRevenue / moto.investment) * 100, 100)
                                      : 0;

                                    return (
                                      <motion.div
                                        key={moto.id}
                                        id={`moto-card-${moto.id}`}
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        whileHover={{ scale: 1.03, y: -4 }}
                                        className={`bg-gradient-to-br from-gray-800/95 via-gray-800/90 to-gray-900/95 rounded-lg sm:rounded-xl p-3 sm:p-4 shadow-lg border border-gray-700/50 hover:border-cyan-500/50 hover:shadow-xl hover:shadow-cyan-500/10 transition-all duration-300 backdrop-blur-sm overflow-visible ${moto.status === "Inactive" ? "opacity-60 brightness-75" : ""
                                          }`}
                                      >
                                        {/* Header Moto */}
                                        <div className="flex items-start justify-between mb-3 sm:mb-4 pb-2 sm:pb-3 border-b border-gray-700/50 gap-2">
                                          <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                                            <div className="w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 rounded-lg sm:rounded-xl bg-gradient-to-br from-cyan-400/20 to-cyan-500/10 flex items-center justify-center text-xl sm:text-2xl lg:text-3xl border border-cyan-400/20 shadow-lg shrink-0">
                                              {moto.type === "tricycle" ? "🛺" : "🏍️"}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                              <h3 className="text-base sm:text-lg lg:text-xl font-bold bg-gradient-to-r from-cyan-400 to-cyan-300 bg-clip-text text-transparent mb-0.5 sm:mb-1 truncate">
                                                {moto.name}
                                              </h3>
                                              <p className="text-xs sm:text-sm text-gray-300 font-medium mb-1 sm:mb-1.5 truncate">{moto.driverName}</p>
                                              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                                                <span className="px-1.5 sm:px-2 py-0.5 sm:py-1 bg-gray-700/50 text-gray-300 rounded-md text-[10px] sm:text-xs font-medium border border-gray-600/50 whitespace-nowrap">
                                                  {moto.type === "tricycle" ? "Tricycle" : "TVS-125"}
                                                </span>
                                                <span className="px-1.5 sm:px-2 py-0.5 sm:py-1 bg-gray-700/50 text-gray-300 rounded-md text-[10px] sm:text-xs font-medium border border-gray-600/50 whitespace-nowrap">
                                                  {moto.location}
                                                </span>
                                              </div>
                                            </div>
                                          </div>
                                          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                                            <button
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                toggleMotoStatus(moto.id);
                                              }}
                                              className={`px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-semibold cursor-pointer transition-all hover:scale-105 whitespace-nowrap ${moto.status === "Active"
                                                ? "bg-green-500/20 text-green-400 hover:bg-green-500/30"
                                                : "bg-red-500/20 text-red-400 hover:bg-red-500/30"
                                                }`}
                                              title={`Cliquer pour passer à ${moto.status === "Active" ? "Inactive" : "Active"}`}
                                              aria-label={`Changer le statut de ${moto.name} à ${moto.status === "Active" ? "Inactive" : "Active"}`}
                                            >
                                              {moto.status}
                                            </button>
                                            <button
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                toggleMotoDetails(moto.id);
                                              }}
                                              className="p-1.5 sm:p-2 text-gray-400 hover:text-gray-200 transition"
                                              title={expandedMotos.has(moto.id) ? "Masquer les détails" : "Afficher les détails"}
                                              aria-label={expandedMotos.has(moto.id) ? "Masquer les détails" : "Afficher les détails"}
                                            >
                                              {expandedMotos.has(moto.id) ? (
                                                <ChevronUpIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                                              ) : (
                                                <ChevronDownIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                                              )}
                                            </button>
                                          </div>
                                        </div>

                                        {/* Revenu et Pannes Semaine */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 mb-3 sm:mb-4">
                                          <div className="bg-gradient-to-br from-green-500/10 to-green-600/5 rounded-lg sm:rounded-xl p-2.5 sm:p-3 border border-green-500/20">
                                            <p className="text-[10px] sm:text-xs text-gray-400 mb-1.5 sm:mb-2 uppercase tracking-wide font-medium">Revenu de la semaine dernière</p>
                                            <p className="text-base sm:text-lg font-bold text-green-400 break-words">{lastWeekRevenue.toLocaleString()} GNF</p>
                                          </div>
                                          <div className="bg-gradient-to-br from-gray-700/30 to-gray-800/20 rounded-lg sm:rounded-xl p-2.5 sm:p-3 border border-gray-600/30">
                                            <p className="text-[10px] sm:text-xs text-gray-400 mb-1.5 sm:mb-2 uppercase tracking-wide font-medium">Pannes de la semaine dernière</p>
                                            {hasPannes ? (
                                              <div>
                                                <p className="text-base sm:text-lg lg:text-xl font-bold text-red-500 mb-1 sm:mb-2 break-words">
                                                  {lastWeekPanneTotalCost.toLocaleString()} GNF
                                                </p>
                                                <div className="space-y-0.5 sm:space-y-1">
                                                  {lastWeekPanneDescriptions.map((desc, idx) => (
                                                    <h4 key={idx} className="text-xs sm:text-sm font-semibold text-gray-300 truncate" title={desc}>
                                                      {desc}
                                                    </h4>
                                                  ))}
                                                </div>
                                              </div>
                                            ) : (
                                              <p className="text-base sm:text-lg font-bold text-gray-300">Aucune</p>
                                            )}
                                          </div>
                                        </div>

                                        {/* Détails (affichés/masqués) */}
                                        {expandedMotos.has(moto.id) && (
                                          <motion.div
                                            id={`moto-details-${moto.id}`}
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: "auto" }}
                                            exit={{ opacity: 0, height: 0 }}
                                            transition={{ duration: 0.3 }}
                                            className="overflow-visible"
                                          >
                                            {/* Informations */}
                                            <div className="space-y-2 sm:space-y-2.5 mb-3 sm:mb-4">
                                              <div className="flex justify-between items-center p-2 sm:p-3 bg-gray-700/20 rounded-lg border border-gray-600/20 gap-2">
                                                <span className="text-xs sm:text-sm text-gray-400">Tarif/Jour:</span>
                                                <span className="text-xs sm:text-sm font-bold text-gray-200 text-right break-words">{moto.dailyRate.toLocaleString()} GNF</span>
                                              </div>
                                              <div className="flex justify-between items-center p-2 sm:p-3 bg-gray-700/20 rounded-lg border border-gray-600/20 gap-2">
                                                <span className="text-xs sm:text-sm text-gray-400">Jours/semaine:</span>
                                                <span className="text-xs sm:text-sm font-bold text-gray-200">{moto.daysPerWeek}</span>
                                              </div>
                                              <div className="flex justify-between items-center p-2 sm:p-3 bg-gray-700/20 rounded-lg border border-gray-600/20 gap-2">
                                                <span className="text-xs sm:text-sm text-gray-400">Investissement:</span>
                                                <span className="text-xs sm:text-sm font-bold text-cyan-400 text-right break-words">{moto.investment.toLocaleString()} GNF</span>
                                              </div>
                                              <div className="flex justify-between items-center p-2 sm:p-3 bg-gray-700/20 rounded-lg border border-gray-600/20 gap-2">
                                                <span className="text-xs sm:text-sm text-gray-400">Profit Cumulé:</span>
                                                <span className={`text-xs sm:text-sm font-bold text-right break-words ${profit >= 0 ? "text-green-400" : "text-red-400"}`}>
                                                  {profit.toLocaleString()} GNF
                                                </span>
                                              </div>
                                              <div className="flex justify-between items-center p-2 sm:p-3 bg-gray-700/20 rounded-lg border border-gray-600/20 gap-2">
                                                <span className="text-xs sm:text-sm text-gray-400">ROI:</span>
                                                <span className={`text-xs sm:text-sm font-bold ${roi >= 0 ? "text-green-400" : "text-red-400"}`}>
                                                  {roi.toFixed(1)}%
                                                </span>
                                              </div>
                                            </div>

                                            {/* Barre de progression */}
                                            <div className="mb-3 sm:mb-4">
                                              <div className="flex justify-between text-[10px] sm:text-xs mb-1 sm:mb-1.5 gap-2">
                                                <span className="text-gray-400 truncate">Reste: {remaining.toLocaleString()} GNF</span>
                                                <span className="text-gray-400 shrink-0">
                                                  {recoveryPercentage.toFixed(1)}%
                                                </span>
                                              </div>
                                              <div className="w-full h-1.5 sm:h-2 bg-gray-700 rounded-full overflow-hidden">
                                                <motion.div
                                                  className="h-full bg-cyan-400"
                                                  initial={{ width: 0 }}
                                                  animate={{ width: `${recoveryPercentage}%` }}
                                                  transition={{ duration: 0.5 }}
                                                />
                                              </div>
                                            </div>

                                            {/* Rentabilité */}
                                            <div className="bg-gray-700/30 rounded-lg p-2.5 sm:p-3 mb-3 sm:mb-4">
                                              <p className="text-[10px] sm:text-xs text-gray-400 mb-0.5 sm:mb-1">Rentabilité:</p>
                                              <p className="text-xs sm:text-sm font-semibold text-cyan-400">
                                                {formatMonthYear(rentability.date)}
                                              </p>
                                              <p className="text-[10px] sm:text-xs text-gray-400">dans {rentability.months} mois</p>
                                            </div>
                                          </motion.div>
                                        )}

                                        {/* Historique */}
                                        <div className="mb-3 sm:mb-4">
                                          <details className="bg-gray-700/30 rounded-lg">
                                            <summary className="p-2 sm:p-3 cursor-pointer text-xs sm:text-sm font-semibold text-cyan-400 hover:text-cyan-300 transition-colors">
                                              Historique
                                            </summary>
                                            <div className="p-2 sm:p-3 max-h-48 sm:max-h-60 lg:max-h-80 overflow-y-auto space-y-1.5 sm:space-y-2 scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-800 hover:scrollbar-thumb-gray-500">
                                              {(() => {
                                                // Créer un tableau de toutes les transactions (revenus + pannes + inscription)
                                                const transactions: Array<{
                                                  type: 'revenue' | 'panne' | 'inscription';
                                                  date: Date;
                                                  amount?: number;
                                                  panneDesc?: string;
                                                  panneCost?: number;
                                                }> = [];

                                                // Ajouter l'inscription
                                                transactions.push({
                                                  type: 'inscription',
                                                  date: new Date(moto.purchaseDate),
                                                });

                                                // Ajouter les revenus
                                                moto.weeklyRevenueHistory.forEach((rev, idx) => {
                                                  let revenueDate: Date;
                                                  if (moto.weeklyRevenueDates && moto.weeklyRevenueDates[idx]) {
                                                    revenueDate = new Date(moto.weeklyRevenueDates[idx]);
                                                  } else {
                                                    const purchaseDate = new Date(moto.purchaseDate);
                                                    revenueDate = new Date(purchaseDate);
                                                    revenueDate.setDate(purchaseDate.getDate() + ((idx + 1) * 7));
                                                  }
                                                  transactions.push({
                                                    type: 'revenue',
                                                    date: revenueDate,
                                                    amount: rev,
                                                  });
                                                });

                                                // Ajouter les pannes
                                                if (moto.weeklyPanneDates && moto.weeklyPanneHistory) {
                                                  moto.weeklyPanneDates.forEach((panneDate, idx) => {
                                                    const panneDesc = moto.weeklyPanneHistory && moto.weeklyPanneHistory[idx]
                                                      ? moto.weeklyPanneHistory[idx]
                                                      : null;
                                                    const panneCost = moto.weeklyPanneCostHistory && moto.weeklyPanneCostHistory[idx]
                                                      ? moto.weeklyPanneCostHistory[idx]
                                                      : 0;

                                                    // Afficher la panne si elle a une description valide (même si le coût est 0)
                                                    if (panneDesc && panneDesc.trim() !== "" && panneDesc !== "Aucune") {
                                                      transactions.push({
                                                        type: 'panne',
                                                        date: new Date(panneDate),
                                                        panneDesc,
                                                        panneCost: panneCost || 0,
                                                      });
                                                    }
                                                  });
                                                }

                                                // Trier par date décroissante (plus récent en haut)
                                                transactions.sort((a, b) => b.date.getTime() - a.date.getTime());

                                                // Afficher les transactions triées
                                                return transactions.map((transaction, idx) => {
                                                  if (transaction.type === 'inscription') {
                                                    return (
                                                      <div key={`inscription-${idx}`} className="flex justify-between text-xs border-b border-gray-600 pb-2">
                                                        <div className="flex flex-col">
                                                          <span className="text-cyan-400 font-semibold">Inscription de la moto</span>
                                                          <span className="text-gray-500 text-[10px] mt-0.5">
                                                            {transaction.date.toLocaleDateString('fr-FR', {
                                                              day: '2-digit',
                                                              month: '2-digit',
                                                              year: 'numeric'
                                                            })}
                                                          </span>
                                                        </div>
                                                        <div className="text-right">
                                                          <span className="text-gray-400">Achat</span>
                                                        </div>
                                                      </div>
                                                    );
                                                  } else if (transaction.type === 'revenue') {
                                                    return (
                                                      <div key={`revenue-${idx}`} className="flex justify-between text-xs border-b border-gray-600 pb-2">
                                                        <div className="flex flex-col">
                                                          <span className="text-cyan-400 font-semibold">Revenu hebdo</span>
                                                          <span className="text-gray-500 text-[10px] mt-0.5">
                                                            {transaction.date.toLocaleDateString('fr-FR', {
                                                              day: '2-digit',
                                                              month: '2-digit',
                                                              year: 'numeric'
                                                            })}
                                                          </span>
                                                        </div>
                                                        <div className="text-right">
                                                          <span className="text-green-400">{transaction.amount?.toLocaleString()} GNF</span>
                                                        </div>
                                                      </div>
                                                    );
                                                  } else if (transaction.type === 'panne') {
                                                    return (
                                                      <div key={`panne-${idx}`} className="flex justify-between text-xs border-b border-gray-600 pb-2">
                                                        <div className="flex flex-col">
                                                          <span className="text-cyan-400 font-semibold">Panne</span>
                                                          <span className="text-gray-500 text-[10px] mt-0.5">
                                                            {transaction.date.toLocaleDateString('fr-FR', {
                                                              day: '2-digit',
                                                              month: '2-digit',
                                                              year: 'numeric'
                                                            })}
                                                          </span>
                                                        </div>
                                                        <div className="text-right">
                                                          <p className="text-red-500 font-bold text-sm">
                                                            {transaction.panneCost?.toLocaleString()} GNF
                                                          </p>
                                                          <h4 className="text-xs font-semibold text-gray-300 mt-1">
                                                            {transaction.panneDesc}
                                                          </h4>
                                                        </div>
                                                      </div>
                                                    );
                                                  }
                                                  return null;
                                                });
                                              })()}
                                            </div>
                                          </details>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex flex-col sm:flex-row gap-2">
                                          <button
                                            onClick={() => {
                                              setShowRevenuForm({ visible: true, motoId: moto.id });
                                              setRevenue(0);
                                              setRevenueDate(new Date().toISOString().slice(0, 10));
                                              setPanne("");
                                              setPanneCost(0);
                                            }}
                                            className="flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-semibold hover:from-green-600 hover:to-green-700 transition flex items-center justify-center gap-1.5 sm:gap-2 shadow-lg hover:shadow-xl"
                                            aria-label={`Ajouter un revenu hebdomadaire pour ${moto.name}`}
                                          >
                                            <CurrencyDollarIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                            <span className="whitespace-nowrap">Revenu Hebdo</span>
                                          </button>
                                          <button
                                            onClick={() => {
                                              setShowPanneForm({ visible: true, motoId: moto.id });
                                              setPanne("");
                                              setPanneCost(0);
                                              setPanneDate(new Date().toISOString().slice(0, 10));
                                            }}
                                            className="flex-1 bg-gradient-to-r from-red-500 to-red-600 text-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-semibold hover:from-red-600 hover:to-red-700 transition flex items-center justify-center gap-1.5 sm:gap-2 shadow-lg hover:shadow-xl"
                                            aria-label={`Ajouter une panne pour ${moto.name}`}
                                          >
                                            <span className="whitespace-nowrap">Panne</span>
                                          </button>
                                        </div>
                                      </motion.div>
                                    );
                                  })}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.div>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}

        {/* MODAL REVENU */}
        <AnimatePresence>
          {showRevenuForm.visible && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto"
              onClick={() => setShowRevenuForm({ visible: false, motoId: null })}
              role="dialog"
              aria-modal="true"
              aria-labelledby="revenue-modal-title"
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 20 }}
                onClick={e => e.stopPropagation()}
                className="bg-gray-800 rounded-xl sm:rounded-2xl p-4 sm:p-5 lg:p-6 shadow-2xl border border-gray-700 w-full max-w-md my-auto"
              >
                <div className="flex items-start justify-between mb-4 sm:mb-5 gap-3">
                  <div className="flex-1 min-w-0">
                    <h3 id="revenue-modal-title" className="text-lg sm:text-xl lg:text-2xl font-bold text-cyan-400 mb-1">
                      Ajouter Revenu Hebdomadaire
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-400 truncate">
                      {motos.find(m => m.id === showRevenuForm.motoId)?.name || "Moto"}
                    </p>
                  </div>
                  <button
                    onClick={() => setShowRevenuForm({ visible: false, motoId: null })}
                    className="text-gray-400 hover:text-gray-200 transition shrink-0 p-1"
                    aria-label="Fermer le modal"
                  >
                    <XMarkIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                  </button>
                </div>
                <div className="space-y-3 sm:space-y-4">
                  <div>
                    <label htmlFor="revenue-amount" className="block text-xs sm:text-sm font-medium text-gray-300 mb-1.5 sm:mb-2">
                      Montant du revenu hebdomadaire (GNF)
                    </label>
                    <input
                      id="revenue-amount"
                      type="number"
                      value={revenue || ""}
                      onChange={e => setRevenue(Number(e.target.value))}
                      placeholder="Ex: 150000"
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 sm:px-4 py-2.5 sm:py-3 text-base sm:text-lg outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
                      min="0"
                      step="1000"
                      aria-required="true"
                    />
                    {revenue > 0 && (
                      <p className="text-xs text-green-400 mt-1.5 font-medium">
                        {revenue.toLocaleString()} GNF
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="revenue-date" className="block text-xs sm:text-sm font-medium text-gray-300 mb-1.5 sm:mb-2">
                      Date du revenu
                    </label>
                    <input
                      id="revenue-date"
                      type="date"
                      value={revenueDate}
                      onChange={e => setRevenueDate(e.target.value)}
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 sm:px-4 py-2.5 sm:py-3 text-base sm:text-lg outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
                      aria-required="true"
                    />
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowRevenuForm({ visible: false, motoId: null });
                        setRevenue(0);
                        setRevenueDate(new Date().toISOString().slice(0, 10));
                        setPanneCost(0);
                      }}
                      className="flex-1 bg-gray-700 text-gray-200 px-4 py-2.5 sm:py-3 rounded-lg text-sm sm:text-base font-semibold hover:bg-gray-600 transition shadow-lg"
                    >
                      Annuler
                    </button>
                    <button
                      onClick={handleAddRevenue}
                      className="flex-1 bg-gradient-to-r from-cyan-500 to-cyan-600 text-white px-4 py-2.5 sm:py-3 rounded-lg text-sm sm:text-base font-semibold hover:from-cyan-600 hover:to-cyan-700 transition shadow-lg hover:shadow-xl"
                    >
                      Ajouter
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODAL PANNE */}
        <AnimatePresence>
          {showPanneForm.visible && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto"
              onClick={() => {
                setShowPanneForm({ visible: false, motoId: null });
                setPanne("");
                setPanneCost(0);
                setPanneDate(new Date().toISOString().slice(0, 10));
              }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="panne-modal-title"
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 20 }}
                onClick={e => e.stopPropagation()}
                className="bg-gray-800 rounded-xl sm:rounded-2xl p-4 sm:p-5 lg:p-6 shadow-2xl border border-gray-700 w-full max-w-md my-auto"
              >
                <div className="flex items-start justify-between mb-4 sm:mb-5 gap-3">
                  <div className="flex-1 min-w-0">
                    <h3 id="panne-modal-title" className="text-lg sm:text-xl lg:text-2xl font-bold text-red-400 mb-1">
                      Ajouter Panne
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-400 truncate">
                      {motos.find(m => m.id === showPanneForm.motoId)?.name || "Moto"}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setShowPanneForm({ visible: false, motoId: null });
                      setPanne("");
                      setPanneCost(0);
                      setPanneDate(new Date().toISOString().slice(0, 10));
                    }}
                    className="text-gray-400 hover:text-gray-200 transition shrink-0 p-1"
                    aria-label="Fermer le modal"
                  >
                    <XMarkIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                  </button>
                </div>
                <div className="space-y-3 sm:space-y-4">
                  <div>
                    <label htmlFor="panne-description" className="block text-xs sm:text-sm font-medium text-gray-300 mb-1.5 sm:mb-2">
                      Description de la panne
                    </label>
                    <input
                      id="panne-description"
                      type="text"
                      value={panne}
                      onChange={e => setPanne(e.target.value)}
                      placeholder="Ex: Changement de pneu avant"
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 sm:px-4 py-2.5 sm:py-3 text-base sm:text-lg outline-none focus:border-red-400 focus:ring-2 focus:ring-red-400/20 transition"
                      aria-required="true"
                    />
                  </div>
                  <div>
                    <label htmlFor="panne-cost" className="block text-xs sm:text-sm font-medium text-gray-300 mb-1.5 sm:mb-2">
                      Coût de la réparation (GNF)
                    </label>
                    <input
                      id="panne-cost"
                      type="number"
                      min="0"
                      value={panneCost > 0 ? panneCost : ""}
                      onChange={e => setPanneCost(Number(e.target.value) || 0)}
                      placeholder="Ex: 50000"
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 sm:px-4 py-2.5 sm:py-3 text-base sm:text-lg outline-none focus:border-red-400 focus:ring-2 focus:ring-red-400/20 transition"
                    />
                    {panneCost > 0 && (
                      <p className="text-xs text-red-400 mt-1.5 font-medium">
                        {panneCost.toLocaleString()} GNF
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="panne-date" className="block text-xs sm:text-sm font-medium text-gray-300 mb-1.5 sm:mb-2">
                      Date de la panne
                    </label>
                    <input
                      id="panne-date"
                      type="date"
                      value={panneDate}
                      onChange={e => setPanneDate(e.target.value)}
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 sm:px-4 py-2.5 sm:py-3 text-base sm:text-lg outline-none focus:border-red-400 focus:ring-2 focus:ring-red-400/20 transition"
                      aria-required="true"
                    />
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowPanneForm({ visible: false, motoId: null });
                        setPanne("");
                        setPanneCost(0);
                        setPanneDate(new Date().toISOString().slice(0, 10));
                      }}
                      className="flex-1 bg-gray-700 text-gray-200 px-4 py-2.5 sm:py-3 rounded-lg text-sm sm:text-base font-semibold hover:bg-gray-600 transition shadow-lg"
                    >
                      Annuler
                    </button>
                    <button
                      onClick={handleAddPanne}
                      className="flex-1 bg-gradient-to-r from-red-500 to-red-600 text-white px-4 py-2.5 sm:py-3 rounded-lg text-sm sm:text-base font-semibold hover:from-red-600 hover:to-red-700 transition shadow-lg hover:shadow-xl"
                    >
                      Ajouter
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODAL AJOUTER MOTO */}
        <AnimatePresence>
          {showAddMotoForm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto"
              onClick={() => setShowAddMotoForm(false)}
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-moto-modal-title"
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 20 }}
                onClick={e => e.stopPropagation()}
                className="bg-gray-800 rounded-xl sm:rounded-2xl p-4 sm:p-5 lg:p-6 shadow-2xl border border-gray-700 w-full max-w-md max-h-[95vh] sm:max-h-[90vh] overflow-y-auto my-auto"
              >
                <div className="flex items-start justify-between mb-3 sm:mb-4 gap-3">
                  <div className="flex-1 min-w-0">
                    <h3 id="add-moto-modal-title" className="text-lg sm:text-xl lg:text-2xl font-bold text-cyan-400 mb-1">
                      Ajouter une Moto
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-400">Renseignez les informations de la moto.</p>
                  </div>
                  <button
                    onClick={() => setShowAddMotoForm(false)}
                    className="text-gray-400 hover:text-gray-200 transition shrink-0 p-1"
                    aria-label="Fermer le modal"
                  >
                    <XMarkIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                  </button>
                </div>

                <form onSubmit={(e) => { e.preventDefault(); handleAddMoto(); }} className="space-y-3 sm:space-y-4">
                  <div>
                    <label htmlFor="moto-name" className="block text-xs sm:text-sm font-medium text-gray-300 mb-1.5 sm:mb-2">Nom de la moto</label>
                    <input
                      id="moto-name"
                      type="text"
                      value={newMoto.name}
                      onChange={e => setNewMoto({ ...newMoto, name: e.target.value })}
                      placeholder="Ex: Moto Express 01"
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
                      required
                      aria-required="true"
                    />
                  </div>

                  <div>
                    <label htmlFor="moto-daily-rate" className="block text-xs sm:text-sm font-medium text-gray-300 mb-1.5 sm:mb-2">Tarif journalier (GNF)</label>
                    <input
                      id="moto-daily-rate"
                      type="number"
                      value={newMoto.dailyRate || ""}
                      onChange={e => setNewMoto({ ...newMoto, dailyRate: Number(e.target.value) })}
                      placeholder="8000"
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
                      required
                      aria-required="true"
                    />
                  </div>

                  <div>
                    <label htmlFor="moto-days-per-week" className="block text-xs sm:text-sm font-medium text-gray-300 mb-1.5 sm:mb-2">Jours par semaine</label>
                    <input
                      id="moto-days-per-week"
                      type="number"
                      min="1"
                      max="7"
                      value={newMoto.daysPerWeek || ""}
                      onChange={e => setNewMoto({ ...newMoto, daysPerWeek: Number(e.target.value) })}
                      placeholder="6"
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
                      required
                      aria-required="true"
                    />
                  </div>

                  <div>
                    <label htmlFor="moto-investment" className="block text-xs sm:text-sm font-medium text-gray-300 mb-1.5 sm:mb-2">Coût d'investissement (GNF)</label>
                    <input
                      id="moto-investment"
                      type="number"
                      value={newMoto.investment || ""}
                      onChange={e => setNewMoto({ ...newMoto, investment: Number(e.target.value) })}
                      placeholder="500000"
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
                      required
                      aria-required="true"
                    />
                  </div>

                  <div>
                    <label htmlFor="moto-already-worked" className="block text-xs sm:text-sm font-medium text-gray-300 mb-1.5 sm:mb-2">Montant déjà travaillé (GNF)</label>
                    <input
                      id="moto-already-worked"
                      type="number"
                      min="0"
                      value={newMoto.alreadyWorked || ""}
                      onChange={e => setNewMoto({ ...newMoto, alreadyWorked: Number(e.target.value) })}
                      placeholder="0"
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
                    />
                    <p className="text-[10px] sm:text-xs text-gray-500 mt-1">Montant déjà gagné avant l'inscription</p>
                  </div>

                  {newMoto.dailyRate && newMoto.dailyRate > 0 && newMoto.daysPerWeek && newMoto.daysPerWeek > 0 && (
                    <div className="bg-cyan-400/10 border border-cyan-400/30 rounded-lg p-2.5 sm:p-3">
                      <p className="text-[10px] sm:text-xs text-gray-400 mb-1">Revenu hebdomadaire calculé automatiquement</p>
                      <p className="text-base sm:text-lg font-bold text-cyan-400">
                        {((newMoto.dailyRate || 0) * (newMoto.daysPerWeek || 0)).toLocaleString()} GNF
                      </p>
                      <p className="text-[10px] sm:text-xs text-gray-500 mt-1">
                        {(newMoto.dailyRate || 0).toLocaleString()} GNF/jour × {newMoto.daysPerWeek || 0} jours
                      </p>
                    </div>
                  )}

                  <div>
                    <label htmlFor="moto-driver-name" className="block text-xs sm:text-sm font-medium text-gray-300 mb-1.5 sm:mb-2">Nom du chauffeur</label>
                    <input
                      id="moto-driver-name"
                      type="text"
                      value={newMoto.driverName}
                      onChange={e => setNewMoto({ ...newMoto, driverName: e.target.value })}
                      placeholder="Ex: Mamadou Diallo"
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
                      required
                      aria-required="true"
                    />
                  </div>

                  <div>
                    <label htmlFor="moto-location" className="block text-xs sm:text-sm font-medium text-gray-300 mb-1.5 sm:mb-2">Localisation</label>
                    <select
                      id="moto-location"
                      value={newMoto.location || "Pita"}
                      onChange={e => setNewMoto({ ...newMoto, location: e.target.value })}
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
                      required
                      aria-required="true"
                    >
                      <option value="Pita">Pita</option>
                      <option value="Conakry">Conakry</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="moto-type" className="block text-xs sm:text-sm font-medium text-gray-300 mb-1.5 sm:mb-2">Type de Moto</label>
                    <select
                      id="moto-type"
                      value={newMoto.type || "deux_pneus"}
                      onChange={e => setNewMoto({ ...newMoto, type: e.target.value as "deux_pneus" | "tricycle" })}
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
                      required
                      aria-required="true"
                    >
                      <option value="deux_pneus">🏍️ TVS-125</option>
                      <option value="tricycle">🛺 Tricycle</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="moto-purchase-date" className="block text-xs sm:text-sm font-medium text-gray-300 mb-1.5 sm:mb-2">Date d'achat</label>
                    <input
                      id="moto-purchase-date"
                      type="date"
                      value={newMoto.purchaseDate}
                      onChange={e => setNewMoto({ ...newMoto, purchaseDate: e.target.value })}
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-base outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
                      required
                      aria-required="true"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 pt-3 sm:pt-4">
                    <button
                      type="button"
                      onClick={() => setShowAddMotoForm(false)}
                      className="flex-1 bg-gray-700 text-gray-200 px-4 py-2.5 sm:py-3 rounded-lg text-sm sm:text-base font-semibold hover:bg-gray-600 transition shadow-lg"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-gradient-to-r from-cyan-400 to-cyan-500 text-gray-900 px-4 py-2.5 sm:py-3 rounded-lg text-sm sm:text-base font-semibold hover:from-cyan-500 hover:to-cyan-600 transition shadow-lg hover:shadow-xl"
                    >
                      Ajouter la Moto
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODAL MODIFIER MOTO */}
        <AnimatePresence>
          {editingMoto && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
              onClick={() => setEditingMoto(null)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={e => e.stopPropagation()}
                className="bg-gray-800 rounded-2xl p-6 shadow-2xl border border-gray-700 w-full max-w-md max-h-[90vh] overflow-y-auto"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-2xl font-bold text-cyan-400">Modifier Moto</h3>
                  <button
                    onClick={() => setEditingMoto(null)}
                    className="text-gray-400 hover:text-gray-200 transition"
                  >
                    <XMarkIcon className="w-6 h-6" />
                  </button>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Nom de la moto</label>
                    <input
                      type="text"
                      value={editingMoto.name}
                      onChange={e => setEditingMoto({ ...editingMoto, name: e.target.value })}
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Nom du conducteur</label>
                    <input
                      type="text"
                      value={editingMoto.driverName}
                      onChange={e => setEditingMoto({ ...editingMoto, driverName: e.target.value })}
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Localisation</label>
                    <select
                      value={editingMoto.location}
                      onChange={e => setEditingMoto({ ...editingMoto, location: e.target.value })}
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 outline-none focus:border-cyan-400"
                    >
                      <option value="Pita">Pita</option>
                      <option value="Conakry">Conakry</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Type de Moto</label>
                    <select
                      value={editingMoto.type || "deux_pneus"}
                      onChange={e => setEditingMoto({ ...editingMoto, type: e.target.value as "deux_pneus" | "tricycle" })}
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 outline-none focus:border-cyan-400"
                    >
                      <option value="deux_pneus">🏍️ TVS-125</option>
                      <option value="tricycle">🛺 Tricycle</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-400 mb-2">Tarif/Jour (GNF)</label>
                      <input
                        type="number"
                        value={editingMoto.dailyRate}
                        onChange={e => setEditingMoto({ ...editingMoto, dailyRate: Number(e.target.value) })}
                        className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 outline-none focus:border-cyan-400"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-400 mb-2">Jours/semaine</label>
                      <input
                        type="number"
                        value={editingMoto.daysPerWeek}
                        onChange={e => setEditingMoto({ ...editingMoto, daysPerWeek: Number(e.target.value) })}
                        className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 outline-none focus:border-cyan-400"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Investissement (GNF)</label>
                    <input
                      type="number"
                      value={editingMoto.investment}
                      onChange={e => setEditingMoto({ ...editingMoto, investment: Number(e.target.value) })}
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Date d'achat</label>
                    <input
                      type="date"
                      value={editingMoto.purchaseDate}
                      onChange={e => setEditingMoto({ ...editingMoto, purchaseDate: e.target.value })}
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Statut</label>
                    <select
                      value={editingMoto.status}
                      onChange={e => setEditingMoto({ ...editingMoto, status: e.target.value as "Active" | "Inactive" })}
                      className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 outline-none focus:border-cyan-400"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>

                  <div className="border-t border-gray-700 pt-4 mt-4 space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-cyan-400 mb-2">
                        Montant déjà travaillé jusqu'à aujourd'hui (GNF)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={editingWorkedAmount || ""}
                        onChange={e => setEditingWorkedAmount(Number(e.target.value))}
                        placeholder="Ex: 500000"
                        className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
                      />
                      {editingWorkedAmount > 0 && (
                        <p className="text-xs text-green-400 mt-1">
                          {editingWorkedAmount.toLocaleString()} GNF sera ajouté à l'historique avec la date d'aujourd'hui
                        </p>
                      )}
                      <p className="text-xs text-gray-500 mt-1">Montant total gagné jusqu'à aujourd'hui</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-cyan-400 mb-2">
                        Ajouter un revenu hebdomadaire (GNF)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={editingWeeklyRevenue || ""}
                        onChange={e => setEditingWeeklyRevenue(Number(e.target.value))}
                        placeholder="Ex: 150000"
                        className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
                      />
                      {editingWeeklyRevenue > 0 && (
                        <p className="text-xs text-green-400 mt-1">
                          {editingWeeklyRevenue.toLocaleString()} GNF sera ajouté à l'historique et au revenu hebdomadaire total
                        </p>
                      )}
                      <p className="text-xs text-gray-500 mt-1">Laissez 0 si vous ne voulez pas ajouter de revenu</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-cyan-400 mb-2">
                        Description de la panne
                      </label>
                      <input
                        type="text"
                        value={editingPanne}
                        onChange={e => setEditingPanne(e.target.value)}
                        placeholder="Ex: Changement de pneu avant"
                        className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-cyan-400 mb-2">
                        Coût de la réparation (GNF)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={editingPanneCost || ""}
                        onChange={e => setEditingPanneCost(Number(e.target.value))}
                        placeholder="Ex: 50000"
                        className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition"
                      />
                      {editingPanneCost > 0 && (
                        <p className="text-xs text-red-400 mt-1">
                          {editingPanneCost.toLocaleString()} GNF
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingMoto(null);
                        setEditingPanneCost(0);
                      }}
                      className="flex-1 bg-gray-700 text-gray-200 px-4 py-2 rounded-lg font-semibold hover:bg-gray-600 transition"
                    >
                      Annuler
                    </button>
                    <button
                      onClick={handleUpdateMoto}
                      className="flex-1 bg-cyan-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-cyan-600 transition"
                    >
                      Enregistrer
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default Transport;

