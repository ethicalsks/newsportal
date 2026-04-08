const db = require('../config/db');
const slugify = require('slugify');

exports.getAll = async (req, res) => {
  try {
    const { category, search, page = 1, limit = 12 } = req.query;
    const offset = (page - 1) * limit;
    let where = "a.status = 'published'";
    const params = [];

    if (category) { where += ' AND c.slug = ?'; params.push(category); }
    if (search) { where += ' AND (a.title LIKE ? OR a.content LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }

    const [articles] = await db.query(`
      SELECT a.id, a.title, a.slug, a.summary, a.image, a.views, a.is_featured, a.published_at, a.created_at,
             c.name AS category, c.slug AS category_slug,
             u.name AS reporter_name, u.avatar AS reporter_avatar,
             COUNT(DISTINCT l.id) AS like_count,
             COUNT(DISTINCT cm.id) AS comment_count
      FROM articles a
      JOIN categories c ON a.category_id = c.id
      JOIN users u ON a.reporter_id = u.id
      LEFT JOIN likes l ON l.article_id = a.id
      LEFT JOIN comments cm ON cm.article_id = a.id AND cm.is_approved = 1
      WHERE ${where}
      GROUP BY a.id
      ORDER BY a.published_at DESC
      LIMIT ? OFFSET ?
    `, [...params, Number(limit), Number(offset)]);

    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) AS total FROM articles a JOIN categories c ON a.category_id = c.id WHERE ${where}`,
      params
    );

    res.json({ articles, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.getFeatured = async (req, res) => {
  try {
    const [articles] = await db.query(`
      SELECT a.id, a.title, a.slug, a.summary, a.image, a.views, a.published_at,
             c.name AS category, c.slug AS category_slug,
             u.name AS reporter_name,
             COUNT(DISTINCT l.id) AS like_count
      FROM articles a
      JOIN categories c ON a.category_id = c.id
      JOIN users u ON a.reporter_id = u.id
      LEFT JOIN likes l ON l.article_id = a.id
      WHERE a.status = 'published' AND a.is_featured = 1
      GROUP BY a.id
      ORDER BY a.published_at DESC LIMIT 5`);
    res.json(articles);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.getOne = async (req, res) => {
  try {
    const { slug } = req.params;
    const [rows] = await db.query(`
      SELECT a.*, c.name AS category, c.slug AS category_slug,
             u.name AS reporter_name, u.avatar AS reporter_avatar,
             COUNT(DISTINCT l.id) AS like_count,
             COUNT(DISTINCT cm.id) AS comment_count
      FROM articles a
      JOIN categories c ON a.category_id = c.id
      JOIN users u ON a.reporter_id = u.id
      LEFT JOIN likes l ON l.article_id = a.id
      LEFT JOIN comments cm ON cm.article_id = a.id AND cm.is_approved = 1
      WHERE a.slug = ? AND a.status = 'published'
      GROUP BY a.id`, [slug]);

    if (!rows.length) return res.status(404).json({ message: 'Article not found' });

    await db.query('UPDATE articles SET views = views + 1 WHERE slug = ?', [slug]);

    // related articles
    const [related] = await db.query(`
      SELECT a.id, a.title, a.slug, a.image, a.published_at, c.name AS category
      FROM articles a JOIN categories c ON a.category_id = c.id
      WHERE a.category_id = ? AND a.slug != ? AND a.status = 'published'
      ORDER BY a.published_at DESC LIMIT 4`, [rows[0].category_id, slug]);

    res.json({ article: rows[0], related });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.create = async (req, res) => {
  try {
    const { title, content, summary, category_id, is_featured } = req.body;
    const image = req.file ? `/uploads/${req.file.filename}` : null;
    let slug = slugify(title, { lower: true, strict: true });

    const [existing] = await db.query('SELECT id FROM articles WHERE slug = ?', [slug]);
    if (existing.length) slug += '-' + Date.now();

    const status = 'published';
    const published_at = status === 'published' ? new Date() : null;

    const [result] = await db.query(
      'INSERT INTO articles (title, slug, content, summary, image, category_id, reporter_id, status, is_featured, published_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [title, slug, content, summary, image, category_id, req.user.id, status, is_featured || 0, published_at]
    );

    if (status === 'pending') {
      const [admins] = await db.query("SELECT id FROM users WHERE role = 'admin'");
      for (const admin of admins) {
        await db.query('INSERT INTO notifications (user_id, message, link) VALUES (?,?,?)',
          [admin.id, `New article "${title}" is pending review`, `/admin/articles`]);
      }
    }

    res.status(201).json({ message: 'Article submitted', id: result.insertId, slug });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await db.query('SELECT * FROM articles WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ message: 'Not found' });

    const article = rows[0];
    if (req.user.role === 'reporter' && article.reporter_id !== req.user.id)
      return res.status(403).json({ message: 'Not your article' });

    const { title, content, summary, category_id, is_featured } = req.body;
    const image = req.file ? `/uploads/${req.file.filename}` : article.image;

    await db.query(
      'UPDATE articles SET title=?, content=?, summary=?, category_id=?, image=?, is_featured=?, status=? WHERE id=?',
      [title || article.title, content || article.content, summary || article.summary,
       category_id || article.category_id, image, is_featured ?? article.is_featured,
       req.user.role === 'reporter' ? 'pending' : article.status, id]
    );

    res.json({ message: 'Article updated' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['published', 'rejected', 'draft'].includes(status))
      return res.status(400).json({ message: 'Invalid status' });

    const [rows] = await db.query('SELECT reporter_id, title FROM articles WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ message: 'Not found' });

    const published_at = status === 'published' ? new Date() : null;
    await db.query('UPDATE articles SET status = ?, published_at = ? WHERE id = ?', [status, published_at, id]);

    const msg = status === 'published'
      ? `Your article "${rows[0].title}" has been published!`
      : `Your article "${rows[0].title}" was rejected.`;
    await db.query('INSERT INTO notifications (user_id, message) VALUES (?,?)', [rows[0].reporter_id, msg]);

    res.json({ message: `Article ${status}` });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.remove = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await db.query('SELECT reporter_id FROM articles WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ message: 'Not found' });
    if (req.user.role === 'reporter' && rows[0].reporter_id !== req.user.id)
      return res.status(403).json({ message: 'Not your article' });

    await db.query('DELETE FROM articles WHERE id = ?', [id]);
    res.json({ message: 'Article deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.myArticles = async (req, res) => {
  try {
    const [articles] = await db.query(`
      SELECT a.id, a.title, a.slug, a.image, a.status, a.views, a.created_at, a.published_at,
             c.name AS category,
             COUNT(DISTINCT l.id) AS like_count,
             COUNT(DISTINCT cm.id) AS comment_count
      FROM articles a
      JOIN categories c ON a.category_id = c.id
      LEFT JOIN likes l ON l.article_id = a.id
      LEFT JOIN comments cm ON cm.article_id = a.id
      WHERE a.reporter_id = ?
      GROUP BY a.id ORDER BY a.created_at DESC`, [req.user.id]);
    res.json(articles);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.adminGetAll = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    let where = '1=1'; const params = [];
    if (status) { where += ' AND a.status = ?'; params.push(status); }

    const [articles] = await db.query(`
      SELECT a.id, a.title, a.slug, a.status, a.views, a.is_featured, a.created_at, a.published_at,
             c.name AS category, u.name AS reporter_name
      FROM articles a
      JOIN categories c ON a.category_id = c.id
      JOIN users u ON a.reporter_id = u.id
      WHERE ${where} ORDER BY a.created_at DESC LIMIT ? OFFSET ?`,
      [...params, Number(limit), Number(offset)]);

    res.json(articles);
  } catch (err) { res.status(500).json({ message: err.message }); }
};
