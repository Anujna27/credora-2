import React, { useState, useEffect, useRef } from 'react';
import { LayoutDashboard, ArrowLeftRight, BookOpen, PlayCircle, Users, Bot } from 'lucide-react';
import './personal_finance.css';
import { DashboardOverview } from './personal_finance/components/DashboardOverview';
import { FinanceTracker } from './personal_finance/components/FinanceTracker';
import { LiteracyCourses } from './personal_finance/components/LiteracyCourses';
import { YouTubeHub } from './personal_finance/components/YouTubeHub';
import { CommunityInsights } from './personal_finance/components/CommunityInsights';
import { AIChatAdvisor } from './personal_finance/components/AIChatAdvisor';
import {
  INITIAL_TRANSACTIONS,
  INITIAL_BUDGETS,
  INITIAL_GOALS,
} from './personal_finance/data/initialData';

const initialFinanceData = {
  transactions: INITIAL_TRANSACTIONS,
  budgets: INITIAL_BUDGETS,
  goals: INITIAL_GOALS,
};

export function PersonalFinanceView({ apiBase, authToken }) {
  const [subTab, setSubTab] = useState('overview');
  const [data, setData] = useState(initialFinanceData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  const saveTimer = useRef(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const r = await fetch(`${apiBase}/finance/state`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (!r.ok) {
          if (active) setError(`Could not load saved finance data (HTTP ${r.status}). Using default view.`);
        } else if (active) {
          const res = await r.json();
          if (res?.data && Array.isArray(res.data.transactions)) {
            setData({
              transactions: res.data.transactions,
              budgets: Array.isArray(res.data.budgets) ? res.data.budgets : INITIAL_BUDGETS,
              goals: Array.isArray(res.data.goals) ? res.data.goals : INITIAL_GOALS,
            });
          } else {
            setData(initialFinanceData);
          }
        }
      } catch {
        if (active) setError('Backend unavailable; showing local starter data.');
      }
      if (active) {
        setLoading(false);
        setLoaded(true);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [apiBase, authToken]);

  useEffect(() => {
    if (!loaded) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      fetch(`${apiBase}/finance/state`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ data }),
      }).catch(() => {});
    }, 350);
    return () => clearTimeout(saveTimer.current);
  }, [data, loaded, apiBase, authToken]);

  function handleAddTransaction(tx) {
    const newTx = { ...tx, id: `tx_${Date.now()}` };
    setData((prev) => ({
      ...prev,
      transactions: [newTx, ...(prev.transactions || [])],
    }));
  }

  function handleDeleteTransaction(id) {
    setData((prev) => ({
      ...prev,
      transactions: (prev.transactions || []).filter((t) => t.id !== id),
    }));
  }

  function handleUpdateGoal(id, addedAmount) {
    setData((prev) => ({
      ...prev,
      goals: (prev.goals || []).map((g) =>
        g.id === id ? { ...g, currentAmount: g.currentAmount + addedAmount } : g
      ),
    }));
  }

  return (
    <main className="pf-workspace">
      <div className="pf-subnav" role="tablist" aria-label="Personal Finance sections">
        {[
          ['overview', 'Overview', LayoutDashboard],
          ['tracker', 'Transactions & Budgets', ArrowLeftRight],
          ['courses', 'Literacy Courses', BookOpen],
          ['videos', 'Video Hub', PlayCircle],
          ['community', 'Community', Users],
          ['coach', 'AI Coach', Bot],
        ].map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={subTab === id}
            className={`pf-tab ${subTab === id ? 'active' : ''}`}
            onClick={() => setSubTab(id)}
          >
            <Icon size={15} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {loading && <div className="upload-status info">Loading your personal finance data…</div>}
      {error && <div className="upload-status error">{error}</div>}

      <div className="pf-content">
        {subTab === 'overview' && (
          <DashboardOverview
            transactions={data.transactions || []}
            budgets={data.budgets || []}
            goals={data.goals || []}
            onNavigate={(tab) => {
              if (tab === 'tracker') setSubTab('tracker');
              else if (tab === 'courses') setSubTab('courses');
              else if (tab === 'videos') setSubTab('videos');
              else if (tab === 'community') setSubTab('community');
            }}
          />
        )}
        {subTab === 'tracker' && (
          <FinanceTracker
            transactions={data.transactions || []}
            budgets={data.budgets || []}
            goals={data.goals || []}
            onAddTransaction={handleAddTransaction}
            onDeleteTransaction={handleDeleteTransaction}
            onUpdateGoal={handleUpdateGoal}
          />
        )}
        {subTab === 'courses' && <LiteracyCourses />}
        {subTab === 'videos' && <YouTubeHub />}
        {subTab === 'community' && <CommunityInsights />}
        {subTab === 'coach' && (
          <AIChatAdvisor
            transactions={data.transactions || []}
            budgets={data.budgets || []}
            goals={data.goals || []}
            apiBase={apiBase}
            authToken={authToken}
          />
        )}
      </div>
    </main>
  );
}
