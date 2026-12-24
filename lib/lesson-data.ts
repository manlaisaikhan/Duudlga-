import { SEED_WORDS, SEED_SENTENCES, type SeedLevel } from "./vocab-data";
import type { LessonExercise } from "./lesson-types";

export type LessonSeed = {
  slug: string;
  title: string;
  description: string;
  level: SeedLevel;
  type: "VOCABULARY" | "PRONUNCIATION" | "LISTENING" | "SPEAKING" | "GRAMMAR" | "DAILY_CONVERSATION";
  order: number;
  xp: number;
  exercises: LessonExercise[];
};

type GrammarItem = { sentence: string; choices: string[]; answer: number; explanationMn: string };
type PhraseItem = { en: string; mn: string };
type SpeakItem = { text: string; translation: string; tip?: string };

const GRAMMAR: Record<SeedLevel, GrammarItem[]> = {
  A1: [
    { sentence: "She ___ a student.", choices: ["is", "are", "am"], answer: 0, explanationMn: "he / she / it → is." },
    { sentence: "I ___ coffee every morning.", choices: ["drink", "drinks", "drinking"], answer: 0, explanationMn: "I, you, we, they → үйл үг хэврээр." },
    { sentence: "This ___ my book.", choices: ["is", "are", "am"], answer: 0, explanationMn: "this (ганц) → is." },
  ],
  A2: [
    { sentence: "Yesterday I ___ to the market.", choices: ["went", "go", "gone"], answer: 0, explanationMn: "Yesterday → өнгөрсөн цаг: went." },
    { sentence: "She is ___ than her sister.", choices: ["taller", "tall", "tallest"], answer: 0, explanationMn: "Харьцуулахдаа -er + than." },
    { sentence: "There ___ two cats in the garden.", choices: ["are", "is", "was"], answer: 0, explanationMn: "Олон тоо (two cats) → are." },
  ],
  B1: [
    { sentence: "I have ___ here since 2020.", choices: ["lived", "living", "live"], answer: 0, explanationMn: "have + past participle (Present Perfect)." },
    { sentence: "If it ___ tomorrow, we will stay at home.", choices: ["rains", "will rain", "rained"], answer: 0, explanationMn: "If + present simple, үндсэн өгүүлбэрт will." },
    { sentence: "The report ___ by the team last week.", choices: ["was written", "wrote", "is writing"], answer: 0, explanationMn: "Passive past: was/were + past participle." },
  ],
  B2: [
    { sentence: "By the time we arrived, the film ___ already.", choices: ["had started", "has started", "started"], answer: 0, explanationMn: "Past Perfect: had + past participle." },
    { sentence: "She suggested ___ a new plan.", choices: ["making", "to make", "make"], answer: 0, explanationMn: "suggest + verb-ing." },
    { sentence: "I wish I ___ more time to prepare.", choices: ["had", "have", "will have"], answer: 0, explanationMn: "I wish + past simple (одоогийн хүсэл)." },
  ],
  C1: [
    { sentence: "Not only ___ the exam, but she also won a scholarship.", choices: ["did she pass", "she passed", "she did pass"], answer: 0, explanationMn: "«Not only» өгүүлбэрийн эхэнд орвол үг сэлгэгдэнэ (inversion)." },
    { sentence: "The proposal, ___ was submitted last week, needs revision.", choices: ["which", "that", "what"], answer: 0, explanationMn: "Тайлбарлагч relative clause → which." },
    { sentence: "Had we left earlier, we ___ the traffic.", choices: ["would have avoided", "would avoid", "will avoid"], answer: 0, explanationMn: "Third conditional: had + p.p., would have + p.p." },
  ],
  C2: [
    { sentence: "The findings are consistent ___ previous research.", choices: ["with", "to", "of"], answer: 0, explanationMn: "consistent with — тогтсон хэллэг." },
    { sentence: "Little ___ that the decision would change his life.", choices: ["did he know", "he knew", "he did know"], answer: 0, explanationMn: "«Little» үгээр эхэлсэн өгүүлбэрт inversion." },
    { sentence: "It is imperative that he ___ the deadline.", choices: ["meet", "meets", "met"], answer: 0, explanationMn: "«imperative that»-ийн дараа subjunctive: үйл үгийн үндсэн хэлбэр." },
  ],
};

