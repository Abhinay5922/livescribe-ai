import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import dotenv from 'dotenv';
import { initStorage } from './config/storage.js';
import { errorHandler } from './middleware/errorHandler.js';
import lectureRoutes from './routes/lecture.routes.js';
import notesRoutes from './routes/notes.routes.js';
import transcriptRoutes from './routes/transcript.routes.js';

dotenv.config();

const app = express();
const httpServer = createServer(app);

// ─── WebSocket server for real-time note push ─────────────────────────────────
const wss = new WebSocketServer({ server: httpServer });
const clients = new Map();

wss.on('connection', (ws, req) => {
  const sessionId = new URL(req.url, 'http://localhost').searchParams.get('sessionId');
  if (sessionId) {
    clients.set(sessionId, ws);
    console.log(`📡 WebSocket connected: ${sessionId}`);
  }
  ws.on('close', () => {
    clients.forEach((client, id) => { if (client === ws) clients.delete(id); });
  });
});

export const broadcast = (sessionId, data) => {
  const client = clients.get(sessionId);
  if (client && client.readyState === 1) {
    client.send(JSON.stringify(data));
  }
};

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000', credentials: true }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/lectures', lectureRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/transcript', transcriptRoutes);
app.get('/api/health', (req, res) => res.json({ status: 'ok', storage: 'local-filesystem' }));

app.use(errorHandler);

// ─── Start ────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

initStorage(); // Create data folder if needed

httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📡 WebSocket ready on ws://localhost:${PORT}`);
});
