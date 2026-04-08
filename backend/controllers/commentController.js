const db = require('../config/db');

exports.getByArticle = async (req, res) => {
  try {
    const { articleId } = req.params;
    const [comments] = await db.query(`
      SELECT c.id, c.content, c.created_at, u.name AS user_name, u.avatar AS user_avatar
      FROM comments c JOIN users u ON c.user_id = u.id
      WHERE c.article_id = ? AND c.is_approved = 1
      ORDER BY c.created_at DESC`, [articleId]);
    res.json(comments);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.create = async (req, res) => {
  try {
    const { articleId } = req.params;
    const { content } = req.body;
    if (!content?.trim()) return res.status(400).json({ message: 'Comment cannot be empty' });

    const [result] = await db.query(
      'INSERT INTO comments (article_id, user_id, content) VALUES (?,?,?)',
      [articleId, req.user.id, content.trim()]
    );

    const [rows] = await db.query(`
      SELECT c.id, c.content, c.created_at, u.name AS user_name, u.avatar AS user_avatar
      FROM comments c JOIN users u ON c.user_id = u.id WHERE c.id = ?`, [result.insertId]);

    res.status(201).json(rows[0]);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.remove = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await db.query('SELECT user_id FROM comments WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ message: 'Not found' });
    if (req.user.role !== 'admin' && rows[0].user_id !== req.user.id)
      return res.status(403).json({ message: 'Not allowed' });

    await db.query('DELETE FROM comments WHERE id = ?', [id]);
    res.json({ message: 'Comment deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.adminGetAll = async (req, res) => {
  try {
    const [comments] = await db.query(`
      SELECT c.id, c.content, c.is_approved, c.created_at,
             u.name AS user_name, a.title AS article_title, a.slug AS article_slug
      FROM comments c
      JOIN users u ON c.user_id = u.id
      JOIN articles a ON c.article_id = a.id
      ORDER BY c.created_at DESC LIMIT 100`);
    res.json(comments);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.toggleApprove = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await db.query('SELECT is_approved FROM comments WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ message: 'Not found' });
    const newVal = rows[0].is_approved ? 0 : 1;
    await db.query('UPDATE comments SET is_approved = ? WHERE id = ?', [newVal, id]);
    res.json({ message: newVal ? 'Comment approved' : 'Comment hidden', is_approved: newVal });
  } catch (err) { res.status(500).json({ message: err.message }); }
};
