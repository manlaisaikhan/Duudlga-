import type { Category, Level, Word } from "./types";

export const LEVELS: { id: Level; name: string; cefr: string; desc: string }[] = [
  { id: "beginner", name: "Beginner", cefr: "A1 – A2", desc: "Энгийн үг, өдөр тутмын яриа" },
  { id: "intermediate", name: "Intermediate", cefr: "B1 – B2", desc: "Урт үг, өгүүлбэр, харилцан яриа" },
  { id: "advanced", name: "Advanced", cefr: "C1 – C2", desc: "Хүнд үг, академик болон мэргэжлийн яриа" },
  { id: "custom", name: "Custom", cefr: "Өөрөө", desc: "Өөрийн үгээр дасгал хийх" },
];

export const CATEGORIES: { id: Category; name: string; desc: string }[] = [
  { id: "daily", name: "Daily Words", desc: "Өдөр тутмын үгс" },
  { id: "conversation", name: "Conversation", desc: "Ярианы хэл" },
  { id: "business", name: "Business English", desc: "Бизнесийн үгс" },
  { id: "academic", name: "Academic English", desc: "IELTS, академик үгс" },
];

export const WORDS: Word[] = [
  // Beginner · Daily
  { id: "b-d-1", text: "hello", ipa: "/həˈloʊ/", mn: "сайн уу", example: "Hello, how are you?", level: "beginner", category: "daily", tip: "hə-LOH. Хоёр дахь үе дээр онцлоно." },
  { id: "b-d-2", text: "water", ipa: "/ˈwɔːtər/", mn: "ус", example: "I drink water.", level: "beginner", category: "daily", tip: "WO-tur. 't' авиа бараг 'd' шиг зөөлөн." },
  { id: "b-d-3", text: "book", ipa: "/bʊk/", mn: "ном", example: "This is my book.", level: "beginner", category: "daily", tip: "Богино 'u': 'бук', 'бүүк' биш." },
  { id: "b-d-4", text: "house", ipa: "/haʊs/", mn: "байшин", example: "My house is small.", level: "beginner", category: "daily", tip: "'ou' нь 'ау' гэж дуугарна." },
  { id: "b-d-5", text: "friend", ipa: "/frend/", mn: "найз", example: "She is my friend.", level: "beginner", category: "daily", tip: "'ie' нь богино 'e'." },
  { id: "b-d-6", text: "school", ipa: "/skuːl/", mn: "сургууль", example: "I go to school.", level: "beginner", category: "daily", tip: "'sk' хоёрыг холбож хэлнэ, хооронд нь эгшиг нэмэхгүй." },
  { id: "b-d-7", text: "food", ipa: "/fuːd/", mn: "хоол", example: "The food is good.", level: "beginner", category: "daily", tip: "Урт 'уу' авиа." },
  { id: "b-d-8", text: "morning", ipa: "/ˈmɔːrnɪŋ/", mn: "өглөө", example: "Good morning!", level: "beginner", category: "daily", tip: "Төгсгөлийн 'g' дуугарна." },

  // Beginner · Conversation
  { id: "b-c-1", text: "thanks", ipa: "/θæŋks/", mn: "баярлалаа", example: "Thanks a lot.", level: "beginner", category: "conversation", tip: "'th': хэлний үзүүр шүдэн дээр гарна." },
  { id: "b-c-2", text: "sorry", ipa: "/ˈsɑːri/", mn: "уучлаарай", example: "Sorry, I am late.", level: "beginner", category: "conversation", tip: "Эхний үе дээр онцлоно." },
  { id: "b-c-3", text: "please", ipa: "/pliːz/", mn: "гуйя", example: "Please help me.", level: "beginner", category: "conversation", tip: "'s' нь 'з' гэж дуугарна." },
  { id: "b-c-4", text: "excuse me", ipa: "/ɪkˈskjuːz miː/", mn: "уучлаарай (анхаарал татах)", example: "Excuse me, where is the bank?", level: "beginner", category: "conversation", tip: "ik-SKYOOZ mee. Гол онцлол 'skjuːz' дээр." },
  { id: "b-c-5", text: "welcome", ipa: "/ˈwelkəm/", mn: "тавтай морил", example: "Welcome to Mongolia.", level: "beginner", category: "conversation" },
  { id: "b-c-6", text: "goodbye", ipa: "/ɡʊdˈbaɪ/", mn: "баяртай", example: "Goodbye, see you tomorrow.", level: "beginner", category: "conversation", tip: "Онцлол хоёр дахь үе дээр: good-BYE." },
  { id: "b-c-7", text: "yes", ipa: "/jes/", mn: "тийм", example: "Yes, I do.", level: "beginner", category: "conversation" },
  { id: "b-c-8", text: "no", ipa: "/noʊ/", mn: "үгүй", example: "No, thank you.", level: "beginner", category: "conversation", tip: "'o' нь 'оу' гэж дуугарна." },

  // Beginner · Business
  { id: "b-b-1", text: "job", ipa: "/dʒɑːb/", mn: "ажил", example: "I like my job.", level: "beginner", category: "business", tip: "'j' нь 'ж'." },
  { id: "b-b-2", text: "office", ipa: "/ˈɔːfɪs/", mn: "оффис", example: "The office is open.", level: "beginner", category: "business" },
  { id: "b-b-3", text: "email", ipa: "/ˈiːmeɪl/", mn: "имэйл", example: "Send me an email.", level: "beginner", category: "business", tip: "EE-mayl." },
  { id: "b-b-4", text: "customer", ipa: "/ˈkʌstəmər/", mn: "харилцагч", example: "The customer is happy.", level: "beginner", category: "business" },

  // Beginner · Academic
  { id: "b-a-1", text: "number", ipa: "/ˈnʌmbər/", mn: "тоо", example: "Write the number.", level: "beginner", category: "academic" },
  { id: "b-a-2", text: "question", ipa: "/ˈkwestʃən/", mn: "асуулт", example: "I have a question.", level: "beginner", category: "academic", tip: "KWES-chun. 'ti' нь 'ч' болно." },
  { id: "b-a-3", text: "answer", ipa: "/ˈænsər/", mn: "хариулт", example: "This is the answer.", level: "beginner", category: "academic", tip: "'w' дуугардаггүй: AN-ser." },
  { id: "b-a-4", text: "example", ipa: "/ɪɡˈzæmpəl/", mn: "жишээ", example: "Give me an example.", level: "beginner", category: "academic" },

  // Intermediate · Daily
  { id: "i-d-1", text: "comfortable", ipa: "/ˈkʌmftəbəl/", mn: "тав тухтай", example: "This chair is comfortable.", level: "intermediate", category: "daily", tip: "KUMF-tuh-bul. Дунд үе унана: 'for' биш, 'f'." },
  { id: "i-d-2", text: "breakfast", ipa: "/ˈbrekfəst/", mn: "өглөөний цай", example: "I eat breakfast at seven.", level: "intermediate", category: "daily" },
  { id: "i-d-3", text: "vegetable", ipa: "/ˈvedʒtəbəl/", mn: "ногоо", example: "Eat more vegetables.", level: "intermediate", category: "daily", tip: "VEJ-tuh-bul. Гурван үе." },
  { id: "i-d-4", text: "schedule", ipa: "/ˈskedʒuːl/", mn: "хуваарь", example: "Check your schedule.", level: "intermediate", category: "daily", tip: "SKEJ-ool." },
  { id: "i-d-5", text: "neighbour", ipa: "/ˈneɪbər/", mn: "хөрш", example: "My neighbour is friendly.", level: "intermediate", category: "daily", tip: "NAY-bur. 'gh' дуугардаггүй." },
  { id: "i-d-6", text: "weather", ipa: "/ˈweðər/", mn: "цаг агаар", example: "The weather is cold.", level: "intermediate", category: "daily", tip: "'th' нь дуутай: 'ве-дhэр'." },

  // Intermediate · Conversation
  { id: "i-c-1", text: "actually", ipa: "/ˈæktʃuəli/", mn: "үнэндээ", example: "Actually, I agree with you.", level: "intermediate", category: "conversation" },
  { id: "i-c-2", text: "probably", ipa: "/ˈprɑːbəbli/", mn: "магадгүй", example: "I will probably be late.", level: "intermediate", category: "conversation" },
  { id: "i-c-3", text: "interesting", ipa: "/ˈɪntrəstɪŋ/", mn: "сонирхолтой", example: "That is an interesting idea.", level: "intermediate", category: "conversation" },
  { id: "i-c-4", text: "appreciate", ipa: "/əˈpriːʃieɪt/", mn: "үнэлэх", example: "I appreciate your help.", level: "intermediate", category: "conversation", tip: "uh-PREE-shee-ayt." },
  { id: "i-c-5", text: "recommend", ipa: "/ˌrekəˈmend/", mn: "санал болгох", example: "Can you recommend a book?", level: "intermediate", category: "conversation", tip: "Онцлол сүүлийн үе дээр: rek-uh-MEND." },
  { id: "i-c-6", text: "although", ipa: "/ɔːlˈðoʊ/", mn: "хэдийгээр", example: "Although it rained, we went out.", level: "intermediate", category: "conversation" },

  // Intermediate · Business
  { id: "i-b-1", text: "negotiate", ipa: "/nɪˈɡoʊʃieɪt/", mn: "хэлэлцээр хийх", example: "We need to negotiate the price.", level: "intermediate", category: "business" },
  { id: "i-b-2", text: "revenue", ipa: "/ˈrevənuː/", mn: "орлого", example: "Revenue grew last year.", level: "intermediate", category: "business" },
  { id: "i-b-3", text: "deadline", ipa: "/ˈdedlaɪn/", mn: "эцсийн хугацаа", example: "The deadline is Friday.", level: "intermediate", category: "business" },
  { id: "i-b-4", text: "proposal", ipa: "/prəˈpoʊzəl/", mn: "санал", example: "I sent the proposal.", level: "intermediate", category: "business" },
  { id: "i-b-5", text: "colleague", ipa: "/ˈkɑːliːɡ/", mn: "хамт ажилтан", example: "My colleague is on holiday.", level: "intermediate", category: "business", tip: "KAH-leeg." },
  { id: "i-b-6", text: "budget", ipa: "/ˈbʌdʒɪt/", mn: "төсөв", example: "The budget is limited.", level: "intermediate", category: "business" },

  // Intermediate · Academic
  { id: "i-a-1", text: "research", ipa: "/rɪˈsɜːrtʃ/", mn: "судалгаа", example: "The research is complete.", level: "intermediate", category: "academic" },
  { id: "i-a-2", text: "analysis", ipa: "/əˈnæləsɪs/", mn: "шинжилгээ", example: "This analysis is useful.", level: "intermediate", category: "academic" },
  { id: "i-a-3", text: "hypothesis", ipa: "/haɪˈpɑːθəsɪs/", mn: "таамаглал", example: "The hypothesis was correct.", level: "intermediate", category: "academic", tip: "Эхний үе хөнгөн: hai-PO-thuh-sis." },
  { id: "i-a-4", text: "significant", ipa: "/sɪɡˈnɪfɪkənt/", mn: "чухал", example: "There is a significant difference.", level: "intermediate", category: "academic" },
  { id: "i-a-5", text: "evidence", ipa: "/ˈevɪdəns/", mn: "баримт", example: "We need more evidence.", level: "intermediate", category: "academic" },
  { id: "i-a-6", text: "conclusion", ipa: "/kənˈkluːʒən/", mn: "дүгнэлт", example: "Write a short conclusion.", level: "intermediate", category: "academic" },

  // Advanced · Daily
  { id: "a-d-1", text: "thoroughly", ipa: "/ˈθɜːroʊli/", mn: "бүрэн гүйцэд", example: "Read it thoroughly.", level: "advanced", category: "daily", tip: "'th' + 'r': хэлний үзүүр тээшээ." },
  { id: "a-d-2", text: "inevitably", ipa: "/ɪˈnevɪtəbli/", mn: "зайлшгүй", example: "Change is inevitably hard.", level: "advanced", category: "daily" },
  { id: "a-d-3", text: "phenomenon", ipa: "/fəˈnɑːmɪnən/", mn: "үзэгдэл", example: "This is a rare phenomenon.", level: "advanced", category: "daily", tip: "Эхний үе хөнгөн: fuh-NO-mi-nun." },
  { id: "a-d-4", text: "simultaneously", ipa: "/ˌsaɪməlˈteɪniəsli/", mn: "нэгэн зэрэг", example: "Two events happened simultaneously.", level: "advanced", category: "daily" },

  // Advanced · Conversation
  { id: "a-c-1", text: "ambiguous", ipa: "/æmˈbɪɡjuəs/", mn: "хоёрдмол", example: "The answer was ambiguous.", level: "advanced", category: "conversation" },
  { id: "a-c-2", text: "resilience", ipa: "/rɪˈzɪliəns/", mn: "тэсвэр тэвчээр", example: "She showed great resilience.", level: "advanced", category: "conversation" },
  { id: "a-c-3", text: "vulnerability", ipa: "/ˌvʌlnərəˈbɪləti/", mn: "эмзэг байдал", example: "Honesty needs vulnerability.", level: "advanced", category: "conversation" },
  { id: "a-c-4", text: "meticulous", ipa: "/məˈtɪkjələs/", mn: "нягт нямбай", example: "He is meticulous about details.", level: "advanced", category: "conversation" },

  // Advanced · Business
  { id: "a-b-1", text: "entrepreneur", ipa: "/ˌɑːntrəprəˈnɜːr/", mn: "бизнес эрхлэгч", example: "She is a successful entrepreneur.", level: "advanced", category: "business" },
  { id: "a-b-2", text: "acquisition", ipa: "/ˌækwɪˈzɪʃən/", mn: "худалдан авалт", example: "The acquisition was announced.", level: "advanced", category: "business" },
  { id: "a-b-3", text: "stakeholder", ipa: "/ˈsteɪkhoʊldər/", mn: "оролцогч тал", example: "Share it with every stakeholder.", level: "advanced", category: "business" },
  { id: "a-b-4", text: "sustainable", ipa: "/səˈsteɪnəbəl/", mn: "тогтвортой", example: "We need sustainable growth.", level: "advanced", category: "business" },

  // Advanced · Academic
  { id: "a-a-1", text: "paradigm", ipa: "/ˈpærədaɪm/", mn: "загвар", example: "It is a new paradigm.", level: "advanced", category: "academic" },
  { id: "a-a-2", text: "empirical", ipa: "/ɪmˈpɪrɪkəl/", mn: "туршилтын", example: "We need empirical data.", level: "advanced", category: "academic" },
  { id: "a-a-3", text: "comprehensive", ipa: "/ˌkɑːmprɪˈhensɪv/", mn: "цогц", example: "This is a comprehensive study.", level: "advanced", category: "academic" },
  { id: "a-a-4", text: "substantiate", ipa: "/səbˈstænʃieɪt/", mn: "нотлох", example: "Substantiate your claim.", level: "advanced", category: "academic" },
];

