import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const app = express();
const server = http.createServer(app);

// Configure file upload directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, uniqueSuffix + ext);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'image/jpeg',
      'image/jpg', 
      'image/png',
      'image/gif',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
      'application/zip',
      'application/x-zip-compressed'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('File type not allowed. Please upload images, PDFs, documents, or ZIP files.'));
    }
  }
});

// CORS configuration for production - UPDATED WITH ACTUAL URLS
const allowedOrigins = [
  'https://realtime-chat-app-pied-nine.vercel.app', // Your actual Vercel frontend
  'http://localhost:3000',
  'https://realtime-chat-app-n6hl.onrender.com' // Your Render backend
];

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) === -1) {
      const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
      return callback(new Error(msg), false);
    }
    return callback(null, true);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"]
}));

app.use(express.json());
app.use('/uploads', express.static('uploads'));

// Socket.io configuration for production - UPDATED WITH ACTUAL URLS
const io = new Server(server, {
  cors: {
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    methods: ["GET", "POST"],
    credentials: true
  },
  pingTimeout: 60000,
  pingInterval: 25000
});

// Store connected users and messages
const users = new Map();
const messages = [];
const privateMessages = new Map();
const messageIds = new Set();

// Helper function to get socket ID by username
function getSocketIdByUsername(username) {
  for (let [socketId, user] of users.entries()) {
    if (user.username === username) {
      return socketId;
    }
  }
  return null;
}

// Helper function to get private conversation key
function getPrivateKey(user1, user2) {
  return [user1, user2].sort().join('_');
}

// Helper function to get private messages
function getPrivateMessages(user1, user2) {
  const key = getPrivateKey(user1, user2);
  return privateMessages.get(key) || [];
}

// Helper function to save private message
function savePrivateMessage(message) {
  const key = getPrivateKey(message.sender, message.receiver);
  if (!privateMessages.has(key)) {
    privateMessages.set(key, []);
  }
  privateMessages.get(key).push(message);
  
  // Keep only last 100 messages per conversation
  if (privateMessages.get(key).length > 100) {
    privateMessages.get(key).shift();
  }
}

// Helper function to update online users
function updateOnlineUsers() {
  const onlineUsers = Array.from(users.values());
  console.log('Sending online users list:', onlineUsers.map(u => u.username));
  io.emit('online_users', onlineUsers);
}

// Health check endpoint
app.get('/', (req, res) => {
  res.json({ 
    message: 'Real-time Chat Backend API is running!',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    usersOnline: users.size
  });
});

// File upload endpoint
app.post('/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const fileInfo = {
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      path: `/uploads/${req.file.filename}`,
      url: `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`
    };

    console.log('File uploaded:', fileInfo);
    res.json(fileInfo);
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: error.message || 'Upload failed' });
  }
});

// Get all uploaded files (for testing)
app.get('/uploads', (req, res) => {
  try {
    const files = fs.readdirSync(uploadsDir);
    const fileList = files.map(file => ({
      filename: file,
      url: `${req.protocol}://${req.get('host')}/uploads/${file}`
    }));
    res.json(fileList);
  } catch (error) {
    res.status(500).json({ error: 'Unable to read uploads directory' });
  }
});

