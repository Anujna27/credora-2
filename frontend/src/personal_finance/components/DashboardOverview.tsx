import { ArrowDownRight, ArrowUpRight, PiggyBank, TrendingUp, Wallet, Target } from 'lucide-react';
import type { Budget, SavingsGoal, Transaction } from '../types/finance';

interface DashboardOverviewProps {
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
  onNavigate: (tab: 'tracker' | 'ai' | 'courses' | 'videos' | 'community') => void;
}

const DONUT_COLORS = ['#065f46', '#0d9488', '#0284c7', '#d97706', '#64748b', '#94a3b8'];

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
  const savingsRate = totalIncome > 0 ? Math.max(0, Math.round((netCashFlow / totalIncome) * 100)) : 0;

  // Category spending breakdown from actual expense transactions
  const categoryTotals: Record<string, number> = {};
  for (const t of transactions) {
    if (t.type === 'expense') {
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
    }
  }
  const categories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
  const maxBar = Math.max(totalIncome, totalExpenses, 1);

  // Donut SVG math
  let cumulative = 0;
  const donutSegments = categories.slice(0, 6).map(([cat, val], idx) => {
    const pct = totalExpenses > 0 ? (val / totalExpenses) * 100 : 0;
    const dashArray = `${pct} ${100 - pct}`;
    const dashOffset = 25 - cumulative;
    cumulative += pct;
    return { cat, val, pct: Math.round(pct), dashArray, dashOffset, color: DONUT_COLORS[idx % DONUT_COLORS.length] };
  });

  return (
    <div className="pf-stack">
      <div className="pf-hero-row">
        <div>
          <h2 className="pf-page-title">Financial Overview</h2>
          <p className="pf-page-sub">Live summary of your income, expenses, budgets, and savings goals.</p>
        </div>
        <button type="button" className="pf-btn-primary" onClick={() => onNavigate('tracker')}>
          Manage Transactions
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="pf-kpi-grid">
        <div className="pf-card pf-kpi">
          <div className="pf-kpi-top">
            <span>Net Cash Flow</span>
            <Wallet size={18} className="pf-icon-brand" />
          </div>
          <div className="pf-kpi-val">₹{netCashFlow.toLocaleString('en-IN')}</div>
          <span className="pf-kpi-note">Income minus expenses</span>
        </div>

        <div className="pf-card pf-kpi">
          <div className="pf-kpi-top">
            <span>Total Income</span>
            <ArrowUpRight size={18} className="pf-icon-brand" />
          </div>
          <div className="pf-kpi-val pf-pos">₹{totalIncome.toLocaleString('en-IN')}</div>
          <span className="pf-kpi-note">{transactions.filter((t) => t.type === 'income').length} income entries</span>
        </div>

        <div className="pf-card pf-kpi">
          <div className="pf-kpi-top">
            <span>Total Expenses</span>
            <ArrowDownRight size={18} className="pf-icon-warn" />
          </div>
          <div className="pf-kpi-val pf-neg">₹{totalExpenses.toLocaleString('en-IN')}</div>
          <span className="pf-kpi-note">{transactions.filter((t) => t.type === 'expense').length} expense entries</span>
        </div>

        <div className="pf-card pf-kpi">
          <div className="pf-kpi-top">
            <span>Savings Rate</span>
            <PiggyBank size={18} className="pf-icon-brand" />
          </div>
          <div className="pf-kpi-val">{savingsRate}%</div>
          <span className="pf-kpi-note">Of total recorded income</span>
        </div>
      </div>

      {/* Charts Row */}
      <div className="pf-two-col">
        <section className="pf-card">
          <div className="pf-card-head">
            <h3>Income vs. Expenses</h3>
            <TrendingUp size={16} className="pf-icon-muted" />
          </div>
          <div className="pf-bar-chart">
            <div className="pf-bar-row">
              <div className="pf-bar-label">
                <span>Income</span>
                <strong>₹{totalIncome.toLocaleString('en-IN')}</strong>
              </div>
              <div className="pf-bar-track">
                <div className="pf-bar-fill pf-fill-brand" style={{ width: `${(totalIncome / maxBar) * 100}%` }} />
              </div>
            </div>
            <div className="pf-bar-row">
              <div className="pf-bar-label">
                <span>Expenses</span>
                <strong>₹{totalExpenses.toLocaleString('en-IN')}</strong>
              </div>
              <div className="pf-bar-track">
                <div className="pf-bar-fill pf-fill-warn" style={{ width: `${(totalExpenses / maxBar) * 100}%` }} />
              </div>
            </div>
          </div>
        </section>

        <section className="pf-card">
          <div className="pf-card-head">
            <h3>Spending by Category</h3>
          </div>
          {categories.length === 0 ? (
            <p className="pf-empty">No expense transactions recorded yet.</p>
          ) : (
            <div className="pf-donut-wrap">
              <svg viewBox="0 0 36 36" className="pf-donut-svg" aria-label="Spending breakdown">
                <circle cx="18" cy="18" r="15.915" fill="transparent" stroke="#e2e8f0" strokeWidth="3.5" />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.cat}
                    cx="18"
                    cy="18"
                    r="15.915"
                    fill="transparent"
                    stroke={seg.color}
                    strokeWidth="3.5"
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                  />
                ))}
              </svg>
              <ul className="pf-legend">
                {donutSegments.map((seg) => (
                  <li key={seg.cat}>
                    <span className="pf-dot" style={{ background: seg.color }} />
                    <span className="pf-leg-name">{seg.cat}</span>
                    <span className="pf-leg-val">{seg.pct}%</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      {/* Budgets, Goals, and Recent Transactions */}
      <div className="pf-two-col">
        <section className="pf-card">
          <div className="pf-card-head">
            <h3>Budgets &amp; Savings Goals</h3>
            <Target size={16} className="pf-icon-muted" />
          </div>
          <div className="pf-list-stack">
            {budgets.slice(0, 4).map((b) => {
              const spent = categoryTotals[b.category] || b.spent || 0;
              const pct = b.limit > 0 ? Math.min(100, Math.round((spent / b.limit) * 100)) : 0;
              return (
                <div key={b.category} className="pf-prog-item">
                  <div className="pf-prog-top">
                    <span>{b.category}</span>
                    <span>₹{spent.toLocaleString('en-IN')} / ₹{b.limit.toLocaleString('en-IN')} ({pct}%)</span>
                  </div>
                  <div className="pf-bar-track">
                    <div
                      className={`pf-bar-fill ${pct >= 80 ? 'pf-fill-warn' : 'pf-fill-brand'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {goals.slice(0, 2).map((g) => {
              const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
              return (
                <div key={g.id} className="pf-prog-item">
                  <div className="pf-prog-top">
                    <span>Goal: {g.name}</span>
                    <span>₹{g.currentAmount.toLocaleString('en-IN')} / ₹{g.targetAmount.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="pf-bar-track">
                    <div className="pf-bar-fill pf-fill-brand" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="pf-card">
          <div className="pf-card-head">
            <h3>Recent Transactions</h3>
            <button type="button" className="btn-link" onClick={() => onNavigate('tracker')}>
              View all
            </button>
          </div>
          {transactions.length === 0 ? (
            <p className="pf-empty">No transactions yet.</p>
          ) : (
            <ul className="pf-tx-mini">
              {transactions.slice(0, 5).map((t) => (
                <li key={t.id}>
                  <div>
                    <strong>{t.description}</strong>
                    <span>{t.category} · {t.date}</span>
                  </div>
                  <span className={t.type === 'income' ? 'pf-pos' : 'pf-neg'}>
                    {t.type === 'income' ? '+' : '-'}₹{t.amount.toLocaleString('en-IN')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
