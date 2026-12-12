import type {
  Budget,
  Course,
  ForumInsight,
  SavingsGoal,
  Transaction,
  YouTubeVideo,
} from '../types/finance';

export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1',
    title: 'Monthly Salary (Net Take-Home)',
    amount: 85000,
    type: 'income',
    category: 'Salary',
    date: '2026-12-01',
    notes: 'Primary paycheck after TDS & EPF',
  },
  {
    id: 'tx-2',
    title: 'Apartment Rent',
    amount: 22000,
    type: 'expense',
    category: 'Housing',
    date: '2026-12-02',
  },
  {
    id: 'tx-3',
    title: 'Freelance Consulting',
    amount: 15000,
    type: 'income',
    category: 'Freelance',
    date: '2026-12-04',
  },
  {
    id: 'tx-4',
    title: 'Groceries & Dining (UPI)',
    amount: 8500,
    type: 'expense',
    category: 'Food & Dining',
    date: '2026-12-05',
  },
  {
    id: 'tx-5',
    title: 'Electricity, Wi-Fi & Mobile',
    amount: 3200,
    type: 'expense',
    category: 'Utilities',
    date: '2026-12-06',
  },
  {
    id: 'tx-6',
    title: 'Metro & Fuel',
    amount: 4000,
    type: 'expense',
    category: 'Transportation',
    date: '2026-12-07',
  },
  {
    id: 'tx-7',
    title: 'OTT & Weekend Outing',
    amount: 3500,
    type: 'expense',
    category: 'Entertainment',
    date: '2026-12-09',
  },
  {
    id: 'tx-8',
    title: 'Nifty 50 Index Fund SIP',
    amount: 15000,
    type: 'expense',
    category: 'Savings',
    date: '2026-12-10',
    notes: 'Monthly Direct Plan SIP',
  },
];

export const INITIAL_BUDGETS: Budget[] = [
  { category: 'Housing', limit: 25000 },
  { category: 'Food & Dining', limit: 12000 },
  { category: 'Transportation', limit: 6000 },
  { category: 'Utilities', limit: 4500 },
  { category: 'Entertainment', limit: 5000 },
  { category: 'Shopping', limit: 6000 },
];

export const INITIAL_GOALS: SavingsGoal[] = [
  {
    id: 'goal-1',
    name: '6-Month Emergency Fund (FD / Liquid Fund)',
    targetAmount: 300000,
    currentAmount: 185000,
    deadline: '2027-06-01',
  },
  {
    id: 'goal-2',
    name: 'PPF / ELSS Section 80C Target',
    targetAmount: 150000,
    currentAmount: 95000,
    deadline: '2027-03-31',
  },
  {
    id: 'goal-3',
    name: 'NPS Tier-1 (80CCD(1B))',
    targetAmount: 50000,
    currentAmount: 25000,
    deadline: '2027-03-31',
  },
];

