-- TripMe Supabase PostgreSQL Row Level Security (RLS) Policies
-- Apply this script in Supabase SQL Editor after deploying Prisma migrations.

-- Enable RLS on all application tables
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Trip" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TripMember" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TripDay" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Destination" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Activity" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Expense" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SavedPlace" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AIConversation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AIMessage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TripInvitation" ENABLE ROW LEVEL SECURITY;

-- Helper function: checks if auth.uid() is the trip owner or a member with an allowed role
CREATE OR REPLACE FUNCTION public.has_trip_access(
  target_trip_id TEXT,
  allowed_roles TEXT[] DEFAULT ARRAY['OWNER', 'EDITOR', 'VIEWER']
)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM "Trip" t
    WHERE t.id = target_trip_id
      AND t."ownerId" = auth.uid()::text
  )
  OR EXISTS (
    SELECT 1 FROM "TripMember" tm
    WHERE tm."tripId" = target_trip_id
      AND tm."userId" = auth.uid()::text
      AND tm.role::text = ANY(allowed_roles)
  );
$$;

-- Optional: automatically sync newly registered Supabase Auth users into public."User"
CREATE OR REPLACE FUNCTION public.handle_new_supabase_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public."User" (id, email, name, avatar, "updatedAt")
  VALUES (
    NEW.id::text,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url',
    NOW()
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      name = COALESCE(EXCLUDED.name, public."User".name),
      avatar = COALESCE(EXCLUDED.avatar, public."User".avatar),
      "updatedAt" = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_supabase_user();

-- User policies
DROP POLICY IF EXISTS "Users can view own profile and trip co-travelers" ON "User";
CREATE POLICY "Users can view own profile and trip co-travelers" ON "User"
  FOR SELECT USING (
    id = auth.uid()::text
    OR EXISTS (
      SELECT 1 FROM "TripMember" tm1
      JOIN "TripMember" tm2 ON tm1."tripId" = tm2."tripId"
      WHERE tm1."userId" = auth.uid()::text AND tm2."userId" = "User".id
    )
    OR EXISTS (
      SELECT 1 FROM "Trip" t
      WHERE t."ownerId" = "User".id AND public.has_trip_access(t.id)
    )
  );

DROP POLICY IF EXISTS "Users can update own profile" ON "User";
CREATE POLICY "Users can update own profile" ON "User"
  FOR UPDATE USING (id = auth.uid()::text)
  WITH CHECK (id = auth.uid()::text);

DROP POLICY IF EXISTS "Users can insert own profile" ON "User";
CREATE POLICY "Users can insert own profile" ON "User"
  FOR INSERT WITH CHECK (id = auth.uid()::text);

-- Trip policies
DROP POLICY IF EXISTS "Users can view accessible trips" ON "Trip";
CREATE POLICY "Users can view accessible trips" ON "Trip"
  FOR SELECT USING (public.has_trip_access(id));

DROP POLICY IF EXISTS "Authenticated users can create own trips" ON "Trip";
CREATE POLICY "Authenticated users can create own trips" ON "Trip"
  FOR INSERT WITH CHECK ("ownerId" = auth.uid()::text);

DROP POLICY IF EXISTS "Owners and editors can update trips" ON "Trip";
CREATE POLICY "Owners and editors can update trips" ON "Trip"
  FOR UPDATE USING (public.has_trip_access(id, ARRAY['OWNER', 'EDITOR']))
  WITH CHECK (public.has_trip_access(id, ARRAY['OWNER', 'EDITOR']));

DROP POLICY IF EXISTS "Only owners can delete trips" ON "Trip";
CREATE POLICY "Only owners can delete trips" ON "Trip"
  FOR DELETE USING ("ownerId" = auth.uid()::text);

-- TripMember policies
DROP POLICY IF EXISTS "Members can view trip roster" ON "TripMember";
CREATE POLICY "Members can view trip roster" ON "TripMember"
  FOR SELECT USING (public.has_trip_access("tripId"));

DROP POLICY IF EXISTS "Owners can manage trip members" ON "TripMember";
CREATE POLICY "Owners can manage trip members" ON "TripMember"
  FOR ALL USING (public.has_trip_access("tripId", ARRAY['OWNER']))
  WITH CHECK (public.has_trip_access("tripId", ARRAY['OWNER']));

-- TripDay policies
DROP POLICY IF EXISTS "Members can view trip days" ON "TripDay";
CREATE POLICY "Members can view trip days" ON "TripDay"
  FOR SELECT USING (public.has_trip_access("tripId"));

DROP POLICY IF EXISTS "Owners and editors can manage trip days" ON "TripDay";
CREATE POLICY "Owners and editors can manage trip days" ON "TripDay"
  FOR ALL USING (public.has_trip_access("tripId", ARRAY['OWNER', 'EDITOR']))
  WITH CHECK (public.has_trip_access("tripId", ARRAY['OWNER', 'EDITOR']));

-- Destination policies
DROP POLICY IF EXISTS "Members can view destinations" ON "Destination";
CREATE POLICY "Members can view destinations" ON "Destination"
  FOR SELECT USING (public.has_trip_access("tripId"));

DROP POLICY IF EXISTS "Owners and editors can manage destinations" ON "Destination";
CREATE POLICY "Owners and editors can manage destinations" ON "Destination"
  FOR ALL USING (public.has_trip_access("tripId", ARRAY['OWNER', 'EDITOR']))
  WITH CHECK (public.has_trip_access("tripId", ARRAY['OWNER', 'EDITOR']));

-- Activity policies
DROP POLICY IF EXISTS "Members can view activities" ON "Activity";
CREATE POLICY "Members can view activities" ON "Activity"
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM "TripDay" td
      WHERE td.id = "Activity"."dayId" AND public.has_trip_access(td."tripId")
    )
  );

