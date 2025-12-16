import React from "react";
import { motion } from "framer-motion";
import { FiUser, FiMapPin, FiCalendar, FiTrendingUp } from "react-icons/fi";

// Inline type
export type Moto = {
  id: string;
  name: string;
  dailyRate: number;
  daysPerWeek: number;
  investment: number;
  driverName: string;
  location: string;
  purchaseDate: string;
  status: "Active" | "Inactive";
  weeklyRevenueHistory: number[];
  weeklyPanneHistory: string[];
};

type MotoCardProps = {
  moto: Moto;
  onOpenModal: (type: "revenu" | "panne") => void;
};

const MotoCard: React.FC<MotoCardProps> = ({ moto, onOpenModal }) => {
  const totalRevenue = moto.weeklyRevenueHistory.reduce((a, b) => a + b, 0);
  const remaining = moto.investment - totalRevenue;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.05, boxShadow: "0 15px 35px rgba(0, 255, 255, 0.4)" }}
      transition={{ duration: 0.3 }}
      className="bg-gray-900 rounded-3xl shadow-2xl p-6 flex flex-col justify-between"
    >
      <div className="flex justify-center mb-4">
        <div className="w-20 h-20 bg-gray-700 rounded-full flex items-center justify-center text-blue-400 font-bold text-xl">🏍️</div>
      </div>

      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold text-blue-400">{moto.name}</h2>
        <motion.span
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className={`px-3 py-1 rounded-full font-semibold text-sm ${
            moto.status === "Active" ? "bg-green-500 text-white" : "bg-red-500 text-white"
          }`}
        >
          {moto.status}
        </motion.span>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4 text-gray-300 text-sm">
        <p className="flex items-center gap-1"><FiUser className="text-blue-400" /> {moto.driverName}</p>
        <p className="flex items-center gap-1"><FiMapPin className="text-blue-400" /> {moto.location}</p>
        <p className="flex items-center gap-1"><FiCalendar className="text-blue-400" /> {new Date(moto.purchaseDate).toLocaleDateString()}</p>
        <p className="flex items-center gap-1"><FiTrendingUp className="text-blue-400" /> {moto.daysPerWeek} jours/semaine</p>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4 bg-gray-800 p-3 rounded-xl">
        <p>Tarif/Jour: <span className="font-semibold">{moto.dailyRate.toLocaleString()} GNF</span></p>
        <p>Investissement: <span className="font-semibold">{moto.investment.toLocaleString()} GNF</span></p>
      </div>

      <div className="mb-4">
        <p className="text-gray-300 font-semibold mb-1">Investissement restant: {remaining.toLocaleString()} GNF</p>
        <div className="w-full h-3 bg-gray-700 rounded-full overflow-hidden">
          <motion.div
            className="h-3 bg-green-500"
            initial={{ width: 0 }}
            animate={{ width: `${Math.min((totalRevenue / moto.investment) * 100, 100)}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        <button
          className="flex-1 bg-blue-400 text-gray-900 rounded px-4 py-2 hover:bg-blue-500 transition shadow-md hover:shadow-xl"
          onClick={() => onOpenModal("revenu")}
        >
          Ajouter Revenu Hebdo
        </button>
        <button
          className="flex-1 bg-red-500 text-white rounded px-4 py-2 hover:bg-red-600 transition shadow-md hover:shadow-xl"
          onClick={() => onOpenModal("panne")}
        >
          Ajouter Panne
        </button>
      </div>

      <div className="mt-6 bg-gray-800 rounded-xl p-3 max-h-44 overflow-y-auto">
        <h3 className="font-semibold text-blue-300 mb-2">Historique</h3>
        <ul className="text-sm text-gray-300 space-y-1">
          {moto.weeklyRevenueHistory.map((rev, idx) => (
            <li key={idx} className="flex justify-between border-b border-gray-700 py-1 px-2 rounded hover:bg-gray-700 transition">
              <span>Semaine {idx + 1}</span>
              <span>{rev.toLocaleString()} GNF - {moto.weeklyPanneHistory[idx] || "Aucune"}</span>
            </li>
          ))}
        </ul>
      </div>
    </motion.div>
  );
};

export default MotoCard;
