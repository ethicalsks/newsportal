import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const NAV = [
  { key: 'overview', label: 'Overview', icon: '📊' },
  { key: 'articles', label: 'My Articles', icon: '📰' },
  { key: 'create', label: 'Write Article', icon: '✍️' },
];

export default function ReporterDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingArticle, setEditingArticle] = useState(null);

  const [form, setForm] = useState({ title: '', summary: '', content: '', category_id: '', is_featured: false });
  const [imageFile, setImageFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user || user.role !== 'reporter') { navigate('/login'); return; }
    loadData();
  }, [user]);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      api.get('/reporter/articles'),
      api.get('/categories'),
    ]).then(([a, c]) => {
      setArticles(a.data);
      setCategories(c.data);
    }).finally(() => setLoading(false));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.content || !form.category_id) return toast.error('Fill all required fields');
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (imageFile) fd.append('image', imageFile);

      if (editingArticle) {
        await api.put(`/articles/${editingArticle.id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        toast.success('Article updated! Pending review.');
      } else {
        await api.post('/articles', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        toast.success('Article submitted for review!');
      }

      setForm({ title: '', summary: '', content: '', category_id: '', is_featured: false });
      setImageFile(null);
      setEditingArticle(null);
      setTab('articles');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit');
    } finally { setSubmitting(false); }
  };

  const handleEdit = (article) => {
    setEditingArticle(article);
    setForm({
      title: article.title,
      summary: article.summary || '',
      content: '',
      category_id: '',
      is_featured: article.is_featured,
    });
    setTab('create');
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this article?')) return;
    try {
      await api.delete(`/articles/${id}`);
      toast.success('Article deleted');
      loadData();
    } catch { toast.error('Failed to delete'); }
  };

  const stats = {
    total: articles.length,
    published: articles.filter(a => a.status === 'published').length,
    pending: articles.filter(a => a.status === 'pending').length,
    rejected: articles.filter(a => a.status === 'rejected').length,
    views: articles.reduce((sum, a) => sum + (a.views || 0), 0),
    likes: articles.reduce((sum, a) => sum + (a.like_count || 0), 0),
  };

  return (
    <div style={{ paddingTop: 72 }}>
      <div className="dash-layout">
        {/* SIDEBAR */}
        <div className="dash-sidebar">
          <div style={{ padding: '0 24px 32px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.3rem', color: '#fff', marginBottom: 12 }}>
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div style={{ color: '#fff', fontWeight: 700 }}>{user?.name}</div>
            <div style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.78rem', marginTop: 2 }}>Reporter</div>
          </div>
          <div style={{ paddingTop: 16 }}>
            {NAV.map(n => (
              <div key={n.key} className={`dash-nav-item ${tab === n.key ? 'active' : ''}`} onClick={() => { setTab(n.key); if (n.key === 'create') setEditingArticle(null); }}>
                <span className="dash-nav-icon">{n.icon}</span>{n.label}
              </div>
            ))}
          </div>
        </div>

        {/* CONTENT */}
        <div className="dash-content">
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <>
              <div className="dash-header">
                <div className="dash-title">Welcome back, {user?.name?.split(' ')[0]}! 👋</div>
                <div className="dash-subtitle">Here's how your articles are performing</div>
              </div>
              <div className="stats-grid">
                {[
                  { label: 'Total Articles', value: stats.total, icon: '📰' },
                  { label: 'Published', value: stats.published, icon: '✅' },
                  { label: 'Pending Review', value: stats.pending, icon: '⏳' },
                  { label: 'Total Views', value: stats.views, icon: '👁' },
                  { label: 'Total Likes', value: stats.likes, icon: '❤️' },
                ].map(s => (
                  <div key={s.label} className="stat-card">
                    <div style={{ fontSize: '1.5rem', marginBottom: 8 }}>{s.icon}</div>
                    <div className="stat-value">{s.value}</div>
                    <div className="stat-label">{s.label}</div>
                  </div>
                ))}
              </div>

              <div style={{ background: '#fff', borderRadius: 8, padding: 24, boxShadow: 'var(--shadow-sm)' }}>
                <h3 style={{ marginBottom: 20, fontSize: '1.1rem', fontFamily: 'Playfair Display, serif' }}>Recent Articles</h3>
                {articles.slice(0, 5).map(a => (
                  <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid var(--cream-dark)' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{a.title}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2 }}>{a.category} · 👁 {a.views} · ❤ {a.like_count}</div>
                    </div>
                    <span className={`tag tag-${a.status}`}>{a.status}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* MY ARTICLES */}
          {tab === 'articles' && (
            <>
              <div className="dash-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div className="dash-title">My Articles</div>
                  <div className="dash-subtitle">{articles.length} articles total</div>
                </div>
                <button className="btn btn-primary" onClick={() => { setEditingArticle(null); setTab('create'); }}>+ Write New</button>
              </div>
              <div className="table-wrap" style={{ background: '#fff', borderRadius: 8, boxShadow: 'var(--shadow-sm)' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Category</th>
                      <th>Status</th>
                      <th>Views</th>
                      <th>Likes</th>
                      <th>Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {articles.map(a => (
                      <tr key={a.id}>
                        <td style={{ maxWidth: 240 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{a.title}</div>
                        </td>
                        <td>{a.category}</td>
                        <td><span className={`tag tag-${a.status}`}>{a.status}</span></td>
                        <td>{a.views}</td>
                        <td>❤ {a.like_count}</td>
                        <td style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                          {a.created_at ? format(new Date(a.created_at), 'MMM d, yyyy') : '—'}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            {a.status === 'published' && (
                              <a href={`/article/${a.slug}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">View</a>
                            )}
                            {(a.status === 'draft' || a.status === 'rejected') && (
                              <button className="btn btn-outline btn-sm" onClick={() => handleEdit(a)}>Edit</button>
                            )}
                            <button className="btn btn-sm btn-danger" onClick={() => handleDelete(a.id)}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {articles.length === 0 && (
                      <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--ink-muted)', padding: 40 }}>No articles yet. Write your first one!</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* CREATE / EDIT */}
          {tab === 'create' && (
            <>
              <div className="dash-header">
                <div className="dash-title">{editingArticle ? 'Edit Article' : 'Write New Article'}</div>
                <div className="dash-subtitle">Articles will be published instantly on the portal</div>
              </div>
              <div style={{ background: '#fff', borderRadius: 8, padding: 32, boxShadow: 'var(--shadow-sm)' }}>
                <form onSubmit={handleSubmit}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                    <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                      <label className="form-label">Article Title *</label>
                      <input className="form-control" placeholder="Enter a compelling headline..." value={form.title}
                        onChange={e => setForm({ ...form, title: e.target.value })} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Category *</label>
                      <select className="form-control" value={form.category_id} onChange={e => setForm({ ...form, category_id: e.target.value })} required>
                        <option value="">Select category</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Cover Image</label>
                      <input type="file" className="form-control" accept="image/*" onChange={e => setImageFile(e.target.files[0])} />
                    </div>
                    <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                      <label className="form-label">Summary / Excerpt</label>
                      <textarea className="form-control" rows={2} placeholder="Brief description shown on news cards..." value={form.summary}
                        onChange={e => setForm({ ...form, summary: e.target.value })} />
                    </div>
                    <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                      <label className="form-label">Article Content *</label>
                      <textarea className="form-control" rows={16} placeholder="Write your article here. Use blank lines to separate paragraphs..." value={form.content}
                        onChange={e => setForm({ ...form, content: e.target.value })} required />
                    </div>
                    <div className="form-group">
                      <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                        <input type="checkbox" checked={form.is_featured} onChange={e => setForm({ ...form, is_featured: e.target.checked })} />
                        <span className="form-label" style={{ margin: 0 }}>Request Featured Placement</span>
                      </label>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                      {submitting ? 'Publishing...' : editingArticle ? '✓ Update Article' : '→ Publish Article'}
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => { setTab('articles'); setEditingArticle(null); }}>Cancel</button>
                  </div>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