DROP POLICY IF EXISTS "Owners and editors can manage activities" ON "Activity";
CREATE POLICY "Owners and editors can manage activities" ON "Activity"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM "TripDay" td
      WHERE td.id = "Activity"."dayId" AND public.has_trip_access(td."tripId", ARRAY['OWNER', 'EDITOR'])
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "TripDay" td
      WHERE td.id = "Activity"."dayId" AND public.has_trip_access(td."tripId", ARRAY['OWNER', 'EDITOR'])
    )
  );

-- Expense policies
DROP POLICY IF EXISTS "Members can view expenses" ON "Expense";
CREATE POLICY "Members can view expenses" ON "Expense"
  FOR SELECT USING (public.has_trip_access("tripId"));

DROP POLICY IF EXISTS "Owners and editors can manage expenses" ON "Expense";
CREATE POLICY "Owners and editors can manage expenses" ON "Expense"
  FOR ALL USING (public.has_trip_access("tripId", ARRAY['OWNER', 'EDITOR']))
  WITH CHECK (public.has_trip_access("tripId", ARRAY['OWNER', 'EDITOR']));

-- SavedPlace policies
DROP POLICY IF EXISTS "Users manage own saved places" ON "SavedPlace";
CREATE POLICY "Users manage own saved places" ON "SavedPlace"
  FOR ALL USING ("userId" = auth.uid()::text)
  WITH CHECK ("userId" = auth.uid()::text);

-- AIConversation & AIMessage policies
DROP POLICY IF EXISTS "Users manage own AI conversations" ON "AIConversation";
CREATE POLICY "Users manage own AI conversations" ON "AIConversation"
  FOR ALL USING ("userId" = auth.uid()::text)
  WITH CHECK ("userId" = auth.uid()::text);

DROP POLICY IF EXISTS "Users manage own AI messages" ON "AIMessage";
CREATE POLICY "Users manage own AI messages" ON "AIMessage"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM "AIConversation" c
      WHERE c.id = "AIMessage"."conversationId" AND c."userId" = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "AIConversation" c
      WHERE c.id = "AIMessage"."conversationId" AND c."userId" = auth.uid()::text
    )
  );

-- TripInvitation policies
DROP POLICY IF EXISTS "Trip members and invitees can view invitations" ON "TripInvitation";
CREATE POLICY "Trip members and invitees can view invitations" ON "TripInvitation"
  FOR SELECT USING (
    public.has_trip_access("tripId")
    OR LOWER(email) = LOWER((SELECT email FROM "User" WHERE id = auth.uid()::text))
  );

DROP POLICY IF EXISTS "Owners and editors can create invitations" ON "TripInvitation";
CREATE POLICY "Owners and editors can create invitations" ON "TripInvitation"
  FOR INSERT WITH CHECK (public.has_trip_access("tripId", ARRAY['OWNER', 'EDITOR']));

DROP POLICY IF EXISTS "Invitees and owners can update invitations" ON "TripInvitation";
CREATE POLICY "Invitees and owners can update invitations" ON "TripInvitation"
  FOR UPDATE USING (
    public.has_trip_access("tripId", ARRAY['OWNER'])
    OR LOWER(email) = LOWER((SELECT email FROM "User" WHERE id = auth.uid()::text))
  )
  WITH CHECK (
    public.has_trip_access("tripId", ARRAY['OWNER'])
    OR LOWER(email) = LOWER((SELECT email FROM "User" WHERE id = auth.uid()::text))
  );

DROP POLICY IF EXISTS "Owners and editors can revoke invitations" ON "TripInvitation";
CREATE POLICY "Owners and editors can revoke invitations" ON "TripInvitation"
  FOR DELETE USING (public.has_trip_access("tripId", ARRAY['OWNER', 'EDITOR']));
