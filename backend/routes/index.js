const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

const auth = require('../controllers/authController');
const articles = require('../controllers/articleController');
const comments = require('../controllers/commentController');
const misc = require('../controllers/miscController');

// ─── AUTH ─────────────────────────────────────────────────────
router.post('/auth/register', auth.register);
router.post('/auth/login', auth.login);
router.get('/auth/me', authenticate, auth.getMe);

// ─── ARTICLES (public) ────────────────────────────────────────
router.get('/articles', articles.getAll);
router.get('/articles/featured', articles.getFeatured);
router.get('/articles/:slug', articles.getOne);

// ─── ARTICLES (reporter + admin) ─────────────────────────────
router.post('/articles', authenticate, authorize('reporter', 'admin'), upload.single('image'), articles.create);
router.put('/articles/:id', authenticate, authorize('reporter', 'admin'), upload.single('image'), articles.update);
router.delete('/articles/:id', authenticate, authorize('reporter', 'admin'), articles.remove);
router.get('/reporter/articles', authenticate, authorize('reporter', 'admin'), articles.myArticles);

// ─── ARTICLES (admin only) ────────────────────────────────────
router.get('/admin/articles', authenticate, authorize('admin'), articles.adminGetAll);
router.patch('/admin/articles/:id/status', authenticate, authorize('admin'), articles.updateStatus);

// ─── COMMENTS ─────────────────────────────────────────────────
router.get('/articles/:articleId/comments', comments.getByArticle);
router.post('/articles/:articleId/comments', authenticate, authorize('user', 'reporter', 'admin'), comments.create);
router.delete('/comments/:id', authenticate, comments.remove);
router.get('/admin/comments', authenticate, authorize('admin'), comments.adminGetAll);
router.patch('/admin/comments/:id/approve', authenticate, authorize('admin'), comments.toggleApprove);

// ─── LIKES ────────────────────────────────────────────────────
router.post('/articles/:articleId/like', authenticate, misc.toggle);
router.get('/articles/:articleId/liked', authenticate, misc.checkLike);

// ─── SHARES ───────────────────────────────────────────────────
router.post('/articles/:articleId/share', misc.share);

// ─── CATEGORIES ───────────────────────────────────────────────
router.get('/categories', misc.getCategories);
router.post('/admin/categories', authenticate, authorize('admin'), misc.createCategory);
router.delete('/admin/categories/:id', authenticate, authorize('admin'), misc.deleteCategory);

// ─── USERS (admin) ────────────────────────────────────────────
router.get('/admin/users', authenticate, authorize('admin'), misc.getAllUsers);
router.patch('/admin/users/:id/toggle', authenticate, authorize('admin'), misc.toggleUserStatus);
router.delete('/admin/users/:id', authenticate, authorize('admin'), misc.deleteUser);

// ─── NOTIFICATIONS ────────────────────────────────────────────
router.get('/notifications', authenticate, misc.getNotifications);
router.patch('/notifications/read', authenticate, misc.markRead);

// ─── STATS (admin) ────────────────────────────────────────────
router.get('/admin/stats', authenticate, authorize('admin'), misc.getStats);

module.exports = router;
