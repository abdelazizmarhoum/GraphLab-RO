/**
 * middleware/auth.js
 * Middleware Express de vérification du token JWT.
 *
 * Usage :
 *   router.get('/protected', verifyToken, handler)
 *
 * En cas de succès, ajoute req.user = { id, email, name } pour la suite.
 */

import jwt from 'jsonwebtoken';

export function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ code: 'UNAUTHORIZED', message: 'Token manquant.' });
  }

  const token = authHeader.slice(7);

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub, email: payload.email, name: payload.name };
    next();
  } catch (err) {
    return res.status(401).json({ code: 'UNAUTHORIZED', message: 'Token invalide ou expiré.' });
  }
}
