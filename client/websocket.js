class WebSocketClient {
  constructor() {
    this.socket = null;
    this.userId = null;
    this.userColor = null;
    this.remoteCursors = new Map();
    this.onInit = null;
    this.onDrawStep = null;
    this.onRedraw = null;
    this.onUsersUpdate = null;
    this.onConnectionChange = null;
  }

  connect() {
    this.socket = io();

    this.socket.on('connect', () => {
      console.log('Connected to server');
      if (this.onConnectionChange) {
        this.onConnectionChange(true);
      }
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from server');
      if (this.onConnectionChange) {
        this.onConnectionChange(false);
      }
    });

    this.socket.on('init_canvas', (data) => {
      this.userId = data.userId;
      this.userColor = data.userColor;
      if (this.onInit) {
        this.onInit(data);
      }
    });

    this.socket.on('drawing_step', (data) => {
      if (this.onDrawStep) {
        this.onDrawStep(data);
      }
    });

    this.socket.on('stroke_saved', (data) => {
      // Stroke was saved on server
    });

    this.socket.on('redraw_canvas', (strokes) => {
      if (this.onRedraw) {
        this.onRedraw(strokes);
      }
    });

    this.socket.on('canvas_cleared', () => {
      if (this.onRedraw) {
        this.onRedraw([]);
      }
    });

    this.socket.on('cursor_update', (data) => {
      this.updateRemoteCursor(data);
    });

    this.socket.on('users_update', (users) => {
      if (this.onUsersUpdate) {
        this.onUsersUpdate(users);
      }
    });

    this.socket.on('user_left', (data) => {
      this.removeRemoteCursor(data.userId);
    });
  }

  emitDrawStep(data) {
    this.socket.emit('drawing_step', data);
  }

  emitStrokeComplete(data) {
    this.socket.emit('stroke_complete', data);
  }

  emitCursorMove(data) {
    this.socket.emit('cursor_move', data);
  }

  emitUndo() {
    this.socket.emit('undo');
  }

  emitRedo() {
    this.socket.emit('redo');
  }

  emitClear() {
    this.socket.emit('clear_canvas');
  }

  updateRemoteCursor(data) {
    const cursorsContainer = document.getElementById('cursors');
    let cursor = this.remoteCursors.get(data.userId);

    if (!cursor) {
      cursor = document.createElement('div');
      cursor.className = 'remote-cursor';
      cursor.innerHTML = `
        <div class="cursor-pointer" style="color: ${data.userColor}"></div>
        <div class="cursor-label" style="background: ${data.userColor}">${data.userId.slice(0, 4)}</div>
      `;
      cursorsContainer.appendChild(cursor);
      this.remoteCursors.set(data.userId, cursor);
    }

    const rect = cursorsContainer.getBoundingClientRect();
    cursor.style.left = (data.x * rect.width) + 'px';
    cursor.style.top = (data.y * rect.height) + 'px';
  }

  removeRemoteCursor(userId) {
    const cursor = this.remoteCursors.get(userId);
    if (cursor) {
      cursor.remove();
      this.remoteCursors.delete(userId);
    }
  }
}
