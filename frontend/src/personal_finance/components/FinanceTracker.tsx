import { useState } from 'react';
import { Plus, Trash2, Search, AlertTriangle } from 'lucide-react';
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
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [catFilter, setCatFilter] = useState<string>('all');

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState<Category>('Food & Dining');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [formError, setFormError] = useState('');

  const filtered = transactions.filter((t) => {
    if (typeFilter !== 'all' && t.type !== typeFilter) return false;
    if (catFilter !== 'all' && t.category !== catFilter) return false;
    if (search.trim() && !t.description.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const spentByCategory: Record<string, number> = {};
  for (const t of transactions) {
    if (t.type === 'expense') {
      spentByCategory[t.category] = (spentByCategory[t.category] || 0) + t.amount;
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const num = Number(amount);
    if (!description.trim() || !Number.isFinite(num) || num <= 0) {
      setFormError('Enter a valid description and positive amount.');
      return;
    }
    onAddTransaction({
      description: description.trim(),
      amount: num,
      type,
      category,
      date,
    });
    setDescription('');
    setAmount('');
    setFormError('');
    setShowModal(false);
  }

  return (
    <div className="pf-stack">
      <div className="pf-hero-row">
        <div>
          <h2 className="pf-page-title">Transactions &amp; Budgets</h2>
          <p className="pf-page-sub">Track income and expenses, filter by category, and monitor budget limits.</p>
        </div>
        <button type="button" className="pf-btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} />
          <span>Add Transaction</span>
        </button>
      </div>

      {/* Filters */}
      <div className="pf-card pf-filter-bar">
        <div className="pf-search-wrap">
          <Search size={15} className="pf-icon-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search transactions…"
            aria-label="Search transactions"
          />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as 'all' | TransactionType)} aria-label="Filter by type">
          <option value="all">All types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} aria-label="Filter by category">
          <option value="all">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="pf-two-col">
        {/* Transactions List */}
        <section className="pf-card">
          <div className="pf-card-head">
            <h3>Transactions ({filtered.length})</h3>
          </div>
          {filtered.length === 0 ? (
            <p className="pf-empty">No matching transactions found.</p>
          ) : (
            <ul className="pf-tx-list">
              {filtered.map((t) => (
                <li key={t.id} className="pf-tx-row">
                  <div className="pf-tx-main">
                    <strong>{t.description}</strong>
                    <span>{t.category} · {t.date}</span>
                  </div>
                  <div className="pf-tx-right">
                    <span className={t.type === 'income' ? 'pf-pos' : 'pf-neg'}>
                      {t.type === 'income' ? '+' : '-'}₹{t.amount.toLocaleString('en-IN')}
                    </span>
                    <button
                      type="button"
                      className="pf-icon-btn"
                      onClick={() => onDeleteTransaction(t.id)}
                      aria-label={`Delete ${t.description}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Budgets & Goals */}
        <div className="pf-stack">
          <section className="pf-card">
            <div className="pf-card-head">
              <h3>Monthly Budgets</h3>
            </div>
            <div className="pf-list-stack">
              {budgets.map((b) => {
                const spent = spentByCategory[b.category] || b.spent || 0;
                const remaining = Math.max(0, b.limit - spent);
                const pct = b.limit > 0 ? Math.min(100, Math.round((spent / b.limit) * 100)) : 0;
                return (
                  <div key={b.category} className="pf-prog-item">
                    <div className="pf-prog-top">
                      <strong>{b.category}</strong>
                      <span>
                        {pct >= 80 && <AlertTriangle size={13} className="pf-icon-warn" style={{ marginRight: 4, verticalAlign: 'middle' }} />}
                        ₹{remaining.toLocaleString('en-IN')} left
                      </span>
                    </div>
                    <div className="pf-bar-track">
                      <div className={`pf-bar-fill ${pct >= 80 ? 'pf-fill-warn' : 'pf-fill-brand'}`} style={{ width: `${pct}%` }} />
                    </div>
                    <div className="pf-prog-sub">
                      <span>Spent: ₹{spent.toLocaleString('en-IN')}</span>
                      <span>Limit: ₹{b.limit.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="pf-card">
            <div className="pf-card-head">
              <h3>Savings Goals</h3>
            </div>
            <div className="pf-list-stack">
              {goals.map((g) => {
                const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
                return (
                  <div key={g.id} className="pf-prog-item">
                    <div className="pf-prog-top">
                      <strong>{g.name}</strong>
                      <button type="button" className="btn-small" onClick={() => onUpdateGoal(g.id, 1000)}>
                        +₹1,000
                      </button>
                    </div>
                    <div className="pf-bar-track">
                      <div className="pf-bar-fill pf-fill-brand" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="pf-prog-sub">
                      <span>₹{g.currentAmount.toLocaleString('en-IN')} saved</span>
                      <span>Target: ₹{g.targetAmount.toLocaleString('en-IN')} ({pct}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3>Add Transaction</h3>
            <form onSubmit={handleSubmit} className="admin-form">
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Description (e.g. Grocery Store)"
                required
              />
              <div className="field-row">
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Amount (₹)"
                  required
                />
                <select value={type} onChange={(e) => setType(e.target.value as TransactionType)}>
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </div>
              <div className="field-row">
                <select value={category} onChange={(e) => setCategory(e.target.value as Category)}>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
              </div>
              {formError && <div className="upload-status error">{formError}</div>}
              <div className="field-row">
                <button type="button" className="btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Save Transaction</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
