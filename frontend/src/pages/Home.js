import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import api from '../utils/api';
import NewsCard from '../components/NewsCard';

export default function Home() {
  const [articles, setArticles] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');

  const category = searchParams.get('category') || '';
  const page = Number(searchParams.get('page') || 1);

  useEffect(() => {
    api.get('/articles/featured').then(r => setFeatured(r.data)).catch(() => {});
    api.get('/categories').then(r => setCategories(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = { page, limit: 12 };
    if (category) params.category = category;
    if (search) params.search = search;
    api.get('/articles', { params })
      .then(r => { setArticles(r.data.articles); setTotal(r.data.total); setPages(r.data.pages); })
      .finally(() => setLoading(false));
  }, [category, page, search]);

  const setPage = (p) => setSearchParams({ ...(category ? { category } : {}), page: p });

  const mainFeatured = featured[0];
  const sideFeatured = featured.slice(1, 4);

  return (
    <div className="page" style={{ paddingTop: 108 }}>
      {/* TICKER */}
      <div className="ticker-wrap">
        <div className="ticker-label">⚡ Breaking</div>
        <div className="ticker-track">
          {articles.slice(0, 8).map(a => (
            <span key={a.id}><Link to={`/article/${a.slug}`} style={{ color: '#fff' }}>{a.title}</Link></span>
          ))}
          {articles.slice(0, 8).map(a => (
            <span key={`r-${a.id}`}><Link to={`/article/${a.slug}`} style={{ color: '#fff' }}>{a.title}</Link></span>
          ))}
        </div>
      </div>

      <div className="container">
        {/* FEATURED */}
        {mainFeatured && !category && !search && (
          <div style={{ marginBottom: 56 }}>
            <div className="section-header">
              <h2 className="section-title">Top Stories</h2>
              <div className="section-line" />
            </div>
            <div className="featured-grid">
              <div className="featured-main">
                <img
                  src={mainFeatured.image ? `http://localhost:5000${mainFeatured.image}` : `https://picsum.photos/seed/${mainFeatured.id}/800/500`}
                  alt={mainFeatured.title}
                />
                <div className="featured-overlay">
                  <span className="card-category">{mainFeatured.category}</span>
                  <Link to={`/article/${mainFeatured.slug}`}>
                    <h2 style={{ color: '#fff', fontSize: '1.7rem', marginTop: 8, lineHeight: 1.2 }}>{mainFeatured.title}</h2>
                  </Link>
                  <div style={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.82rem', marginTop: 12 }}>
                    By {mainFeatured.reporter_name} · ❤ {mainFeatured.like_count}
                  </div>
                </div>
              </div>
              <div className="featured-side">
                {sideFeatured.map(a => (
                  <Link to={`/article/${a.slug}`} key={a.id} className="featured-side-item">
                    <img src={a.image ? `http://localhost:5000${a.image}` : `https://picsum.photos/seed/${a.id}/200/150`} alt={a.title} />
                    <div>
                      <span style={{ fontSize: '0.68rem', color: 'var(--accent)', fontWeight: 700, textTransform: 'uppercase' }}>{a.category}</span>
                      <h4>{a.title}</h4>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* CATEGORIES */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 32 }}>
          <button
            className={`btn btn-sm ${!category ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setSearchParams({})}
          >All</button>
          {categories.map(c => (
            <button
              key={c.id}
              className={`btn btn-sm ${category === c.slug ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setSearchParams({ category: c.slug })}
            >{c.name} <span style={{ opacity: 0.6 }}>({c.article_count})</span></button>
          ))}
        </div>

        {/* SEARCH */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', gap: 12 }}>
            <input
              className="form-control"
              placeholder="🔍  Search articles..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ maxWidth: 400 }}
            />
            {search && <button className="btn btn-ghost btn-sm" onClick={() => setSearch('')}>✕ Clear</button>}
          </div>
        </div>

        {/* SECTION HEADER */}
        <div className="section-header" style={{ marginBottom: 24 }}>
          <h2 className="section-title">{category ? categories.find(c => c.slug === category)?.name || 'News' : search ? `Results for "${search}"` : 'Latest News'}</h2>
          <div className="section-line" />
          <span style={{ color: 'var(--ink-muted)', fontSize: '0.82rem' }}>{total} articles</span>
        </div>

        {/* GRID */}
        {loading ? (
          <div className="loading-page"><div className="spinner" /></div>
        ) : articles.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📰</div>
            <div className="empty-title">No articles found</div>
            <p>Try a different category or search term</p>
          </div>
        ) : (
          <div className="news-grid">
            {articles.map(a => <NewsCard key={a.id} article={a} />)}
          </div>
        )}

        {/* PAGINATION */}
        {pages > 1 && (
          <div className="pagination">
            {Array.from({ length: pages }, (_, i) => i + 1).map(p => (
              <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
            ))}
          </div>
        )}
      </div>
      <div style={{ height: 80 }} />
    </div>
  );
}
