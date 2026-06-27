-- Runs once, on first container init (empty volume). PostGIS is already enabled
-- by the postgis image in POSTGRES_DB; we add what the rest of the schema needs.
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
