import type { Budget, SavingsGoal, Transaction } from '../types/finance';

export interface FinancialContext {
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
}

const fmt = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export function buildFinancialSummary(ctx: FinancialContext): string {
  const income = ctx.transactions
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);
  const expenses = ctx.transactions
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);
  const net = income - expenses;
  const savingsRate = income > 0 ? Math.round((net / income) * 100) : 0;

  const byCategory = ctx.transactions
    .filter((t) => t.type === 'expense')
    .reduce<Record<string, number>>((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {});

  const overBudgets = ctx.budgets
    .filter((b) => (byCategory[b.category] || 0) > b.limit)
    .map((b) => `${b.category} (${fmt(byCategory[b.category] || 0)}/${fmt(b.limit)})`);

  return `Income: ${fmt(income)}, Expenses: ${fmt(expenses)}, Net: ${fmt(net)} (${savingsRate}% savings rate). Over-budget categories: ${
    overBudgets.length > 0 ? overBudgets.join(', ') : 'None'
  }. Goals: ${ctx.goals
    .map((g) => `${g.name} (${fmt(g.currentAmount)}/${fmt(g.targetAmount)})`)
    .join('; ')}.`;
}

export function generateLocalAIResponse(query: string, ctx: FinancialContext): string {
  const q = query.trim().toLowerCase();

  if (/^(hey|hi|hello|good morning|good afternoon|good evening|how are you)[!.\s?]*$/i.test(q)) {
    if (q.includes('how are you')) {
      return "I'm doing great, thanks for asking! How can I help with your budget, expenses, or savings goals today?";
    }
    return "Hey! I'm your Credora AI Finance Coach. I can help you understand your spending, manage budgets, and work towards your savings goals. What would you like to explore?";
  }

  if (/^(thank you|thanks|okay|ok|that'?s helpful|got it|cool|great|bye|goodbye)[!.\s?]*$/i.test(q)) {
    return q.includes('bye')
      ? 'Goodbye! Come back anytime you want to review your finances.'
      : "You're welcome! Let me know if you'd like to check anything else.";
  }

  const income = ctx.transactions
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);
  const expenses = ctx.transactions
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);
  const net = income - expenses;
  const savingsRate = income > 0 ? Math.round((net / income) * 100) : 0;

  if (q.includes('where am i spending') || q.includes('spending the most')) {
    const byCat: Record<string, number> = {};
    for (const t of ctx.transactions) {
      if (t.type === 'expense') byCat[t.category] = (byCat[t.category] || 0) + t.amount;
    }
    const top = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
    if (!top) return 'You have no recorded expense transactions yet.';
    return `Your highest spending category is **${top[0]}** at **${fmt(top[1])}** out of ${fmt(expenses)} total expenses.`;
  }

  if (q.includes('50/30/20') && !q.includes('my')) {
    return 'The **50/30/20 rule** is a simple budgeting framework:\n• **50% Needs:** Housing, groceries, utilities, and essential EMIs.\n• **30% Wants:** Dining out, entertainment, and discretionary shopping.\n• **20% Savings & Investments:** Emergency fund, SIPs, PPF, or debt repayment.';
  }

  if (q.includes('budget') || q.includes('spend') || q.includes('50/30/20')) {
    return `Based on your current tracker, your monthly income is ${fmt(income)} and expenses are ${fmt(expenses)}, leaving a net cash flow of ${fmt(net)} (${savingsRate}% savings rate).\n\nUnder the 50/30/20 rule for Indian salaries:\n• Needs target (50%): ${fmt(Math.round(income * 0.5))}\n• Wants target (30%): ${fmt(Math.round(income * 0.3))}\n• Savings & SIPs target (20%): ${fmt(Math.round(income * 0.2))}\n\nTip: Automate your Direct Mutual Fund SIPs between the 1st and 5th of each month right after salary credit.`;
  }

  if (q.includes('invest') || q.includes('sip') || q.includes('nifty') || q.includes('tax') || q.includes('80c')) {
    return `With a ${savingsRate}% savings rate (${fmt(net)}/mo surplus), you can build strong long-term wealth.\n\nIndian Personal Finance Checklist (r/IndiaInvestments & Zerodha Varsity):\n1. Keep 6 months of expenses in a Sweep-in FD or Liquid Fund (bank deposits up to ₹5,00,000 per bank are DICGC-insured).\n2. Ensure pure Term Life & Health Insurance are in place before aggressive investing.\n3. Compare Old vs. New Tax Regime: if using Old Regime, utilize Section 80C (up to ₹1.5L via ELSS/PPF/EPF) and Section 80CCD(1B) (₹50,000 via NPS).\n4. Use Direct Plans of low-cost Nifty 50 / Nifty Next 50 Index Funds for core equity.`;
  }

  if (q.includes('goal') || q.includes('emergency') || q.includes('save')) {
    const emergency = ctx.goals[0];
    const remaining = emergency ? Math.max(0, emergency.targetAmount - emergency.currentAmount) : 0;
    return `You currently have ${ctx.goals.length} active savings goals. ${
      emergency
        ? `Your "${emergency.name}" is at ${fmt(emergency.currentAmount)} of ${fmt(emergency.targetAmount)} (${fmt(remaining)} remaining).`
        : ''
    }\n\nIf you direct ${fmt(Math.max(5000, Math.round(net * 0.4)))}/month toward it, you'll steadily close the gap while keeping your Section 80C / NPS goals on track.`;
  }

  return `Here's a quick snapshot of your finances:\n• Monthly Income: ${fmt(income)}\n• Monthly Expenses: ${fmt(expenses)}\n• Net Cash Flow: ${fmt(net)} (${savingsRate}% savings rate)\n\nYou can ask me about optimizing your 50/30/20 budget in INR, Old vs. New Tax Regime (80C/NPS), or Direct Nifty 50 SIPs!`;
}

