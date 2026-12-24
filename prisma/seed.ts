import { PrismaPg } from "@prisma/adapter-pg";
import { config } from "dotenv";
import { PrismaClient } from "../generated/prisma/client";
import { SEED_WORDS, SEED_SENTENCES } from "../lib/vocab-data";
import { KO_SEED_WORDS, KO_SEED_SENTENCES } from "../lib/ko-data";
import { buildLessonSeeds } from "../lib/lesson-data";

config({ path: [".env.local", ".env"] });

const connectionString = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL тохируулаагүй байна.");
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function main() {
  let words = 0;
  for (const item of SEED_WORDS) {
    await prisma.vocabulary.upsert({
      where: { word: item.word },
      update: {
        translation: item.translation,
        ipa: item.ipa,
        mnPronunciation: item.mnPronunciation,
        definition: item.definition,
        example: item.example,
        exampleTranslation: item.exampleTranslation,
        syllableBreakdown: item.syllableBreakdown,
        stressNote: item.stressNote,
        level: item.level,
        category: item.category,
        language: "ENGLISH",
      },
      create: { ...item, language: "ENGLISH" },
    });
    words++;
  }

  let sentences = 0;
  for (const item of SEED_SENTENCES) {
    await prisma.sentence.upsert({
      where: { text: item.text },
      update: {
        translation: item.translation,
        mnPronunciation: item.mnPronunciation,
        ipa: item.ipa,
        syllableBreakdown: item.syllableBreakdown,
        stressNote: item.stressNote,
        level: item.level,
        category: item.category,
        language: "ENGLISH",
      },
      create: { ...item, language: "ENGLISH" },
    });
    sentences++;
  }

  for (const item of KO_SEED_WORDS) {
    await prisma.vocabulary.upsert({
      where: { word: item.word },
      update: {
        translation: item.translation,
        ipa: null,
        mnPronunciation: item.mnPronunciation,
        definition: item.definition,
        example: item.example,
        exampleTranslation: item.exampleTranslation,
        syllableBreakdown: null,
        stressNote: null,
        level: item.level,
        category: item.category,
        language: "KOREAN",
      },
      create: {
        word: item.word,
        translation: item.translation,
        ipa: null,
        mnPronunciation: item.mnPronunciation,
        definition: item.definition,
        example: item.example,
        exampleTranslation: item.exampleTranslation,
        level: item.level,
        category: item.category,
        language: "KOREAN",
      },
    });
    words++;
  }

  for (const item of KO_SEED_SENTENCES) {
    await prisma.sentence.upsert({
      where: { text: item.text },
      update: {
        translation: item.translation,
        mnPronunciation: item.mnPronunciation,
        ipa: null,
        syllableBreakdown: null,
        stressNote: null,
        level: item.level,
        category: item.category,
        language: "KOREAN",
      },
      create: {
        text: item.text,
        translation: item.translation,
        mnPronunciation: item.mnPronunciation,
        level: item.level,
        category: item.category,
        language: "KOREAN",
      },
    });
    sentences++;
  }

  let lessons = 0;
  for (const item of buildLessonSeeds()) {
    await prisma.lesson.upsert({
      where: { slug: item.slug },
      update: {
        title: item.title,
        description: item.description,
        level: item.level,
        type: item.type,
        language: "ENGLISH",
        order: item.order,
        xp: item.xp,
        exercises: item.exercises as never,
      },
      create: {
        slug: item.slug,
        title: item.title,
        description: item.description,
        level: item.level,
        type: item.type,
        language: "ENGLISH",
        order: item.order,
        xp: item.xp,
        exercises: item.exercises as never,
      },
    });
    lessons++;
  }

  console.log(`Seed дууслаа: ${words} үг, ${sentences} өгүүлбэр, ${lessons} хичээл.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