export function wordsFor(level: Level, category: Category): Word[] {
  if (level === "custom") return [];
  return WORDS.filter((w) => w.level === level && w.category === category);
}

export function wordsByLevel(level: Level): Word[] {
  if (level === "custom") return [];
  return WORDS.filter((w) => w.level === level);
}

export function findWord(text: string): Word | undefined {
  const t = text.toLowerCase();
  return WORDS.find((w) => w.text.toLowerCase() === t);
}

export const SOUND_PAIRS: { a: Word; b: Word; note: string }[] = [
  {
    a: { id: "s-1a", text: "ship", ipa: "/ʃɪp/", mn: "хөлөг", example: "A ship at sea.", level: "beginner", category: "daily" },
    b: { id: "s-1b", text: "sheep", ipa: "/ʃiːp/", mn: "хонь", example: "A sheep in the field.", level: "beginner", category: "daily" },
    note: "Богино 'i' (ship) ба урт 'ee' (sheep).",
  },
  {
    a: { id: "s-2a", text: "three", ipa: "/θriː/", mn: "гурав", example: "Three books.", level: "beginner", category: "daily" },
    b: { id: "s-2b", text: "tree", ipa: "/triː/", mn: "мод", example: "A tall tree.", level: "beginner", category: "daily" },
    note: "'th' авиа хэлний үзүүрээр; 't' биш.",
  },
  {
    a: { id: "s-3a", text: "bad", ipa: "/bæd/", mn: "муу", example: "That is bad.", level: "beginner", category: "daily" },
    b: { id: "s-3b", text: "bed", ipa: "/bed/", mn: "ор", example: "Go to bed.", level: "beginner", category: "daily" },
    note: "Ам өргөн нээгдэж 'a' (bad); арай нарийн 'e' (bed).",
  },
  {
    a: { id: "s-4a", text: "live", ipa: "/lɪv/", mn: "амьдрах", example: "I live in UB.", level: "beginner", category: "daily" },
    b: { id: "s-4b", text: "leave", ipa: "/liːv/", mn: "явах", example: "I leave at six.", level: "beginner", category: "daily" },
    note: "Богино 'i' (live) ба урт 'ee' (leave).",
  },
  {
    a: { id: "s-5a", text: "thin", ipa: "/θɪn/", mn: "нимгэн", example: "A thin book.", level: "beginner", category: "daily" },
    b: { id: "s-5b", text: "tin", ipa: "/tɪn/", mn: "цагаан тугалга", example: "A tin box.", level: "beginner", category: "daily" },
    note: "'th' ба 't' хоёрын ялгаа.",
  },
  {
    a: { id: "s-6a", text: "west", ipa: "/west/", mn: "баруун", example: "To the west.", level: "beginner", category: "daily" },
    b: { id: "s-6b", text: "vest", ipa: "/vest/", mn: "цамц", example: "A blue vest.", level: "beginner", category: "daily" },
    note: "'w' авиа уруулаа бөөрөнхийлнө; 'v' үед шүд уруулдаа хүрнэ.",
  },
];

/** Өдөр тутмын 10 үг: өдрийн өдрөөр тогтвортой сонгоно. */
export function dailyWords(level: Level, count = 10): Word[] {
  const pool = wordsByLevel(level === "custom" ? "beginner" : level);
  if (pool.length === 0) return [];
  const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
  const seed = day * 2654435761;
  const picked: Word[] = [];
  const used = new Set<number>();
  for (let i = 0; picked.length < Math.min(count, pool.length) && used.size < pool.length; i++) {
    const idx = Math.abs((seed + i * 97 + i * i * 13) % pool.length);
    if (used.has(idx)) continue;
    used.add(idx);
    picked.push(pool[idx]);
  }
  return picked;
}
