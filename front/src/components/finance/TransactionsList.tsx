import React from "react";
import type { Transaction } from "./types";
import { formatCurrency } from "../../utils/formatters";

interface TransactionsListProps {
  transactions: Transaction[];
}

const TransactionsList: React.FC<TransactionsListProps> = ({ transactions }) => (
  <div className="bg-white rounded-xl shadow-md p-6">
    <h2 className="text-xl font-semibold mb-4">Transactions Récentes</h2>
    <ul className="space-y-2 max-h-80 overflow-y-auto">
      {transactions.map(transaction => (
        <li
          key={transaction.id}
          className="flex justify-between p-3 rounded-lg hover:bg-gray-50 transition"
        >
          <div>
            <p className="font-medium text-gray-900">{transaction.description}</p>
            <p className="text-sm text-gray-500">{new Date(transaction.date).toLocaleDateString("fr-FR")}</p>
          </div>
          <p className={`font-semibold ${transaction.type === "income" ? "text-green-600" : "text-red-600"}`}>
            {transaction.type === "income" ? "+" : "-"}{formatCurrency(transaction.amount)}
          </p>
        </li>
      ))}
    </ul>
  </div>
);

export default TransactionsList;
