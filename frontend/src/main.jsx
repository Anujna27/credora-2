import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import { MarkdownText } from './markdown.jsx';
import { PersonalFinanceView } from './PersonalFinanceView.jsx';
import './style.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

const SUGGESTIONS = [
  {
    title: 'Banking Services',
    prompt: 'What is NEFT and how does it work?',
  },
  {
    title: 'Education Loans',
    prompt: "What are SBI's education loan interest rates?",
  },
  {
    title: 'Compare Banks',
    prompt: 'Compare education loan rates from the indexed banks.',
  },
  {
    title: 'Government Schemes',
    prompt: 'What government schemes are available on JanSamarth?',
  },
  {
    title: 'RBI Regulations',
    prompt: 'What is the RBI Integrated Ombudsman Scheme?',
  },
  {
    title: 'Card Security',
    prompt: 'How can I reset my ATM PIN?',
  },
];

const OFFICIAL_INSTITUTIONS = [
  'Reserve Bank of India (RBI)',
  'State Bank of India (SBI)',
  'Canara Bank',
  'Bank of Baroda',
  'Punjab National Bank',
  'JanSamarth & MyScheme',
];

function SendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function DocIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

function App() {
  const [view, setView] = useState('home'); // 'home' | 'chat' | 'finance' | 'admin'
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authToken, setAuthToken] = useState(() => sessionStorage.getItem('credora_token') || 'customer-demo');
  const [authUser, setAuthUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('credora_user') || 'null');
    } catch {
      return null;
    }
  });
  const [authModal, setAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [authEmail, setAuthEmail] = useState('');
  const [authName, setAuthName] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [sessionId, setSessionId] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshingSources, setRefreshingSources] = useState(false);

  const [file, setFile] = useState(null);
  const [docId, setDocId] = useState('');
  const [category, setCategory] = useState('banking');
  const [accessLevel, setAccessLevel] = useState('PUBLIC');
  const [version, setVersion] = useState('1');
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState({ type: '', text: '' });
  const [docs, setDocs] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(false);

  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  async function loadDocuments() {
    setLoadingDocs(true);
    try {
      const r = await fetch(`${API}/documents`, {
        headers: { Authorization: 'Bearer staff-demo' },
      });
      if (r.ok) {
        const data = await r.json();
        const byId = new Map();
        for (const chunk of data) {
          const existing = byId.get(chunk.document_id);
          if (!existing) {
            byId.set(chunk.document_id, {
              document_id: chunk.document_id,
              document_name: chunk.document_name,
              version: chunk.version || '1',
              access_level: chunk.access_level || 'PUBLIC',
              category: chunk.category || 'banking',
              chunks: 1,
              pages: new Set([chunk.page_number || 1]),
            });
          } else {
            existing.chunks += 1;
            existing.pages.add(chunk.page_number || 1);
          }
        }
        setDocs(
          Array.from(byId.values()).map((d) => ({
            ...d,
            pageCount: d.pages.size,
          }))
        );
      }
    } catch {
      // Backend might not be running during static build
    }
    setLoadingDocs(false);
  }

  async function loadHistory(activeSessionId = sessionId) {
    try {
      const qs = activeSessionId ? `?session_id=${encodeURIComponent(activeSessionId)}` : '';
      const r = await fetch(`${API}/chat/history${qs}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (r.ok) {
        const data = await r.json();
        setConversations(data.conversations || []);
        if (activeSessionId && Array.isArray(data.messages)) {
          setMessages(
            data.messages.map((m) => ({
              who: m.role === 'user' ? 'user' : 'bot',
              text: m.role === 'user' ? m.content : undefined,
              answer: m.role === 'assistant' ? m.content : undefined,
              route: m.route,
              cached: m.cached,
              confidence: m.confidence,
              status: m.status,
              sources: m.sources || [],
            }))
          );
        }
      }
    } catch {
      // Backend might not be running
    }
  }

  useEffect(() => {
    loadDocuments();
    loadHistory(null);
  }, [authToken]);

  async function submitQuery(text) {
    const clean = text.trim();
    if (!clean || loading) return;
    setView('chat');
    setSidebarOpen(false);
    setQ('');
    setMessages((x) => [...x, { who: 'user', text: clean }]);
    setLoading(true);
    try {
      const r = await fetch(`${API}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ query: clean, session_id: sessionId || 'default' }),
      });
      const data = await r.json();
      if (data.session_id) setSessionId(data.session_id);
      setMessages((x) => [...x, { who: 'bot', ...data }]);
      loadHistory(null);
    } catch (err) {
      setMessages((x) => [
        ...x,
        {
          who: 'bot',
          answer: `Backend unavailable (${err?.message || 'network or CORS error'}).`,
          status: 'error',
        },
      ]);
    }
    setLoading(false);
  }

  async function deleteConversationItem(cid, e) {
    e.stopPropagation();
    try {
      const r = await fetch(`${API}/chat/history/${encodeURIComponent(cid)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (r.ok) {
        if (sessionId === cid) {
          setSessionId(null);
          setMessages([]);
        }
        await loadHistory(null);
      }
    } catch {
      // ignore
    }
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setAuthError('');
    const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register';
    const payload =
      authMode === 'login'
        ? { email: authEmail, password: authPassword }
        : { email: authEmail, name: authName, password: authPassword };
    try {
      const r = await fetch(`${API}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const d = await r.json();
      if (!r.ok) {
        setAuthError(d.detail || 'Authentication failed');
        return;
      }
      sessionStorage.setItem('credora_token', d.access_token);
      sessionStorage.setItem('credora_user', JSON.stringify(d.user));
      setAuthToken(d.access_token);
      setAuthUser(d.user);
      setSessionId(null);
      setMessages([]);
      setAuthModal(false);
    } catch {
      setAuthError('Backend unavailable');
    }
  }

  async function handleGoogleSignIn() {
    setAuthError('');
    setAuthLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const idToken = await cred.user.getIdToken();
      const r = await fetch(`${API}/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id_token: idToken }),
      });
      const d = await r.json();
      if (!r.ok) {
        setAuthError(d.detail || 'Google sign-in failed');
        setAuthLoading(false);
        return;
      }
      sessionStorage.setItem('credora_token', d.access_token);
      sessionStorage.setItem('credora_user', JSON.stringify(d.user));
      setAuthToken(d.access_token);
      setAuthUser(d.user);
      setSessionId(null);
      setMessages([]);
      setAuthModal(false);
    } catch (err) {
      setAuthError(err?.message || 'Google sign-in cancelled or failed');
    }
    setAuthLoading(false);
  }

  async function handleSignOut() {
    try {
      await signOut(auth);
    } catch {
      // ignore if not signed in via Firebase
    }
    sessionStorage.removeItem('credora_token');
    sessionStorage.removeItem('credora_user');
    setAuthToken('customer-demo');
    setAuthUser(null);
    setSessionId(null);
    setMessages([]);
  }

  async function refreshOfficialSources() {
    setRefreshingSources(true);
    setUploadStatus({ type: 'info', text: 'Checking official banking sources…' });
    try {
      const r = await fetch(`${API}/admin/sources/refresh`, {
        method: 'POST',
        headers: { Authorization: 'Bearer staff-demo' },
      });
      const d = await r.json();
      if (r.ok) {
        const verifiedCount = (d.results || []).filter((x) => x.status === 'verified').length;
        setUploadStatus({
          type: 'success',
          text: `Checked ${d.checked} official sources (${verifiedCount} verified).`,
        });
      } else {
        setUploadStatus({ type: 'error', text: d.detail || 'Refresh failed' });
      }
    } catch {
      setUploadStatus({ type: 'error', text: 'Backend unavailable' });
    }
    setRefreshingSources(false);
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    submitQuery(q);
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitQuery(q);
    }
  }

  async function uploadFile(e) {
    e.preventDefault();
    if (!file || uploading) return;
    setUploading(true);
    setUploadStatus({ type: 'info', text: `Processing ${file.name}…` });
    const fd = new FormData();
    fd.append('file', file);
    if (docId.trim()) fd.append('document_id', docId.trim());
    fd.append('category', category);
    fd.append('access_level', accessLevel);
    fd.append('version', version || '1');

    try {
      const r = await fetch(`${API}/documents/upload`, {
        method: 'POST',
        headers: { Authorization: 'Bearer staff-demo' },
        body: fd,
      });
      const d = await r.json();
      if (r.ok) {
        setUploadStatus({
          type: 'success',
          text: `Processed ${d.document_name} (${d.pages} pages, ${d.ocr_pages || 0} OCR-processed, ${d.chunks} chunks, ID: ${d.document_id}, backend: ${d.storage_backend || 'ok'})`,
        });
        setFile(null);
        setDocId('');
        await loadDocuments();
      } else {
        setUploadStatus({
          type: 'error',
          text: d.detail || 'Upload failed',
        });
      }
    } catch {
      setUploadStatus({ type: 'error', text: 'Backend unavailable' });
    }
    setUploading(false);
  }

  async function deleteDoc(documentId) {
    try {
      const r = await fetch(`${API}/documents/${encodeURIComponent(documentId)}`, {
        method: 'DELETE',
        headers: { Authorization: 'Bearer staff-demo' },
      });
      if (r.ok) {
        setUploadStatus({
          type: 'success',
          text: `Deleted document ${documentId} and invalidated stale chunks.`,
        });
        await loadDocuments();
      }
    } catch {
      setUploadStatus({ type: 'error', text: 'Failed to delete document.' });
    }
  }

  return (
    <div className="app-layout">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Workspace navigation">
        <div className="sidebar-brand">
          <div className="brand-mark" aria-hidden="true">C</div>
          <div>
            <h1>Credora</h1>
            <p>Secure banking support</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          <span className="nav-label">Workspace</span>
          <button
            type="button"
            className={`nav-item ${view === 'home' ? 'active' : ''}`}
            onClick={() => {
              setView('home');
              setSidebarOpen(false);
            }}
          >
            <span>Home</span>
          </button>
          <button
            type="button"
            className={`nav-item ${view === 'chat' ? 'active' : ''}`}
            onClick={() => {
              setView('chat');
              setSidebarOpen(false);
            }}
          >
            <ChatIcon />
            <span>Banking Assistant</span>
          </button>
          <button
            type="button"
            className={`nav-item ${view === 'finance' ? 'active' : ''}`}
            onClick={() => {
              setView('finance');
              setSidebarOpen(false);
            }}
          >
            <span>Personal Finance</span>
          </button>
          <button
            type="button"
            className={`nav-item ${view === 'admin' ? 'active' : ''}`}
            onClick={() => {
              setView('admin');
              setSidebarOpen(false);
            }}
          >
            <DocIcon />
            <span>Policy Library</span>
            <span className="nav-count">{docs.length}</span>
          </button>
        </nav>

        <div className="sidebar-section">
          <span className="nav-label">Conversations</span>
          {conversations.length === 0 ? (
            <p className="sidebar-empty">No saved conversations</p>
          ) : (
            <ul className="conv-list">
              {conversations.slice(0, 12).map((c) => (
                <li key={c.id} className={sessionId === c.id ? 'active' : ''}>
                  <button
                    type="button"
                    className="conv-btn"
                    onClick={() => {
                      setSessionId(c.id);
                      setView('chat');
                      setSidebarOpen(false);
                      loadHistory(c.id);
                    }}
                  >
                    {c.title}
                  </button>
                  <button
                    type="button"
                    className="conv-del"
                    aria-label="Delete conversation"
                    onClick={(e) => deleteConversationItem(c.id, e)}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="sidebar-footer">
          <div className="auth-status-row">
            <span>{authUser ? `${authUser.name} (${authUser.role})` : 'Demo customer'}</span>
            {authUser ? (
              <button type="button" className="btn-link" onClick={handleSignOut}>
                Sign out
              </button>
            ) : (
              <button type="button" className="btn-link" onClick={() => setAuthModal(true)}>
                Sign in
              </button>
            )}
          </div>
          <p>Never share PIN, password, or OTP</p>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-btn"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle navigation"
            >
              <MenuIcon />
            </button>
            <h2 className="topbar-title">
              {view === 'home'
                ? 'Credora Home'
                : view === 'chat'
                ? 'Banking Assistant'
                : view === 'finance'
                ? 'Personal Finance'
                : 'Policy Library'}
            </h2>
          </div>
          <div className="topbar-actions">
            {view === 'chat' && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setSessionId(null);
                  setMessages([]);
                }}
                disabled={messages.length === 0 && !sessionId}
              >
                New conversation
              </button>
            )}
          </div>
        </header>

        {view === 'home' ? (
          <main className="home-workspace">
            <div className="home-container">
              <div className="home-hero">
                <span className="welcome-eyebrow">Unified Banking &amp; Personal Finance</span>
                <h2>Welcome to Credora</h2>
                <p>
                  Choose a workspace below. Your conversations and personal finance records remain
                  saved and isolated to your account.
                </p>
              </div>
              <div className="home-cards">
                <button
                  type="button"
                  className="home-card"
                  onClick={() => setView('chat')}
                >
                  <span className="home-card-tag">TAB 1</span>
                  <h3>Banking Assistant</h3>
                  <p>
                    Ask about banking policies, education loan comparisons, government schemes, and
                    uploaded PDFs with verified citations.
                  </p>
                  <span className="home-card-cta">Open Banking Assistant →</span>
                </button>
                <button
                  type="button"
                  className="home-card"
                  onClick={() => setView('finance')}
                >
                  <span className="home-card-tag">TAB 2</span>
                  <h3>Personal Finance</h3>
                  <p>
                    Track income and expenses, manage budgets, monitor savings goals, and explore
                    financial literacy courses.
                  </p>
                  <span className="home-card-cta">Open Personal Finance →</span>
                </button>
              </div>
            </div>
          </main>
        ) : view === 'finance' ? (
          <PersonalFinanceView apiBase={API} authToken={authToken} />
        ) : view === 'admin' ? (
          <main className="admin-workspace">
            <div className="admin-grid-layout">
              <section className="panel-card" aria-label="Upload policy PDF">
                <h3>Upload Policy PDF</h3>
                <p className="panel-sub">
                  Ingest official or demonstration PDFs page-by-page into Redis Vector Search (staff-demo).
                </p>
                <form onSubmit={uploadFile} className="admin-form">
                  <label className="file-drop">
                    <input
                      type="file"
                      accept="application/pdf"
                      disabled={uploading}
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                    />
                    <span>{file ? file.name : 'Select a PDF document…'}</span>
                  </label>
                  <div className="field-row">
                    <input
                      value={docId}
                      onChange={(e) => setDocId(e.target.value)}
                      placeholder="Document ID (optional, for update)"
                      aria-label="Document ID"
                      disabled={uploading}
                    />
                    <input
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      placeholder="Category"
                      aria-label="Category"
                      disabled={uploading}
                    />
                  </div>
                  <div className="field-row">
                    <select
                      value={accessLevel}
                      onChange={(e) => setAccessLevel(e.target.value)}
                      aria-label="Access level"
                      disabled={uploading}
                    >
                      <option value="PUBLIC">PUBLIC</option>
                      <option value="CUSTOMER">CUSTOMER</option>
                      <option value="INTERNAL">INTERNAL</option>
                    </select>
                    <input
                      value={version}
                      onChange={(e) => setVersion(e.target.value)}
                      placeholder="Version"
                      aria-label="Version"
                      disabled={uploading}
                    />
                  </div>
                  <button type="submit" className="btn-primary" disabled={!file || uploading}>
                    {uploading ? 'Processing PDF…' : 'Upload & Index PDF'}
                  </button>
                </form>
                {uploadStatus.text && (
                  <div className={`upload-status ${uploadStatus.type}`} role="status">
                    {uploadStatus.text}
                  </div>
                )}
              </section>

              <section className="panel-card" aria-label="Indexed documents">
                <div className="panel-header-row">
                  <div>
                    <h3>Indexed Documents ({docs.length})</h3>
                    <p className="panel-sub">Active chunks available for authorized retrieval.</p>
                  </div>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={refreshOfficialSources}
                    disabled={refreshingSources}
                  >
                    {refreshingSources ? 'Checking…' : 'Refresh Sources'}
                  </button>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={loadDocuments}
                    disabled={loadingDocs}
                  >
                    {loadingDocs ? 'Refreshing…' : 'Refresh'}
                  </button>
                </div>
                {docs.length === 0 ? (
                  <p className="empty-docs">No documents indexed yet.</p>
                ) : (
                  <ul className="doc-cards">
                    {docs.map((d) => (
                      <li key={d.document_id} className="doc-item">
                        <div className="doc-info">
                          <strong>{d.document_name}</strong>
                          <span>
                            {d.document_id} · {d.access_level} · v{d.version} · {d.pageCount} pg · {d.chunks} chunks
                          </span>
                        </div>
                        <button
                          type="button"
                          className="delete-btn"
                          onClick={() => deleteDoc(d.document_id)}
                        >
                          Delete
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </main>
        ) : (
          <>
            <main className="chat-scroll" aria-live="polite">
              <div className="chat-container">
                {messages.length === 0 ? (
                  <section className="welcome">
                    <div className="welcome-header">
                      <span className="welcome-eyebrow">Verified policy and scheme retrieval</span>
                      <h2>Banking policy and loan support</h2>
                      <p>
                        Ask about banking services, education loan rates, government financial schemes, or
                        uploaded policy documents. Every policy answer is grounded in verified sources.
                      </p>
                    </div>
                    <div className="suggestion-grid">
                      {SUGGESTIONS.map((s) => (
                        <button
                          type="button"
                          key={s.title}
                          className="suggestion-card"
                          onClick={() => submitQuery(s.prompt)}
                        >
                          <span className="suggestion-title">{s.title}</span>
                          <span className="suggestion-prompt">{s.prompt}</span>
                        </button>
                      ))}
                    </div>
                  </section>
                ) : (
                  <div className="message-list">
                    {messages.map((m, i) => {
                      const isUser = m.who === 'user';
                      const isAbstained = m.status === 'abstained';
                      return (
                        <div className={`msg-row ${isUser ? 'user' : 'bot'}`} key={i}>
                          <div
                            className={`${isUser ? 'user-bubble' : 'bot-card'} ${
                              isAbstained ? 'abstained-card' : ''
                            }`}
                          >
                            {isUser ? (
                              <p className="user-text">{m.text}</p>
                            ) : (
                              <>
                                <MarkdownText
                                  text={
                                    m.status === 'provider_unavailable'
                                      ? 'The banking assistant is temporarily unable to connect to the language model. Please try again shortly.'
                                      : m.answer
                                  }
                                />
                                {m.route !== 'CONVERSATIONAL' && (
                                  <div className="meta">
                                    {m.route && <span className="badge">{m.route}</span>}
                                    <span className="badge">
                                      {m.cached ? 'CACHE HIT' : 'CACHE MISS'}
                                    </span>
                                    {m.status !== 'provider_unavailable' && (
                                      <span className="badge">
                                        Confidence {Math.round((m.confidence || 0) * 100)}%
                                      </span>
                                    )}
                                    {m.status && m.status !== 'success' && (
                                      <span className="badge">Status: {m.status}</span>
                                    )}
                                  </div>
                                )}
                                {m.sources?.length > 0 && (
                                  <details className="sources-box">
                                    <summary>Sources ({m.sources.length})</summary>
                                    <ul className="sources-list">
                                      {m.sources.map((s, idx) => (
                                        <li key={`${s.document_id}-${s.chunk_id || idx}`}>
                                          <div className="source-title">
                                            <strong>{s.document_name}</strong>
                                            {s.institution ? ` · ${s.institution}` : ''}
                                            {s.page_number ? ` · p. ${s.page_number}` : ''}
                                          </div>
                                          <div className="source-sub">
                                            {s.product_name ? <span>{s.product_name}</span> : null}
                                            {s.effective_date ? (
                                              <span>Effective: {s.effective_date}</span>
                                            ) : null}
                                            <span>v{s.version || '1'}</span>
                                            {s.source_url && (
                                              <a
                                                href={s.source_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                              >
                                                Official link
                                              </a>
                                            )}
                                          </div>
                                        </li>
                                      ))}
                                    </ul>
                                  </details>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {loading && (
                      <div className="msg-row bot">
                        <div className="bot-card typing-card" role="status">
                          <span className="dot" />
                          <span className="dot" />
                          <span className="dot" />
                          <span className="typing-text">Checking verified sources…</span>
                        </div>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>
                )}
              </div>
            </main>

            <footer className="composer-wrap">
              <form onSubmit={handleFormSubmit} className="composer">
                <textarea
                  rows={1}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask a banking question…"
                  aria-label="Ask a banking question"
                  disabled={loading}
                />
                <button
                  type="submit"
                  className="send-btn"
                  disabled={loading || !q.trim()}
                  aria-label="Send message"
                >
                  <SendIcon />
                </button>
              </form>
            </footer>
          </>
        )}
      </div>
      {authModal && (
        <div className="modal-backdrop" onClick={() => setAuthModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3>{authMode === 'login' ? 'Sign in to Credora' : 'Create customer account'}</h3>
            <form onSubmit={handleAuthSubmit} className="admin-form">
              {authMode === 'register' && (
                <input
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  placeholder="Full name"
                  required
                />
              )}
              <input
                type="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="Email (e.g. customer@credora.demo)"
                required
              />
              <input
                type="password"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="Password"
                required
              />
              {authError && <div className="upload-status error">{authError}</div>}
              <button type="submit" className="btn-primary">
                {authMode === 'login' ? 'Sign in' : 'Register'}
              </button>
            </form>
            <button
              type="button"
              className="btn-link"
              style={{ marginTop: 10 }}
              onClick={() => {
                setAuthMode((m) => (m === 'login' ? 'register' : 'login'));
                setAuthError('');
              }}
            >
              {authMode === 'login' ? 'Need an account? Register' : 'Already have an account? Sign in'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