export async function askGeminiAdvisor(
  apiKey: string,
  query: string,
  ctx: FinancialContext
): Promise<string> {
  const summary = buildFinancialSummary(ctx);
  const prompt = `You are Credora AI, an Indian personal finance and financial literacy coach. Use Indian Rupees (₹), Indian tax laws (Old vs New Tax Regime, Section 80C, 80D, 80CCD(1B), LTCG/STCG), and Indian instruments (Direct Mutual Funds, Nifty 50 Index Funds, PPF, EPF, NPS, FD/Liquid Funds, DICGC ₹5L insurance, SEBI-registered funds). Keep answers concise, practical, and educational (not SEBI-registered investment advice).
User's live financial snapshot: ${summary}
User question: ${query}`;

  // Groq (gsk_...) or OpenRouter (sk-or-...) - OpenAI-compatible, works directly in browser
  if (apiKey.startsWith('gsk_') || apiKey.startsWith('sk-or-')) {
    const isGroq = apiKey.startsWith('gsk_');
    const endpoint = isGroq
      ? 'https://api.groq.com/openai/v1/chat/completions'
      : 'https://openrouter.ai/api/v1/chat/completions';
    const candidateModels = isGroq
      ? ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'gemma2-9b-it']
      : ['openrouter/free', 'meta-llama/llama-3.3-70b-instruct:free', 'google/gemma-2-9b-it:free'];

    let lastError = 'Unknown error';
    for (const model of candidateModels) {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey.trim()}`,
      };
      if (!isGroq) {
        headers['HTTP-Referer'] = window.location.origin;
        headers['X-Title'] = 'Credora';
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content;
        if (text) return text;
        throw new Error('Empty response from AI');
      }

      const errBody = await res.text().catch(() => '');
      lastError = `${res.status}${errBody ? `: ${errBody.slice(0, 120)}` : ''}`;
      if (res.status !== 404 && res.status !== 400) {
        throw new Error(`AI API error: ${lastError}`);
      }
    }

    throw new Error(`AI API error: ${lastError}`);
  }

  const models = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
  const isVertexKey = apiKey.startsWith('AQ.');
  let lastStatus = 0;

  for (const model of models) {
    const url = isVertexKey
      ? `https://aiplatform.googleapis.com/v1/publishers/google/models/${model}:generateContent?key=${encodeURIComponent(
          apiKey
        )}`
      : `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          apiKey
        )}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
      }),
    });

    if (res.ok) {
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return text;
      throw new Error('Empty response from Gemini');
    }

    lastStatus = res.status;
    if (res.status !== 404) {
      throw new Error(`Gemini API error: ${res.status}`);
    }
  }

  throw new Error(`Gemini API error: ${lastStatus}`);
}
