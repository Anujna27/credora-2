import { useEffect, useState } from 'react';
import {
  BookOpen,
  Globe,
  LayoutDashboard,
  Sparkles,
  Wallet,
  Video,
} from 'lucide-react';
import {
  INITIAL_BUDGETS,
  INITIAL_GOALS,
  INITIAL_TRANSACTIONS,
} from './data/initialData';
import type { Budget, SavingsGoal, Transaction } from './types/finance';
import { DashboardOverview } from './components/DashboardOverview';
import { FinanceTracker } from './components/FinanceTracker';
import { AIChatAdvisor } from './components/AIChatAdvisor';
import { LiteracyCourses } from './components/LiteracyCourses';
import { YouTubeHub } from './components/YouTubeHub';
import { CommunityInsights } from './components/CommunityInsights';

type Tab = 'overview' | 'tracker' | 'ai' | 'courses' | 'videos' | 'community';

export function App() {
  const [activeTab, setActiveTab] = useState<Tab>('overview');

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    try {
      const saved = localStorage.getItem('credora_transactions');
      return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
    } catch {
      return INITIAL_TRANSACTIONS;
    }
  });

  const [budgets] = useState<Budget[]>(INITIAL_BUDGETS);

  const [goals, setGoals] = useState<SavingsGoal[]>(() => {
    try {
      const saved = localStorage.getItem('credora_goals');
      return saved ? JSON.parse(saved) : INITIAL_GOALS;
    } catch {
      return INITIAL_GOALS;
    }
  });

  useEffect(() => {
    localStorage.setItem('credora_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('credora_goals', JSON.stringify(goals));
  }, [goals]);

  const handleAddTransaction = (tx: Omit<Transaction, 'id'>) => {
    setTransactions((prev) => [{ ...tx, id: `tx-${Date.now()}` }, ...prev]);
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  const handleUpdateGoal = (id: string, addedAmount: number) => {
    setGoals((prev) =>
      prev.map((g) =>
        g.id === id
          ? { ...g, currentAmount: Math.min(g.targetAmount, g.currentAmount + addedAmount) }
          : g
      )
    );
  };

  const navItems: Array<{ id: Tab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'tracker', label: 'Finance Tracker', icon: Wallet },
    { id: 'ai', label: 'AI Coach', icon: Sparkles },
    { id: 'courses', label: 'Mini-Courses', icon: BookOpen },
    { id: 'videos', label: 'YouTube Hub', icon: Video },
    { id: 'community', label: 'Forum Insights', icon: Globe },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-sky-500 text-slate-950 font-bold">
              C
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">Credora</h1>
              <p className="text-[11px] text-slate-400">AI Personal Finance & Literacy</p>
            </div>
          </div>

          <nav className="flex flex-wrap gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                    active
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {activeTab === 'overview' && (
          <DashboardOverview
            transactions={transactions}
            budgets={budgets}
            goals={goals}
            onNavigate={(tab) => setActiveTab(tab)}
          />
        )}
        {activeTab === 'tracker' && (
          <FinanceTracker
            transactions={transactions}
            budgets={budgets}
            goals={goals}
            onAddTransaction={handleAddTransaction}
            onDeleteTransaction={handleDeleteTransaction}
            onUpdateGoal={handleUpdateGoal}
          />
        )}
        {activeTab === 'ai' && (
          <AIChatAdvisor transactions={transactions} budgets={budgets} goals={goals} />
        )}
        {activeTab === 'courses' && <LiteracyCourses />}
        {activeTab === 'videos' && <YouTubeHub />}
        {activeTab === 'community' && <CommunityInsights />}
      </main>
    </div>
  );
}

export default App;
