const db = require('../config/db');

// ─── LIKES ───────────────────────────────────────────────────
exports.toggle = async (req, res) => {
  try {
    const { articleId } = req.params;
    const userId = req.user.id;
    const [existing] = await db.query('SELECT id FROM likes WHERE article_id=? AND user_id=?', [articleId, userId]);

    if (existing.length) {
      await db.query('DELETE FROM likes WHERE article_id=? AND user_id=?', [articleId, userId]);
      const [[{ count }]] = await db.query('SELECT COUNT(*) AS count FROM likes WHERE article_id=?', [articleId]);
      return res.json({ liked: false, like_count: count });
    }

    await db.query('INSERT INTO likes (article_id, user_id) VALUES (?,?)', [articleId, userId]);
    const [[{ count }]] = await db.query('SELECT COUNT(*) AS count FROM likes WHERE article_id=?', [articleId]);
    res.json({ liked: true, like_count: count });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.checkLike = async (req, res) => {
  try {
    const { articleId } = req.params;
    const [rows] = await db.query('SELECT id FROM likes WHERE article_id=? AND user_id=?', [articleId, req.user.id]);
    res.json({ liked: rows.length > 0 });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ─── SHARES ──────────────────────────────────────────────────
exports.share = async (req, res) => {
  try {
    const { articleId } = req.params;
    const { platform = 'other' } = req.body;
    await db.query('INSERT INTO shares (article_id, platform) VALUES (?,?)', [articleId, platform]);
    const [[{ count }]] = await db.query('SELECT COUNT(*) AS count FROM shares WHERE article_id=?', [articleId]);
    res.json({ share_count: count });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ─── CATEGORIES ──────────────────────────────────────────────
exports.getCategories = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT c.id, c.name, c.slug, COUNT(a.id) AS article_count
      FROM categories c
      LEFT JOIN articles a ON a.category_id = c.id AND a.status = 'published'
      GROUP BY c.id ORDER BY c.name`);
    res.json(rows);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.createCategory = async (req, res) => {
  try {
    const { name } = req.body;
    const slugify = require('slugify');
    const slug = slugify(name, { lower: true, strict: true });
    await db.query('INSERT INTO categories (name, slug) VALUES (?,?)', [name, slug]);
    res.status(201).json({ message: 'Category created' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.deleteCategory = async (req, res) => {
  try {
    await db.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
    res.json({ message: 'Category deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ─── USERS (Admin) ───────────────────────────────────────────
exports.getAllUsers = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, name, email, role, is_active, created_at FROM users ORDER BY created_at DESC'
    );
    res.json(rows);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.toggleUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await db.query('SELECT is_active FROM users WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ message: 'User not found' });
    const newVal = rows[0].is_active ? 0 : 1;
    await db.query('UPDATE users SET is_active = ? WHERE id = ?', [newVal, id]);
    res.json({ message: newVal ? 'User activated' : 'User banned', is_active: newVal });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.deleteUser = async (req, res) => {
  try {
    await db.query('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ message: 'User deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ─── NOTIFICATIONS ───────────────────────────────────────────
exports.getNotifications = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20',
      [req.user.id]
    );
    res.json(rows);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.markRead = async (req, res) => {
  try {
    await db.query('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [req.user.id]);
    res.json({ message: 'All marked as read' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// ─── ADMIN STATS ─────────────────────────────────────────────
exports.getStats = async (req, res) => {
  try {
    const [[{ total_articles }]] = await db.query("SELECT COUNT(*) AS total_articles FROM articles");
    const [[{ published }]] = await db.query("SELECT COUNT(*) AS published FROM articles WHERE status='published'");
    const [[{ pending }]] = await db.query("SELECT COUNT(*) AS pending FROM articles WHERE status='pending'");
    const [[{ total_users }]] = await db.query("SELECT COUNT(*) AS total_users FROM users WHERE role='user'");
    const [[{ total_reporters }]] = await db.query("SELECT COUNT(*) AS total_reporters FROM users WHERE role='reporter'");
    const [[{ total_comments }]] = await db.query("SELECT COUNT(*) AS total_comments FROM comments");
    const [[{ total_likes }]] = await db.query("SELECT COUNT(*) AS total_likes FROM likes");

    res.json({ total_articles, published, pending, total_users, total_reporters, total_comments, total_likes });
  } catch (err) { res.status(500).json({ message: err.message }); }
};
