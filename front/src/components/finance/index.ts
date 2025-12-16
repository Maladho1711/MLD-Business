// src/components/finance/index.ts

// Composants
export { default as MetricsCard } from "./MetricsCard";
export { default as TransactionsList } from "./TransactionsList";
export { default as GoalsProgress } from "./GoalsProgress";
export { default as BudgetProgress } from "./BudgetProgress";
export { default as DebtManager } from "./DebtManager";
export { default as TontineManager } from "./TontineManager";

// Types
export type { 
  TransactionType,
  TontineFrequency,
  TontineStatus,
  Transaction,
  TransactionSummary,
  FinancialMetric,
  Budget,
  FinancialGoal,
  Debt,
  TontineParticipant,
  Tontine,
  CardProps,
  ProgressBarProps
} from "./types";