const PHRASES: Record<SeedLevel, PhraseItem[]> = {
  A1: [
    { en: "How are you today?", mn: "Өнөөдөр чи ямар байна?" },
    { en: "Thank you very much.", mn: "Маш их баярлалаа." },
  ],
  A2: [
    { en: "Can you help me, please?", mn: "Та надад туслах уу?" },
    { en: "I would like a cup of tea.", mn: "Би нэг аяга цай авахыг хүсэж байна." },
  ],
  B1: [
    { en: "Could you tell me how to get there?", mn: "Тэр газар руу хэрхэн очихыг хэлж өгөөч?" },
    { en: "I am looking forward to meeting you.", mn: "Тантай уулзахыг тэсэн ядан хүлээж байна." },
  ],
  B2: [
    { en: "I would appreciate it if you could send the details.", mn: "Дэлгэрэнгүй мэдээллийг илгээж өгвөл талархах болно." },
    { en: "Although the plan was risky, we decided to proceed.", mn: "Төлөвлөгөө эрсдэлтэй байсан ч бид үргэлжлүүлэхээр шийдсэн." },
  ],
  C1: [
    { en: "The extent to which technology shapes our habits is often underestimated.", mn: "Технологи бидний дадал зуршлыг хэр зэрэг тодорхойлдог нь ихэвчлэн дутуу үнэлэгддэг." },
    { en: "Should you require further assistance, do not hesitate to contact us.", mn: "Танд нэмэлт тусламж хэрэгтэй бол бидэнтэй холбогдохыг хүсэхгүй байна уу." },
  ],
  C2: [
    { en: "Not until the results were published did the public understand the impact.", mn: "Үр дүн нийтлэгдсэний дараа л олон нийт нөлөөг ойлгосон." },
    { en: "The proposal, albeit ambitious, lacks a clear implementation timeline.", mn: "Санал эрмэлзэлтэй ч тодорхой хэрэгжүүлэх хугацааны төлөвлөгөө дутагдаж байна." },
  ],
};

const SPEAKING: Record<SeedLevel, SpeakItem[]> = {
  A1: [{ text: "I am learning English because I want to travel.", translation: "Би аялахыг хүсдэг учраас англи хэл сурч байна.", tip: "Удаан, тодорхой хэлээрэй." }],
  A2: [{ text: "Every morning I drink tea and read a little English.", translation: "Өглөө бүр би цай ууж, бага зэрэг англи хэл уншдаг." }],
  B1: [{ text: "In my free time I usually watch movies to improve my listening.", translation: "Чөлөөт цагаараа би сонсголоо сайжруулахын тулд ихэвчлэн кино үздэг." }],
  B2: [{ text: "Technology has changed the way we communicate with each other.", translation: "Технологи бидний харилцах аргыг өөрчилсөн.", tip: "«changed the way» хэсгийг холбоод хэлээрэй." }],
  C1: [{ text: "Although the topic is complex, I try to explain my opinion clearly.", translation: "Сэдэв нарийн ч би саналаа тодорхой тайлбарлахыг хичээдэг." }],
  C2: [{ text: "Had I known about this opportunity earlier, I would have applied immediately.", translation: "Энэ боломжийн талаар эрт мэдсэн бол би тэр даруй хүсэлтээ өгөх байсан.", tip: "«Had I known» ба «would have applied»-ыг жигд холбоорой." }],
};

const VOCAB_TITLES: Record<SeedLevel, string> = {
  A1: "Анхан шатны үгс",
  A2: "Өдөр тутмын үгс",
  B1: "Дунд шатны үгс",
  B2: "Дээд дунд шатны үгс",
  C1: "Ахисан шатны үгс",
  C2: "Эзэмшсэн шатны үгс",
};

function withChoices(correct: string, distractors: string[], seed: number): { choices: string[]; answer: number } {
  const unique: string[] = [];
  for (const item of distractors) {
    if (item !== correct && !unique.includes(item)) unique.push(item);
    if (unique.length === 3) break;
  }
  const all = [correct, ...unique];
  const answer = seed % all.length;
  const choices = [...all];
  if (answer !== 0) {
    [choices[0], choices[answer]] = [choices[answer], choices[0]];
  }
  return { choices, answer };
}

