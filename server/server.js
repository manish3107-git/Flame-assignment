const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { RoomManager } = require('./rooms');
const { StateManager } = require('./state-manager');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Serve static files from client folder
app.use(express.static(path.join(__dirname, '../client')));

const roomManager = new RoomManager();
const stateManager = new StateManager();

// Generate random color for each user
function generateUserColor() {
  const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F'];
  return colors[Math.floor(Math.random() * colors.length)];
}

io.on('connection', (socket) => {
  const userId = socket.id;
  const userColor = generateUserColor();
  const roomId = 'default'; // Default room

  console.log(`User connected: ${userId}`);

  // Join room
  socket.join(roomId);
  roomManager.addUser(roomId, userId, userColor);

  // Send existing state to new user
  const existingStrokes = stateManager.getStrokes(roomId);
  socket.emit('init_canvas', { strokes: existingStrokes, userId, userColor });

  // Notify others of new user
  socket.to(roomId).emit('user_joined', { userId, userColor });

  // Send current users list
  const users = roomManager.getUsers(roomId);
  io.to(roomId).emit('users_update', users);

  // Handle drawing events
  socket.on('drawing_step', (data) => {
    const strokeData = { ...data, userId, userColor };
    socket.to(roomId).emit('drawing_step', strokeData);
  });

  // Handle stroke complete (for undo/redo)
  socket.on('stroke_complete', (data) => {
    const strokeData = { ...data, id: Date.now(), userId, userColor };
    stateManager.addStroke(roomId, strokeData);
    io.to(roomId).emit('stroke_saved', strokeData);
  });

  // Handle cursor movement
  socket.on('cursor_move', (data) => {
    socket.to(roomId).emit('cursor_update', { userId, userColor, ...data });
  });

  // Handle undo
  socket.on('undo', () => {
    const undoneStroke = stateManager.undo(roomId, userId);
    if (undoneStroke) {
      io.to(roomId).emit('undo_stroke', { strokeId: undoneStroke.id, userId });
      io.to(roomId).emit('redraw_canvas', stateManager.getStrokes(roomId));
    }
  });

  // Handle redo
  socket.on('redo', () => {
    const redoneStroke = stateManager.redo(roomId, userId);
    if (redoneStroke) {
      io.to(roomId).emit('redo_stroke', redoneStroke);
      io.to(roomId).emit('redraw_canvas', stateManager.getStrokes(roomId));
    }
  });

  // Handle clear canvas
  socket.on('clear_canvas', () => {
    stateManager.clear(roomId);
    io.to(roomId).emit('canvas_cleared');
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${userId}`);
    roomManager.removeUser(roomId, userId);
    socket.to(roomId).emit('user_left', { userId });
    io.to(roomId).emit('users_update', roomManager.getUsers(roomId));
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