export const LITERACY_COURSES: Course[] = [
  {
    id: 'course-budgeting',
    title: '50/30/20 Budgeting in India',
    description:
      'Structure your post-tax salary into Needs, Wants, and Savings/SIPs while accounting for Indian fixed costs and UPI spending.',
    level: 'Beginner',
    estimatedTime: '18 mins',
    category: 'Budgeting',
    lessons: [
      {
        id: 'b-1',
        title: 'The 50/30/20 Framework for Indian Salaries',
        duration: '6 mins',
        content: [
          'The 50/30/20 rule divides your net take-home salary (after TDS and EPF) into three clear buckets: 50% for Needs (rent, groceries, EMIs, utilities, school fees), 30% for Wants (dining out, travel, OTT, shopping), and 20% for Savings & Investments (SIPs, PPF, Emergency Fund).',
          'For example, on a ₹85,000 monthly take-home salary, aim for up to ₹42,500 on Needs, ₹25,500 on Wants, and at least ₹17,000 into Savings & Investments.',
          'With instant UPI payments, small ₹100–₹300 discretionary spends add up silently. Automating your SIPs on salary day (1st–5th of the month) ensures you pay yourself first before spending on wants.',
        ],
        keyTakeaway:
          'Set up your Mutual Fund SIPs and recurring deposits on the 1st–5th of the month right after salary credit.',
        quiz: {
          question: 'In the 50/30/20 rule, which bucket includes Nifty 50 SIPs and PPF?',
          options: ['50% Needs', '30% Wants', '20% Savings & Investments'],
          correctIndex: 2,
          explanation:
            'Long-term wealth builders like SIPs, PPF, NPS, and emergency funds belong in the 20% Savings & Investments bucket.',
        },
      },
      {
        id: 'b-2',
        title: 'Managing Metro Rent & Fixed Costs',
        duration: '6 mins',
        content: [
          'In cities like Bengaluru, Mumbai, or Delhi NCR, rent and deposits can push Needs above 50%. When that happens, shift to a 60/20/20 split by trimming Wants rather than pausing your SIPs.',
          'If you live in a rented home and are on the Old Tax Regime, submit rent receipts and your landlord’s PAN (if annual rent exceeds ₹1,00,000) to claim HRA (House Rent Allowance) tax exemption.',
          'Focus on optimizing the "Big Three" expenses—housing, commute, and food—because saving ₹4,000/month on rent or dining out has far more impact than skipping a ₹30 chai.',
        ],
        keyTakeaway:
          'Protect your 20% investment rate by adjusting discretionary Wants when metro rent is high.',
        quiz: {
          question: 'If metro rent pushes your Needs to 60%, what is the smartest adjustment?',
          options: [
            'Stop all SIPs',
            'Trim Wants to 20% to protect your 20% Savings',
            'Use credit card EMI for groceries',
          ],
          correctIndex: 1,
          explanation:
            'A 60/20/20 adjustment keeps your long-term compounding intact.',
        },
      },
      {
        id: 'b-3',
        title: 'Zero-Based & Envelope Budgeting with UPI',
        duration: '6 mins',
        content: [
          'A practical Indian hack is the "Two-Account System": keep one bank account for salary, rent, and SIPs, and transfer a fixed monthly "Wants" allowance into a separate UPI-linked account.',
          'When the Wants account hits zero, you naturally pause discretionary spending without touching your rent or investment money.',
        ],
        keyTakeaway:
          'Separating your SIP/Bills account from your daily UPI spending account eliminates accidental overspending.',
        quiz: {
          question: 'Why does a separate UPI spending account help with budgeting?',
          options: [
            'It increases your credit score automatically',
            'It caps discretionary spending without risking rent or SIPs',
            'It waives income tax',
          ],
          correctIndex: 1,
          explanation:
            'Keeping daily UPI spends in a dedicated account creates a hard, visible boundary.',
        },
      },
    ],
  },
  {
    id: 'course-investing',
    title: 'Nifty 50 & Mutual Fund Investing 101',
    description:
      'Learn how SEBI-regulated index funds, Direct Plans, and Rupee Cost Averaging (SIP) build long-term wealth.',
    level: 'Beginner',
    estimatedTime: '20 mins',
    category: 'Investing',
    lessons: [
      {
        id: 'i-1',
        title: 'Direct vs. Regular Mutual Funds',
        duration: '6 mins',
        content: [
          'In India, every mutual fund scheme has two variants: Regular (sold via distributors/brokers with ~0.5%–1.0% annual trail commission) and Direct (bought directly without distributor commission).',
          'Both variants hold the exact same portfolio and are managed by the same fund manager—the only difference is the expense ratio.',
          'Choosing Direct Plans of low-cost Nifty 50 or Nifty Next 50 Index Funds can save lakhs of rupees in compounded fees over 15–20 years.',
        ],
        keyTakeaway:
          'Always check for the word "Direct" in your mutual fund scheme name to avoid hidden distributor commissions.',
        quiz: {
          question: 'What is the main advantage of a Direct Plan over a Regular Plan?',
          options: [
            'Guaranteed returns from SEBI',
            'Lower expense ratio with no distributor commission',
            'Zero capital gains tax',
          ],
          correctIndex: 1,
          explanation:
            'Direct Plans have lower expense ratios because no ongoing trail commission is paid to intermediaries.',
        },
      },
      {
        id: 'i-2',
        title: 'Indian Tax Regimes & Section 80C / 80D',
        duration: '7 mins',
        content: [
          'Under Indian Income Tax laws, you can choose between the New Tax Regime (lower slab rates, ₹75,000 standard deduction for salaried) and the Old Tax Regime (allows deductions like Section 80C up to ₹1.5 lakh for ELSS/PPF/EPF, Section 80D for health insurance, and Section 80CCD(1B) up to ₹50,000 for NPS).',
          'ELSS (Equity Linked Savings Scheme) has the shortest lock-in (3 years) among 80C options, while PPF offers sovereign-backed EEE tax-free compounding over 15 years.',
          'Compare both regimes each financial year (April–March) before locking in tax-saving investments.',
        ],
        keyTakeaway:
          'Never buy an endowment/ULIP policy just for Section 80C—compare pure term insurance + ELSS/PPF instead.',
        quiz: {
          question: 'What is the maximum deduction limit under Section 80C?',
          options: ['₹50,000', '₹1,50,000', '₹5,00,000'],
          correctIndex: 1,
          explanation:
            'Section 80C allows up to ₹1.5 lakh per financial year under the Old Tax Regime.',
        },
      },
      {
        id: 'i-3',
        title: 'Rupee Cost Averaging & Power of Step-Up SIPs',
        duration: '7 mins',
        content: [
          'A Systematic Investment Plan (SIP) buys more mutual fund units when markets dip and fewer units when markets are high—this is called Rupee Cost Averaging.',
          'Even more powerful is a Step-Up SIP: increasing your monthly SIP by just 10% every year as your salary grows can nearly double your final corpus over 15–20 years.',
        ],
        keyTakeaway:
          'Increase your SIP by 10% every year after your annual appraisal to supercharge compounding.',
        quiz: {
          question: 'What does a 10% Step-Up SIP do?',
          options: [
            'Automatically increases your SIP amount by 10% each year',
            'Reduces your expense ratio by 10%',
            'Locks your money for 10 years',
          ],
          correctIndex: 0,
          explanation:
            'Stepping up your SIP annually aligns your investments with your rising income.',
        },
      },
    ],
  },
  {
    id: 'course-debt',
    title: 'Emergency Funds & Indian Banking Safety',
    description:
      'Build a 6-month safety net using FDs, Sweep-in FDs, or Liquid Mutual Funds with DICGC protection.',
    level: 'Intermediate',
    estimatedTime: '14 mins',
    category: 'Debt & Credit',
    lessons: [
      {
        id: 'd-1',
        title: 'Where to Park Your Emergency Fund in India',
        duration: '7 mins',
        content: [
          'Keep 3–6 months of essential expenses in a mix of a High-Yield Savings Account / Sweep-in FD and a Liquid Mutual Fund. Bank deposits (savings + FD + RD) up to ₹5 lakh per depositor per bank are insured by DICGC (an RBI subsidiary).',
          'Avoid locking emergency money in 5-year tax-saver FDs, PPF, or equity mutual funds—liquidity and capital safety matter more than chasing an extra 1% return.',
        ],
        keyTakeaway:
          'DICGC insures up to ₹5 lakh per bank—split larger emergency funds across two banks or liquid funds.',
        quiz: {
          question: 'How much bank deposit per depositor per bank is insured by DICGC in India?',
          options: ['₹1,00,000', '₹5,00,000', '₹10,00,000'],
          correctIndex: 1,
          explanation:
            'DICGC insures principal and interest up to ₹5,00,000 per depositor per bank.',
        },
      },
      {
        id: 'd-2',
        title: 'CIBIL Score & Avoiding Credit Card Traps',
        duration: '7 mins',
        content: [
          'In India, a CIBIL score of 750+ helps you get lower interest rates on home and education loans. Keep your credit utilization under 30% of your total credit limit and never miss a due date.',
          'Always pay the "Total Amount Due"—paying only the "Minimum Amount Due" triggers 36%–42% annualized interest on the remaining balance.',
        ],
        keyTakeaway:
          'Set credit cards to auto-pay "Total Amount Due" so you never pay 40%+ APR interest.',
        quiz: {
          question: 'What happens if you only pay the "Minimum Amount Due" on a credit card?',
          options: [
            'No interest is charged',
            'High interest (36%–42% p.a.) is charged on the remaining balance',
            'Your credit limit doubles',
          ],
          correctIndex: 1,
          explanation:
            'Paying only the minimum avoids a late fee, but interest accrues rapidly on the unpaid balance.',
        },
      },
    ],
  },
];

