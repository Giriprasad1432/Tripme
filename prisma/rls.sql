-- TripMe Supabase PostgreSQL Row Level Security (RLS) Policies
-- Apply this script in Supabase SQL Editor after pushing the Prisma schema.

-- Enable RLS on all tables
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

-- Helper function: checks if auth.uid() has access to a given trip
CREATE OR REPLACE FUNCTION public.has_trip_access(target_trip_id TEXT, allowed_roles TEXT[] DEFAULT ARRAY['OWNER', 'EDITOR', 'VIEWER'])
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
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

-- User policies
CREATE POLICY "Users can view own profile and trip co-travelers" ON "User"
  FOR SELECT USING (
    id = auth.uid()::text
    OR EXISTS (
      SELECT 1 FROM "TripMember" tm1
      JOIN "TripMember" tm2 ON tm1."tripId" = tm2."tripId"
      WHERE tm1."userId" = auth.uid()::text AND tm2."userId" = "User".id
    )
  );

CREATE POLICY "Users can update own profile" ON "User"
  FOR UPDATE USING (id = auth.uid()::text);

CREATE POLICY "Users can insert own profile" ON "User"
  FOR INSERT WITH CHECK (id = auth.uid()::text);

-- Trip policies
CREATE POLICY "Users can view accessible trips" ON "Trip"
  FOR SELECT USING (public.has_trip_access(id));

CREATE POLICY "Authenticated users can create own trips" ON "Trip"
  FOR INSERT WITH CHECK ("ownerId" = auth.uid()::text);

CREATE POLICY "Owners and editors can update trips" ON "Trip"
  FOR UPDATE USING (public.has_trip_access(id, ARRAY['OWNER', 'EDITOR']));

CREATE POLICY "Only owners can delete trips" ON "Trip"
  FOR DELETE USING ("ownerId" = auth.uid()::text);

-- TripMember policies
CREATE POLICY "Members can view trip roster" ON "TripMember"
  FOR SELECT USING (public.has_trip_access("tripId"));

CREATE POLICY "Owners can manage trip members" ON "TripMember"
  FOR ALL USING (public.has_trip_access("tripId", ARRAY['OWNER']));

-- TripDay policies
CREATE POLICY "Members can view trip days" ON "TripDay"
  FOR SELECT USING (public.has_trip_access("tripId"));

CREATE POLICY "Owners and editors can manage trip days" ON "TripDay"
  FOR ALL USING (public.has_trip_access("tripId", ARRAY['OWNER', 'EDITOR']));

-- Destination policies
CREATE POLICY "Members can view destinations" ON "Destination"
  FOR SELECT USING (public.has_trip_access("tripId"));

CREATE POLICY "Owners and editors can manage destinations" ON "Destination"
  FOR ALL USING (public.has_trip_access("tripId", ARRAY['OWNER', 'EDITOR']));

-- Activity policies
CREATE POLICY "Members can view activities" ON "Activity"
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM "TripDay" td
      WHERE td.id = "Activity"."dayId" AND public.has_trip_access(td."tripId")
    )
  );

CREATE POLICY "Owners and editors can manage activities" ON "Activity"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM "TripDay" td
      WHERE td.id = "Activity"."dayId" AND public.has_trip_access(td."tripId", ARRAY['OWNER', 'EDITOR'])
    )
  );

-- Expense policies
CREATE POLICY "Members can view expenses" ON "Expense"
  FOR SELECT USING (public.has_trip_access("tripId"));

CREATE POLICY "Owners and editors can manage expenses" ON "Expense"
  FOR ALL USING (public.has_trip_access("tripId", ARRAY['OWNER', 'EDITOR']));

-- SavedPlace policies
CREATE POLICY "Users manage own saved places" ON "SavedPlace"
  FOR ALL USING ("userId" = auth.uid()::text)
  WITH CHECK ("userId" = auth.uid()::text);

-- AIConversation & AIMessage policies
CREATE POLICY "Users manage own AI conversations" ON "AIConversation"
  FOR ALL USING ("userId" = auth.uid()::text)
  WITH CHECK ("userId" = auth.uid()::text);

CREATE POLICY "Users manage own AI messages" ON "AIMessage"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM "AIConversation" c
      WHERE c.id = "AIMessage"."conversationId" AND c."userId" = auth.uid()::text
    )
  );

-- TripInvitation policies
CREATE POLICY "Trip members and invitees can view invitations" ON "TripInvitation"
  FOR SELECT USING (
    public.has_trip_access("tripId")
    OR LOWER(email) = LOWER((SELECT email FROM "User" WHERE id = auth.uid()::text))
  );

CREATE POLICY "Owners and editors can create invitations" ON "TripInvitation"
  FOR INSERT WITH CHECK (public.has_trip_access("tripId", ARRAY['OWNER', 'EDITOR']));

CREATE POLICY "Invitees and owners can update invitations" ON "TripInvitation"
  FOR UPDATE USING (
    public.has_trip_access("tripId", ARRAY['OWNER'])
    OR LOWER(email) = LOWER((SELECT email FROM "User" WHERE id = auth.uid()::text))
  );