// Error handling for file uploads
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large. Maximum size is 10MB.' });
    }
  }
  res.status(500).json({ error: error.message });
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Handle user joining
  socket.on('user_join', (userData) => {
    // Remove any existing user with same username in same room
    const existingUser = Array.from(users.values()).find(
      user => user.username === userData.username && user.room === userData.room
    );

    if (existingUser) {
      console.log('Removing duplicate user:', existingUser.username);
      users.delete(existingUser.id);
      
      // Notify about the reconnection
      socket.broadcast.emit('user_joined', {
        username: userData.username,
        message: `${userData.username} reconnected`
      });
    }

    // Add new user
    users.set(socket.id, {
      id: socket.id,
      username: userData.username,
      room: userData.room || 'general'
    });

    console.log('User joined:', userData.username);
    console.log('Total users:', users.size);

    // Mark all existing messages as seen by the joining user (except their own and system messages)
    messages.forEach(message => {
      if (message.username !== userData.username && message.type !== 'system') {
        if (!message.seenBy) {
          message.seenBy = [];
        }
        if (!message.seenBy.includes(userData.username)) {
          message.seenBy.push(userData.username);
        }
      }
    });

    // Send previous messages to the new user (only if not a reconnection)
    if (!existingUser) {
      socket.emit('previous_messages', messages);
    }

    // Update online users list
    updateOnlineUsers();
  });

  // Handle new messages
  socket.on('send_message', (messageData) => {
    const user = users.get(socket.id);
    if (user) {
      let messageId = Date.now();
      
      // Prevent duplicate message IDs
      if (messageIds.has(messageId)) {
        messageId = Date.now() + Math.random();
      }
      messageIds.add(messageId);

      const message = {
        id: messageId,
        username: user.username,
        message: messageData.message,
        timestamp: new Date().toLocaleTimeString(),
        room: user.room,
        socketId: socket.id,
        reactions: [],
        seenBy: [],
        type: 'text'
      };

      console.log('New message from:', user.username, 'Content:', messageData.message);

      // Store message
      messages.push(message);
      
      // Keep only last 100 messages to prevent memory issues
      if (messages.length > 100) {
        const removedMessage = messages.shift();
        if (removedMessage && removedMessage.id) {
          messageIds.delete(removedMessage.id);
        }
      }
      
      // Broadcast to all users
      io.emit('receive_message', message);
    }
  });

  // Handle file messages
  socket.on('send_file_message', (fileData) => {
    const user = users.get(socket.id);
    if (user) {
      let messageId = Date.now();
      
      if (messageIds.has(messageId)) {
        messageId = Date.now() + Math.random();
      }
      messageIds.add(messageId);

      const message = {
        id: messageId,
        username: user.username,
        message: fileData.caption || '',
        timestamp: new Date().toLocaleTimeString(),
        room: user.room,
        socketId: socket.id,
        reactions: [],
        seenBy: [],
        file: fileData.file,
        type: 'file'
      };

      console.log('New file message from:', user.username, 'File:', fileData.file.originalName);

      // Store message
      messages.push(message);
      
      // Keep only last 100 messages
      if (messages.length > 100) {
        const removedMessage = messages.shift();
        if (removedMessage && removedMessage.id) {
          messageIds.delete(removedMessage.id);
        }
      }
      
      // Broadcast to all users
      io.emit('receive_message', message);
    }
  });

  // Handle private messages
  socket.on('send_private_message', (privateMessageData) => {
    const sender = users.get(socket.id);
    if (sender) {
      const receiverUsername = privateMessageData.receiver;
      const receiverSocketId = getSocketIdByUsername(receiverUsername);
      
      if (!receiverSocketId) {
        // Receiver is offline
        socket.emit('private_message_error', {
          error: 'User is offline',
          receiver: receiverUsername
        });
        return;
      }

      let messageId = Date.now();
      if (messageIds.has(messageId)) {
        messageId = Date.now() + Math.random();
      }
      messageIds.add(messageId);

      const privateMessage = {
        id: messageId,
        sender: sender.username,
        receiver: receiverUsername,
        message: privateMessageData.message,
        timestamp: new Date().toLocaleTimeString(),
        type: 'private_text',
        reactions: [],
        seenBy: [sender.username] // Sender has seen it
      };

      console.log('Private message from:', sender.username, 'to:', receiverUsername, 'Content:', privateMessageData.message);

      // Save private message
      savePrivateMessage(privateMessage);

      // Send to receiver
      io.to(receiverSocketId).emit('receive_private_message', privateMessage);
      
      // Also send to sender for their own chat
      socket.emit('receive_private_message', privateMessage);
    }
  });

  // Handle private file messages
  socket.on('send_private_file_message', (privateFileData) => {
    const sender = users.get(socket.id);
    if (sender) {
      const receiverUsername = privateFileData.receiver;
      const receiverSocketId = getSocketIdByUsername(receiverUsername);
      
      if (!receiverSocketId) {
        // Receiver is offline
        socket.emit('private_message_error', {
          error: 'User is offline',
          receiver: receiverUsername
        });
        return;
      }

      let messageId = Date.now();
      if (messageIds.has(messageId)) {
        messageId = Date.now() + Math.random();
      }
      messageIds.add(messageId);

      const privateMessage = {
        id: messageId,
        sender: sender.username,
        receiver: receiverUsername,
        message: privateFileData.caption || '',
        file: privateFileData.file,
        timestamp: new Date().toLocaleTimeString(),
        type: 'private_file',
        reactions: [],
        seenBy: [sender.username] // Sender has seen it
      };

      console.log('Private file message from:', sender.username, 'to:', receiverUsername, 'File:', privateFileData.file.originalName);

      // Save private message
      savePrivateMessage(privateMessage);

      // Send to receiver
      io.to(receiverSocketId).emit('receive_private_message', privateMessage);
      
      // Also send to sender for their own chat
      socket.emit('receive_private_message', privateMessage);
    }
  });

  // Request private conversation history
  socket.on('get_private_messages', (data) => {
    const user = users.get(socket.id);
    if (user) {
      const otherUser = data.otherUser;
      const privateMessagesHistory = getPrivateMessages(user.username, otherUser);
      socket.emit('private_messages_history', {
        otherUser: otherUser,
        messages: privateMessagesHistory
      });
    }
  });

  // Mark private message as seen
  socket.on('private_message_seen', (messageData) => {
    const user = users.get(socket.id);
    if (user) {
      const key = getPrivateKey(messageData.sender, messageData.receiver);
      const conversation = privateMessages.get(key);
      
      if (conversation) {
        const messageIndex = conversation.findIndex(msg => msg.id === messageData.messageId);
        if (messageIndex !== -1) {
          if (!conversation[messageIndex].seenBy) {
            conversation[messageIndex].seenBy = [];
          }
          if (!conversation[messageIndex].seenBy.includes(user.username)) {
            conversation[messageIndex].seenBy.push(user.username);
            
            // Notify the sender that their message was seen
            const senderSocketId = getSocketIdByUsername(messageData.sender);
            if (senderSocketId && senderSocketId !== socket.id) {
              io.to(senderSocketId).emit('private_message_seen_by_user', {
                messageId: messageData.messageId,
                seenBy: user.username
              });
            }
          }
        }
      }
    }
  });

  // Handle typing indicators
  socket.on('typing_start', () => {
    const user = users.get(socket.id);
    if (user) {
      console.log(`${user.username} started typing`);
      socket.broadcast.emit('user_typing', {
        username: user.username,
        room: user.room
      });
    }
  });

  socket.on('typing_stop', () => {
    const user = users.get(socket.id);
    if (user) {
      console.log(`${user.username} stopped typing`);
      socket.broadcast.emit('user_stop_typing', {
        username: user.username,
        room: user.room
      });
    }
  });

  // Handle message reactions
  socket.on('add_reaction', (reactionData) => {
    const user = users.get(socket.id);
    if (user) {
      console.log(`${user.username} reacted to message ${reactionData.messageId}: ${reactionData.reaction}`);
      
      const messageIndex = messages.findIndex(msg => msg.id === reactionData.messageId);
      if (messageIndex !== -1) {
        if (!messages[messageIndex].reactions) {
          messages[messageIndex].reactions = [];
        }
        
        const existingReactionIndex = messages[messageIndex].reactions.findIndex(
          r => r.username === user.username
        );
        
        if (existingReactionIndex !== -1) {
          messages[messageIndex].reactions[existingReactionIndex].reaction = reactionData.reaction;
          messages[messageIndex].reactions[existingReactionIndex].timestamp = new Date().toLocaleTimeString();
        } else {
          messages[messageIndex].reactions.push({
            username: user.username,
            reaction: reactionData.reaction,
            timestamp: new Date().toLocaleTimeString()
          });
        }
        
        io.emit('message_updated', messages[messageIndex]);
      }
    }
  });

  socket.on('remove_reaction', (reactionData) => {
    const user = users.get(socket.id);
    if (user) {
      console.log(`${user.username} removed reaction from message ${reactionData.messageId}`);
      
      const messageIndex = messages.findIndex(msg => msg.id === reactionData.messageId);
      if (messageIndex !== -1 && messages[messageIndex].reactions) {
        messages[messageIndex].reactions = messages[messageIndex].reactions.filter(
          r => r.username !== user.username
        );
        
        io.emit('message_updated', messages[messageIndex]);
      }
    }
  });

  // Handle read receipts
  socket.on('message_seen', (messageData) => {
    const user = users.get(socket.id);
    if (user) {
      console.log(`${user.username} marked message ${messageData.messageId} as seen`);
      
      const messageIndex = messages.findIndex(msg => msg.id === messageData.messageId);
      if (messageIndex !== -1) {
        if (!messages[messageIndex].seenBy) {
          messages[messageIndex].seenBy = [];
        }
        
        if (!messages[messageIndex].seenBy.includes(user.username)) {
          messages[messageIndex].seenBy.push(user.username);
          
          io.emit('message_updated', messages[messageIndex]);
          
          const messageSender = messages[messageIndex].username;
          if (messageSender !== user.username) {
            const senderSocketId = getSocketIdByUsername(messageSender);
            if (senderSocketId) {
              io.to(senderSocketId).emit('message_seen_by_user', {
                messageId: messageData.messageId,
                seenBy: user.username
              });
            }
          }
        }
      }
    }
  });

  socket.on('mark_all_seen', () => {
    const user = users.get(socket.id);
    if (user) {
      console.log(`${user.username} marked all messages as seen`);
      
      let hasUpdates = false;
      
      messages.forEach(message => {
        if (message.username !== user.username && message.type !== 'system') {
          if (!message.seenBy) {
            message.seenBy = [];
            hasUpdates = true;
          }
          if (!message.seenBy.includes(user.username)) {
            message.seenBy.push(user.username);
            hasUpdates = true;
          }
        }
      });
      
      if (hasUpdates) {
        console.log('Sending all_messages_updated event');
        io.emit('all_messages_updated', messages);
      } else {
        console.log('No updates needed for mark_all_seen');
      }
    }
  });

  // Handle disconnect
  socket.on('disconnect', (reason) => {
    const user = users.get(socket.id);
    if (user) {
      users.delete(socket.id);
      
      console.log('User disconnected:', user.username, 'Reason:', reason);
      console.log('Total users remaining:', users.size);

      socket.broadcast.emit('user_left', {
        username: user.username,
        message: `${user.username} left the chat`
      });

      updateOnlineUsers();
    }
  });

  // Handle manual disconnection
  socket.on('force_disconnect', () => {
    socket.disconnect();
  });
});

// Use environment variable for port (Render provides this)
const PORT = process.env.PORT || 5000;

// Start server
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📧 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🌐 CORS allowed origins: ${allowedOrigins.join(', ')}`);
});