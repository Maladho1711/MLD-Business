import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    PlusIcon,
    XMarkIcon,
    CheckCircleIcon,
    TrashIcon,
    PencilIcon,
    UsersIcon,
    CalendarIcon,
    CurrencyDollarIcon,
    ArrowLeftIcon
} from "@heroicons/react/24/outline";
import type { Tontine, TontineParticipant, TontineFrequency } from "./types";
import { formatCurrency, formatDate } from "../../utils/formatters";
import { tontineAPI } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";

interface TontineManagerProps {
    className?: string;
    title?: string;
}

const TontineManager: React.FC<TontineManagerProps> = ({
    className = "",
    title = "Gestion des Tontines"
}) => {
    const { token } = useAuth();
    const [tontines, setTontines] = useState<Tontine[]>([]);
    const [currentTontine, setCurrentTontine] = useState<Tontine | null>(null);
    const [newTontineName, setNewTontineName] = useState("");
    const [monthlyAmount, setMonthlyAmount] = useState<number>(0);
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [myTurnDate, setMyTurnDate] = useState(""); // Date où c'est mon tour de prendre
    const [showForm, setShowForm] = useState(false);
    const [editingTontine, setEditingTontine] = useState<Tontine | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Charger les tontines depuis l'API
    useEffect(() => {
        if (!token) return;

        const loadTontines = async () => {
            try {
                setIsLoading(true);

                // Récupération des données depuis localStorage pour migration
                const storedTontines = localStorage.getItem("tontines");
                const backupTontines = localStorage.getItem("tontines_backup");
                const recoveredTontines = localStorage.getItem("tontines_recovered");

                // Priorité : tontines_recovered > tontines_backup > tontines
                let tontinesToMigrate: any[] = [];
                let source = '';

                if (recoveredTontines) {
                    try {
                        tontinesToMigrate = JSON.parse(recoveredTontines);
                        source = 'recovered';
                    } catch (e) {
                        console.error("Erreur parsing recovered tontines:", e);
                    }
                } else if (backupTontines) {
                    try {
                        tontinesToMigrate = JSON.parse(backupTontines);
                        source = 'backup';
                    } catch (e) {
                        console.error("Erreur parsing backup tontines:", e);
                    }
                } else if (storedTontines) {
                    try {
                        tontinesToMigrate = JSON.parse(storedTontines);
                        source = 'localStorage';
                    } catch (e) {
                        console.error("Erreur parsing stored tontines:", e);
                    }
                }

                // Migrer les données vers l'API si elles existent
                if (tontinesToMigrate.length > 0) {
                    console.log(`🔄 Migration de ${tontinesToMigrate.length} tontines depuis ${source}`);

                    // Sauvegarder une copie de sécurité avant migration
                    localStorage.setItem("tontines_backup", JSON.stringify(tontinesToMigrate));

                    const existingTontines = await tontineAPI.getAll();
                    let migratedCount = 0;
                    let errorCount = 0;

                    // Migrer chaque tontine vers l'API
                    for (const tontine of tontinesToMigrate) {
                        try {
                            // Vérifier si la tontine existe déjà
                            const exists = existingTontines.some((t: any) =>
                                t.name === tontine.name &&
                                t.cycleAmount === tontine.cycleAmount &&
                                Math.abs(new Date(t.startDate).getTime() - new Date(tontine.startDate).getTime()) < 86400000
                            );

                            if (!exists) {
                                await tontineAPI.create({
                                    name: tontine.name,
                                    cycleAmount: tontine.cycleAmount,
                                    frequency: tontine.frequency,
                                    participants: tontine.participants || [],
                                    startDate: tontine.startDate,
                                    endDate: tontine.endDate,
                                    status: tontine.status || 'pending',
                                    currentCycle: tontine.currentCycle || 0,
                                    totalAmount: tontine.totalAmount || 0,
                                    description: tontine.description
                                });
                                migratedCount++;
                                console.log(`✓ Tontine "${tontine.name}" migrée`);
                            } else {
                                console.log(`⊘ Tontine "${tontine.name}" déjà existante`);
                            }
                        } catch (error) {
                            console.error(`✗ Erreur lors de la migration de "${tontine.name}":`, error);
                            errorCount++;
                        }
                    }

                    console.log(`✅ Migration terminée: ${migratedCount} migrées, ${errorCount} erreurs`);

                    // Ne supprimer que si la migration a réussi (pas d'erreurs)
                    if (errorCount === 0 && migratedCount > 0) {
                        localStorage.removeItem("tontines");
                        localStorage.removeItem("tontines_recovered");
                        // Garder la sauvegarde pendant 30 jours
                        console.log("💾 Sauvegarde conservée dans tontines_backup");
                    }
                }

                // Charger toutes les tontines depuis l'API
                const data = await tontineAPI.getAll();
                // Convertir les données de l'API au format frontend
                const formattedTontines = data.map((t: any) => ({
                    id: t._id || t.id || '',
                    name: t.name,
                    cycleAmount: t.cycleAmount,
                    frequency: t.frequency,
                    participants: t.participants || [],
                    startDate: t.startDate ? new Date(t.startDate).toISOString().slice(0, 10) : '',
                    endDate: t.endDate ? new Date(t.endDate).toISOString().slice(0, 10) : '',
                    status: t.status || 'pending',
                    currentCycle: t.currentCycle || 0,
                    totalAmount: t.totalAmount || 0,
                    description: t.description
                }));
                setTontines(formattedTontines);
            } catch (error) {
                console.error("Erreur lors du chargement des tontines:", error);
            } finally {
                setIsLoading(false);
            }
        };

        loadTontines();

        // Pas d'intervalle automatique - rechargement uniquement lors des actions utilisateur
        // pour éviter une actualisation constante
    }, [token]);

    const createTontine = async () => {
        if (!newTontineName || monthlyAmount <= 0 || !startDate || !endDate) return;

        try {
            if (editingTontine) {
                // Modifier une tontine existante
                const updatedData = {
                    name: newTontineName,
                    cycleAmount: monthlyAmount, // Montant mensuel
                    frequency: "monthly", // Toujours mensuel
                    startDate,
                    endDate,
                    myTurnDate: myTurnDate || undefined // Date où c'est mon tour
                };
                await tontineAPI.update(editingTontine.id, updatedData);
            } else {
                // Créer une nouvelle tontine
                const newTontineData = {
                    name: newTontineName,
                    cycleAmount: monthlyAmount, // Montant mensuel
                    frequency: "monthly", // Toujours mensuel
                    participants: [],
                    startDate,
                    endDate,
                    status: "active" as const,
                    currentCycle: 0,
                    totalAmount: 0,
                    myTurnDate: myTurnDate || undefined // Date où c'est mon tour
                };
                await tontineAPI.create(newTontineData);
            }
            
            // Recharger les tontines depuis l'API
            const data = await tontineAPI.getAll();
            const formattedTontines = data.map((t: any) => ({
                id: t._id || t.id || '',
                name: t.name,
                cycleAmount: t.cycleAmount || 0,
                frequency: t.frequency || 'monthly',
                participants: [],
                startDate: t.startDate ? new Date(t.startDate).toISOString().slice(0, 10) : '',
                endDate: t.endDate ? new Date(t.endDate).toISOString().slice(0, 10) : '',
                status: 'active',
                myTurnDate: t.myTurnDate ? new Date(t.myTurnDate).toISOString().slice(0, 10) : ''
            }));
            setTontines(formattedTontines);
            resetTontineForm();
            setShowForm(false);
            setEditingTontine(null);
        } catch (error) {
            console.error("Erreur lors de la sauvegarde de la tontine:", error);
        }
    };

    const editTontine = (tontine: Tontine) => {
        setEditingTontine(tontine);
        setNewTontineName(tontine.name);
        setMonthlyAmount(tontine.cycleAmount || 0);
        setStartDate(tontine.startDate);
        setEndDate(tontine.endDate);
        setMyTurnDate((tontine as any).myTurnDate || "");
        setShowForm(true);
    };

    const resetTontineForm = () => {
        setNewTontineName("");
        setMonthlyAmount(0);
        setStartDate("");
        setEndDate("");
        setMyTurnDate("");
        setEditingTontine(null);
    };

    const addParticipant = async () => {
        if (!currentTontine || !participantName || contribution <= 0) return;

        try {
            const newParticipant: TontineParticipant = {
                id: Date.now().toString(),
                name: participantName,
                contribution,
                status: "active",
                totalContributed: 0
            };

            const updatedTontine = {
                ...currentTontine,
                participants: [...currentTontine.participants, newParticipant]
            };

            // Sauvegarder dans l'API
            await tontineAPI.update(currentTontine.id, {
                participants: updatedTontine.participants
            });

            // Recharger depuis l'API
            const data = await tontineAPI.getAll();
            const formattedTontines = data.map((t: any) => ({
                id: t._id || t.id || '',
                name: t.name,
                cycleAmount: t.cycleAmount,
                frequency: t.frequency,
                participants: t.participants || [],
                startDate: t.startDate ? new Date(t.startDate).toISOString().slice(0, 10) : '',
                endDate: t.endDate ? new Date(t.endDate).toISOString().slice(0, 10) : '',
                status: t.status || 'pending',
                currentCycle: t.currentCycle || 0,
                totalAmount: t.totalAmount || 0,
                description: t.description
            }));
            setTontines(formattedTontines);
            
            // Mettre à jour la tontine courante
            const updated = formattedTontines.find(t => t.id === currentTontine.id);
            if (updated) {
                setCurrentTontine(updated);
            }

            setParticipantName("");
            setContribution(0);
        } catch (error) {
            console.error("Erreur lors de l'ajout du participant:", error);
        }
    };

    const removeParticipant = async (tontineId: string, participantId: string) => {
        try {
            const tontine = tontines.find(t => t.id === tontineId);
            if (!tontine) return;

            const updatedParticipants = tontine.participants.filter((p: TontineParticipant) => p.id !== participantId);
            
            // Sauvegarder dans l'API
            await tontineAPI.update(tontineId, {
                participants: updatedParticipants
            });

            // Recharger depuis l'API
            const data = await tontineAPI.getAll();
            const formattedTontines = data.map((t: any) => ({
                id: t._id || t.id || '',
                name: t.name,
                cycleAmount: t.cycleAmount,
                frequency: t.frequency,
                participants: t.participants || [],
                startDate: t.startDate ? new Date(t.startDate).toISOString().slice(0, 10) : '',
                endDate: t.endDate ? new Date(t.endDate).toISOString().slice(0, 10) : '',
                status: t.status || 'pending',
                currentCycle: t.currentCycle || 0,
                totalAmount: t.totalAmount || 0,
                description: t.description
            }));
            setTontines(formattedTontines);

            // Mettre à jour la tontine courante si nécessaire
            if (currentTontine && currentTontine.id === tontineId) {
                const updated = formattedTontines.find(t => t.id === tontineId);
                if (updated) {
                    setCurrentTontine(updated);
                }
            }
        } catch (error) {
            console.error("Erreur lors de la suppression du participant:", error);
        }
    };

    const updateTontineStatus = async (tontineId: string, status: Tontine["status"]) => {
        try {
            // Sauvegarder dans l'API
            await tontineAPI.update(tontineId, { status });

            // Recharger depuis l'API
            const data = await tontineAPI.getAll();
            const formattedTontines = data.map((t: any) => ({
                id: t._id || t.id || '',
                name: t.name,
                cycleAmount: t.cycleAmount,
                frequency: t.frequency,
                participants: t.participants || [],
                startDate: t.startDate ? new Date(t.startDate).toISOString().slice(0, 10) : '',
                endDate: t.endDate ? new Date(t.endDate).toISOString().slice(0, 10) : '',
                status: t.status || 'pending',
                currentCycle: t.currentCycle || 0,
                totalAmount: t.totalAmount || 0,
                description: t.description
            }));
            setTontines(formattedTontines);

            // Mettre à jour la tontine courante si nécessaire
            if (currentTontine && currentTontine.id === tontineId) {
                const updated = formattedTontines.find(t => t.id === tontineId);
                if (updated) {
                    setCurrentTontine(updated);
                }
            }
        } catch (error) {
            console.error("Erreur lors de la mise à jour du statut:", error);
        }
    };

    const removeTontine = async (id: string) => {
        try {
            // Supprimer dans l'API
            await tontineAPI.delete(id);

            // Recharger depuis l'API
            const data = await tontineAPI.getAll();
            const formattedTontines = data.map((t: any) => ({
                id: t._id || t.id || '',
                name: t.name,
                cycleAmount: t.cycleAmount,
                frequency: t.frequency,
                participants: t.participants || [],
                startDate: t.startDate ? new Date(t.startDate).toISOString().slice(0, 10) : '',
                endDate: t.endDate ? new Date(t.endDate).toISOString().slice(0, 10) : '',
                status: t.status || 'pending',
                currentCycle: t.currentCycle || 0,
                totalAmount: t.totalAmount || 0,
                description: t.description
            }));
            setTontines(formattedTontines);

            if (currentTontine && currentTontine.id === id) {
                setCurrentTontine(null);
            }
        } catch (error) {
            console.error("Erreur lors de la suppression de la tontine:", error);
        }
    };

    const totalParticipants = tontines.reduce((sum, t) => sum + t.participants.length, 0);
    const totalAmount = tontines.reduce((sum, t) => sum + (t.totalAmount || 0), 0);
    const activeTontinesCount = tontines.filter(t => t.status === 'active').length;
    const filteredTontines = tontines.filter(tontine => {
        if (filterStatus === "all") return true;
        return tontine.status === filterStatus;
    });

    if (isLoading) {
        return (
            <div className={`${className || "bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-lg border border-gray-700"}`}>
                <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-400 mb-4"></div>
                        <p className="text-gray-400">Chargement des tontines...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={`${className || "bg-gradient-to-br from-gray-800/95 to-gray-900/95 rounded-xl p-5 shadow-xl border border-gray-700/50 backdrop-blur-xl"}`}>
            <div className="flex justify-between items-center mb-5">
                <div>
                    <h2 className={`${className ? "text-xl" : "text-2xl"} font-bold bg-gradient-to-r from-orange-400 to-orange-300 bg-clip-text text-transparent mb-1`}>{title}</h2>
                    {!className && <p className="text-sm text-gray-400">Organisez et suivez vos tontines</p>}
                </div>
                {!currentTontine && (
                    <motion.button
                        whileHover={{ scale: 1.05, y: -2 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => {
                            resetTontineForm();
                            setShowForm(!showForm);
                        }}
                        className="bg-gradient-to-r from-orange-400 to-orange-500 text-gray-900 px-5 py-2.5 rounded-xl font-bold hover:from-orange-500 hover:to-orange-600 transition-all flex items-center gap-2 shadow-lg shadow-orange-500/20 hover:shadow-xl hover:shadow-orange-500/40"
                    >
                        <PlusIcon className="w-5 h-5" />
                        {showForm ? "Annuler" : "Nouvelle Tontine"}
                    </motion.button>
                )}
            </div>

            {!currentTontine ? (
                <>
                    {/* Filtres */}
                    {tontines.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 mb-5">
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setFilterStatus("all")}
                                className={`px-4 py-2 rounded-xl text-sm font-bold transition-all shadow-lg ${
                                    filterStatus === "all"
                                        ? "bg-gradient-to-r from-orange-400 to-orange-500 text-gray-900 shadow-orange-500/30"
                                        : "bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-gray-200"
                                }`}
                            >
                                Toutes ({tontines.length})
                            </motion.button>
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setFilterStatus("active")}
                                className={`px-4 py-2 rounded-xl text-sm font-bold transition-all shadow-lg ${
                                    filterStatus === "active"
                                        ? "bg-gradient-to-r from-green-400 to-green-500 text-gray-900 shadow-green-500/30"
                                        : "bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-gray-200"
                                }`}
                            >
                                Actives ({activeTontinesCount})
                            </motion.button>
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setFilterStatus("pending")}
                                className={`px-4 py-2 rounded-xl text-sm font-bold transition-all shadow-lg ${
                                    filterStatus === "pending"
                                        ? "bg-gradient-to-r from-yellow-400 to-yellow-500 text-gray-900 shadow-yellow-500/30"
                                        : "bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-gray-200"
                                }`}
                            >
                                En attente ({tontines.filter(t => t.status === 'pending').length})
                            </motion.button>
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setFilterStatus("completed")}
                                className={`px-4 py-2 rounded-xl text-sm font-bold transition-all shadow-lg ${
                                    filterStatus === "completed"
                                        ? "bg-gradient-to-r from-blue-400 to-blue-500 text-gray-900 shadow-blue-500/30"
                                        : "bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-gray-200"
                                }`}
                            >
                                Terminées ({tontines.filter(t => t.status === 'completed').length})
                            </motion.button>
                        </div>
                    )}

                    {/* Formulaire */}
                    <AnimatePresence>
                        {showForm && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                className="mb-5 bg-gradient-to-br from-gray-700/40 to-gray-800/30 rounded-xl p-5 border border-orange-500/30 shadow-lg backdrop-blur-sm"
                            >
                                <div className="flex items-center justify-between mb-5">
                                    <h3 className="text-xl font-bold bg-gradient-to-r from-orange-400 to-orange-300 bg-clip-text text-transparent">
                                        {editingTontine ? "Modifier la tontine" : "Nouvelle tontine"}
                                    </h3>
                                    <motion.button
                                        whileHover={{ scale: 1.1, rotate: 90 }}
                                        whileTap={{ scale: 0.9 }}
                                        onClick={() => {
                                            setShowForm(false);
                                            resetTontineForm();
                                        }}
                                        className="text-gray-400 hover:text-gray-200 transition-colors"
                                    >
                                        <XMarkIcon className="w-5 h-5" />
                                    </motion.button>
                                </div>
                                <div className="grid grid-cols-1 gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    <div>
                                        <label className="block text-sm text-gray-400 mb-2">Nom de la tontine</label>
                                        <input
                                            className="w-full rounded-xl bg-gray-700/50 border border-gray-600 px-4 py-2.5 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-400/20 text-gray-200 placeholder-gray-500 transition-all"
                                            placeholder="Ex: Tontine Mensuelle 2024"
                                            value={newTontineName}
                                            onChange={e => setNewTontineName(e.target.value)}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm text-gray-400 mb-2">Montant mensuel à déposer (GNF)</label>
                                        <input
                                            className="w-full rounded-xl bg-gray-700/50 border border-gray-600 px-4 py-2.5 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-400/20 text-gray-200 placeholder-gray-500 transition-all"
                                            type="number"
                                            placeholder="50000"
                                            value={monthlyAmount || ""}
                                            onChange={e => setMonthlyAmount(Number(e.target.value))}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm text-gray-400 mb-2">Date de début</label>
                                        <input
                                            className="w-full rounded-xl bg-gray-700/50 border border-gray-600 px-4 py-2.5 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-400/20 text-gray-200 placeholder-gray-500 transition-all"
                                            type="date"
                                            value={startDate}
                                            onChange={e => setStartDate(e.target.value)}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm text-gray-400 mb-2">Date de fin</label>
                                        <input
                                            className="w-full rounded-xl bg-gray-700/50 border border-gray-600 px-4 py-2.5 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-400/20 text-gray-200 placeholder-gray-500 transition-all"
                                            type="date"
                                            value={endDate}
                                            onChange={e => setEndDate(e.target.value)}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm text-gray-400 mb-2">Mon tour de prendre (optionnel)</label>
                                        <input
                                            className="w-full rounded-xl bg-gray-700/50 border border-gray-600 px-4 py-2.5 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-400/20 text-gray-200 placeholder-gray-500 transition-all"
                                            type="date"
                                            value={myTurnDate}
                                            onChange={e => setMyTurnDate(e.target.value)}
                                            placeholder="Date où c'est mon tour"
                                        />
                                        <p className="text-xs text-gray-500 mt-1">Laissez vide si ce n'est pas encore votre tour</p>
                                    </div>
                                </div>
                                <div className="flex justify-end mt-5">
                                    <motion.button
                                        whileHover={{ scale: 1.05, y: -2 }}
                                        whileTap={{ scale: 0.95 }}
                                        className="bg-gradient-to-r from-orange-400 to-orange-500 text-gray-900 px-6 py-2.5 rounded-xl font-bold hover:from-orange-500 hover:to-orange-600 transition-all shadow-lg shadow-orange-500/20 hover:shadow-xl hover:shadow-orange-500/40 flex items-center gap-2"
                                        onClick={createTontine}
                                    >
                                        <CheckCircleIcon className="w-5 h-5" />
                                        {editingTontine ? "Modifier" : "Créer"}
                                    </motion.button>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </>
            ) : (
                <div className="space-y-5">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-5 bg-gradient-to-br from-gray-700/40 to-gray-800/30 rounded-xl border border-orange-500/30 shadow-lg backdrop-blur-sm">
                        <div>
                            <h3 className="text-2xl font-bold bg-gradient-to-r from-orange-400 to-orange-300 bg-clip-text text-transparent mb-1">
                                {currentTontine.name}
                            </h3>
                            {currentTontine.description && (
                                <p className="text-sm text-gray-400">{currentTontine.description}</p>
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            <motion.button
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() => editTontine(currentTontine)}
                                className="p-2.5 text-orange-400 hover:text-orange-300 hover:bg-orange-500/10 rounded-xl transition-all shadow-lg"
                                title="Modifier"
                            >
                                <PencilIcon className="w-5 h-5" />
                            </motion.button>
                            <motion.button
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() => removeTontine(currentTontine.id)}
                                className="p-2.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition-all shadow-lg"
                                title="Supprimer"
                            >
                                <TrashIcon className="w-5 h-5" />
                            </motion.button>
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                className="flex items-center gap-2 px-4 py-2.5 text-gray-300 hover:text-white hover:bg-gray-700/50 rounded-xl transition-all font-medium"
                                onClick={() => setCurrentTontine(null)}
                            >
                                <ArrowLeftIcon className="w-4 h-4" />
                                Retour
                            </motion.button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <motion.div 
                            whileHover={{ y: -2, scale: 1.02 }}
                            className="bg-gradient-to-br from-gray-700/40 to-gray-800/30 p-4 rounded-xl border border-orange-500/20 shadow-lg backdrop-blur-sm"
                        >
                            <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Montant par cycle</p>
                            <p className="text-xl font-bold text-orange-400">
                                {formatCurrency(currentTontine.cycleAmount)}
                            </p>
                        </motion.div>
                        <motion.div 
                            whileHover={{ y: -2, scale: 1.02 }}
                            className="bg-gradient-to-br from-gray-700/40 to-gray-800/30 p-4 rounded-xl border border-blue-500/20 shadow-lg backdrop-blur-sm"
                        >
                            <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Fréquence</p>
                            <p className="text-xl font-bold text-blue-400 capitalize">{currentTontine.frequency}</p>
                        </motion.div>
                        <motion.div 
                            whileHover={{ y: -2, scale: 1.02 }}
                            className="bg-gradient-to-br from-gray-700/40 to-gray-800/30 p-4 rounded-xl border border-green-500/20 shadow-lg backdrop-blur-sm"
                        >
                            <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Période</p>
                            <p className="text-sm font-semibold text-gray-200">
                                {formatDate(currentTontine.startDate)} - {formatDate(currentTontine.endDate)}
                            </p>
                        </motion.div>
                        <motion.div 
                            whileHover={{ y: -2, scale: 1.02 }}
                            className="bg-gradient-to-br from-gray-700/40 to-gray-800/30 p-4 rounded-xl border border-yellow-500/20 shadow-lg backdrop-blur-sm"
                        >
                            <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Statut</p>
                            <p className="text-xl font-bold text-yellow-400 capitalize">{currentTontine.status}</p>
                        </motion.div>
                    </div>

                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h4 className="text-lg font-semibold text-gray-200">
                                Participants ({currentTontine.participants.length})
                            </h4>
                            <div className="text-sm text-gray-400">
                                Total: <span className="font-semibold text-blue-400">
                                    {formatCurrency(currentTontine.participants.reduce((sum, p) => sum + p.contribution, 0))}
                                </span>
                            </div>
                        </div>
                        <div className="bg-gray-700/30 rounded-xl p-4 border border-gray-600">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 mb-4">
                                <div>
                                    <label className="block text-sm text-gray-400 mb-2">Nom du participant</label>
                                    <input
                                        className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 text-sm outline-none focus:border-blue-400 text-gray-200 placeholder-gray-500"
                                        placeholder="Ex: Mamadou Diallo"
                                        value={participantName}
                                        onChange={e => setParticipantName(e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm text-gray-400 mb-2">Contribution (GNF)</label>
                                    <input
                                        className="w-full rounded-lg bg-gray-700/50 border border-gray-600 px-3 py-2 text-sm outline-none focus:border-blue-400 text-gray-200 placeholder-gray-500"
                                        type="number"
                                        placeholder="50000"
                                        value={contribution || ""}
                                        onChange={e => setContribution(Number(e.target.value))}
                                    />
                                </div>
                            </div>
                            <div className="flex justify-end">
                                <button
                                    className="bg-gradient-to-r from-green-400 to-green-500 text-white px-4 py-2 rounded-lg font-semibold hover:from-green-500 hover:to-green-600 transition flex items-center gap-2"
                                    onClick={addParticipant}
                                >
                                    <PlusIcon className="w-4 h-4" />
                                    Ajouter un participant
                                </button>
                            </div>
                        </div>

                        <div className="mt-4 overflow-hidden rounded-lg border border-gray-700">
                            <table className="min-w-full divide-y divide-gray-700">
                                <thead className="bg-gray-700/50">
                                    <tr>
                                        <th className="px-4 py-3.5 text-left text-sm font-semibold text-gray-200">
                                            Nom
                                        </th>
                                        <th className="px-4 py-3.5 text-right text-sm font-semibold text-gray-200">
                                            Contribution
                                        </th>
                                        <th className="px-4 py-3.5 text-center text-sm font-semibold text-gray-200">
                                            Statut
                                        </th>
                                        <th className="px-4 py-3.5 text-right text-sm font-semibold text-gray-200">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-700 bg-gray-800/50">
                                    {currentTontine.participants.length === 0 ? (
                                        <tr>
                                            <td colSpan={4} className="px-4 py-12 text-center text-gray-400">
                                                <div className="flex flex-col items-center gap-2">
                                                    <UsersIcon className="w-12 h-12 text-gray-600" />
                                                    <p>Aucun participant</p>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        currentTontine.participants.map(participant => (
                                            <motion.tr
                                                key={participant.id}
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                className="hover:bg-gray-700/30 transition"
                                            >
                                                <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-200 font-medium">
                                                    {participant.name}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-4 text-sm text-right">
                                                    <span className="text-blue-400 font-semibold">
                                                        {formatCurrency(participant.contribution)}
                                                    </span>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-4 text-sm text-center">
                                                    <span
                                                        className={`px-3 py-1 text-xs font-medium rounded-full border ${participant.status === "active"
                                                                ? "bg-green-500/20 text-green-400 border-green-500/30"
                                                                : "bg-red-500/20 text-red-400 border-red-500/30"
                                                            }`}
                                                    >
                                                        {participant.status === "active" ? "Actif" : "Inactif"}
                                                    </span>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-4 text-sm text-right">
                                                    <button
                                                        onClick={() => {
                                                            removeParticipant(currentTontine.id, participant.id);
                                                        }}
                                                        className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition"
                                                        title="Supprimer"
                                                    >
                                                        <TrashIcon className="w-4 h-4" />
                                                    </button>
                                                </td>
                                            </motion.tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {currentTontine.status === "pending" && (
                        <div className="flex justify-end space-x-4">
                            <button
                                className="bg-blue-500 text-gray-900 px-4 py-2 rounded-lg font-semibold hover:bg-blue-600 transition"
                                onClick={() => updateTontineStatus(currentTontine.id, "active")}
                            >
                                Démarrer la tontine
                            </button>
                        </div>
                    )}
                </div>
            )}

            {!currentTontine && filteredTontines.length > 0 && (
                <div className="mt-6">
                    <h3 className="text-lg font-semibold text-gray-200 mb-4">Tontines</h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {filteredTontines.map(tontine => (
                            <motion.div
                                key={tontine.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                whileHover={{ scale: 1.02, y: -2 }}
                                className="bg-gradient-to-br from-gray-700/30 to-gray-800/30 p-5 rounded-xl hover:from-gray-700/50 hover:to-gray-800/50 cursor-pointer transition border border-gray-600 hover:border-blue-400/50"
                                onClick={() => setCurrentTontine(tontine)}
                            >
                                <div className="flex items-start justify-between mb-3">
                                    <h4 className="font-bold text-gray-200 text-lg">{tontine.name}</h4>
                                    <span
                                        className={`px-2 py-1 text-xs font-medium rounded-full ${tontine.status === "active"
                                                ? "bg-green-500/20 text-green-400 border border-green-500/30"
                                                : tontine.status === "completed"
                                                    ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                                                    : "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30"
                                            }`}
                                    >
                                        {tontine.status === "active"
                                            ? "En cours"
                                            : tontine.status === "completed"
                                                ? "Terminée"
                                                : "En attente"}
                                    </span>
                                </div>
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2 text-sm text-gray-400">
                                        <UsersIcon className="w-4 h-4" />
                                        <span>{tontine.participants.length} participant{tontine.participants.length > 1 ? "s" : ""}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-gray-400">
                                        <CurrencyDollarIcon className="w-4 h-4" />
                                        <span>Cycle: {formatCurrency(tontine.cycleAmount)}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-gray-400">
                                        <CalendarIcon className="w-4 h-4" />
                                        <span>{formatDate(tontine.startDate)} - {formatDate(tontine.endDate)}</span>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            )}

            {!currentTontine && filteredTontines.length === 0 && !showForm && (
                <div className="text-center py-12">
                    <UsersIcon className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                    <p className="text-gray-400 mb-2">Aucune tontine {filterStatus !== "all" ? filterStatus === "active" ? "active" : filterStatus === "pending" ? "en attente" : "terminée" : ""}</p>
                    <p className="text-sm text-gray-500">Créez votre première tontine pour commencer</p>
                </div>
            )}
        </div>
    );
};

export default TontineManager;
