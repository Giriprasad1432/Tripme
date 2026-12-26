-- Add composite query indexes and remove redundant User_email_idx (covered by User_email_key)

-- DropIndex
DROP INDEX "public"."User_email_idx";

-- CreateIndex
CREATE INDEX "AIConversation_userId_updatedAt_idx" ON "public"."AIConversation"("userId", "updatedAt");

-- CreateIndex
CREATE INDEX "AIMessage_conversationId_createdAt_idx" ON "public"."AIMessage"("conversationId", "createdAt");

-- CreateIndex
CREATE INDEX "Activity_dayId_orderIndex_idx" ON "public"."Activity"("dayId", "orderIndex");

-- CreateIndex
CREATE INDEX "Expense_tripId_spentAt_idx" ON "public"."Expense"("tripId", "spentAt");

-- CreateIndex
CREATE INDEX "TripInvitation_tripId_status_idx" ON "public"."TripInvitation"("tripId", "status");

-- CreateIndex
CREATE INDEX "TripInvitation_email_status_idx" ON "public"."TripInvitation"("email", "status");
