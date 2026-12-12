import { ArrowDownRight, ArrowUpRight, PiggyBank, Sparkles, Wallet } from 'lucide-react';
import type { Budget, SavingsGoal, Transaction } from '../types/finance';

interface DashboardOverviewProps {
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
  onNavigate: (tab: 'tracker' | 'ai' | 'courses' | 'videos' | 'community') => void;
}

export function DashboardOverview({
  transactions,
  budgets,
  goals,
  onNavigate,
}: DashboardOverviewProps) {
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpenses = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const netCashFlow = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? Math.round((netCashFlow / totalIncome) * 100) : 0;

  const totalGoalSaved = goals.reduce((sum, g) => sum + g.currentAmount, 0);
  const totalGoalTarget = goals.reduce((sum, g) => sum + g.targetAmount, 0);

  const categorySpend = transactions
    .filter((t) => t.type === 'expense')
    .reduce<Record<string, number>>((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {});

  const topCategories = Object.entries(categorySpend)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const overBudgetCount = budgets.filter(
    (b) => (categorySpend[b.category] || 0) > b.limit
  ).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-sm font-medium">Net Cash Flow</span>
            <Wallet className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            ₹{netCashFlow.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Savings rate: <span className="text-emerald-400 font-semibold">{savingsRate}%</span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-sm font-medium">Monthly Income</span>
            <ArrowUpRight className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-400">
            +₹{totalIncome.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {transactions.filter((t) => t.type === 'income').length} income entries
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-sm font-medium">Monthly Expenses</span>
            <ArrowDownRight className="h-4 w-4 text-rose-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-rose-400">
            -₹{totalExpenses.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {overBudgetCount > 0 ? (
              <span className="text-amber-400">{overBudgetCount} category over budget</span>
            ) : (
              <span className="text-emerald-400">All budgets on track</span>
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-sm font-medium">Goals Progress</span>
            <PiggyBank className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            ₹{totalGoalSaved.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            of ₹{totalGoalTarget.toLocaleString('en-IN')} target
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-white">Top Spending Categories</h3>
            <button
              onClick={() => onNavigate('tracker')}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
            >
              Manage Tracker →
            </button>
          </div>
          <div className="space-y-4">
            {topCategories.map(([category, amount]) => {
              const pct = totalExpenses > 0 ? Math.round((amount / totalExpenses) * 100) : 0;
              return (
                <div key={category}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-200">{category}</span>
                    <span className="text-slate-300 font-medium">
                      ₹{amount.toLocaleString('en-IN')} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/50 to-slate-900 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-emerald-400 mb-3">
              <Sparkles className="h-5 w-5" />
              <h3 className="text-base font-semibold">AI Financial Coach</h3>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Your current savings rate is{' '}
              <span className="font-semibold text-white">{savingsRate}%</span>.{' '}
              {savingsRate >= 20
                ? 'You are hitting the 20% savings benchmark from the 50/30/20 rule! Consider directing surplus cash toward your PPF/ELSS (80C) or Nifty 50 Direct SIPs.'
                : 'Try trimming discretionary categories to reach the 20% savings target.'}
            </p>
          </div>
          <div className="mt-6 space-y-2">
            <button
              onClick={() => onNavigate('ai')}
              className="w-full rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
            >
              Ask AI Advisor
            </button>
            <button
              onClick={() => onNavigate('courses')}
              className="w-full rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 transition"
            >
              Take a 10-Min Course
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
