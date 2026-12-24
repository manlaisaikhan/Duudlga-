-- Add multi-language support (English + Korean)
CREATE TYPE "Language" AS ENUM ('ENGLISH', 'KOREAN');

ALTER TABLE "User" ADD COLUMN "language" "Language" NOT NULL DEFAULT 'ENGLISH';

ALTER TABLE "Vocabulary" ADD COLUMN "language" "Language" NOT NULL DEFAULT 'ENGLISH';
CREATE INDEX "Vocabulary_language_level_idx" ON "Vocabulary"("language", "level");

ALTER TABLE "Sentence" ADD COLUMN "language" "Language" NOT NULL DEFAULT 'ENGLISH';
CREATE INDEX "Sentence_language_level_idx" ON "Sentence"("language", "level");
