import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { formatDistanceToNow, format } from 'date-fns';
import { toast } from 'react-hot-toast';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import NewsCard from '../components/NewsCard';

export default function ArticlePage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const [article, setArticle] = useState(null);
  const [related, setRelated] = useState([]);
  const [comments, setComments] = useState([]);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    window.scrollTo(0, 0);
    api.get(`/articles/${slug}`)
      .then(r => {
        setArticle(r.data.article);
        setRelated(r.data.related);
        setLikeCount(r.data.article.like_count);
      })
      .catch(() => toast.error('Article not found'))
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (!article) return;
    api.get(`/articles/${article.id}/comments`).then(r => setComments(r.data)).catch(() => {});
    if (user) {
      api.get(`/articles/${article.id}/liked`).then(r => setLiked(r.data.liked)).catch(() => {});
    }
  }, [article, user]);

  const handleLike = async () => {
    if (!user) return toast.error('Please login to like articles');
    try {
      const { data } = await api.post(`/articles/${article.id}/like`);
      setLiked(data.liked);
      setLikeCount(data.like_count);
      toast.success(data.liked ? '❤️ Liked!' : 'Unliked');
    } catch { toast.error('Failed to like'); }
  };

  const handleShare = async (platform) => {
    await api.post(`/articles/${article.id}/share`, { platform }).catch(() => {});
    if (platform === 'copy_link') {
      navigator.clipboard.writeText(window.location.href);
      toast.success('🔗 Link copied!');
    } else if (platform === 'whatsapp') {
      window.open(`https://wa.me/?text=${encodeURIComponent(article.title + ' ' + window.location.href)}`, '_blank');
    } else if (platform === 'twitter') {
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(window.location.href)}`, '_blank');
    } else if (platform === 'facebook') {
      window.open(`https://facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`, '_blank');
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!user) return toast.error('Please login to comment');
    if (!commentText.trim()) return;
    setSubmitting(true);
    try {
      const { data } = await api.post(`/articles/${article.id}/comments`, { content: commentText });
      setComments(prev => [data, ...prev]);
      setCommentText('');
      toast.success('Comment posted!');
    } catch { toast.error('Failed to post comment'); }
    finally { setSubmitting(false); }
  };

  const handleDeleteComment = async (id) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await api.delete(`/comments/${id}`);
      setComments(prev => prev.filter(c => c.id !== id));
      toast.success('Comment deleted');
    } catch { toast.error('Failed to delete'); }
  };

  if (loading) return <div className="page loading-page"><div className="spinner" /></div>;
  if (!article) return <div className="page"><div className="container"><div className="empty-state"><div className="empty-icon">📰</div><div className="empty-title">Article not found</div><Link to="/" className="btn btn-primary" style={{marginTop:16}}>Go Home</Link></div></div></div>;

  const imgSrc = article.image ? `http://localhost:5000${article.image}` : `https://picsum.photos/seed/${article.id}/1200/600`;

  return (
    <div className="page" style={{ paddingTop: 72, background: '#fff' }}>
      {/* HERO */}
      <div className="article-hero">
        <img src={imgSrc} alt={article.title} />
        <div className="article-hero-overlay" />
        <div className="article-header" style={{ position: 'absolute', bottom: 0, left: 0, right: 0 }}>
          <div className="container">
            <span className="card-category" style={{ marginBottom: 12 }}>{article.category}</span>
            <h1 className="article-title">{article.title}</h1>
            <div className="article-byline">
              <span>✍ {article.reporter_name}</span>
              <span>·</span>
              <span>📅 {article.published_at ? format(new Date(article.published_at), 'MMM d, yyyy') : ''}</span>
              <span>·</span>
              <span>👁 {article.views} views</span>
              <span>·</span>
              <span>❤ {likeCount} likes</span>
              <span>·</span>
              <span>💬 {comments.length} comments</span>
            </div>
          </div>
        </div>
      </div>

      <div className="container">
        <div className="layout-with-sidebar" style={{ marginTop: 48 }}>
          {/* MAIN */}
          <div>
            {article.summary && (
              <p style={{ fontSize: '1.15rem', fontWeight: 500, color: 'var(--ink-muted)', lineHeight: 1.7, marginBottom: 32, paddingBottom: 32, borderBottom: '2px solid var(--cream-dark)', fontStyle: 'italic' }}>
                {article.summary}
              </p>
            )}

            {/* ACTION BAR */}
            <div className="action-bar">
              <button className={`action-btn like ${liked ? 'liked' : ''}`} onClick={handleLike}>
                {liked ? '❤️' : '🤍'} {likeCount} {liked ? 'Liked' : 'Like'}
              </button>
              <button className="action-btn share" onClick={() => handleShare('whatsapp')}>📱 WhatsApp</button>
              <button className="action-btn share" onClick={() => handleShare('twitter')}>🐦 Twitter</button>
              <button className="action-btn share" onClick={() => handleShare('facebook')}>📘 Facebook</button>
              <button className="action-btn share" style={{ borderColor: '#666', color: '#666' }} onClick={() => handleShare('copy_link')}>🔗 Copy</button>
            </div>

            {/* ARTICLE BODY */}
            <div className="article-body" style={{ margin: '0', maxWidth: '100%' }}>
              {article.content.split('\n').map((para, i) =>
                para.trim() ? <p key={i}>{para}</p> : null
              )}
            </div>

            {/* TAGS */}
            <div style={{ marginTop: 40, paddingTop: 24, borderTop: '1px solid var(--cream-dark)' }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ink-muted)' }}>Category: </span>
              <span className="card-category">{article.category}</span>
            </div>

            {/* COMMENTS */}
            <div style={{ marginTop: 56 }}>
              <div className="section-header" style={{ marginBottom: 24 }}>
                <h3 className="section-title" style={{ fontSize: '1.4rem' }}>Comments ({comments.length})</h3>
                <div className="section-line" />
              </div>

              {user ? (
                <form onSubmit={handleComment} style={{ marginBottom: 36 }}>
                  <div className="form-group">
                    <label className="form-label">Leave a comment</label>
                    <textarea
                      className="form-control"
                      rows={3}
                      placeholder="Share your thoughts..."
                      value={commentText}
                      onChange={e => setCommentText(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Posting...' : '💬 Post Comment'}
                  </button>
                </form>
              ) : (
                <div style={{ background: 'var(--cream)', borderRadius: 8, padding: 20, marginBottom: 32, textAlign: 'center' }}>
                  <Link to="/login" className="btn btn-primary">Login to comment</Link>
                </div>
              )}

              {comments.length === 0 ? (
                <div className="empty-state" style={{ padding: 40 }}>
                  <div className="empty-icon">💬</div>
                  <p>No comments yet. Be the first!</p>
                </div>
              ) : (
                comments.map(c => (
                  <div key={c.id} className="comment-item">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <span className="comment-author">{c.user_name}</span>
                        <span className="comment-time">
                          {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
                        </span>
                      </div>
                      {(user?.id === c.user_id || user?.role === 'admin') && (
                        <button
                          onClick={() => handleDeleteComment(c.id)}
                          className="btn btn-ghost btn-sm"
                          style={{ color: 'var(--accent)', padding: '2px 8px' }}
                        >✕</button>
                      )}
                    </div>
                    <p className="comment-text">{c.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* SIDEBAR */}
          <div>
            <div className="sidebar-card">
              <div className="sidebar-title">Related Articles</div>
              {related.length === 0 ? <p style={{ color: 'var(--ink-muted)', fontSize: '0.85rem' }}>No related articles</p> : related.map(r => (
                <Link to={`/article/${r.slug}`} key={r.id} style={{ display: 'flex', gap: 12, marginBottom: 16, paddingBottom: 16, borderBottom: '1px solid var(--cream-dark)' }}>
                  <img src={r.image ? `http://localhost:5000${r.image}` : `https://picsum.photos/seed/${r.id}/120/90`}
                    alt={r.title} style={{ width: 80, height: 64, objectFit: 'cover', borderRadius: 4, flexShrink: 0 }} />
                  <div>
                    <span style={{ fontSize: '0.68rem', color: 'var(--accent)', fontWeight: 700, textTransform: 'uppercase' }}>{r.category}</span>
                    <p style={{ fontSize: '0.85rem', fontWeight: 600, lineHeight: 1.3, marginTop: 4, color: 'var(--ink)' }}>{r.title}</p>
                  </div>
                </Link>
              ))}
            </div>

            <div className="sidebar-card">
              <div className="sidebar-title">Share This Article</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[['📱 WhatsApp', 'whatsapp', '#25D366'], ['🐦 Twitter', 'twitter', '#1DA1F2'], ['📘 Facebook', 'facebook', '#1877F2'], ['🔗 Copy Link', 'copy_link', '#666']].map(([label, platform, color]) => (
                  <button key={platform} onClick={() => handleShare(platform)}
                    style={{ background: color, color: '#fff', border: 'none', borderRadius: 6, padding: '10px 16px', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', textAlign: 'left' }}>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="sidebar-card" style={{ background: 'var(--ink)', color: '#fff' }}>
              <div className="sidebar-title" style={{ color: 'var(--accent)' }}>About Reporter</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '1.2rem', flexShrink: 0 }}>
                  {article.reporter_name?.[0]?.toUpperCase()}
                </div>
                <div>
                  <div style={{ fontWeight: 700 }}>{article.reporter_name}</div>
                  <div style={{ fontSize: '0.78rem', opacity: 0.6 }}>Staff Reporter</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RELATED GRID */}
        {related.length > 0 && (
          <div style={{ marginTop: 64, paddingTop: 40, borderTop: '2px solid var(--cream-dark)' }}>
            <div className="section-header" style={{ marginBottom: 24 }}>
              <h3 className="section-title">More in {article.category}</h3>
              <div className="section-line" />
            </div>
            <div className="news-grid">
              {related.map(r => <NewsCard key={r.id} article={{ ...r, reporter_name: '', like_count: 0, comment_count: 0 }} />)}
            </div>
          </div>
        )}
      </div>
      <div style={{ height: 80 }} />
    </div>
  );
}
