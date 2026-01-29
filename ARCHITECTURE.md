1. Data Flow Diagram
Drawing Event Flow

User Draws on Canvas
        |
        ▼
Client captures mouse/touch movement
        |
        ▼
Client creates stroke segment (start → end)
        |
        ▼
Client emits "draw" event via WebSocket
        |
        ▼
Server receives event and appends stroke to room history
        |
        ▼
Server broadcasts stroke to all clients in the room
        |
        ▼
Remote clients render stroke immediately



 Undo Flow

User clicks Undo
        |
        ▼
Client sends undo request
        |
        ▼
Server removes last stroke created by that user
        |
        ▼
Server pushes stroke into redo stack
        |
        ▼
Server broadcasts updated history
        |
        ▼
All clients clear canvas and redraw from history



 Cursor Flow


Mouse Move
   |
Client emits cursor position
   |
Server broadcasts to room
   |
Other clients render ghost cursor




2. WebSocket Protocol

Join Room

{
  "type": "join",
  "roomId": "room-1"
}


Drawing Step

{
  "type": "draw",
  "strokeId": "uuid",
  "userId": "socket-id",
  "start": { "x": 120, "y": 240 },
  "end": { "x": 124, "y": 242 },
  "color": "#ff0000",
  "width": 5
}


Cursor Position

{
  "type": "cursor",
  "userId": "socket-id",
  "x": 300,
  "y": 400
}


Undo Request

{
  "type": "undo",
  "userId": "socket-id"
}


3. Undo / Redo Strategy (Global)

historyStack → completed strokes
redoStack → undone strokes


4. Performance Decisions

strokeId
userId
color
width
points[]


5. Conflict Handling

Simultaneous Drawing

No canvas locking.

All strokes are accepted.

Server timestamps each stroke.

Ordering is determined by server arrival time.

Overlapping strokes coexist naturally.






