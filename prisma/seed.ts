import { PrismaPg } from "@prisma/adapter-pg";
import { config } from "dotenv";
import { PrismaClient } from "../generated/prisma/client";
import { SEED_WORDS, SEED_SENTENCES } from "../lib/vocab-data";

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
      },
      create: item,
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
      },
      create: item,
    });
    sentences++;
  }

  console.log(`Seed дууслаа: ${words} үг, ${sentences} өгүүлбэр.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
