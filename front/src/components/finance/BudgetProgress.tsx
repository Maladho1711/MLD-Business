import React from "react";
import type { Budget } from "./types";
import { formatCurrency, calculateProgress } from "../../utils/formatters";
import type { CardProps } from "./types";

interface BudgetProgressProps extends CardProps {
    budgets: Budget[];
}

const BudgetProgress: React.FC<BudgetProgressProps> = ({
    budgets,
    title = "Progression du Budget",
    className = ""
}) => {
    const totalAllocated = budgets.reduce((sum, budget) => sum + budget.allocated, 0);
    const totalSpent = budgets.reduce((sum, budget) => sum + budget.spent, 0);
    const totalProgress = calculateProgress(totalSpent, totalAllocated);

    return (
        <div>
            <h2 className="text-xl font-semibold mb-6 text-cyan-400">{title}</h2>
            <div className="mb-6 bg-gray-700/30 rounded-lg p-4">
                <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-400">Budget total: <span className="text-gray-200 font-medium">{formatCurrency(totalAllocated)}</span></span>
                    <span className="text-cyan-400 font-medium">Utilisé: {totalProgress}%</span>
                </div>
                <div className="h-3 w-full bg-gray-700 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-cyan-500 rounded-full transition-all duration-300"
                        style={{ width: `${totalProgress}%` }}
                    />
                </div>
            </div>

            <div className="space-y-4">
                {budgets.map((budget) => {
                    const progress = calculateProgress(budget.spent, budget.allocated);
                    const progressColor = progress > 90 ? '#ef4444' : progress > 75 ? '#f59e0b' : '#10b981';

                    return (
                        <div key={budget.id} className="space-y-3 bg-gray-700/30 rounded-lg p-4">
                            <div className="flex justify-between items-center">
                                <div>
                                    <p className="font-semibold text-gray-200">{budget.category}</p>
                                    {budget.period && (
                                        <p className="text-xs text-gray-500">{budget.period}</p>
                                    )}
                                </div>
                                <p className="text-sm text-cyan-400 font-medium">{progress}% utilisé</p>
                            </div>

                            <div className="h-3 w-full bg-gray-700 rounded-full overflow-hidden">
                                <div
                                    className="h-full rounded-full transition-all duration-300"
                                    style={{ width: `${progress}%`, backgroundColor: progressColor }}
                                />
                            </div>

                            <div className="flex justify-between text-sm">
                                <div className="space-x-4 text-gray-400">
                                    <span>Alloué: <span className="text-gray-200">{formatCurrency(budget.allocated)}</span></span>
                                    <span>Dépensé: <span className="text-gray-200">{formatCurrency(budget.spent)}</span></span>
                                </div>
                                <p className="font-medium text-gray-200">
                                    Reste: {formatCurrency(budget.remaining)}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default BudgetProgress;
