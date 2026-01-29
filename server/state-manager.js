class StateManager {
  constructor() {
    this.rooms = new Map();
  }

  initRoom(roomId) {
    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, {
        strokes: [],
        undoStack: new Map(), // Per-user undo stacks
        redoStack: new Map()  // Per-user redo stacks
      });
    }
  }

  addStroke(roomId, stroke) {
    this.initRoom(roomId);
    const room = this.rooms.get(roomId);
    room.strokes.push(stroke);
    
    // Clear redo stack for this user when new stroke is added
    if (room.redoStack.has(stroke.userId)) {
      room.redoStack.get(stroke.userId).length = 0;
    }
  }

  getStrokes(roomId) {
    this.initRoom(roomId);
    return this.rooms.get(roomId).strokes;
  }

  undo(roomId, userId) {
    this.initRoom(roomId);
    const room = this.rooms.get(roomId);
    
    // Find the last stroke by this user
    for (let i = room.strokes.length - 1; i >= 0; i--) {
      if (room.strokes[i].userId === userId) {
        const stroke = room.strokes.splice(i, 1)[0];
        
        // Add to redo stack
        if (!room.redoStack.has(userId)) {
          room.redoStack.set(userId, []);
        }
        room.redoStack.get(userId).push(stroke);
        
        return stroke;
      }
    }
    return null;
  }

  redo(roomId, userId) {
    this.initRoom(roomId);
    const room = this.rooms.get(roomId);
    
    if (!room.redoStack.has(userId) || room.redoStack.get(userId).length === 0) {
      return null;
    }
    
    const stroke = room.redoStack.get(userId).pop();
    room.strokes.push(stroke);
    return stroke;
  }

  clear(roomId) {
    this.initRoom(roomId);
    const room = this.rooms.get(roomId);
    room.strokes = [];
    room.undoStack.clear();
    room.redoStack.clear();
  }
}

module.exports = { StateManager };
