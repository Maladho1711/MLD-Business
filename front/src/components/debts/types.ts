export interface DebtMovement {
  amount: number;
  date: string;
  creditorName?: string;
  type: 'payment' | 'increase';
  debtId: string;
}

export interface PeriodStats {
  totalPaid: number;
  totalIncreased: number;
  netChange: number;
  movements: DebtMovement[];
}

