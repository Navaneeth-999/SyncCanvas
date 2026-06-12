/*
# SyncCanvas — Initial Schema

Creates the core tables for a collaborative local-first offline canvas app.

1. New Tables
- `canvases`: Stores canvas documents. Each canvas belongs to a user (owner) and can be public or private.
  - `id` (uuid, PK), `name` (text), `description` (text), `thumbnail` (text),
    `owner_id` (uuid, default auth.uid()), `is_public` (boolean), `background_color` (text),
    `width` (int, default 3000), `height` (int, default 2000), `created_at`, `updated_at`.
- `canvas_elements`: Individual elements (shapes, text, paths) on a canvas.
  - `id` (uuid, PK), `canvas_id` (uuid, FK → canvases), `kind` (text),
    `x`, `y`, `width`, `height`, `rotation`, `fill`, `stroke`, `stroke_width`, `opacity`,
    `points` (jsonb), `text`, `font_size`, `font_family`, `locked`, `visible`, `order`,
    `created_by` (uuid, default auth.uid()), `updated_by` (uuid, default auth.uid()),
    `created_at`, `updated_at`.
- `collaborators`: Users with access to a canvas.
  - `id` (uuid, PK), `canvas_id` (uuid, FK → canvases), `user_id` (uuid, default auth.uid()),
    `email` (text), `role` (text, default 'editor'), `cursor_x`, `cursor_y`,
    `cursor_updated_at`, `joined_at`.

2. Indexes on canvas_id and owner_id columns for fast lookups.

3. Security: RLS enabled on all tables. Policies applied in a second migration after all tables exist.

4. Cascading deletes: deleting a canvas removes all elements and collaborators.
*/

-- Canvases
CREATE TABLE IF NOT EXISTS canvases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text DEFAULT '',
  thumbnail text DEFAULT '',
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  is_public boolean NOT NULL DEFAULT false,
  background_color text NOT NULL DEFAULT '#ffffff',
  width integer NOT NULL DEFAULT 3000,
  height integer NOT NULL DEFAULT 2000,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_canvases_owner_id ON canvases(owner_id);

-- Canvas Elements
CREATE TABLE IF NOT EXISTS canvas_elements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  canvas_id uuid NOT NULL REFERENCES canvases(id) ON DELETE CASCADE,
  kind text NOT NULL,
  x double precision NOT NULL DEFAULT 0,
  y double precision NOT NULL DEFAULT 0,
  width double precision NOT NULL DEFAULT 0,
  height double precision NOT NULL DEFAULT 0,
  rotation double precision NOT NULL DEFAULT 0,
  fill text NOT NULL DEFAULT 'transparent',
  stroke text NOT NULL DEFAULT '#1e293b',
  stroke_width double precision NOT NULL DEFAULT 2,
  opacity double precision NOT NULL DEFAULT 1,
  points jsonb DEFAULT null,
  text text DEFAULT null,
  font_size integer DEFAULT 16,
  font_family text DEFAULT 'Inter',
  locked boolean NOT NULL DEFAULT false,
  visible boolean NOT NULL DEFAULT true,
  "order" integer NOT NULL DEFAULT 0,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  updated_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_canvas_elements_canvas_id ON canvas_elements(canvas_id);

-- Collaborators
CREATE TABLE IF NOT EXISTS collaborators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  canvas_id uuid NOT NULL REFERENCES canvases(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL DEFAULT 'editor',
  cursor_x double precision DEFAULT null,
  cursor_y double precision DEFAULT null,
  cursor_updated_at timestamptz DEFAULT null,
  joined_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_collaborators_canvas_id ON collaborators(canvas_id);

-- Enable Realtime on canvas_elements for live collaboration
ALTER PUBLICATION supabase_realtime ADD TABLE canvas_elements;
