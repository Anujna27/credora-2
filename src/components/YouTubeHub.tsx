import { useState } from 'react';
import { ExternalLink, Play, Video } from 'lucide-react';
import { YOUTUBE_VIDEOS } from '../data/initialData';
import type { YouTubeVideo } from '../types/finance';

const TOPICS: Array<'All' | YouTubeVideo['topic']> = [
  'All',
  'Budgeting',
  'Investing',
  'Debt & Credit',
  'Retirement',
];

export function YouTubeHub() {
  const [selectedTopic, setSelectedTopic] = useState<'All' | YouTubeVideo['topic']>('All');
  const [activeVideo, setActiveVideo] = useState<YouTubeVideo>(YOUTUBE_VIDEOS[0]);

  const filtered = YOUTUBE_VIDEOS.filter((v) =>
    selectedTopic === 'All' ? true : v.topic === selectedTopic
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/20 text-rose-400">
            <Video className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Curated YouTube Learning Hub</h2>
            <p className="text-sm text-slate-400">
              Hand-picked personal finance & investing explainers from trusted educators.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {TOPICS.map((t) => (
            <button
              key={t}
              onClick={() => setSelectedTopic(t)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                selectedTopic === t
                  ? 'bg-rose-500 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Featured Embedded Player */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/70 overflow-hidden">
          <div className="aspect-video w-full bg-black">
            <iframe
              className="h-full w-full"
              src={`https://www.youtube.com/embed/${activeVideo.videoId}`}
              title={activeVideo.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
          <div className="p-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-rose-400">{activeVideo.topic}</span>
              <h3 className="text-lg font-semibold text-white mt-0.5">{activeVideo.title}</h3>
              <p className="text-xs text-slate-400 mt-1">
                {activeVideo.channel} • {activeVideo.duration}
              </p>
              <p className="text-sm text-slate-300 mt-2">{activeVideo.summary}</p>
            </div>
            <a
              href={`https://www.youtube.com/watch?v=${activeVideo.videoId}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              Watch on YouTube <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Playlist */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2.5 max-h-[520px] overflow-y-auto">
          <h4 className="text-sm font-semibold text-white px-1 mb-2">
            Up Next ({filtered.length} videos)
          </h4>
          {filtered.map((video) => {
            const isActive = video.id === activeVideo.id;
            return (
              <button
                key={video.id}
                onClick={() => setActiveVideo(video)}
                className={`w-full text-left rounded-xl border p-3 transition flex items-start gap-3 ${
                  isActive
                    ? 'border-rose-500/60 bg-rose-950/30'
                    : 'border-slate-800 bg-slate-950/50 hover:border-slate-700'
                }`}
              >
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-500/20 text-rose-400">
                  <Play className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white line-clamp-2">{video.title}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    {video.channel} • {video.duration}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
