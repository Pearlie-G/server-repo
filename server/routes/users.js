const express = require('express');
const router = express.Router();
const db = require('../config/db');
const bcrypt = require('bcrypt');
const authMiddleware = require('../middleware/auth');
const { userValidation } = require('../middleware/validation');

router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, name, username, email FROM users');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, name, username, email FROM users WHERE id = ?',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'User not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', userValidation, async (req, res) => {
  try {
    const { name, username, email, password } = req.body;
    const password_hash = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      'INSERT INTO users (name, username, email) VALUES (?, ?, ?)',
      [name, username, email]
    );
    await db.query(
      'INSERT INTO passwords (user_id, password_hash) VALUES (?, ?)',
      [result.insertId, password_hash]
    );
    res.status(201).json({ id: result.insertId, name, username, email });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user.id !== parseInt(req.params.id)) return res.status(403).json({ error: 'Forbidden' });
    const { name, email } = req.body;
    await db.query('UPDATE users SET name = ?, email = ? WHERE id = ?', [name, email, req.params.id]);
    res.json({ message: 'User updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id/password', authMiddleware, async (req, res) => {
  try {
    if (req.user.id !== parseInt(req.params.id)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    
    const { currentPassword, newPassword } = req.body;
    
    // Validate input
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new password required' });
    }
    
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }
    
    // Get current password hash
    const [rows] = await db.query(
      'SELECT password_hash FROM passwords WHERE user_id = ?',
      [req.params.id]
    );
    
    // Verify current password
    const valid = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }
    
    // Hash and update new password
    const newHash = await bcrypt.hash(newPassword, 10);
    await db.query(
      'UPDATE passwords SET password_hash = ? WHERE user_id = ?',
      [newHash, req.params.id]
    );
    
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
