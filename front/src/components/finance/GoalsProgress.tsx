import React from "react";
import { ProgressBar } from "./ProgressBar";
import type { FinancialGoal } from "./types";

function formatCurrency(amount: number): string {
  return `${amount.toLocaleString()} GNF`;
}

interface GoalsProgressProps {
  goals: FinancialGoal[];
}

const GoalsProgress: React.FC<GoalsProgressProps> = ({ goals }) => {
  return (
    <div>
      <h2 className="text-xl font-semibold mb-6 text-cyan-400">Objectifs Financiers</h2>
      <div className="space-y-6">
        {goals.map((goal) => {
          const progress = Math.round((goal.current / goal.target) * 100);

          return (
            <div key={goal.id} className="space-y-3">
              <div className="flex justify-between items-center">
                <p className="font-semibold text-gray-200">{goal.name}</p>
                <p className="text-sm text-cyan-400 font-medium">{progress}% atteint</p>
              </div>

              <ProgressBar
                current={goal.current}
                target={goal.target}
                color={goal.color}
              />

              <div className="flex justify-between text-sm">
                <p className="text-gray-400">Actuel: <span className="text-gray-200 font-medium">{formatCurrency(goal.current)}</span></p>
                <p className="text-gray-400">Objectif: <span className="text-gray-200 font-medium">{formatCurrency(goal.target)}</span></p>
              </div>
              <p className="text-xs text-gray-500">Échéance: {new Date(goal.deadline).toLocaleDateString("fr-FR")}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default GoalsProgress;
