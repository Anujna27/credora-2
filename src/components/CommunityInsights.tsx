import { useState } from 'react';
import { ExternalLink, Globe, Search } from 'lucide-react';
import { FORUM_INSIGHTS } from '../data/initialData';
import type { ForumInsight } from '../types/finance';

const TOPICS: Array<'All' | ForumInsight['topic']> = [
  'All',
  'Budgeting',
  'Investing',
  'Emergency Fund',
  'Debt',
  'Retirement',
];

export function CommunityInsights() {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState<'All' | ForumInsight['topic']>('All');

  const filtered = FORUM_INSIGHTS.filter((item) => {
    const matchesTopic = topic === 'All' || item.topic === topic;
    const matchesQuery =
      !query.trim() ||
      item.title.toLowerCase().includes(query.toLowerCase()) ||
      item.summary.toLowerCase().includes(query.toLowerCase()) ||
      item.platform.toLowerCase().includes(query.toLowerCase());
    return matchesTopic && matchesQuery;
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/20 text-sky-400">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">
                Community & Forum Consensus Hub
              </h2>
              <p className="text-sm text-slate-400">
                Publicly available guides and consensus takeaways from established financial platforms.
              </p>
            </div>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search insights or platforms..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 py-2 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {TOPICS.map((t) => (
            <button
              key={t}
              onClick={() => setTopic(t)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                topic === t
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="rounded-full bg-sky-500/15 px-3 py-1 font-semibold text-sky-400">
                  {item.platform}
                </span>
                <span className="text-slate-400">{item.upvotesOrScore}</span>
              </div>
              <h3 className="text-base font-semibold text-white">{item.title}</h3>
              <p className="text-sm text-slate-300 leading-relaxed">{item.summary}</p>
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/20 p-3">
                <p className="text-xs font-semibold text-emerald-400 uppercase mb-1">
                  Consensus Takeaway
                </p>
                <p className="text-xs text-slate-200 leading-relaxed">{item.consensusTakeaway}</p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
              <span className="text-xs text-slate-400">Topic: {item.topic}</span>
              <a
                href={item.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
              >
                Read Source <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
