/**
 * routes/auth.js
 * Endpoints d'authentification :
 *   POST /api/auth/register
 *   POST /api/auth/login
 *   GET  /api/auth/me
 */

import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../db/pool.js';
import { verifyToken } from '../middleware/auth.js';

const router = Router();
const SALT_ROUNDS = 12;

// ── POST /api/auth/register ───────────────────────────────────────────────────
router.post('/register', async (req, res) => {
  const { email, password, name } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({
      code: 'INVALID_INPUT',
      message: 'Les champs email, password et name sont obligatoires.',
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      code: 'INVALID_INPUT',
      message: 'Le mot de passe doit comporter au moins 6 caractères.',
    });
  }

  try {
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ code: 'EMAIL_TAKEN', message: 'Cet email est déjà utilisé.' });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const result = await pool.query(
      'INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) RETURNING id, email, name, created_at',
      [email, passwordHash, name]
    );

    const user = result.rows[0];
    const token = signToken(user);

    return res.status(201).json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err) {
    console.error('[register]', err.message);
    return res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Erreur interne du serveur.' });
  }
});

// ── POST /api/auth/login ──────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      code: 'INVALID_INPUT',
      message: 'Les champs email et password sont obligatoires.',
    });
  }

  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({ code: 'INVALID_CREDENTIALS', message: 'Email ou mot de passe incorrect.' });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ code: 'INVALID_CREDENTIALS', message: 'Email ou mot de passe incorrect.' });
    }

    const token = signToken(user);
    return res.status(200).json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err) {
    console.error('[login]', err.message);
    return res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Erreur interne du serveur.' });
  }
});

// ── GET /api/auth/me ──────────────────────────────────────────────────────────
router.get('/me', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, email, name, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(401).json({ code: 'UNAUTHORIZED', message: 'Utilisateur introuvable.' });
    }
    return res.status(200).json({ user: result.rows[0] });
  } catch (err) {
    console.error('[me]', err.message);
    return res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Erreur interne du serveur.' });
  }
});

// ── Utilitaire ────────────────────────────────────────────────────────────────
function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

export default router;
