import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const NAV = [
  { key: 'overview', label: 'Overview', icon: '📊' },
  { key: 'articles', label: 'Manage Articles', icon: '📰' },
  { key: 'comments', label: 'Manage Comments', icon: '💬' },
  { key: 'users', label: 'Manage Users', icon: '👥' },
  { key: 'categories', label: 'Categories', icon: '🏷️' },
];

export default function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState({});
  const [articles, setArticles] = useState([]);
  const [comments, setComments] = useState([]);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [newCategory, setNewCategory] = useState('');

  useEffect(() => {
    if (!user || user.role !== 'admin') { navigate('/login'); return; }
    loadAll();
  }, [user]);

  useEffect(() => {
    if (tab === 'articles') loadArticles();
  }, [tab, statusFilter]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [s, a, c, u, cats] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/articles'),
        api.get('/admin/comments'),
        api.get('/admin/users'),
        api.get('/categories'),
      ]);
      setStats(s.data);
      setArticles(a.data);
      setComments(c.data);
      setUsers(u.data);
      setCategories(cats.data);
    } finally { setLoading(false); }
  };

  const loadArticles = async () => {
    const params = statusFilter ? { status: statusFilter } : {};
    const { data } = await api.get('/admin/articles', { params });
    setArticles(data);
  };

  const handleArticleStatus = async (id, status) => {
    try {
      await api.patch(`/admin/articles/${id}/status`, { status });
      toast.success(`Article ${status}!`);
      loadArticles();
      api.get('/admin/stats').then(r => setStats(r.data));
    } catch { toast.error('Failed to update'); }
  };

  const handleDeleteArticle = async (id) => {
    if (!window.confirm('Permanently delete this article?')) return;
    try {
      await api.delete(`/articles/${id}`);
      toast.success('Article deleted');
      loadArticles();
    } catch { toast.error('Failed to delete'); }
  };

  const handleToggleComment = async (id) => {
    try {
      const { data } = await api.patch(`/admin/comments/${id}/approve`);
      toast.success(data.message);
      setComments(prev => prev.map(c => c.id === id ? { ...c, is_approved: data.is_approved } : c));
    } catch { toast.error('Failed to update'); }
  };

  const handleDeleteComment = async (id) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await api.delete(`/comments/${id}`);
      setComments(prev => prev.filter(c => c.id !== id));
      toast.success('Comment deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const handleToggleUser = async (id) => {
    try {
      const { data } = await api.patch(`/admin/users/${id}/toggle`);
      toast.success(data.message);
      setUsers(prev => prev.map(u => u.id === id ? { ...u, is_active: data.is_active } : u));
    } catch { toast.error('Failed to update'); }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Delete this user and all their content?')) return;
    try {
      await api.delete(`/admin/users/${id}`);
      setUsers(prev => prev.filter(u => u.id !== id));
      toast.success('User deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    try {
      await api.post('/admin/categories', { name: newCategory });
      toast.success('Category added');
      setNewCategory('');
      api.get('/categories').then(r => setCategories(r.data));
    } catch { toast.error('Failed to add category'); }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('Delete category?')) return;
    try {
      await api.delete(`/admin/categories/${id}`);
      setCategories(prev => prev.filter(c => c.id !== id));
      toast.success('Category deleted');
    } catch { toast.error('Failed to delete'); }
  };

  if (loading) return <div className="page loading-page"><div className="spinner" /></div>;

  const pendingArticles = articles.filter(a => a.status === 'pending');

  return (
    <div style={{ paddingTop: 72 }}>
      <div className="dash-layout">
        {/* SIDEBAR */}
        <div className="dash-sidebar">
          <div style={{ padding: '0 24px 28px', borderBottom: '1px solid rgba(255,255,255,0.08)', marginBottom: 8 }}>
            <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.3rem', color: '#fff', marginBottom: 12 }}>
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div style={{ color: '#fff', fontWeight: 700 }}>{user?.name}</div>
            <div style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.78rem', marginTop: 2 }}>Administrator</div>
          </div>
          {NAV.map(n => (
            <div key={n.key} className={`dash-nav-item ${tab === n.key ? 'active' : ''}`} onClick={() => setTab(n.key)}>
              <span className="dash-nav-icon">{n.icon}</span>
              {n.label}
              {n.key === 'articles' && pendingArticles.length > 0 && (
                <span style={{ marginLeft: 'auto', background: 'var(--accent)', color: '#fff', borderRadius: '50%', width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 700 }}>
                  {pendingArticles.length}
                </span>
              )}
            </div>
          ))}
          <div style={{ paddingTop: 24, marginTop: 24, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
            <Link to="/" className="dash-nav-item">🏠 View Site</Link>
          </div>
        </div>

        {/* CONTENT */}
        <div className="dash-content">

          {/* OVERVIEW */}
          {tab === 'overview' && (
            <>
              <div className="dash-header">
                <div className="dash-title">Admin Dashboard</div>
                <div className="dash-subtitle">Manage your news portal</div>
              </div>
              <div className="stats-grid">
                {[
                  { label: 'Total Articles', value: stats.total_articles, icon: '📰', color: '#3b82f6' },
                  { label: 'Published', value: stats.published, icon: '✅', color: '#10b981' },
                  { label: 'Pending Review', value: stats.pending, icon: '⏳', color: '#f59e0b' },
                  { label: 'Total Users', value: stats.total_users, icon: '👤', color: '#8b5cf6' },
                  { label: 'Reporters', value: stats.total_reporters, icon: '✍️', color: '#ec4899' },
                  { label: 'Comments', value: stats.total_comments, icon: '💬', color: '#14b8a6' },
                  { label: 'Total Likes', value: stats.total_likes, icon: '❤️', color: 'var(--accent)' },
                ].map(s => (
                  <div key={s.label} className="stat-card" style={{ borderLeftColor: s.color }}>
                    <div style={{ fontSize: '1.4rem', marginBottom: 6 }}>{s.icon}</div>
                    <div className="stat-value">{s.value ?? '—'}</div>
                    <div className="stat-label">{s.label}</div>
                  </div>
                ))}
              </div>

              {/* PENDING ARTICLES */}
              {pendingArticles.length > 0 && (
                <div style={{ background: '#fff', borderRadius: 8, padding: 24, boxShadow: 'var(--shadow-sm)', marginBottom: 24 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.1rem' }}>⏳ Pending Review ({pendingArticles.length})</h3>
                    <button className="btn btn-ghost btn-sm" onClick={() => setTab('articles')}>View All →</button>
                  </div>
                  {pendingArticles.slice(0, 5).map(a => (
                    <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid var(--cream-dark)', gap: 12 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{a.title}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2 }}>by {a.reporter_name} · {a.category}</div>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-success btn-sm" onClick={() => handleArticleStatus(a.id, 'published')}>✓ Publish</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleArticleStatus(a.id, 'rejected')}>✕ Reject</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* RECENT USERS */}
              <div style={{ background: '#fff', borderRadius: 8, padding: 24, boxShadow: 'var(--shadow-sm)' }}>
                <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.1rem', marginBottom: 16 }}>Recent Users</h3>
                {users.slice(0, 5).map(u => (
                  <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--cream-dark)' }}>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                      <div style={{ width: 36, height: 36, borderRadius: '50%', background: u.role === 'admin' ? 'var(--accent)' : u.role === 'reporter' ? '#3b82f6' : '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: '0.9rem' }}>
                        {u.name?.[0]?.toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{u.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>{u.email}</div>
                      </div>
                    </div>
                    <span className="tag" style={{ background: u.role === 'admin' ? 'var(--accent-light)' : u.role === 'reporter' ? '#dbeafe' : '#d1fae5', color: u.role === 'admin' ? 'var(--accent)' : u.role === 'reporter' ? '#1d4ed8' : '#065f46' }}>{u.role}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* ARTICLES */}
          {tab === 'articles' && (
            <>
              <div className="dash-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div className="dash-title">Manage Articles</div>
                  <div className="dash-subtitle">{articles.length} articles</div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {['', 'pending', 'published', 'rejected', 'draft'].map(s => (
                    <button key={s} className={`btn btn-sm ${statusFilter === s ? 'btn-primary' : 'btn-outline'}`} onClick={() => setStatusFilter(s)}>
                      {s || 'All'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="table-wrap" style={{ background: '#fff', borderRadius: 8, boxShadow: 'var(--shadow-sm)' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Reporter</th>
                      <th>Category</th>
                      <th>Status</th>
                      <th>Views</th>
                      <th>Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {articles.map(a => (
                      <tr key={a.id}>
                        <td style={{ maxWidth: 220 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.875rem', lineHeight: 1.3 }}>{a.title}</div>
                        </td>
                        <td style={{ fontSize: '0.85rem' }}>{a.reporter_name}</td>
                        <td style={{ fontSize: '0.85rem' }}>{a.category}</td>
                        <td><span className={`tag tag-${a.status}`}>{a.status}</span></td>
                        <td>👁 {a.views}</td>
                        <td style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                          {a.created_at ? format(new Date(a.created_at), 'MMM d, yy') : '—'}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            {a.status === 'pending' && (<>
                              <button className="btn btn-success btn-sm" onClick={() => handleArticleStatus(a.id, 'published')}>✓</button>
                              <button className="btn btn-danger btn-sm" onClick={() => handleArticleStatus(a.id, 'rejected')}>✕</button>
                            </>)}
                            {a.status === 'published' && (
                              <a href={`/article/${a.slug}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">View</a>
                            )}
                            {a.status !== 'published' && (
                              <button className="btn btn-success btn-sm" onClick={() => handleArticleStatus(a.id, 'published')}>Publish</button>
                            )}
                            <button className="btn btn-danger btn-sm" onClick={() => handleDeleteArticle(a.id)}>Del</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {articles.length === 0 && (
                      <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--ink-muted)', padding: 40 }}>No articles found</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* COMMENTS */}
          {tab === 'comments' && (
            <>
              <div className="dash-header">
                <div className="dash-title">Manage Comments</div>
                <div className="dash-subtitle">{comments.length} comments</div>
              </div>
              <div className="table-wrap" style={{ background: '#fff', borderRadius: 8, boxShadow: 'var(--shadow-sm)' }}>
                <table>
                  <thead>
                    <tr><th>Comment</th><th>User</th><th>Article</th><th>Status</th><th>Date</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {comments.map(c => (
                      <tr key={c.id}>
                        <td style={{ maxWidth: 260, fontSize: '0.85rem' }}>{c.content.substring(0, 80)}{c.content.length > 80 && '...'}</td>
                        <td style={{ fontSize: '0.85rem' }}>{c.user_name}</td>
                        <td style={{ maxWidth: 160, fontSize: '0.78rem' }}>
                          <Link to={`/article/${c.article_slug}`} style={{ color: 'var(--accent)' }}>{c.article_title?.substring(0, 40)}...</Link>
                        </td>
                        <td>
                          <span className={`tag ${c.is_approved ? 'tag-published' : 'tag-rejected'}`}>
                            {c.is_approved ? 'Visible' : 'Hidden'}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                          {c.created_at ? format(new Date(c.created_at), 'MMM d, yy') : '—'}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button className={`btn btn-sm ${c.is_approved ? 'btn-outline' : 'btn-success'}`} onClick={() => handleToggleComment(c.id)}>
                              {c.is_approved ? 'Hide' : 'Show'}
                            </button>
                            <button className="btn btn-danger btn-sm" onClick={() => handleDeleteComment(c.id)}>Del</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {comments.length === 0 && (
                      <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--ink-muted)', padding: 40 }}>No comments yet</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* USERS */}
          {tab === 'users' && (
            <>
              <div className="dash-header">
                <div className="dash-title">Manage Users</div>
                <div className="dash-subtitle">{users.length} registered users</div>
              </div>
              <div className="table-wrap" style={{ background: '#fff', borderRadius: 8, boxShadow: 'var(--shadow-sm)' }}>
                <table>
                  <thead>
                    <tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Joined</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {users.map(u => (
                      <tr key={u.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{ width: 34, height: 34, borderRadius: '50%', background: u.role === 'admin' ? 'var(--accent)' : '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: '0.85rem', flexShrink: 0 }}>
                              {u.name?.[0]?.toUpperCase()}
                            </div>
                            <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{u.name}</span>
                          </div>
                        </td>
                        <td style={{ fontSize: '0.85rem', color: 'var(--ink-muted)' }}>{u.email}</td>
                        <td>
                          <span className="tag" style={{ background: u.role === 'admin' ? 'var(--accent-light)' : u.role === 'reporter' ? '#dbeafe' : '#d1fae5', color: u.role === 'admin' ? 'var(--accent)' : u.role === 'reporter' ? '#1d4ed8' : '#065f46' }}>
                            {u.role}
                          </span>
                        </td>
                        <td>
                          <span className={`tag ${u.is_active ? 'tag-published' : 'tag-rejected'}`}>
                            {u.is_active ? 'Active' : 'Banned'}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                          {u.created_at ? format(new Date(u.created_at), 'MMM d, yyyy') : '—'}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            {u.role !== 'admin' && (<>
                              <button className={`btn btn-sm ${u.is_active ? 'btn-outline' : 'btn-success'}`} onClick={() => handleToggleUser(u.id)}>
                                {u.is_active ? 'Ban' : 'Unban'}
                              </button>
                              <button className="btn btn-danger btn-sm" onClick={() => handleDeleteUser(u.id)}>Del</button>
                            </>)}
                            {u.role === 'admin' && <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>Super Admin</span>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* CATEGORIES */}
          {tab === 'categories' && (
            <>
              <div className="dash-header">
                <div className="dash-title">Manage Categories</div>
                <div className="dash-subtitle">{categories.length} categories</div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
                <div style={{ background: '#fff', borderRadius: 8, padding: 24, boxShadow: 'var(--shadow-sm)' }}>
                  <h3 style={{ fontFamily: 'Playfair Display, serif', marginBottom: 20 }}>Add New Category</h3>
                  <form onSubmit={handleAddCategory}>
                    <div className="form-group">
                      <label className="form-label">Category Name</label>
                      <input className="form-control" placeholder="e.g. Science" value={newCategory} onChange={e => setNewCategory(e.target.value)} required />
                    </div>
                    <button type="submit" className="btn btn-primary">+ Add Category</button>
                  </form>
                </div>
                <div style={{ background: '#fff', borderRadius: 8, padding: 24, boxShadow: 'var(--shadow-sm)' }}>
                  <h3 style={{ fontFamily: 'Playfair Display, serif', marginBottom: 20 }}>All Categories</h3>
                  {categories.map(c => (
                    <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--cream-dark)' }}>
                      <div>
                        <span style={{ fontWeight: 600 }}>{c.name}</span>
                        <span style={{ color: 'var(--ink-muted)', fontSize: '0.78rem', marginLeft: 8 }}>/{c.slug}</span>
                        <span style={{ color: 'var(--ink-muted)', fontSize: '0.78rem', marginLeft: 8 }}>{c.article_count} articles</span>
                      </div>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDeleteCategory(c.id)}>Delete</button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