/** Builds 6 lessons for each CEFR level from the seeded English words/sentences. */
export function buildLessonSeeds(): LessonSeed[] {
  const lessons: LessonSeed[] = [];
  const allTranslations = SEED_WORDS.map((w) => w.translation);
  const allPhraseTranslations = Object.values(PHRASES).flatMap((list) => list.map((p) => p.mn));

  const levels: SeedLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

  for (const level of levels) {
    const words = SEED_WORDS.filter((w) => w.level === level);
    const sentences = SEED_SENTENCES.filter((s) => s.level === level);
    const phrases = PHRASES[level];
    const grammar = GRAMMAR[level];
    const speaking = SPEAKING[level];

    // 1. Vocabulary lesson
    const vocabExercises: LessonExercise[] = words.slice(0, 5).map((w, i) => {
      const distractors = words.filter((x) => x.word !== w.word).map((x) => x.translation);
      const fallback = allTranslations.filter((t) => t !== w.translation);
      const { choices, answer } = withChoices(w.translation, [...distractors, ...fallback], i + 1);
      return {
        kind: "vocab",
        prompt: w.word,
        translation: w.translation,
        choices,
        answer,
        example: w.example,
        exampleMn: w.exampleTranslation,
      };
    });

    lessons.push({
      slug: `${level.toLowerCase()}-vocabulary`,
      title: `${level} · ${VOCAB_TITLES[level]}`,
      description: "Түвшний үгсийг монгол утгатай нь тааруулж цээжлээрэй.",
      level,
      type: "VOCABULARY",
      order: 1,
      xp: 20,
      exercises: vocabExercises,
    });

    // 2. Listening lesson
    const listenWords = words.slice(3, 7).length ? words.slice(3, 7) : words.slice(0, 4);
    const listenExercises: LessonExercise[] = listenWords.map((w, i) => {
      const distractors = words.filter((x) => x.word !== w.word).map((x) => x.translation);
      const fallback = allTranslations.filter((t) => t !== w.translation);
      const { choices, answer } = withChoices(w.translation, [...distractors, ...fallback], i + 2);
      return {
        kind: "listening",
        audio: w.word,
        question: "Сонсоод зөв утгыг сонгоно уу",
        choices,
        answer,
        translation: w.translation,
      };
    });

    lessons.push({
      slug: `${level.toLowerCase()}-listening`,
      title: `${level} · Сонсгол`,
      description: "Үгийг сонсоод монгол утгыг нь таньж сур.",
      level,
      type: "LISTENING",
      order: 2,
      xp: 20,
      exercises: listenExercises,
    });

    // 3. Pronunciation lesson
    const pronItems: LessonExercise[] = [];
    for (const w of words.slice(0, 2)) {
      pronItems.push({ kind: "pronunciation", text: w.word, translation: w.translation });
    }
    if (sentences[0]) {
      pronItems.push({ kind: "pronunciation", text: sentences[0].text, translation: sentences[0].translation });
    } else if (words[2]) {
      pronItems.push({ kind: "pronunciation", text: words[2].word, translation: words[2].translation });
    }

    lessons.push({
      slug: `${level.toLowerCase()}-pronunciation`,
      title: `${level} · Дуудлага`,
      description: "Зөвийг сонсоод, микрофоноор давтаж оноо ав.",
      level,
      type: "PRONUNCIATION",
      order: 3,
      xp: 25,
      exercises: pronItems,
    });

    // 4. Grammar lesson
    const grammarExercises: LessonExercise[] = grammar.map((g) => ({
      kind: "grammar",
      sentence: g.sentence,
      choices: g.choices,
      answer: g.answer,
      explanationMn: g.explanationMn,
    }));

    lessons.push({
      slug: `${level.toLowerCase()}-grammar`,
      title: `${level} · Дүрэм`,
      description: "Түвшинд тохирсон гол дүрмүүдийг жишээ өгүүлбэрээр давт.",
      level,
      type: "GRAMMAR",
      order: 4,
      xp: 20,
      exercises: grammarExercises,
    });

    // 5. Speaking lesson
    const speakingExercises: LessonExercise[] = [];
    if (sentences[0]) {
      speakingExercises.push({
        kind: "speaking",
        text: sentences[0].text,
        translation: sentences[0].translation,
        tip: sentences[0].stressNote,
      });
    }
    for (const item of speaking) {
      speakingExercises.push({ kind: "speaking", text: item.text, translation: item.translation, tip: item.tip });
    }

    lessons.push({
      slug: `${level.toLowerCase()}-speaking`,
      title: `${level} · Яриа`,
      description: "Өгүүлбэрийг чанга, тод хэлж, AI үнэлгээ ав.",
      level,
      type: "SPEAKING",
      order: 5,
      xp: 25,
      exercises: speakingExercises,
    });

    // 6. Daily conversation lesson
    const phrase = phrases[0];
    const second = phrases[1];
    const word = words[0];
    const { choices: dailyChoices, answer: dailyAnswer } = withChoices(
      second.mn,
      [...phrases.map((p) => p.mn), ...allPhraseTranslations],
      1,
    );
    const dailyExercises: LessonExercise[] = [
      {
        kind: "order",
        words: phrase.en.replace(/[?.!,]/g, "").split(/\s+/),
        answer: phrase.en,
        translation: phrase.mn,
      },
      {
        kind: "vocab",
        prompt: second.en,
        translation: second.mn,
        choices: dailyChoices,
        answer: dailyAnswer,
      },
      {
        kind: "speaking",
        text: phrase.en,
        translation: phrase.mn,
        tip: "Энэ хэллэгийг бодит ярианд ашиглаарай.",
      },
      {
        kind: "listening",
        audio: word.word,
        question: "Сонсоод зөв утгыг сонгоно уу",
        choices: withChoices(
          word.translation,
          [...allTranslations.filter((t) => t !== word.translation)],
          2,
        ).choices,
        answer: withChoices(
          word.translation,
          [...allTranslations.filter((t) => t !== word.translation)],
          2,
        ).answer,
        translation: word.translation,
      },
    ];

    lessons.push({
      slug: `${level.toLowerCase()}-daily-conversation`,
      title: `${level} · Өдөр тутмын яриа`,
      description: "Өдөр тутмын хэллэгээр өгүүлбэр зохиож, чанга хэлж дадлагаж.",
      level,
      type: "DAILY_CONVERSATION",
      order: 6,
      xp: 30,
      exercises: dailyExercises,
    });
  }

  return lessons;
}
