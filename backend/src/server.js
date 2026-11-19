/**
 * server.js
 * Point d'entrée du serveur Express GraphLab RO.
 *
 * Démarrage :
 *   node src/server.js        (production)
 *   nodemon src/server.js     (développement)
 *
 * Variables d'environnement requises : voir .env.example
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import authRouter   from './routes/auth.js';
import graphsRouter from './routes/graphs.js';

dotenv.config();

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middlewares globaux ───────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.CORS_ORIGINS === '*'
    ? '*'
    : process.env.CORS_ORIGINS?.split(',').map(s => s.trim()),
}));

app.use(express.json({ limit: '1mb' }));

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/auth',   authRouter);
app.use('/api/graphs', graphsRouter);

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status:  'ok',
    version: '1.0.0',
    time:    new Date().toISOString(),
  });
});

// ── 404 ───────────────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ code: 'NOT_FOUND', message: 'Route introuvable.' });
});

// ── Gestionnaire d'erreurs global ─────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('[server] Erreur non gérée :', err.message);
  res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Erreur interne du serveur.' });
});

// ── Démarrage ─────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`[GraphLab RO] Serveur démarré sur le port ${PORT}`);
  console.log(`[GraphLab RO] Health : http://localhost:${PORT}/api/health`);
});

export default app;
