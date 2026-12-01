-- Migration: switch from custom magic-link sessions to Auth0 JWT auth.

ALTER TABLE users ADD COLUMN auth0_sub TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_auth0_sub ON users(auth0_sub);

DROP TABLE IF EXISTS magic_links;
DROP TABLE IF EXISTS sessions;
DROP INDEX IF EXISTS idx_sessions_user;
