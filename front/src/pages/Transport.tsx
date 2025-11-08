import React, { useState, useEffect, useMemo } from "react";
import Sidebar from "../components/layout/Sidebar";

// Définition “inline” du type Moto pour ne pas créer un type séparé
interface Moto {
  id: string;
  name: string;
  dailyRate: number;
  daysPerWeek: number;
  status: "Active" | "Inactive";
  weeklyRevenueHistory: number[];
  weeklyPanneHistory: string[];
}

const Transport: React.FC = () => {
  const [motos, setMotos] = useState<Moto[]>(() => {
    const stored = localStorage.getItem("motos");
    return stored ? JSON.parse(stored) : [];
  });

  const [showRevenuForm, setShowRevenuForm] = useState<{ visible: boolean; motoId: string | null }>({ visible: false, motoId: null });
  const [showPanneForm, setShowPanneForm] = useState<{ visible: boolean; motoId: string | null }>({ visible: false, motoId: null });

  const [revenue, setRevenue] = useState<number>(0);
  const [panne, setPanne] = useState<string>("");

  useEffect(() => {
    localStorage.setItem("motos", JSON.stringify(motos));
  }, [motos]);

  const handleAddRevenue = () => {
    if (!showRevenuForm.motoId) return;
    setMotos(prev =>
      prev.map(m =>
        m.id === showRevenuForm.motoId
          ? { ...m, weeklyRevenueHistory: [...m.weeklyRevenueHistory, revenue], weeklyPanneHistory: [...m.weeklyPanneHistory, panne] }
          : m
      )
    );
    setShowRevenuForm({ visible: false, motoId: null });
    setRevenue(0);
    setPanne("");
  };

  const handleAddPanne = () => {
    if (!showPanneForm.motoId || panne.trim() === "") return;
    setMotos(prev =>
      prev.map(m =>
        m.id === showPanneForm.motoId
          ? { ...m, weeklyRevenueHistory: [...m.weeklyRevenueHistory, 0], weeklyPanneHistory: [...m.weeklyPanneHistory, panne] }
          : m
      )
    );
    setShowPanneForm({ visible: false, motoId: null });
    setPanne("");
  };

  // Statistiques
  const totalActive = useMemo(() => motos.filter(m => m.status === "Active").length, [motos]);
  const totalInactive = useMemo(() => motos.filter(m => m.status === "Inactive").length, [motos]);
  const totalDailyRevenue = useMemo(() => motos.reduce((sum, m) => sum + m.dailyRate * m.daysPerWeek, 0), [motos]);
  const totalWeeklyProfit = useMemo(() => motos.reduce((sum, m) => sum + m.weeklyRevenueHistory.reduce((a, b) => a + b, 0), 0), [motos]);

  return (
    <div className="flex min-h-screen w-full bg-gray-900 text-gray-100">
      <Sidebar />
      <main className="flex-1 p-6">
        <h1 className="text-4xl font-extrabold mb-2 text-cyan-400">Gestion du Transport</h1>
        <p className="text-gray-400 mb-6">Suivez vos motos et leur rentabilité</p>

        {/* Statistiques globales */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <div className="bg-gray-800 rounded-2xl p-6 shadow-md text-center">
            <p className="text-sm text-gray-400">Motos en marche</p>
            <p className="text-2xl font-bold text-cyan-400">{totalActive}</p>
          </div>
          <div className="bg-gray-800 rounded-2xl p-6 shadow-md text-center">
            <p className="text-sm text-gray-400">Motos inactives</p>
            <p className="text-2xl font-bold text-cyan-400">{totalInactive}</p>
          </div>
          <div className="bg-gray-800 rounded-2xl p-6 shadow-md text-center">
            <p className="text-sm text-gray-400">Revenu journalier total</p>
            <p className="text-2xl font-bold text-cyan-400">{totalDailyRevenue.toLocaleString()} GNF</p>
          </div>
          <div className="bg-gray-800 rounded-2xl p-6 shadow-md text-center">
            <p className="text-sm text-gray-400">Profit cette semaine</p>
            <p className="text-2xl font-bold text-cyan-400">{totalWeeklyProfit.toLocaleString()} GNF</p>
          </div>
        </div>

        {/* Liste des motos */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {motos.map(moto => (
            <div key={moto.id} className="bg-gray-800 rounded-2xl p-4 shadow-md">
              <h2 className="text-xl font-bold text-cyan-400">{moto.name}</h2>
              <p>Statut: {moto.status}</p>
              <p>Revenu cette semaine: {moto.weeklyRevenueHistory.reduce((a, b) => a + b, 0)} GNF</p>

              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => setShowRevenuForm({ visible: true, motoId: moto.id })}
                  className="bg-cyan-400 px-3 py-1 rounded hover:bg-cyan-500 transition"
                >
                  Ajouter Revenu
                </button>
                <button
                  onClick={() => setShowPanneForm({ visible: true, motoId: moto.id })}
                  className="bg-red-500 px-3 py-1 rounded hover:bg-red-600 transition"
                >
                  Ajouter Panne
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Mini-Formulaire Revenu */}
        {showRevenuForm.visible && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center">
            <div className="bg-gray-900 p-6 rounded-lg w-96">
              <h2 className="text-2xl font-bold text-cyan-400 mb-4">Ajouter Revenu Hebdo</h2>
              <input
                type="number"
                value={revenue}
                onChange={e => setRevenue(Number(e.target.value))}
                placeholder="Revenu (GNF)"
                className="w-full p-2 mb-3 rounded bg-gray-800 text-gray-100"
              />
              <input
                type="text"
                value={panne}
                onChange={e => setPanne(e.target.value)}
                placeholder="Panne (optionnel)"
                className="w-full p-2 mb-3 rounded bg-gray-800 text-gray-100"
              />
              <div className="flex justify-end gap-2">
                <button onClick={() => setShowRevenuForm({ visible: false, motoId: null })} className="px-3 py-1 rounded bg-gray-600 hover:bg-gray-700">
                  Retour
                </button>
                <button onClick={handleAddRevenue} className="px-3 py-1 rounded bg-cyan-400 hover:bg-cyan-500">
                  Ajouter
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Mini-Formulaire Panne */}
        {showPanneForm.visible && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center">
            <div className="bg-gray-900 p-6 rounded-lg w-96">
              <h2 className="text-2xl font-bold text-red-500 mb-4">Ajouter Panne</h2>
              <input
                type="text"
                value={panne}
                onChange={e => setPanne(e.target.value)}
                placeholder="Description de la panne"
                className="w-full p-2 mb-3 rounded bg-gray-800 text-gray-100"
              />
              <div className="flex justify-end gap-2">
                <button onClick={() => setShowPanneForm({ visible: false, motoId: null })} className="px-3 py-1 rounded bg-gray-600 hover:bg-gray-700">
                  Retour
                </button>
                <button onClick={handleAddPanne} className="px-3 py-1 rounded bg-red-500 hover:bg-red-600">
                  Ajouter
                </button>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
};

export default Transport;
