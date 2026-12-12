import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  BookOpen,
  Globe,
  LayoutDashboard,
  LogOut,
  Sparkles,
  Video,
  Wallet,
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
import { AuthGate, type AuthUser } from './components/AuthGate';
import { auth, isFirebaseConfigured } from './firebase';

type Tab = 'overview' | 'tracker' | 'ai' | 'courses' | 'videos' | 'community';

export function App() {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem('credora_demo_session');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);

  const [activeTab, setActiveTab] = useState<Tab>('overview');

  const txKey = user ? `credora_transactions_${user.email}` : 'credora_transactions';
  const goalsKey = user ? `credora_goals_${user.email}` : 'credora_goals';

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    try {
      const saved = localStorage.getItem(txKey);
      return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
    } catch {
      return INITIAL_TRANSACTIONS;
    }
  });

  const [budgets] = useState<Budget[]>(INITIAL_BUDGETS);

  const [goals, setGoals] = useState<SavingsGoal[]>(() => {
    try {
      const saved = localStorage.getItem(goalsKey);
      return saved ? JSON.parse(saved) : INITIAL_GOALS;
    } catch {
      return INITIAL_GOALS;
    }
  });

  useEffect(() => {
    if (user) {
      localStorage.setItem(txKey, JSON.stringify(transactions));
    }
  }, [transactions, txKey, user]);

  useEffect(() => {
    if (user) {
      localStorage.setItem(goalsKey, JSON.stringify(goals));
    }
  }, [goals, goalsKey, user]);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return;
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        setUser({
          uid: fbUser.uid,
          name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Credora User',
          email: fbUser.email || '',
        });
      } else {
        setUser((prev) => (prev?.uid === 'demo-user' ? prev : null));
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const handleLogin = (loggedInUser: AuthUser) => {
    setUser(loggedInUser);
    try {
      const savedTx = localStorage.getItem(`credora_transactions_${loggedInUser.email}`);
      setTransactions(savedTx ? JSON.parse(savedTx) : INITIAL_TRANSACTIONS);
      const savedGoals = localStorage.getItem(`credora_goals_${loggedInUser.email}`);
      setGoals(savedGoals ? JSON.parse(savedGoals) : INITIAL_GOALS);
    } catch {
      setTransactions(INITIAL_TRANSACTIONS);
      setGoals(INITIAL_GOALS);
    }
  };

  const handleLogout = async () => {
    localStorage.removeItem('credora_demo_session');
    if (isFirebaseConfigured && auth) {
      await signOut(auth).catch(() => {});
    }
    setUser(null);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-sm text-slate-400">
        Checking authentication...
      </div>
    );
  }

  if (!user) {
    return <AuthGate onLogin={handleLogin} />;
  }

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

          <nav className="flex flex-wrap items-center gap-1.5">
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
            <div className="ml-2 flex items-center gap-2 border-l border-slate-800 pl-3">
              <span className="hidden sm:inline text-xs text-slate-400">{user.name}</span>
              <button
                onClick={handleLogout}
                title="Log out"
                className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700 hover:text-white transition"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Log Out</span>
              </button>
            </div>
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
