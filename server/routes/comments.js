const router = require('express').Router();
const db = require('../config/db');
const authMiddleware = require('../middleware/auth');
const { commentValidation } = require('../middleware/validation');

router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT c.*, u.username FROM comments c
       JOIN users u ON u.id = c.user_id
       ORDER BY c.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT c.*, u.username FROM comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.id = ?`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Comment not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', authMiddleware, commentValidation, async (req, res) => {
  try {
    const { post_id, body } = req.body;
    const [result] = await db.query(
      'INSERT INTO comments (post_id, user_id, body) VALUES (?, ?, ?)',
      [post_id, req.user.id, body]
    );
    res.status(201).json({ id: result.insertId, post_id, user_id: req.user.id, body });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const [result] = await db.query(
      'UPDATE comments SET body = ? WHERE id = ? AND user_id = ?',
      [req.body.body, req.params.id, req.user.id]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Comment not found or forbidden' });
    }
    
    res.json({ message: 'Comment updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const [result] = await db.query(
      'DELETE FROM comments WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Comment not found or forbidden' });
    }
    
    res.json({ message: 'Comment deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
