/*
# SyncCanvas — RLS Policies

Enables RLS and adds CRUD policies for all three tables.

1. canvases: Owners can CRUD their own canvases; public canvases are readable by all authenticated users.
2. canvas_elements: Owners and editors can CRUD elements; viewers can only read.
3. collaborators: Owners can manage collaborators; users can read/update their own record (for cursor presence).
*/

-- Canvases RLS
ALTER TABLE canvases ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_canvases" ON canvases;
CREATE POLICY "select_own_canvases" ON canvases FOR SELECT
  TO authenticated USING (auth.uid() = owner_id OR is_public = true);

DROP POLICY IF EXISTS "insert_own_canvases" ON canvases;
CREATE POLICY "insert_own_canvases" ON canvases FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "update_own_canvases" ON canvases;
CREATE POLICY "update_own_canvases" ON canvases FOR UPDATE
  TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "delete_own_canvases" ON canvases;
CREATE POLICY "delete_own_canvases" ON canvases FOR DELETE
  TO authenticated USING (auth.uid() = owner_id);

-- Canvas Elements RLS
ALTER TABLE canvas_elements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_canvas_elements" ON canvas_elements;
CREATE POLICY "select_canvas_elements" ON canvas_elements FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM canvases WHERE canvases.id = canvas_elements.canvas_id AND (canvases.owner_id = auth.uid() OR canvases.is_public = true))
    OR EXISTS (SELECT 1 FROM collaborators WHERE collaborators.canvas_id = canvas_elements.canvas_id AND collaborators.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "insert_canvas_elements" ON canvas_elements;
CREATE POLICY "insert_canvas_elements" ON canvas_elements FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM canvases WHERE canvases.id = canvas_elements.canvas_id AND canvases.owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM collaborators WHERE collaborators.canvas_id = canvas_elements.canvas_id AND collaborators.user_id = auth.uid() AND collaborators.role IN ('editor', 'owner'))
  );

DROP POLICY IF EXISTS "update_canvas_elements" ON canvas_elements;
CREATE POLICY "update_canvas_elements" ON canvas_elements FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM canvases WHERE canvases.id = canvas_elements.canvas_id AND canvases.owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM collaborators WHERE collaborators.canvas_id = canvas_elements.canvas_id AND collaborators.user_id = auth.uid() AND collaborators.role IN ('editor', 'owner'))
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM canvases WHERE canvases.id = canvas_elements.canvas_id AND canvases.owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM collaborators WHERE collaborators.canvas_id = canvas_elements.canvas_id AND collaborators.user_id = auth.uid() AND collaborators.role IN ('editor', 'owner'))
  );

DROP POLICY IF EXISTS "delete_canvas_elements" ON canvas_elements;
CREATE POLICY "delete_canvas_elements" ON canvas_elements FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM canvases WHERE canvases.id = canvas_elements.canvas_id AND canvases.owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM collaborators WHERE collaborators.canvas_id = canvas_elements.canvas_id AND collaborators.user_id = auth.uid() AND collaborators.role IN ('editor', 'owner'))
  );

-- Collaborators RLS
ALTER TABLE collaborators ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_collaborators" ON collaborators;
CREATE POLICY "select_collaborators" ON collaborators FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM canvases WHERE canvases.id = collaborators.canvas_id AND canvases.owner_id = auth.uid())
    OR collaborators.user_id = auth.uid()
  );

DROP POLICY IF EXISTS "insert_collaborators" ON collaborators;
CREATE POLICY "insert_collaborators" ON collaborators FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM canvases WHERE canvases.id = collaborators.canvas_id AND canvases.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "update_collaborators" ON collaborators;
CREATE POLICY "update_collaborators" ON collaborators FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM canvases WHERE canvases.id = collaborators.canvas_id AND canvases.owner_id = auth.uid())
    OR collaborators.user_id = auth.uid()
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM canvases WHERE canvases.id = collaborators.canvas_id AND canvases.owner_id = auth.uid())
    OR collaborators.user_id = auth.uid()
  );

DROP POLICY IF EXISTS "delete_collaborators" ON collaborators;
CREATE POLICY "delete_collaborators" ON collaborators FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM canvases WHERE canvases.id = collaborators.canvas_id AND canvases.owner_id = auth.uid())
  );
