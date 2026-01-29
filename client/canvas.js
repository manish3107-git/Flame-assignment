class DrawingCanvas {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.isDrawing = false;
    this.currentTool = 'brush';
    this.color = '#FF6B6B';
    this.strokeWidth = 5;
    this.lastPos = null;
    this.currentPath = [];
    this.onDrawStep = null;
    this.onStrokeComplete = null;
    this.onCursorMove = null;

    this.resize();
    this.setupEvents();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const container = this.canvas.parentElement;
    const dpr = window.devicePixelRatio || 1;
    
    this.canvas.width = container.clientWidth * dpr;
    this.canvas.height = container.clientHeight * dpr;
    
    this.ctx.scale(dpr, dpr);
    this.canvas.style.width = container.clientWidth + 'px';
    this.canvas.style.height = container.clientHeight + 'px';
  }

  getCanvasCoordinates(event) {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    
    let clientX, clientY;
    if (event.touches) {
      clientX = event.touches[0].clientX;
      clientY = event.touches[0].clientY;
    } else {
      clientX = event.clientX;
      clientY = event.clientY;
    }

    return {
      x: (clientX - rect.left) * dpr,
      y: (clientY - rect.top) * dpr
    };
  }


  setupEvents() {
    // Mouse events
    this.canvas.addEventListener('mousedown', (e) => this.startDrawing(e));
    this.canvas.addEventListener('mousemove', (e) => this.draw(e));
    this.canvas.addEventListener('mouseup', () => this.stopDrawing());
    this.canvas.addEventListener('mouseleave', () => this.stopDrawing());

    // Touch events
    this.canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.startDrawing(e);
    });
    this.canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      this.draw(e);
    });
    this.canvas.addEventListener('touchend', () => this.stopDrawing());
  }

  startDrawing(event) {
    this.isDrawing = true;
    this.lastPos = this.getCanvasCoordinates(event);
    this.currentPath = [this.lastPos];
  }

  draw(event) {
    const pos = this.getCanvasCoordinates(event);
    
    // cursor position
    if (this.onCursorMove) {
      const rect = this.canvas.getBoundingClientRect();
      this.onCursorMove({
        x: (pos.x / (window.devicePixelRatio || 1)) / rect.width,
        y: (pos.y / (window.devicePixelRatio || 1)) / rect.height
      });
    }

    if (!this.isDrawing) return;

    const drawData = {
      start: this.lastPos,
      end: pos,
      style: {
        color: this.currentTool === 'eraser' ? '#FFFFFF' : this.color,
        width: this.currentTool === 'eraser' ? this.strokeWidth * 3 : this.strokeWidth
      }
    };

    this.drawLine(drawData.start, drawData.end, drawData.style);
    this.currentPath.push(pos);

    if (this.onDrawStep) {
      this.onDrawStep(drawData);
    }

    this.lastPos = pos;
  }

  stopDrawing() {
    if (this.isDrawing && this.currentPath.length > 1) {
      if (this.onStrokeComplete) {
        this.onStrokeComplete({
          path: this.currentPath,
          style: {
            color: this.currentTool === 'eraser' ? '#FFFFFF' : this.color,
            width: this.currentTool === 'eraser' ? this.strokeWidth * 3 : this.strokeWidth
          }
        });
      }
    }
    this.isDrawing = false;
    this.currentPath = [];
    this.lastPos = null;
  }

  drawLine(start, end, style) {
    this.ctx.beginPath();
    this.ctx.moveTo(start.x / (window.devicePixelRatio || 1), start.y / (window.devicePixelRatio || 1));
    this.ctx.lineTo(end.x / (window.devicePixelRatio || 1), end.y / (window.devicePixelRatio || 1));
    this.ctx.strokeStyle = style.color;
    this.ctx.lineWidth = style.width;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    this.ctx.stroke();
  }

  drawStroke(stroke) {
    if (!stroke.path || stroke.path.length < 2) return;
    
    for (let i = 1; i < stroke.path.length; i++) {
      this.drawLine(stroke.path[i - 1], stroke.path[i], stroke.style);
    }
  }

  redrawAll(strokes) {
    this.clear();
    strokes.forEach(stroke => this.drawStroke(stroke));
  }

  clear() {
    const dpr = window.devicePixelRatio || 1;
    this.ctx.fillStyle = '#FFFFFF';
    this.ctx.fillRect(0, 0, this.canvas.width / dpr, this.canvas.height / dpr);
  }

  setTool(tool) {
    this.currentTool = tool;
    this.canvas.style.cursor = tool === 'eraser' ? 'cell' : 'crosshair';
  }

  setColor(color) {
    this.color = color;
  }

  setStrokeWidth(width) {
    this.strokeWidth = width;
  }
}
