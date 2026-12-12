import { useState } from 'react';
import { Plus, Trash2, Target, TrendingUp } from 'lucide-react';
import type { Budget, Category, SavingsGoal, Transaction, TransactionType } from '../types/finance';

interface FinanceTrackerProps {
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
  onAddTransaction: (tx: Omit<Transaction, 'id'>) => void;
  onDeleteTransaction: (id: string) => void;
  onUpdateGoal: (id: string, addedAmount: number) => void;
}

const CATEGORIES: Category[] = [
  'Salary',
  'Freelance',
  'Investments',
  'Housing',
  'Food & Dining',
  'Transportation',
  'Utilities',
  'Entertainment',
  'Healthcare',
  'Shopping',
  'Savings',
];

export function FinanceTracker({
  transactions,
  budgets,
  goals,
  onAddTransaction,
  onDeleteTransaction,
  onUpdateGoal,
}: FinanceTrackerProps) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState<Category>('Food & Dining');
  const [filterType, setFilterType] = useState<'all' | TransactionType>('all');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!title.trim() || isNaN(num) || num <= 0) return;

    onAddTransaction({
      title: title.trim(),
      amount: num,
      type,
      category,
      date: new Date().toISOString().split('T')[0],
    });
    setTitle('');
    setAmount('');
  };

  const filteredTransactions = transactions.filter((t) =>
    filterType === 'all' ? true : t.type === filterType
  );

  const categorySpend = transactions
    .filter((t) => t.type === 'expense')
    .reduce<Record<string, number>>((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {});

  return (
    <div className="space-y-6">
      {/* Add Transaction Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6"
      >
        <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
          <Plus className="h-4 w-4 text-emerald-400" />
          Log New Transaction
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="text"
            placeholder="Description (e.g., Groceries)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            required
          />
          <input
            type="number"
            step="0.01"
            min="0.01"
            placeholder="Amount (₹)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            required
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as TransactionType)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
          >
            Add Entry
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Transactions List */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-base font-semibold text-white">Recent Transactions</h3>
            <div className="flex gap-1.5">
              {(['all', 'income', 'expense'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilterType(f)}
                  className={`rounded-lg px-3 py-1 text-xs font-medium capitalize transition ${
                    filterType === f
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-800 max-h-[420px] overflow-y-auto pr-1">
            {filteredTransactions.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium text-white">{tx.title}</p>
                  <p className="text-xs text-slate-400">
                    {tx.category} • {tx.date}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`text-sm font-semibold ${
                      tx.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}₹{tx.amount.toLocaleString('en-IN')}
                  </span>
                  <button
                    onClick={() => onDeleteTransaction(tx.id)}
                    className="text-slate-500 hover:text-rose-400 transition"
                    title="Delete transaction"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Budgets & Goals */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-sky-400" />
              Monthly Budgets
            </h3>
            <div className="space-y-3.5">
              {budgets.map((b) => {
                const spent = categorySpend[b.category] || 0;
                const pct = Math.min(100, Math.round((spent / b.limit) * 100));
                const over = spent > b.limit;
                return (
                  <div key={b.category}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-300">{b.category}</span>
                      <span className={over ? 'text-rose-400 font-semibold' : 'text-slate-400'}>
                        ₹{spent.toLocaleString('en-IN')} / ₹{b.limit.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          over ? 'bg-rose-500' : 'bg-sky-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
              <Target className="h-4 w-4 text-emerald-400" />
              Savings Goals
            </h3>
            <div className="space-y-4">
              {goals.map((g) => {
                const pct = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
                return (
                  <div key={g.id} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-200">{g.name}</span>
                      <span className="text-emerald-400">{pct}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>
                        ₹{g.currentAmount.toLocaleString('en-IN')} / ₹{g.targetAmount.toLocaleString('en-IN')}
                      </span>
                      <button
                        onClick={() => onUpdateGoal(g.id, 5000)}
                        className="rounded bg-slate-800 px-2 py-0.5 text-emerald-400 hover:bg-slate-700"
                      >
                        +₹5,000
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
