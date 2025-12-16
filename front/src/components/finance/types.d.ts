import type { ElementType, ReactNode } from "react";

export type TransactionType = "income" | "expense";
export type TontineFrequency = 'daily' | 'weekly' | 'monthly';
export type TontineStatus = 'active' | 'completed' | 'pending';

export interface Transaction {
    id: string;
    date: string;
    description: string;
    amount: number;
    type: TransactionType;
    category: string;
    status?: 'pending' | 'completed';
}

export interface TransactionSummary {
    totalIncome: number;
    totalExpense: number;
    balance: number;
}

export interface FinancialMetric {
    id: string;
    name: string;
    value: number;
    trend: number;
    icon: ElementType;
    color: string;
    description?: string;
}

export interface Budget {
    id: string;
    category: string;
    allocated: number;
    spent: number;
    remaining: number;
    period?: string;
    color?: string;
}

export interface FinancialGoal {
    id: string;
    name: string;
    target: number;
    current: number;
    deadline: string;
    color: string;
    description?: string;
    progress?: number;
}

export type DebtHistoryType = 'payment' | 'increase' | 'decrease' | 'creation' | 'modification';

export interface DebtPayment {
    amount: number;
    date: string;
    type?: DebtHistoryType;
    description?: string;
}

export type DebtPriority = 'low' | 'medium' | 'urgent';

export interface Debt {
    id: string;
    description: string;
    amount: number;
    date: string; // Date d'émission
    creditorName?: string; // Nom du créancier
    interestRate?: number;
    status?: 'active' | 'paid';
    remainingAmount?: number;
    paidDate?: string;
    paymentHistory?: DebtPayment[]; // Historique des paiements
    priority?: DebtPriority; // Priorité de la dette
}

export interface TontineParticipant {
    id: string;
    name: string;
    contribution: number;
    totalContributed?: number;
    nextPaymentDue?: string;
    status?: 'active' | 'inactive';
}

export interface Tontine {
    id: string;
    name: string;
    cycleAmount: number;
    frequency: TontineFrequency;
    participants: TontineParticipant[];
    startDate: string;
    endDate: string;
    status: TontineStatus;
    currentCycle?: number;
    totalAmount?: number;
    description?: string;
}

export interface CardProps {
    title?: string; // <-- OPTIONNEL
    children?: ReactNode; // <-- OPTIONNEL
    className?: string;
}

export interface ProgressBarProps {
    current: number;
    target: number;
    color?: string;
    showLabel?: boolean;
    className?: string;
}

export interface BudgetProgressProps {
    budgets: Budget[];
    title?: string; // <-- OPTIONNEL
    children?: ReactNode; // <-- OPTIONNEL
}

export interface GoalsProgressProps {
    goals: FinancialGoal[];
    title?: string; // <-- OPTIONNEL
    children?: ReactNode; // <-- OPTIONNEL
}
