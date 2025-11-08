import React, { useState } from "react";
import Sidebar from "../components/layout/Sidebar";

type FinanceDomain = {
  id: string;
  name: string;
  color: string;
  details: {
    label: string;
    value: number | string;
  }[];
};

const Finance: React.FC = () => {
  const [financeDomains] = useState<FinanceDomain[]>([
    {
      id: "f1",
      name: "Finance",
      color: "#FBBF24",
      details: [
        { label: "Total des dettes", value: "0 GNF" },
        { label: "Tontines", value: "0 GNF" },
      ],
    },
    {
      id: "f2",
      name: "Investissement",
      color: "#34D399",
      details: [
        { label: "Investissement actif", value: "0 GNF" },
        { label: "Profit cumulé", value: "0 GNF" },
      ],
    },
  ]);

  return (
    <div className="flex min-h-screen bg-white text-black">
      <Sidebar />

      <main className="flex-1 p-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-1">Finance</h1>
          <p className="text-gray-700">Résumé de vos activités financières</p>
        </div>

        {/* Vue d'ensemble des domaines financiers */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {financeDomains.map((domain) => (
            <div
              key={domain.id}
              className="p-6 rounded-xl text-center text-white shadow"
              style={{ backgroundColor: domain.color }}
            >
              <p className="font-semibold mb-2 text-lg">{domain.name}</p>
              {domain.details.map((detail, idx) => (
                <p key={idx} className="text-sm">
                  {detail.label}: <span className="font-bold">{detail.value}</span>
                </p>
              ))}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default Finance;
