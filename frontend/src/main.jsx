import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

function App() {
  const [messages, setMessages] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);

  const [file, setFile] = useState(null);
  const [docId, setDocId] = useState('');
  const [category, setCategory] = useState('banking');
  const [accessLevel, setAccessLevel] = useState('PUBLIC');
  const [version, setVersion] = useState('1');
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState({ type: '', text: '' });
  const [docs, setDocs] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(false);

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

  useEffect(() => {
    loadDocuments();
  }, []);

  async function send(e) {
    e.preventDefault();
    if (!q.trim() || loading) return;
    const text = q;
    setQ('');
    setMessages((x) => [...x, { who: 'user', text }]);
    setLoading(true);
    try {
      const r = await fetch(`${API}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer customer-demo',
        },
        body: JSON.stringify({ query: text }),
      });
      const data = await r.json();
      setMessages((x) => [...x, { who: 'bot', ...data }]);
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
          text: `Processed ${d.document_name} (${d.pages} pages, ${d.chunks} chunks, ID: ${d.document_id}, backend: ${d.storage_backend || 'ok'})`,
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
    <main>
      <header>
        <div className="mark">C</div>
        <div>
          <h1>Credora</h1>
          <p>Secure banking support</p>
        </div>
        <button type="button" onClick={() => setMessages([])}>
          Clear
        </button>
      </header>

      <section className="chat">
        {!messages.length && (
          <div className="welcome">
            <h2>How can we help?</h2>
            <p>
              Ask about transfers, cards, accounts, loans, or general banking
              terms.
            </p>
            <div className="chips">
              {[
                'How can I reset my ATM PIN?',
                'What is NEFT?',
                'Compare NEFT and RTGS',
              ].map((x) => (
                <button type="button" key={x} onClick={() => setQ(x)}>
                  {x}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div className={'row ' + m.who} key={i}>
            <div className="bubble">
              {m.who === 'user' ? m.text : m.answer}
              {m.who === 'bot' && (
                <div className="meta">
                  <span>{m.route}</span>
                  <span>{m.cached ? 'CACHE HIT' : 'CACHE MISS'}</span>
                  <span>Confidence {Math.round((m.confidence || 0) * 100)}%</span>
                  {m.status && m.status !== 'success' && (
                    <span>Status: {m.status}</span>
                  )}
                  {m.sources?.length > 0 && (
                    <details open>
                      <summary>Sources ({m.sources.length})</summary>
                      {m.sources.map((s, idx) => (
                        <div key={`${s.document_id}-${s.chunk_id || idx}`}>
                          <strong>{s.document_name}</strong> · page{' '}
                          {s.page_number ?? '—'} · v{s.version || '1'}
                          {s.chunk_id ? ` (${s.chunk_id})` : ''}
                        </div>
                      ))}
                    </details>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="row bot">
            <div className="bubble">Checking approved sources…</div>
          </div>
        )}
      </section>

      <form onSubmit={send}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ask a banking question…"
        />
        <button type="submit" disabled={loading}>
          Send
        </button>
      </form>

      <details className="admin">
        <summary>Administrator document upload</summary>
        <form onSubmit={uploadFile} className="admin-form">
          <div className="admin-row">
            <input
              type="file"
              accept="application/pdf"
              disabled={uploading}
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            <button type="submit" disabled={!file || uploading}>
              {uploading ? 'Processing…' : 'Upload PDF'}
            </button>
          </div>
          <div className="admin-row">
            <input
              value={docId}
              onChange={(e) => setDocId(e.target.value)}
              placeholder="Document ID (optional, for update)"
              disabled={uploading}
            />
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category"
              disabled={uploading}
            />
            <select
              value={accessLevel}
              onChange={(e) => setAccessLevel(e.target.value)}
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
              disabled={uploading}
            />
          </div>
        </form>

        {uploadStatus.text && (
          <div className={`upload-status ${uploadStatus.type}`}>
            {uploadStatus.text}
          </div>
        )}

        <div className="doc-list">
          <div className="doc-list-header">
            <strong>Indexed Documents ({docs.length})</strong>
            <button
              type="button"
              onClick={loadDocuments}
              disabled={loadingDocs}
            >
              {loadingDocs ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>
          {docs.length === 0 ? (
            <small>No documents indexed yet.</small>
          ) : (
            <ul>
              {docs.map((d) => (
                <li key={d.document_id}>
                  <span>
                    <strong>{d.document_name}</strong> ({d.document_id}) ·{' '}
                    {d.access_level} · v{d.version} · {d.pageCount} pg ·{' '}
                    {d.chunks} chunks · processed
                  </span>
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
        </div>
      </details>

      <footer>
        Demo authentication · Never share your PIN, password, or OTP
      </footer>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
