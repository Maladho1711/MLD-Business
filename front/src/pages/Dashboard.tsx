import React, { useState, useMemo } from "react";
import Sidebar from "../components/layout/Sidebar";

type Transaction = {
  id: string;
  date: string;
  amount: number;
  category: string;
  note?: string;
};

type Domain = {
  id: string;
  name: string;
  color: string;
  details: { label: string; value: number | string }[];
};

const Dashboard: React.FC = () => {
  const [transactions] = useState<Transaction[]>([
    { id: "t1", date: new Date().toISOString(), amount: 5000, category: "Vente" },
    { id: "t2", date: new Date().toISOString(), amount: -1500, category: "Carburant" },
    { id: "t3", date: new Date().toISOString(), amount: 3000, category: "Tontine" },
    { id: "t4", date: new Date().toISOString(), amount: -800, category: "Maintenance" },
  ]);

  const totalIncome = useMemo(
    () => transactions.filter(t => t.amount > 0).reduce((sum, t) => sum + t.amount, 0),
    [transactions]
  );

  const [domains] = useState<Domain[]>([
    {
      id: "transport",
      name: "Transport",
      color: "#1E3A8A", // Bleu sombre
      details: [
        { label: "Motos actives", value: 12 },
        { label: "Investissement", value: "12,000,000 GNF" },
        { label: "Profit cumulé", value: "8,000,000 GNF" },
        { label: "ROI Transport", value: "66%" },
      ],
    },
    {
      id: "finance",
      name: "Finance",
      color: "#B45309", // Jaune foncé
      details: [
        { label: "Total des dettes", value: "5,000,000 GNF" },
        { label: "Tontines", value: "7,500,000 GNF" },
        { label: "Investissement global", value: "20,000,000 GNF" },
      ],
    },
  ]);

  return (
    <div className="flex min-h-screen w-full bg-gray-900 text-gray-100">
      <Sidebar /> {/* Sidebar fixe sombre */}

      <main className="flex-1 p-6">
        {/* HEADER */}
        <div className="mb-6">
          <h1 className="text-4xl font-extrabold mb-2 text-cyan-400">Tableau de bord</h1>
          <p className="text-gray-400 text-lg">Résumé complet de toutes les activités et finances</p>
        </div>

        {/* CARDS RÉSUMÉ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          {[
            { label: "Revenu Hebdomadaire", value: (totalIncome / 4).toLocaleString() + " GNF" },
            { label: "Revenu Mensuel", value: totalIncome.toLocaleString() + " GNF" },
            { label: "Solde Actuel", value: totalIncome.toLocaleString() + " GNF" },
            { label: "Transactions", value: transactions.length },
          ].map((card, idx) => (
            <div
              key={idx}
              className="bg-gray-800 hover:bg-gray-700 rounded-2xl shadow-md p-6 text-center transition duration-300"
            >
              <p className="text-sm font-medium text-gray-400">{card.label}</p>
              <p className="text-3xl font-bold mt-2 text-cyan-400">{card.value}</p>
            </div>
          ))}
        </div>

        {/* DOMAINES */}
        <div className="mb-6">
          <h2 className="text-2xl font-semibold mb-4 text-cyan-400">Domaines d'Activité</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {domains.map(domain => (
              <div
                key={domain.id}
                className="rounded-2xl shadow-md p-5 hover:shadow-lg transition duration-300"
                style={{ backgroundColor: domain.color, color: "#f9fafb" }}
              >
                <p className="font-bold text-xl mb-3">{domain.name}</p>
                {domain.details.map((d, idx) => (
                  <p key={idx} className="text-sm mb-1">
                    {d.label}: <span className="font-semibold">{d.value}</span>
                  </p>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* TRANSACTIONS RÉCENTES */}
        <div className="bg-gray-800 rounded-2xl shadow-md p-6">
          <h2 className="text-2xl font-semibold mb-4 text-cyan-400">Transactions Récentes</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left table-auto text-gray-100">
              <thead>
                <tr className="bg-gray-700 text-gray-200">
                  {["Date", "Montant", "Catégorie", "Note"].map((h, idx) => (
                    <th key={idx} className="px-4 py-2">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {transactions.map((t, idx) => (
                  <tr key={idx} className="border-b border-gray-700 even:bg-gray-800">
                    <td className="px-4 py-2">{new Date(t.date).toLocaleDateString()}</td>
                    <td className={`px-4 py-2 font-semibold ${t.amount > 0 ? "text-green-400" : "text-red-400"}`}>
                      {t.amount.toLocaleString()} GNF
                    </td>
                    <td className="px-4 py-2">{t.category}</td>
                    <td className="px-4 py-2">{t.note || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
