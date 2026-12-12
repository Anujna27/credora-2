import { useState, useRef, useEffect } from 'react';
import { Bot, Send, Sparkles, User } from 'lucide-react';
import { MarkdownText } from '../../markdown.jsx';
import type { Budget, ChatMessage, SavingsGoal, Transaction } from '../types/finance';
import { buildFinancialSummary, generateLocalAIResponse } from '../utils/aiAdvisor';

interface AIChatAdvisorProps {
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
  apiBase?: string;
  authToken?: string;
}

const SUGGESTED_PROMPTS = [
  'How does my spending compare to the 50/30/20 rule?',
  'Should I prioritize my emergency fund or Nifty 50 SIPs?',
  'How can I optimize Section 80C, PPF, and NPS?',
];

export function AIChatAdvisor({
  transactions,
  budgets,
  goals,
  apiBase,
  authToken,
}: AIChatAdvisorProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hi! I am Credora AI Coach. I analyze your live transactions, budgets, and savings goals to give personalized financial guidance.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  async function sendQuestion(text: string) {
    const clean = text.trim();
    if (!clean || loading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: clean,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    const ctx = { transactions, budgets, goals };
    let reply = '';

    if (apiBase && authToken) {
      try {
        const r = await fetch(`${apiBase}/finance/coach`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            query: clean,
            summary: buildFinancialSummary(ctx),
          }),
        });
        if (r.ok) {
          const data = await r.json();
          if (data.status === 'success' && data.answer) {
            reply = data.answer;
          }
        }
      } catch {
        // Fall back to deterministic local advisor
      }
    }

    if (!reply) {
      reply = generateLocalAIResponse(clean, ctx);
    }

    const botMsg: ChatMessage = {
      id: `a_${Date.now()}`,
      role: 'assistant',
      content: reply,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, botMsg]);
    setLoading(false);
  }

  return (
    <div className="pf-stack">
      <div className="pf-hero-row">
        <div>
          <h2 className="pf-page-title">AI Coach</h2>
          <p className="pf-page-sub">
            Personalized guidance grounded in your current transactions, budgets, and goals.
          </p>
        </div>
      </div>

      <section className="pf-card pf-coach-box">
        <div className="pf-coach-prompts">
          {SUGGESTED_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              className="pf-pill"
              onClick={() => sendQuestion(p)}
              disabled={loading}
            >
              <Sparkles size={12} style={{ marginRight: 5 }} />
              {p}
            </button>
          ))}
        </div>

        <div className="pf-coach-messages" aria-live="polite">
          {messages.map((m) => (
            <div key={m.id} className={`pf-coach-row ${m.role}`}>
              <div className="pf-coach-avatar" aria-hidden="true">
                {m.role === 'user' ? <User size={15} /> : <Bot size={15} />}
              </div>
              <div className="pf-coach-bubble">
                {m.role === 'user' ? <p>{m.content}</p> : <MarkdownText text={m.content} />}
                <span className="pf-coach-time">{m.timestamp}</span>
              </div>
            </div>
          ))}
          {loading && (
            <div className="pf-coach-row assistant">
              <div className="pf-coach-avatar" aria-hidden="true">
                <Bot size={15} />
              </div>
              <div className="pf-coach-bubble">
                <p>Analyzing your financial summary…</p>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form
          className="pf-coach-form"
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion(input);
          }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your budget, savings rate, or goals…"
            aria-label="Ask AI Coach"
            disabled={loading}
          />
          <button type="submit" className="pf-btn-primary" disabled={loading || !input.trim()}>
            <Send size={15} />
            <span>Ask</span>
          </button>
        </form>
      </section>
    </div>
  );
}
