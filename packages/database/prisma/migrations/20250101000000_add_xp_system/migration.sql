-- AlterTable
ALTER TABLE "users" ADD COLUMN     "level" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "xp" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "achievements" ADD COLUMN     "xp_reward" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "study_sessions_user_id_idx" ON "study_sessions"("user_id");

-- CreateIndex
CREATE INDEX "study_sessions_date_idx" ON "study_sessions"("date");

-- CreateIndex
CREATE INDEX "study_sessions_user_id_date_idx" ON "study_sessions"("user_id", "date");

-- CreateIndex
CREATE INDEX "study_sessions_created_at_idx" ON "study_sessions"("created_at");

-- CreateIndex
CREATE INDEX "spaced_reviews_user_id_idx" ON "spaced_reviews"("user_id");

-- CreateIndex
CREATE INDEX "spaced_reviews_next_review_idx" ON "spaced_reviews"("next_review");

-- CreateIndex
CREATE INDEX "spaced_reviews_user_id_next_review_idx" ON "spaced_reviews"("user_id", "next_review");

-- CreateIndex
CREATE INDEX "spaced_reviews_mastery_level_idx" ON "spaced_reviews"("mastery_level");

-- CreateIndex
CREATE INDEX "spaced_reviews_subject_type_idx" ON "spaced_reviews"("subject_type");

-- CreateIndex
CREATE INDEX "achievements_user_id_idx" ON "achievements"("user_id");

-- CreateIndex
CREATE INDEX "achievements_earned_at_idx" ON "achievements"("earned_at");

-- CreateIndex
CREATE INDEX "achievements_badge_type_idx" ON "achievements"("badge_type");

-- CreateIndex
CREATE INDEX "achievements_user_id_earned_at_idx" ON "achievements"("user_id", "earned_at");