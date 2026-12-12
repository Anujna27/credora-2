import { useState } from 'react';
import { Bot, Key, Send, Sparkles, User } from 'lucide-react';
import type { Budget, ChatMessage, SavingsGoal, Transaction } from '../types/finance';
import { askGeminiAdvisor, generateLocalAIResponse } from '../utils/aiAdvisor';

interface AIChatAdvisorProps {
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
}

const SUGGESTED_PROMPTS = [
  'How does my spending compare to the 50/30/20 rule?',
  'Should I prioritize my emergency fund or Nifty 50 SIPs?',
  'How can I optimize Section 80C, PPF, and NPS?',
];

export function AIChatAdvisor({ transactions, budgets, goals }: AIChatAdvisorProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hi! I am Credora AI, your personal finance coach. I can analyze your live transactions, budgets, and savings goals. Ask me anything—or optionally add a Gemini API key below for live LLM responses.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('credora_gemini_key') || '');
  const [showKeyInput, setShowKeyInput] = useState(false);

  const handleSaveKey = (val: string) => {
    setApiKey(val);
    if (val.trim()) {
      localStorage.setItem('credora_gemini_key', val.trim());
    } else {
      localStorage.removeItem('credora_gemini_key');
    }
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const ctx = { transactions, budgets, goals };
      let reply: string;
      if (apiKey.trim()) {
        try {
          reply = await askGeminiAdvisor(apiKey.trim(), trimmed, ctx);
        } catch (err) {
          const reason = err instanceof Error ? err.message : 'Unknown error';
          reply =
            generateLocalAIResponse(trimmed, ctx) +
            `\n\n(Note: Live AI API call failed [${reason}]; using built-in financial coach.)`;
        }
      } else {
        reply = generateLocalAIResponse(trimmed, ctx);
      }

      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 flex flex-col h-[640px]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-6 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-white">Credora AI Financial Coach</h3>
            <p className="text-xs text-slate-400">
              {apiKey.trim() ? 'Live AI Mode + Portfolio Context' : 'Smart Local Engine + Portfolio Context'}
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowKeyInput((s) => !s)}
          className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700"
        >
          <Key className="h-3.5 w-3.5 text-emerald-400" />
          {apiKey.trim() ? 'API Key Set' : 'Add AI Key (Optional)'}
        </button>
      </div>

      {showKeyInput && (
        <div className="border-b border-slate-800 bg-slate-950/60 px-6 py-3 flex items-center gap-3">
          <input
            type="password"
            value={apiKey}
            onChange={(e) => handleSaveKey(e.target.value)}
            placeholder="Paste Groq (gsk_...), OpenRouter (sk-or-...), or Gemini (AIza...) key"
            className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
          <button
            onClick={() => setShowKeyInput(false)}
            className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950"
          >
            Done
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {m.role === 'assistant' && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                <Bot className="h-4 w-4" />
              </div>
            )}
            <div
              className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line leading-relaxed ${
                m.role === 'user'
                  ? 'bg-emerald-500 text-slate-950 font-medium'
                  : 'bg-slate-800/90 text-slate-200 border border-slate-700/60'
              }`}
            >
              {m.content}
            </div>
            {m.role === 'user' && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-700 text-slate-200">
                <User className="h-4 w-4" />
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="text-xs text-slate-400 animate-pulse">Credora AI is analyzing your finances...</div>
        )}
      </div>

      <div className="border-t border-slate-800 p-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_PROMPTS.map((p) => (
            <button
              key={p}
              onClick={() => sendMessage(p)}
              className="rounded-full border border-slate-700 bg-slate-800/70 px-3 py-1 text-xs text-slate-300 hover:border-emerald-500/50 hover:text-emerald-300 transition"
            >
              {p}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your budget, investments, or savings goals..."
            className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="rounded-xl bg-emerald-500 px-4 py-2.5 text-slate-950 font-semibold hover:bg-emerald-400 disabled:opacity-50 transition flex items-center gap-1.5"
          >
            <Send className="h-4 w-4" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
