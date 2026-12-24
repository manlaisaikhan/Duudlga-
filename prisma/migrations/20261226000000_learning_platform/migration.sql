-- Learning platform: conversation modes, personal words, lessons, speaking time
CREATE TYPE "ConversationMode" AS ENUM ('DAILY', 'FREE_TALK', 'JOB_INTERVIEW', 'TRAVEL', 'BUSINESS', 'IELTS');
CREATE TYPE "LessonType" AS ENUM ('VOCABULARY', 'PRONUNCIATION', 'LISTENING', 'SPEAKING', 'GRAMMAR', 'DAILY_CONVERSATION');

ALTER TABLE "Conversation" ADD COLUMN "mode" "ConversationMode" NOT NULL DEFAULT 'DAILY';
ALTER TABLE "PracticeHistory" ADD COLUMN "durationMs" INTEGER;

CREATE TABLE "PersonalWord" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "word" TEXT NOT NULL,
    "translation" TEXT NOT NULL,
    "definition" TEXT,
    "example" TEXT,
    "exampleTranslation" TEXT,
    "ipa" TEXT,
    "source" TEXT NOT NULL DEFAULT 'manual',
    "learned" BOOLEAN NOT NULL DEFAULT false,
    "favorite" BOOLEAN NOT NULL DEFAULT false,
    "needsReview" BOOLEAN NOT NULL DEFAULT false,
    "bestScore" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PersonalWord_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Lesson" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "level" "CefrLevel" NOT NULL,
    "type" "LessonType" NOT NULL,
    "language" "Language" NOT NULL DEFAULT 'ENGLISH',
    "order" INTEGER NOT NULL,
    "xp" INTEGER NOT NULL DEFAULT 20,
    "exercises" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Lesson_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LessonProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "lessonId" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "xpEarned" INTEGER NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LessonProgress_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PersonalWord_userId_word_key" ON "PersonalWord"("userId", "word");
CREATE INDEX "PersonalWord_userId_createdAt_idx" ON "PersonalWord"("userId", "createdAt");
CREATE UNIQUE INDEX "Lesson_slug_key" ON "Lesson"("slug");
CREATE INDEX "Lesson_language_level_order_idx" ON "Lesson"("language", "level", "order");
CREATE UNIQUE INDEX "LessonProgress_userId_lessonId_key" ON "LessonProgress"("userId", "lessonId");
CREATE INDEX "LessonProgress_userId_idx" ON "LessonProgress"("userId");

ALTER TABLE "PersonalWord" ADD CONSTRAINT "PersonalWord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LessonProgress" ADD CONSTRAINT "LessonProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LessonProgress" ADD CONSTRAINT "LessonProgress_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;
