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

// Path-based rooms: roomPath -> Set of WebSocket clients
const rooms = new Map();

wss.on('connection', (ws, req) => {
  const reqUrl = req.url || '/';
  // Parse the pathname (e.g. /voxelcraft-12345)
  const roomPath = reqUrl.split('?')[0];

  if (!rooms.has(roomPath)) {
    rooms.set(roomPath, new Set());
  }
  rooms.get(roomPath).add(ws);
  console.log(`[Multiplayer] Client connected to room path: ${roomPath}`);

  ws.on('message', (message) => {
    try {
      const msg = JSON.parse(message.toString());
      // Broadcast to all other clients connected to the same room path
      broadcastToRoom(roomPath, ws, msg);
    } catch (err) {
      console.error("WS Message Error:", err);
    }
  });

  ws.on('close', () => {
    if (rooms.has(roomPath)) {
      rooms.get(roomPath).delete(ws);
      
      // Notify other clients on the path that someone disconnected
      broadcastToRoom(roomPath, ws, { type: 'disconnected' });

      if (rooms.get(roomPath).size === 0) {
        rooms.delete(roomPath);
      }
    }
    console.log(`[Multiplayer] Client disconnected from room path: ${roomPath}`);
  });
});

function broadcastToRoom(roomPath, senderWs, data) {
  const clients = rooms.get(roomPath);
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

// Fallback to index.html for SPA routing
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
