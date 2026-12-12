import { useState } from 'react';
import { ExternalLink, Play, Search, Clock } from 'lucide-react';
import { YOUTUBE_VIDEOS } from '../data/initialData';
import type { YouTubeVideo } from '../types/finance';

const TOPICS: Array<'All' | YouTubeVideo['topic']> = [
  'All',
  'Budgeting',
  'Investing',
  'Debt & Credit',
  'Retirement',
  'Taxes',
];

export function YouTubeHub() {
  const [selectedTopic, setSelectedTopic] = useState<'All' | YouTubeVideo['topic']>('All');
  const [search, setSearch] = useState('');
  const [activeVideo, setActiveVideo] = useState<YouTubeVideo>(YOUTUBE_VIDEOS[0]);

  const filtered = YOUTUBE_VIDEOS.filter((v) => {
    const topicMatch = selectedTopic === 'All' || v.topic === selectedTopic;
    const queryMatch =
      !search.trim() ||
      v.title.toLowerCase().includes(search.toLowerCase()) ||
      v.summary.toLowerCase().includes(search.toLowerCase()) ||
      v.channel.toLowerCase().includes(search.toLowerCase());
    return topicMatch && queryMatch;
  });

  return (
    <div className="pf-stack">
      {/* Header */}
      <section className="pf-video-hero">
        <div>
          <span className="pf-eyebrow">Educational Media Library</span>
          <h2>Learn smarter. Make better money decisions.</h2>
          <p>Curated personal finance explainers on budgeting, investing, credit, and taxes.</p>
        </div>
        <div className="pf-search-wrap" style={{ maxWidth: 320 }}>
          <Search size={15} className="pf-icon-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search videos or channels…"
            aria-label="Search videos"
          />
        </div>
      </section>

      {/* Topic Filter Pills */}
      <div className="pf-topic-pills" role="group" aria-label="Filter videos by topic">
        {TOPICS.map((t) => (
          <button
            key={t}
            type="button"
            className={`pf-pill ${selectedTopic === t ? 'active' : ''}`}
            onClick={() => setSelectedTopic(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Featured Video */}
      {activeVideo && (
        <section className="pf-card pf-featured-video" aria-label="Featured video">
          <div className="pf-thumb-16x9 pf-featured-thumb">
            <img
              src={`https://i.ytimg.com/vi/${activeVideo.videoId}/hqdefault.jpg`}
              alt={activeVideo.title}
              loading="lazy"
            />
            <span className="pf-duration-badge">
              <Clock size={11} /> {activeVideo.duration}
            </span>
          </div>
          <div className="pf-featured-info">
            <span className="pf-course-cat">{activeVideo.topic} · {activeVideo.channel}</span>
            <h3>{activeVideo.title}</h3>
            <p>{activeVideo.summary}</p>
            <a
              href={`https://www.youtube.com/watch?v=${activeVideo.videoId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="pf-btn-primary"
              style={{ textDecoration: 'none', alignSelf: 'flex-start' }}
            >
              <Play size={15} />
              <span>Watch Video</span>
              <ExternalLink size={14} />
            </a>
          </div>
        </section>
      )}

      {/* Video Catalogue Grid */}
      {filtered.length === 0 ? (
        <div className="pf-card">
          <p className="pf-empty">No videos match your current search or topic filter.</p>
        </div>
      ) : (
        <section className="pf-video-grid" aria-label="Video catalogue">
          {filtered.map((v) => (
            <article key={v.id} className="pf-video-card">
              <div className="pf-thumb-16x9">
                <img
                  src={`https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`}
                  alt={v.title}
                  loading="lazy"
                />
                <span className="pf-duration-badge">{v.duration}</span>
              </div>
              <div className="pf-video-card-body">
                <span className="pf-course-cat">{v.topic} · {v.channel}</span>
                <h4>{v.title}</h4>
                <p>{v.summary}</p>
                <div className="pf-video-actions">
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setActiveVideo(v)}
                  >
                    Feature
                  </button>
                  <a
                    href={`https://www.youtube.com/watch?v=${v.videoId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pf-btn-primary"
                    style={{ textDecoration: 'none' }}
                  >
                    <Play size={14} />
                    <span>Watch</span>
                  </a>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
