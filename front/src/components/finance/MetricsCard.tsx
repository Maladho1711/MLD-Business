import React from "react";
import type { FinancialMetric } from "./types";
import { ArrowTrendingUpIcon, ArrowTrendingDownIcon } from "@heroicons/react/24/outline";

interface MetricsCardProps {
  metric: FinancialMetric;
}

function formatCurrency(amount: number): string {
  return `${amount.toLocaleString()} GNF`;
}

const MetricsCard: React.FC<MetricsCardProps> = ({ metric }) => {
  return (
    <div className="p-5 bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl shadow-lg border border-gray-700 hover:border-cyan-400/50 transition-all duration-300">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-medium text-gray-400">{metric.name}</p>
        <div className="p-2 rounded-lg" style={{ backgroundColor: `${metric.color}20` }}>
          <metric.icon className="w-5 h-5" style={{ color: metric.color }} />
        </div>
      </div>
      <p className="text-3xl font-bold mb-2" style={{ color: metric.color }}>
        {formatCurrency(metric.value)}
      </p>
      <div className="flex items-center gap-1 text-xs">
        {metric.trend >= 0 ? (
          <ArrowTrendingUpIcon className="w-4 h-4 text-green-400" />
        ) : (
          <ArrowTrendingDownIcon className="w-4 h-4 text-red-400" />
        )}
        <span className={metric.trend >= 0 ? "text-green-400" : "text-red-400"}>
          {metric.trend >= 0 ? "+" : ""}
          {metric.trend.toFixed(1)}%
        </span>
        <span className="text-gray-500 ml-1">vs période précédente</span>
      </div>
    </div>
  );
};

export default MetricsCard;
