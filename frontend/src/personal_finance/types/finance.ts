export type TransactionType = 'income' | 'expense';

export type Category =
  | 'Salary'
  | 'Freelance'
  | 'Investments'
  | 'Housing'
  | 'Food & Dining'
  | 'Transportation'
  | 'Utilities'
  | 'Entertainment'
  | 'Healthcare'
  | 'Shopping'
  | 'Savings';

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: Category;
  date: string;
  notes?: string;
}

export interface Budget {
  category: Category;
  limit: number;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CourseLesson {
  id: string;
  title: string;
  duration: string;
  content: string[];
  keyTakeaway: string;
  quiz: QuizQuestion;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  estimatedTime: string;
  category: string;
  lessons: CourseLesson[];
}

export interface YouTubeVideo {
  id: string;
  videoId: string;
  title: string;
  channel: string;
  duration: string;
  topic: 'Budgeting' | 'Investing' | 'Debt & Credit' | 'Retirement' | 'Taxes';
  summary: string;
}

export interface ForumInsight {
  id: string;
  platform: 'r/IndiaInvestments' | 'Zerodha Varsity' | 'Freefincal' | 'Value Research' | 'SEBI / AMFI';
  title: string;
  topic: 'Investing' | 'Budgeting' | 'Emergency Fund' | 'Debt' | 'Retirement';
  summary: string;
  consensusTakeaway: string;
  sourceUrl: string;
  upvotesOrScore: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}
