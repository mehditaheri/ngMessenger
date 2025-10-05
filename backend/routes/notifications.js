const express = require('express');
const router = express.Router();
const { db } = require('../database/db');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// Middleware to verify JWT
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

// Subscribe to push notifications
router.post('/subscribe', authenticateToken, (req, res) => {
  const { endpoint, keys } = req.body;
  const { p256dh, auth } = keys;
  const userId = req.user.id;

  if (!endpoint || !p256dh || !auth) {
    return res.status(400).json({ error: 'Missing subscription data' });
  }

  db.run('INSERT OR REPLACE INTO push_subscriptions (user_id, endpoint, p256dh, auth) VALUES (?, ?, ?, ?)',
    [userId, endpoint, p256dh, auth], function(err) {
      if (err) {
        console.error('Error saving subscription:', err);
        return res.status(500).json({ error: 'Failed to save subscription' });
      }
      res.json({ message: 'Subscription saved successfully' });
    });
});

// Unsubscribe from push notifications
router.post('/unsubscribe', authenticateToken, (req, res) => {
  const { endpoint } = req.body;
  const userId = req.user.id;

  db.run('DELETE FROM push_subscriptions WHERE user_id = ? AND endpoint = ?',
    [userId, endpoint], function(err) {
      if (err) {
        console.error('Error removing subscription:', err);
        return res.status(500).json({ error: 'Failed to remove subscription' });
      }
      res.json({ message: 'Subscription removed successfully' });
    });
});

// Get VAPID public key
router.get('/vapid-public-key', (req, res) => {
  res.json({ publicKey: process.env.VAPID_PUBLIC_KEY });
});

module.exports = router;