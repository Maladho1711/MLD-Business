import React, { useState } from "react";
import type { Moto } from "./MotoCard";

interface AddMotoFormProps {
  onAdd: (data: Omit<Moto, "id" | "weeklyRevenueHistory" | "weeklyPanneHistory">) => void;
  onCancel: () => void;
}

const AddMotoForm: React.FC<AddMotoFormProps> = ({ onAdd, onCancel }) => {
  const [name, setName] = useState("");
  const [dailyRate, setDailyRate] = useState(0);
  const [daysPerWeek, setDaysPerWeek] = useState(0);
  const [investment, setInvestment] = useState(0);
  const [driverName, setDriverName] = useState("");
  const [location, setLocation] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [status, setStatus] = useState<"Active" | "Inactive">("Active");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd({
      name,
      dailyRate,
      daysPerWeek,
      investment,
      driverName,
      location,
      purchaseDate,
      status,
    });

    // Reset form
    setName("");
    setDailyRate(0);
    setDaysPerWeek(0);
    setInvestment(0);
    setDriverName("");
    setLocation("");
    setPurchaseDate("");
    setStatus("Active");
  };

  return (
    <div className="bg-gray-800 p-6 rounded-xl shadow-md max-w-md">
      <h2 className="text-xl font-bold text-cyan-400 mb-4">Ajouter une Moto</h2>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <input
          type="text"
          placeholder="Nom de la moto"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="p-2 rounded bg-gray-700 text-gray-100"
          required
        />
        <input
          type="number"
          placeholder="Tarif journalier (GNF)"
          value={dailyRate}
          onChange={(e) => setDailyRate(Number(e.target.value))}
          className="p-2 rounded bg-gray-700 text-gray-100"
          required
        />
        <input
          type="number"
          placeholder="Jours par semaine"
          value={daysPerWeek}
          onChange={(e) => setDaysPerWeek(Number(e.target.value))}
          className="p-2 rounded bg-gray-700 text-gray-100"
          required
        />
        <input
          type="number"
          placeholder="Investissement (GNF)"
          value={investment}
          onChange={(e) => setInvestment(Number(e.target.value))}
          className="p-2 rounded bg-gray-700 text-gray-100"
          required
        />
        <input
          type="text"
          placeholder="Nom du conducteur"
          value={driverName}
          onChange={(e) => setDriverName(e.target.value)}
          className="p-2 rounded bg-gray-700 text-gray-100"
          required
        />
        <input
          type="text"
          placeholder="Localisation"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="p-2 rounded bg-gray-700 text-gray-100"
          required
        />
        <input
          type="date"
          value={purchaseDate}
          onChange={(e) => setPurchaseDate(e.target.value)}
          className="p-2 rounded bg-gray-700 text-gray-100"
          required
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as "Active" | "Inactive")}
          className="p-2 rounded bg-gray-700 text-gray-100"
        >
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>

        <div className="flex gap-2 mt-2">
          <button
            type="submit"
            className="flex-1 bg-cyan-400 text-gray-900 rounded p-2 hover:bg-cyan-500 transition"
          >
            Ajouter
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 bg-red-500 text-white rounded p-2 hover:bg-red-600 transition"
          >
            Annuler
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddMotoForm;
