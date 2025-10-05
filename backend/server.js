const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const webpush = require('web-push');
require('dotenv').config();

// Configure web-push
webpush.setVapidDetails(
  'mailto:your-email@example.com',
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);

const { db } = require('./database/db');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // Adjust CORS as needed for production
  }
});

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// Routes
const authRoutes = require('./routes/auth');
const chatRoutes = require('./routes/chats');
const mediaRoutes = require('./routes/media');
const notificationRoutes = require('./routes/notifications');
app.use('/auth', authRoutes);
app.use('/chats', chatRoutes);
app.use('/media', mediaRoutes);
app.use('/notifications', notificationRoutes);

// Socket.IO authentication middleware
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) {
    return next(new Error('Authentication error'));
  }
  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return next(new Error('Authentication error'));
    }
    socket.user = decoded;
    next();
  });
});

// Socket.IO connection handler
io.on('connection', (socket) => {
  console.log('User connected:', socket.user.username);

  socket.on('joinChat', (chatId) => {
    socket.join(chatId);
    console.log(`${socket.user.username} joined chat ${chatId}`);
  });

  socket.on('sendMessage', (data) => {
    const { chatId, content, media_type, media_url } = data;
    // Store message in database
    db.run('INSERT INTO messages (chat_id, sender_id, content, media_type, media_url) VALUES (?, ?, ?, ?, ?)', [chatId, socket.user.id, content, media_type, media_url], function(err) {
      if (err) {
        console.error('Error saving message:', err);
        socket.emit('error', 'Failed to send message');
        return;
      }
      const message = {
        id: this.lastID,
        chatId,
        senderId: socket.user.id,
        content,
        mediaType: media_type,
        mediaUrl: media_url,
        timestamp: new Date().toISOString(),
        status: 'sent'
      };
      // Emit to all users in the chat room
      io.to(chatId).emit('newMessage', message);

      // Send push notifications to offline users
      db.all('SELECT u.username, ps.* FROM chat_participants cp JOIN users u ON cp.user_id = u.id LEFT JOIN push_subscriptions ps ON u.id = ps.user_id WHERE cp.chat_id = ? AND u.id != ?', [chatId, socket.user.id], (err, participants) => {
        if (err) {
          console.error('Error fetching participants:', err);
          return;
        }
        participants.forEach(participant => {
          if (participant.endpoint) {
            const payload = JSON.stringify({
              title: `New message from ${socket.user.username}`,
              body: content || 'New media message',
              icon: '/icon-192x192.png',
              badge: '/icon-192x192.png',
              data: { chatId, messageId: message.id }
            });
            const subscription = {
              endpoint: participant.endpoint,
              keys: {
                p256dh: participant.p256dh,
                auth: participant.auth
              }
            };
            webpush.sendNotification(subscription, payload).catch(err => {
              console.error('Error sending push notification:', err);
              // Remove invalid subscriptions
              if (err.statusCode === 410) {
                db.run('DELETE FROM push_subscriptions WHERE endpoint = ?', [participant.endpoint]);
              }
            });
          }
        });
      });
    });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.user.username);
  });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
}).on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`Port ${PORT} is busy, trying port 3001...`);
    server.listen(3001, () => {
      console.log(`Server is running on port 3001`);
    }).on('error', (err) => {
      console.error('Failed to start server on port 3001:', err.message);
      process.exit(1);
    });
  } else {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
});