document.addEventListener('DOMContentLoaded', () => {
  const canvas = new DrawingCanvas('mainCanvas');
  const wsClient = new WebSocketClient();

  // UI Elements
  const brushBtn = document.getElementById('brushTool');
  const eraserBtn = document.getElementById('eraserTool');
  const colorPicker = document.getElementById('colorPicker');
  const strokeWidth = document.getElementById('strokeWidth');
  const widthDisplay = document.getElementById('widthDisplay');
  const undoBtn = document.getElementById('undoBtn');
  const redoBtn = document.getElementById('redoBtn');
  const clearBtn = document.getElementById('clearBtn');
  const usersPanel = document.getElementById('usersPanel');
  const connectionStatus = document.getElementById('connectionStatus');
  const userCount = document.getElementById('userCount');

  // Tool selection
  brushBtn.addEventListener('click', () => {
    canvas.setTool('brush');
    brushBtn.classList.add('active');
    eraserBtn.classList.remove('active');
  });

  eraserBtn.addEventListener('click', () => {
    canvas.setTool('eraser');
    eraserBtn.classList.add('active');
    brushBtn.classList.remove('active');
  });

  // Color picker
  colorPicker.addEventListener('input', (e) => {
    canvas.setColor(e.target.value);
  });

  // Stroke width
  strokeWidth.addEventListener('input', (e) => {
    const width = parseInt(e.target.value);
    canvas.setStrokeWidth(width);
    widthDisplay.textContent = width + 'px';
  });

  // Undo/Redo/Clear
  undoBtn.addEventListener('click', () => wsClient.emitUndo());
  redoBtn.addEventListener('click', () => wsClient.emitRedo());
  clearBtn.addEventListener('click', () => {
    if (confirm('Clear the entire canvas for all users?')) {
      wsClient.emitClear();
    }
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey) {
      if (e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          wsClient.emitRedo();
        } else {
          wsClient.emitUndo();
        }
      }
    }
  });

  // Canvas callbacks
  canvas.onDrawStep = (data) => {
    wsClient.emitDrawStep(data);
  };

  canvas.onStrokeComplete = (data) => {
    wsClient.emitStrokeComplete(data);
  };

  canvas.onCursorMove = (data) => {
    wsClient.emitCursorMove(data);
  };

  // WebSocket callbacks
  wsClient.onInit = (data) => {
    colorPicker.value = data.userColor;
    canvas.setColor(data.userColor);
    canvas.redrawAll(data.strokes);
  };

  wsClient.onDrawStep = (data) => {
    canvas.drawLine(data.start, data.end, data.style);
  };

  wsClient.onRedraw = (strokes) => {
    canvas.redrawAll(strokes);
  };

  wsClient.onUsersUpdate = (users) => {
    usersPanel.innerHTML = users.map(user => `
      <div class="user-avatar" style="background: ${user.color}" title="${user.id}">
        ${user.id.slice(0, 2).toUpperCase()}
      </div>
    `).join('');
    userCount.textContent = `${users.length} user${users.length !== 1 ? 's' : ''} online`;
  };

  wsClient.onConnectionChange = (connected) => {
    connectionStatus.textContent = connected ? 'Connected' : 'Disconnected';
    connectionStatus.className = connected ? 'connected' : 'disconnected';
  };

  // Connect to server
  wsClient.connect();
});
