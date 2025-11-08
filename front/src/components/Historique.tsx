import React from "react";
import { motion } from "framer-motion";

type HistoriqueProps = {
  weeklyRevenueHistory: number[];
  weeklyPanneHistory: string[];
};

const Historique: React.FC<HistoriqueProps> = ({ weeklyRevenueHistory, weeklyPanneHistory }) => {
  return (
    <div className="mt-6 bg-gray-800 rounded-xl p-3 max-h-44 overflow-y-auto">
      <h3 className="font-semibold text-cyan-300 mb-2">Historique</h3>
      <ul className="text-sm text-gray-300 space-y-1">
        {weeklyRevenueHistory.map((rev, idx) => (
          <motion.li
            key={idx}
            className="flex justify-between border-b border-gray-700 py-1 px-2 rounded hover:bg-gray-700 transition"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.05 }}
          >
            <span>Semaine {idx + 1}</span>
            <span>{rev.toLocaleString()} GNF - {weeklyPanneHistory[idx] || "Aucune"}</span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
};

export default Historique;
