-- schema.sql
-- Schéma PostgreSQL pour GraphLab RO
-- Exécuter une seule fois sur la base de données cible :
--   psql -d graphlab_ro -f src/db/schema.sql

-- ── users ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT        UNIQUE NOT NULL,
  password_hash TEXT        NOT NULL,
  name          TEXT        NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── graphs ────────────────────────────────────────────────────────────────────
-- Stocke uniquement les graphes publiés dans la collection partagée.
-- Les graphes personnels restent dans SQLite côté client.
CREATE TABLE IF NOT EXISTS graphs (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id     UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  author_name   TEXT        NOT NULL,
  title         TEXT        NOT NULL,
  description   TEXT,
  directed      BOOLEAN     NOT NULL,
  weighted      BOOLEAN     NOT NULL,
  vertices_json JSONB       NOT NULL,
  edges_json    JSONB       NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index pour la pagination par date (GET /graphs?limit&offset)
CREATE INDEX IF NOT EXISTS idx_graphs_created ON graphs (created_at DESC);
-- Index pour récupérer les graphes d'un auteur
CREATE INDEX IF NOT EXISTS idx_graphs_author  ON graphs (author_id);