export const YOUTUBE_VIDEOS: YouTubeVideo[] = [
  {
    id: 'yt-1',
    videoId: 'p7HKvqRI_Bo',
    title: 'How the Stock Market Works (Basics)',
    channel: 'TED-Ed',
    duration: '4:30',
    topic: 'Investing',
    summary: 'Visual introduction to equity markets, ownership, and long-term compounding.',
  },
  {
    id: 'yt-2',
    videoId: 'fwe-PjrX23o',
    title: 'Index Funds Explained Simply',
    channel: 'The Plain Bagel',
    duration: '8:15',
    topic: 'Investing',
    summary: 'Why low-cost index funds (like Nifty 50 / S&P 500) beat most active funds over time.',
  },
  {
    id: 'yt-3',
    videoId: 'HQzoZfc3GwQ',
    title: '50/30/20 Rule & Cash Flow Management',
    channel: 'Two Cents',
    duration: '6:42',
    topic: 'Budgeting',
    summary: 'Practical framework for dividing monthly income into Needs, Wants, and Savings.',
  },
  {
    id: 'yt-4',
    videoId: '3r46M9fX9G4',
    title: 'Debt Snowball vs Debt Avalanche',
    channel: 'Khan Academy',
    duration: '7:05',
    topic: 'Debt & Credit',
    summary: 'How to prioritize paying off high-interest credit cards and personal loans.',
  },
  {
    id: 'yt-5',
    videoId: 'M3o5c2fB8wM',
    title: 'Retirement Planning, NPS & Compounding Basics',
    channel: 'Financial Education',
    duration: '9:20',
    topic: 'Retirement',
    summary: 'How long-term compounding, EPF, PPF, and NPS work together for retirement.',
  },
];

