import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import DebtManager from "./DebtManager";
import TontineManager from "./TontineManager";

interface FinanceManagerProps {
    className?: string;
}

const FinanceManager: React.FC<FinanceManagerProps> = ({ className = "" }) => {
    const [activeTab, setActiveTab] = useState<"debts" | "tontines">("debts");
    const [refreshKey, setRefreshKey] = useState(0);

    // Écouter les changements dans localStorage pour synchroniser
    useEffect(() => {
        const handleStorageChange = () => {
            setRefreshKey(prev => prev + 1);
        };

        window.addEventListener("storage", handleStorageChange);
        // Écouter aussi les changements locaux
        const interval = setInterval(() => {
            setRefreshKey(prev => prev + 1);
        }, 1000);

        return () => {
            window.removeEventListener("storage", handleStorageChange);
            clearInterval(interval);
        };
    }, []);

    return (
        <div className={`bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-lg border border-gray-700 ${className}`}>
            {/* Onglets */}
            <div className="flex items-center gap-2 mb-6 border-b border-gray-700">
                <button
                    onClick={() => setActiveTab("debts")}
                    className={`px-4 py-2 text-sm font-semibold rounded-t-lg transition ${
                        activeTab === "debts"
                            ? "bg-cyan-500/20 text-cyan-400 border-b-2 border-cyan-400"
                            : "text-gray-400 hover:text-gray-200"
                    }`}
                >
                    Dettes
                </button>
                <button
                    onClick={() => setActiveTab("tontines")}
                    className={`px-4 py-2 text-sm font-semibold rounded-t-lg transition ${
                        activeTab === "tontines"
                            ? "bg-cyan-500/20 text-cyan-400 border-b-2 border-cyan-400"
                            : "text-gray-400 hover:text-gray-200"
                    }`}
                >
                    Tontines
                </button>
            </div>

            {/* Contenu */}
            <AnimatePresence mode="wait">
                {activeTab === "debts" ? (
                    <motion.div
                        key="debts"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ duration: 0.3 }}
                    >
                        <DebtManager key={refreshKey} className="!bg-transparent !border-0 !shadow-none !p-0" />
                    </motion.div>
                ) : (
                    <motion.div
                        key="tontines"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ duration: 0.3 }}
                    >
                        <TontineManager key={refreshKey} className="!bg-transparent !border-0 !shadow-none !p-0" />
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default FinanceManager;

