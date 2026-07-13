import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ noServer: true });

const PORT = process.env.PORT || 8080;

// Serve static files from the built dist/ directory
app.use(express.static(path.join(__dirname, 'dist')));

// Matchmaking rooms: roomCode -> Set of websockets
const rooms = new Map();

wss.on('connection', (ws) => {
  let currentRoom = null;
  let isHost = false;

  ws.on('message', (message) => {
    try {
      const msg = JSON.parse(message.toString());
      
      if (msg.type === 'host') {
        const roomCode = msg.room;
        currentRoom = roomCode;
        isHost = true;
        
        if (!rooms.has(roomCode)) {
          rooms.set(roomCode, new Set());
        }
        rooms.get(roomCode).add(ws);
        console.log(`[Multiplayer] Room ${roomCode} created by Host.`);
      } 
      else if (msg.type === 'join') {
        const roomCode = msg.room;
        currentRoom = roomCode;
        isHost = false;
        
        if (!rooms.has(roomCode) || rooms.get(roomCode).size === 0) {
          ws.send(JSON.stringify({ type: 'error', message: 'Room not found' }));
          return;
        }
        rooms.get(roomCode).add(ws);
        console.log(`[Multiplayer] Guest joined Room ${roomCode}.`);
        
        // Notify Host that Guest joined
        broadcastToRoom(roomCode, ws, { type: 'guest_joined' });
        ws.send(JSON.stringify({ type: 'joined' }));
      }
      else {
        // Relay message to all other players in the room
        if (currentRoom && rooms.has(currentRoom)) {
          broadcastToRoom(currentRoom, ws, msg);
        }
      }
    } catch (err) {
      console.error("WS Message Error:", err);
    }
  });

  ws.on('close', () => {
    if (currentRoom && rooms.has(currentRoom)) {
      rooms.get(currentRoom).delete(ws);
      if (isHost) {
        // Notify guest that host disconnected
        broadcastToRoom(currentRoom, ws, { type: 'host_disconnected' });
      } else {
        // Notify host that guest disconnected
        broadcastToRoom(currentRoom, ws, { type: 'guest_disconnected' });
      }
      if (rooms.get(currentRoom).size === 0) {
        rooms.delete(currentRoom);
      }
    }
  });
});

function broadcastToRoom(roomCode, senderWs, data) {
  const clients = rooms.get(roomCode);
  if (!clients) return;
  const payload = JSON.stringify(data);
  for (const client of clients) {
    if (client !== senderWs && client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

// Handle HTTP upgrade to WebSockets
server.on('upgrade', (request, socket, head) => {
  wss.handleUpgrade(request, socket, head, (ws) => {
    wss.emit('connection', ws, request);
  });
});

// Fallback to index.html for SPA routing (helps with client-side routing if any)
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
