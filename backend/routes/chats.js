const express = require('express');
const { db } = require('../database/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Create private chat
router.post('/private', authenticateToken, (req, res) => {
  const { otherUserId } = req.body;
  const userId = req.user.id;

  if (!otherUserId) {
    return res.status(400).json({ error: 'otherUserId is required' });
  }

  if (otherUserId === userId) {
    return res.status(400).json({ error: 'Cannot create chat with yourself' });
  }

  // Check if private chat already exists between these users
  db.get(`
    SELECT c.id FROM chats c
    WHERE c.type = 'private'
    AND EXISTS (
      SELECT 1 FROM chat_participants cp1
      WHERE cp1.chat_id = c.id AND cp1.user_id = ?
    )
    AND EXISTS (
      SELECT 1 FROM chat_participants cp2
      WHERE cp2.chat_id = c.id AND cp2.user_id = ?
    )
  `, [userId, otherUserId], (err, existingChat) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (existingChat) {
      return res.status(200).json({ chatId: existingChat.id, message: 'Chat already exists' });
    }

    // Create new private chat
    db.run('INSERT INTO chats (type, created_by) VALUES (?, ?)', ['private', userId], function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      const chatId = this.lastID;

      // Add participants
      const participants = [userId, otherUserId];
      let completed = 0;

      participants.forEach(participantId => {
        db.run('INSERT INTO chat_participants (chat_id, user_id) VALUES (?, ?)', [chatId, participantId], (err) => {
          if (err) {
            return res.status(500).json({ error: 'Database error' });
          }
          completed++;
          if (completed === participants.length) {
            res.status(201).json({ chatId, message: 'Private chat created successfully' });
          }
        });
      });
    });
  });
});

// Create group chat
router.post('/group', authenticateToken, (req, res) => {
  const { name, participantIds } = req.body;
  const userId = req.user.id;

  if (!name || !participantIds || !Array.isArray(participantIds) || participantIds.length < 2) {
    return res.status(400).json({ error: 'name and at least 2 participantIds are required' });
  }

  if (!participantIds.includes(userId)) {
    participantIds.push(userId); // Include creator if not already
  }

  db.run('INSERT INTO chats (type, name, created_by) VALUES (?, ?, ?)', ['group', name, userId], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    const chatId = this.lastID;
    let completed = 0;

    participantIds.forEach(participantId => {
      db.run('INSERT INTO chat_participants (chat_id, user_id) VALUES (?, ?)', [chatId, participantId], (err) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }
        completed++;
        if (completed === participantIds.length) {
          res.status(201).json({ chatId, message: 'Group chat created successfully' });
        }
      });
    });
  });
});

// Get user's chats
router.get('/', authenticateToken, (req, res) => {
  const userId = req.user.id;

  db.all(`
    SELECT c.id, c.type, c.name, c.created_by, c.created_at,
           GROUP_CONCAT(cp.user_id) as participant_ids,
           (SELECT content FROM messages WHERE chat_id = c.id ORDER BY timestamp DESC LIMIT 1) as last_message,
           (SELECT timestamp FROM messages WHERE chat_id = c.id ORDER BY timestamp DESC LIMIT 1) as last_message_time
    FROM chats c
    JOIN chat_participants cp ON c.id = cp.chat_id
    WHERE cp.user_id = ?
    GROUP BY c.id
    ORDER BY last_message_time DESC
  `, [userId], (err, chats) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    // Parse participant_ids
    chats.forEach(chat => {
      chat.participant_ids = chat.participant_ids ? chat.participant_ids.split(',').map(id => parseInt(id)) : [];
    });

    res.json(chats);
  });
});

// Get messages for a chat
router.get('/:id/messages', authenticateToken, (req, res) => {
  const chatId = req.params.id;
  const userId = req.user.id;

  // Check if user is participant
  db.get('SELECT 1 FROM chat_participants WHERE chat_id = ? AND user_id = ?', [chatId, userId], (err, participant) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!participant) {
      return res.status(403).json({ error: 'Access denied' });
    }

    db.all(`
      SELECT m.id, m.chat_id, m.sender_id, m.content, m.timestamp, m.status, u.username as sender_username
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.chat_id = ?
      ORDER BY m.timestamp ASC
    `, [chatId], (err, messages) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      res.json(messages);
    });
  });
});

module.exports = router;