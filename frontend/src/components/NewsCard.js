import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';

export default function NewsCard({ article }) {
  const ago = article.published_at
    ? formatDistanceToNow(new Date(article.published_at), { addSuffix: true })
    : '';

  return (
    <div className="card">
      <Link to={`/article/${article.slug}`}>
        <img
          className="card-img"
          src={article.image ? `http://localhost:5000${article.image}` : `https://picsum.photos/seed/${article.id}/600/400`}
          alt={article.title}
        />
      </Link>
      <div className="card-body">
        <span className="card-category">{article.category}</span>
        <Link to={`/article/${article.slug}`}>
          <h3 className="card-title">{article.title}</h3>
        </Link>
        {article.summary && <p className="card-summary">{article.summary.substring(0, 100)}...</p>}
        <div className="card-meta">
          <span>✍ {article.reporter_name}</span>
          <span>·</span>
          <span>{ago}</span>
          <span>·</span>
          <span>❤ {article.like_count || 0}</span>
          <span>💬 {article.comment_count || 0}</span>
        </div>
      </div>
    </div>
  );
}