export const FORUM_INSIGHTS: ForumInsight[] = [
  {
    id: 'forum-1',
    platform: 'r/IndiaInvestments',
    title: 'India Personal Finance Checklist: Term, Health, Emergency, then SIPs',
    topic: 'Budgeting',
    summary:
      'Community wiki consensus: 1) Buy pure Term Life Insurance (if you have dependents), 2) Get comprehensive Health Insurance outside employer cover, 3) Build a 6-month emergency fund, 4) Invest via Direct Mutual Fund SIPs.',
    consensusTakeaway:
      'Never mix insurance and investment (avoid ULIPs/endowment plans); keep term insurance and mutual funds separate.',
    sourceUrl: 'https://www.reddit.com/r/IndiaInvestments/wiki/index',
    upvotesOrScore: 'Community Wiki • r/IndiaInvestments',
  },
  {
    id: 'forum-2',
    platform: 'Zerodha Varsity',
    title: 'Personal Finance & Mutual Funds: Direct Plans & Index Investing',
    topic: 'Investing',
    summary:
      'Zerodha Varsity modules emphasize understanding asset allocation, choosing Direct Plans over Regular Plans, and using low-cost Nifty 50 / Nifty Next 50 index funds for core equity exposure.',
    consensusTakeaway:
      'Focus on asset allocation and keeping expense ratios low rather than chasing last year’s top-performing fund.',
    sourceUrl: 'https://zerodha.com/varsity/module/personalfinance/',
    upvotesOrScore: 'Free Curriculum • Zerodha Varsity',
  },
  {
    id: 'forum-3',
    platform: 'Freefincal',
    title: 'Goal-Based Investing & Equity-Debt Rebalancing in India',
    topic: 'Retirement',
    summary:
      'Freefincal research stresses tying every investment to a specific goal timeline: use FDs/Liquid/Arbitrage funds for goals under 5 years, and gradually de-risk equity 3–5 years before retirement.',
    consensusTakeaway:
      'Do not put money needed within 3–5 years into equity mutual funds.',
    sourceUrl: 'https://freefincal.com/',
    upvotesOrScore: 'Research Blog • Freefincal',
  },
  {
    id: 'forum-4',
    platform: 'Value Research',
    title: 'ELSS vs PPF vs NPS: Choosing the Right Tax-Saver',
    topic: 'Investing',
    summary:
      'Value Research compares Section 80C options: ELSS has the shortest lock-in (3 years) with equity growth potential, while PPF offers sovereign-backed EEE tax-free compounding over 15 years.',
    consensusTakeaway:
      'Match your 80C choice to your risk appetite and lock-in comfort, and verify whether Old or New Tax Regime saves you more.',
    sourceUrl: 'https://www.valueresearchonline.com/',
    upvotesOrScore: 'Fund Research • Value Research',
  },
  {
    id: 'forum-5',
    platform: 'r/IndiaInvestments',
    title: 'Emergency Fund in India: Sweep-in FDs, Liquid Funds & DICGC ₹5L Limit',
    topic: 'Emergency Fund',
    summary:
      'Community consensus recommends keeping 6 months of essential expenses split between an instant-access Sweep-in FD (insured up to ₹5,00,000 per bank by DICGC) and a Direct Liquid Mutual Fund.',
    consensusTakeaway:
      'Prioritize instant liquidity and capital safety over chasing higher returns for your emergency corpus.',
    sourceUrl: 'https://www.reddit.com/r/IndiaInvestments/wiki/index',
    upvotesOrScore: 'Community Guide • r/IndiaInvestments',
  },
  {
    id: 'forum-6',
    platform: 'SEBI / AMFI',
    title: 'Managing Debt, Credit Cards & CIBIL Score Above 750',
    topic: 'Debt',
    summary:
      'Pay off high-interest debt (credit cards at 36%–42% p.a. and personal loans) using the Debt Avalanche method before starting aggressive equity SIPs, and keep credit utilization under 30%.',
    consensusTakeaway:
      'Always pay the Total Amount Due on credit cards; paying only the Minimum Due compounds debt rapidly.',
    sourceUrl: 'https://investor.sebi.gov.in/',
    upvotesOrScore: 'Investor Awareness • SEBI',
  },
];
