/**
 * routes/graphs.js
 * Endpoints de la collection partagée :
 *   GET  /api/graphs          — liste paginée
 *   GET  /api/graphs/:id      — détail d'un graphe
 *   POST /api/graphs          — publier un graphe (authentifié)
 */

import { Router } from 'express';
import pool from '../db/pool.js';
import { verifyToken } from '../middleware/auth.js';

const router = Router();

// ── GET /api/graphs ───────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  const limit  = Math.min(parseInt(req.query.limit  ?? '20', 10), 100);
  const offset = Math.max(parseInt(req.query.offset ?? '0',  10), 0);

  try {
    const [items, count] = await Promise.all([
      pool.query(
        `SELECT id, title, description, author_name, directed, weighted,
                vertices_json AS vertices, edges_json AS edges, created_at
         FROM graphs
         ORDER BY created_at DESC
         LIMIT $1 OFFSET $2`,
        [limit, offset]
      ),
      pool.query('SELECT COUNT(*) FROM graphs'),
    ]);

    return res.status(200).json({
      items: items.rows,
      total: parseInt(count.rows[0].count, 10),
    });
  } catch (err) {
    console.error('[GET /graphs]', err.message);
    return res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Erreur interne du serveur.' });
  }
});

// ── GET /api/graphs/:id ───────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, title, description, author_name, directed, weighted,
              vertices_json AS vertices, edges_json AS edges, created_at
       FROM graphs WHERE id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ code: 'NOT_FOUND', message: 'Graphe introuvable.' });
    }
    return res.status(200).json({ graph: result.rows[0] });
  } catch (err) {
    console.error('[GET /graphs/:id]', err.message);
    return res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Erreur interne du serveur.' });
  }
});

// ── POST /api/graphs ──────────────────────────────────────────────────────────
router.post('/', verifyToken, async (req, res) => {
  const { title, description, directed, weighted, vertices, edges } = req.body;

  if (typeof title !== 'string'
    || title.trim() === ''
    || directed === undefined
    || weighted === undefined
    || !vertices
    || !edges) {
    return res.status(400).json({
      code: 'INVALID_INPUT',
      message: 'Les champs title, directed, weighted, vertices et edges sont obligatoires.',
    });
  }

  if (!Array.isArray(vertices) || !Array.isArray(edges)) {
    return res.status(400).json({
      code: 'INVALID_INPUT',
      message: 'vertices et edges doivent être des tableaux.',
    });
  }

  if (new Set(vertices).size !== vertices.length
    || vertices.some((vertex) => typeof vertex !== 'string' || vertex.trim() === '')) {
    return res.status(400).json({
      code: 'INVALID_INPUT',
      message: 'vertices doit contenir des identifiants uniques et non vides.',
    });
  }

  const vertexSet = new Set(vertices);
  for (let index = 0; index < edges.length; index += 1) {
    const edge = edges[index];
    if (!edge
      || typeof edge !== 'object'
      || !vertexSet.has(edge.from)
      || !vertexSet.has(edge.to)) {
      return res.status(400).json({
        code: 'INVALID_INPUT',
        message: `L’arête ${index + 1} référence un sommet inconnu.`,
      });
    }
    if (Boolean(weighted)
      && (typeof edge.weight !== 'number'
        || !Number.isFinite(edge.weight))) {
      return res.status(400).json({
        code: 'INVALID_INPUT',
        message: `L’arête ${index + 1} doit avoir un poids numérique.`,
      });
    }
  }

  try {
    const result = await pool.query(
      `INSERT INTO graphs (author_id, author_name, title, description, directed, weighted, vertices_json, edges_json)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, title, description, author_name, directed, weighted,
                 vertices_json AS vertices, edges_json AS edges, created_at`,
      [
        req.user.id,
        req.user.name,
        title.trim(),
        description ?? null,
        Boolean(directed),
        Boolean(weighted),
        JSON.stringify(vertices),
        JSON.stringify(edges),
      ]
    );
    return res.status(201).json({ graph: result.rows[0] });
  } catch (err) {
    console.error('[POST /graphs]', err.message);
    return res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Erreur interne du serveur.' });
  }
});

export default router;
