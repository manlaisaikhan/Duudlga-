export type SeedLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export type SeedCategory =
  | "DAILY"
  | "ACADEMIC"
  | "BUSINESS"
  | "IELTS"
  | "TRAVEL"
  | "TECHNOLOGY"
  | "EDUCATION"
  | "CONVERSATION";

export type SeedWord = {
  word: string;
  ipa: string;
  mnPronunciation: string;
  translation: string;
  definition: string;
  example: string;
  exampleTranslation: string;
  syllableBreakdown: string;
  stressNote: string;
  level: SeedLevel;
  category: SeedCategory;
};

const w = (
  level: SeedLevel,
  category: SeedCategory,
  word: string,
  ipa: string,
  mnPronunciation: string,
  translation: string,
  definition: string,
  example: string,
  exampleTranslation: string,
  syllableBreakdown: string,
  stressNote: string,
): SeedWord => ({
  word,
  ipa,
  mnPronunciation,
  translation,
  definition,
  example,
  exampleTranslation,
  syllableBreakdown,
  stressNote,
  level,
  category,
});

export const SEED_WORDS: SeedWord[] = [
  // DAILY
  w("A1", "DAILY", "hello", "/həˈloʊ/", "хэ-ЛОУ", "сайн уу", "A greeting you use when you meet someone.", "Hello, how are you?", "Сайн уу, чи ямар байна?", "hel-lo", "Хоёр дахь үе дээр онцолно: хэ-ЛОУ."),
  w("A1", "DAILY", "water", "/ˈwɔːtər/", "УО-тэр", "ус", "The clear liquid that people drink.", "I drink water every morning.", "Би өглөө бүр ус уудаг.", "wa-ter", "Эхний үе дээр онцолно: УО-тэр."),
  w("A2", "DAILY", "breakfast", "/ˈbrekfəst/", "БРЭК-фэст", "өглөөний цай", "The first meal of the day.", "I eat breakfast at seven.", "Би өглөөний цайгаа долоо цагт иддэг.", "break-fast", "Эхний үе дээр онцолно: БРЭК."),
  w("B1", "DAILY", "schedule", "/ˈskedʒuːl/", "СКЭ-жуул", "хуваарь", "A plan that shows when things will happen.", "Check your schedule before the meeting.", "Уулзалтын өмнө хувааряа шалга.", "sched-ule", "Эхний үе дээр онцолно: СКЭ-жуул."),
  w("B2", "DAILY", "comfortable", "/ˈkʌmftəbəl/", "КАМФ-тэ-бэл", "тав тухтай", "Giving a pleasant, relaxed feeling.", "This chair is very comfortable.", "Энэ сандал маш тав тухтай.", "com-fort-a-ble", "Дунд үе унана: КАМФ-тэ-бэл."),
  w("C1", "DAILY", "inevitably", "/ɪˈnevɪtəbli/", "и-НЭ-ви-тэ-бли", "зайлшгүй", "In a way that cannot be avoided.", "Change is inevitably difficult at first.", "Өөрчлөлт эхэндээ зайлшгүй хэцүү.", "in-ev-i-ta-bly", "Хоёр дахь үе дээр онцолно: НЭ."),
  w("C2", "DAILY", "meticulous", "/məˈtɪkjələs/", "мэ-ТИ-кью-лэс", "нягт нямбай", "Very careful about small details.", "He is meticulous about his work.", "Тэр ажлынхаа жижиг зүйлд нягт нямбай.", "me-tic-u-lous", "Хоёр дахь үе дээр онцолно: ТИ."),

  // ACADEMIC
  w("A1", "ACADEMIC", "question", "/ˈkwestʃən/", "КВЭС-чэн", "асуулт", "A sentence that asks for information.", "I have a question for you.", "Би чамд нэг асуулт байна.", "ques-tion", "Эхний үе дээр онцолно: КВЭС."),
  w("A2", "ACADEMIC", "example", "/ɪɡˈzæmpəl/", "иг-ЗАМ-пэл", "жишээ", "Something that shows what you mean.", "Give me an example, please.", "Надад нэг жишээ өгөөч.", "ex-am-ple", "Хоёр дахь үе дээр онцолно: ЗАМ."),
  w("B1", "ACADEMIC", "research", "/rɪˈsɜːrtʃ/", "ри-СЁРЧ", "судалгаа", "Careful study to find new facts.", "The research took two years.", "Судалгаа хоёр жил үргэлжилсэн.", "re-search", "Хоёр дахь үе дээр онцолно: СЁРЧ."),
  w("B2", "ACADEMIC", "hypothesis", "/haɪˈpɑːθəsɪs/", "хай-ПО-тэ-сис", "таамаглал", "An idea you test with experiments.", "The hypothesis was correct.", "Таамаглал зөв байсан.", "hy-poth-e-sis", "Хоёр дахь үе дээр онцолно: ПО."),
  w("C1", "ACADEMIC", "paradigm", "/ˈpærədaɪm/", "ПА-рэ-дайм", "загвар (үзэл баримтлал)", "A model or pattern that shapes thinking.", "This study created a new paradigm.", "Энэ судалгаа шинэ загвар бий болгосон.", "par-a-digm", "Эхний үе дээр онцолно: ПА."),
  w("C2", "ACADEMIC", "substantiate", "/səbˈstænʃieɪt/", "сэб-СТЭН-ши-эйт", "нотлох", "To prove something with evidence.", "You must substantiate your claim.", "Та өөрийн мэдэгдлээ нотлох ёстой.", "sub-stan-ti-ate", "Хоёр дахь үе дээр онцолно: СТЭН."),

  // BUSINESS
  w("A1", "BUSINESS", "office", "/ˈɔːfɪs/", "О-фис", "оффис", "A place where people work at desks.", "The office opens at nine.", "Оффис есөн цагт нээгддэг.", "of-fice", "Эхний үе дээр онцолно: О."),
  w("A1", "BUSINESS", "email", "/ˈiːmeɪl/", "ИИ-мэйл", "и-мэйл", "A message you send over the internet.", "Send me an email, please.", "Надад и-мэйл илгээгээрэй.", "e-mail", "Эхний үе дээр онцолно: ИИ."),
  w("A2", "BUSINESS", "customer", "/ˈkʌstəmər/", "КАС-тэ-мэр", "харилцагч", "A person who buys a product or service.", "The customer is happy with the service.", "Харилцагч үйлчилгээнд сэтгэл хангалуун байна.", "cus-tom-er", "Эхний үе дээр онцолно: КАС."),
  w("B1", "BUSINESS", "deadline", "/ˈdedlaɪn/", "ДЭД-лайн", "эцсийн хугацаа", "The last time when work must be finished.", "The deadline is Friday.", "Эцсийн хугацаа баасан гараг.", "dead-line", "Эхний үе дээр онцолно: ДЭД."),
  w("B2", "BUSINESS", "negotiate", "/nɪˈɡoʊʃieɪt/", "ни-ГО-ши-эйт", "хэлэлцээр хийх", "To discuss something to reach an agreement.", "We need to negotiate the price.", "Бид үнийн талаар хэлэлцээр хийх хэрэгтэй.", "ne-go-ti-ate", "Хоёр дахь үе дээр онцолно: ГО."),
  w("C1", "BUSINESS", "stakeholder", "/ˈsteɪkhoʊldər/", "СТЭЙК-хоул-дэр", "оролцогч тал", "A person who has an interest in a project.", "Share the plan with every stakeholder.", "Төлөвлөгөөг бүх оролцогч талтай хуваалц.", "stake-hold-er", "Эхний үе дээр онцолно: СТЭЙК."),
  w("C2", "BUSINESS", "acquisition", "/ˌækwɪˈzɪʃən/", "эк-ви-ЗИ-шэн", "худалдан авалт", "The act of buying another company.", "The acquisition was announced today.", "Худалдан авалтыг өнөөдөр зарласан.", "ac-qui-si-tion", "Гурав дахь үе дээр онцолно: ЗИ."),

  // IELTS
  w("A1", "IELTS", "number", "/ˈnʌmbər/", "НАМ-бэр", "тоо", "A word or sign that shows how many.", "Write the number in the box.", "Тоог нүдэнд бич.", "num-ber", "Эхний үе дээр онцолно: НАМ."),
  w("A2", "IELTS", "environment", "/ɪnˈvaɪrənmənt/", "ин-ВАЙ-рэн-мэнт", "хүрээлэн буй орчин", "The natural world around us.", "We must protect the environment.", "Бид хүрээлэн буй орчноо хамгаалах ёстой.", "en-vi-ron-ment", "Хоёр дахь үе дээр онцолно: ВАЙ."),
  w("B1", "IELTS", "significant", "/sɪɡˈnɪfɪkənt/", "сиг-НИ-фи-кэнт", "чухал, ихээхэн", "Large or important enough to notice.", "There is a significant difference.", "Ихээхэн ялгаа байна.", "sig-nif-i-cant", "Хоёр дахь үе дээр онцолно: НИ."),
  w("B2", "IELTS", "evidence", "/ˈevɪdəns/", "Э-ви-дэнс", "баримт нотолгоо", "Facts that show something is true.", "The essay needs more evidence.", "Эссэд илүү баримт хэрэгтэй.", "ev-i-dence", "Эхний үе дээр онцолно: Э."),
  w("C1", "IELTS", "comprehensive", "/ˌkɑːmprɪˈhensɪv/", "ком-при-ХЭН-сив", "цогц, бүрэн", "Including everything that is needed.", "This is a comprehensive report.", "Энэ бол цогц тайлан.", "com-pre-hen-sive", "Гурав дахь үе дээр онцолно: ХЭН."),
  w("C2", "IELTS", "empirical", "/ɪmˈpɪrɪkəl/", "им-ПИ-ри-кэл", "туршилтад суурилсан", "Based on tests and real data.", "We need empirical data, not guesses.", "Бид таамаг биш, туршилтын өгөгдөл хэрэгтэй.", "em-pir-i-cal", "Хоёр дахь үе дээр онцолно: ПИ."),

  // TRAVEL
  w("A1", "TRAVEL", "ticket", "/ˈtɪkɪt/", "ТИ-кит", "тасалбар", "A paper or digital pass for travel.", "I bought a train ticket.", "Би галт тэрэгний тасалбар авсан.", "tick-et", "Эхний үе дээр онцолно: ТИ."),
  w("A2", "TRAVEL", "luggage", "/ˈlʌɡɪdʒ/", "ЛА-гиж", "ачаа", "The bags you take when you travel.", "My luggage is very heavy.", "Миний ачаа маш хүнд.", "lug-gage", "Эхний үе дээр онцолно: ЛА."),
  w("B1", "TRAVEL", "itinerary", "/aɪˈtɪnəreri/", "ай-ТИ-нэ-рэ-ри", "аяллын төлөвлөгөө", "A detailed plan of a journey.", "Our itinerary starts in Tokyo.", "Аяллын төлөвлөгөө Токиогоос эхэлнэ.", "i-tin-er-ar-y", "Хоёр дахь үе дээр онцолно: ТИ."),
  w("B2", "TRAVEL", "accommodation", "/əˌkɑːməˈdeɪʃən/", "э-ко-мэ-ДЭЙ-шэн", "байр, хоног", "A place to stay when you travel.", "The hotel provides accommodation.", "Зочид буудал байр санал болгодог.", "ac-com-mo-da-tion", "Дөрөв дэх үе дээр онцолно: ДЭЙ."),
  w("C1", "TRAVEL", "destination", "/ˌdestɪˈneɪʃən/", "дэс-ти-НЭЙ-шэн", "зорьсон газар", "The place you are travelling to.", "Ulaanbaatar is our final destination.", "Улаанбаатар бол бидний эцсийн зорьсон газар.", "des-ti-na-tion", "Гурав дахь үе дээр онцолно: НЭЙ."),
  w("C2", "TRAVEL", "turbulence", "/ˈtɜːrbjələns/", "ТЁР-бью-лэнс", "нислэгийн доргилт", "Rough air that shakes a plane.", "The flight had some turbulence.", "Нислэгт бага зэрэг доргилт байсан.", "tur-bu-lence", "Эхний үе дээр онцолно: ТЁР."),

  // TECHNOLOGY
  w("A1", "TECHNOLOGY", "phone", "/foʊn/", "фоун", "утас", "A device used to call people.", "My phone is on the table.", "Утас минь ширээн дээр байна.", "phone", "Нэг үетэй: фоун."),
  w("A2", "TECHNOLOGY", "password", "/ˈpæswɜːrd/", "ПАС-үөрд", "нууц үг", "A secret word that lets you enter an account.", "Choose a strong password.", "Хүчтэй нууц үг сонго.", "pass-word", "Эхний үе дээр онцолно: ПАС."),
  w("B1", "TECHNOLOGY", "software", "/ˈsɔːftwer/", "СОФТ-үээр", "программ хангамж", "Programs that run on a computer.", "The software needs an update.", "Программ шинэчлэлт шаарддаг.", "soft-ware", "Эхний үе дээр онцолно: СОФТ."),
  w("B2", "TECHNOLOGY", "algorithm", "/ˈælɡərɪðəm/", "АЛ-гэ-ри-дэм", "алгоритм", "A set of steps that solves a problem.", "The algorithm sorts the list.", "Алгоритм жагсаалтыг эрэмбэлдэг.", "al-go-rithm", "Эхний үе дээр онцолно: АЛ."),
  w("C1", "TECHNOLOGY", "encryption", "/ɪnˈkrɪpʃən/", "ин-КРИП-шэн", "шифрлэлт", "The process of hiding data with a code.", "Encryption keeps your messages private.", "Шифрлэлт мессежийг нууцлаг байлгана.", "en-cryp-tion", "Хоёр дахь үе дээр онцолно: КРИП."),
  w("C2", "TECHNOLOGY", "interoperability", "/ˌɪntərˌɑːpərəˈbɪləti/", "ин-тэр-о-пэ-рэ-БИ-лэ-ти", "харилцан ажиллах чадвар", "The ability of systems to work together.", "Interoperability is a key goal.", "Харилцан ажиллах чадвар бол гол зорилго.", "in-ter-op-er-a-bil-i-ty", "Зургаа дахь үе дээр онцолно: БИ."),

  // EDUCATION
  w("A1", "EDUCATION", "teacher", "/ˈtiːtʃər/", "ТИИ-чэр", "багш", "A person who helps others learn.", "My teacher is very kind.", "Багш маань маш сайхан хүн.", "teach-er", "Эхний үе дээр онцолно: ТИИ."),
  w("A2", "EDUCATION", "homework", "/ˈhoʊmwɜːrk/", "ХОУМ-үөрк", "гэрийн даалгавар", "School work that students do at home.", "I finished my homework.", "Би гэрийн даалгавраа хийж дуусгасан.", "home-work", "Эхний үе дээр онцолно: ХОУМ."),
  w("B1", "EDUCATION", "assignment", "/əˈsaɪnmənt/", "э-САЙН-мэнт", "даалгавар", "A task given as part of a course.", "The assignment is due Monday.", "Даалгаврын хугацаа даваа гараг.", "as-sign-ment", "Хоёр дахь үе дээр онцолно: САЙН."),
  w("B2", "EDUCATION", "curriculum", "/kəˈrɪkjələm/", "кэ-РИ-кью-лэм", "сургалтын хөтөлбөр", "The subjects taught in a school.", "The curriculum includes science.", "Сургалтын хөтөлбөрт шинжлэх ухаан багтана.", "cur-ric-u-lum", "Хоёр дахь үе дээр онцолно: РИ."),
  w("C1", "EDUCATION", "scholarship", "/ˈskɑːlərʃɪp/", "СКО-лэр-шип", "тэтгэлэг", "Money given to help a student study.", "She won a full scholarship.", "Тэр бүрэн тэтгэлэг хожсон.", "schol-ar-ship", "Эхний үе дээр онцолно: СКО."),
  w("C2", "EDUCATION", "pedagogy", "/ˈpedəɡɑːdʒi/", "ПЭ-дэ-го-жи", "сурган хүмүүжүүлэх ухаан", "The method and practice of teaching.", "Modern pedagogy focuses on students.", "Орчин үеийн сурган хүмүүжүүлэх ухаан суралцагчид анхаардаг.", "ped-a-go-gy", "Эхний үе дээр онцолно: ПЭ."),

  // CONVERSATION
  w("A1", "CONVERSATION", "thanks", "/θæŋks/", "ТХЭНКС", "баярлалаа", "A short way to say thank you.", "Thanks for your help.", "Туслалцаанд баярлалаа.", "thanks", "Нэг үетэй: 'th' авиа хэлний үзүүрээр."),
  w("A1", "CONVERSATION", "sorry", "/ˈsɑːri/", "СО-ри", "уучлаарай", "A word you say when you apologise.", "Sorry, I am late.", "Уучлаарай, би хоцорсон.", "sor-ry", "Эхний үе дээр онцолно: СО."),
  w("A2", "CONVERSATION", "appreciate", "/əˈpriːʃieɪt/", "э-ПРИИ-ши-эйт", "үнэлэх, талархах", "To be thankful for something.", "I appreciate your time.", "Цаг зав гаргасанд талархаж байна.", "ap-pre-ci-ate", "Хоёр дахь үе дээр онцолно: ПРИИ."),
  w("B1", "CONVERSATION", "probably", "/ˈprɑːbəbli/", "ПРО-бэ-бли", "магадгүй", "Something is likely to happen.", "I will probably be late.", "Би магадгүй хоцорно.", "prob-a-bly", "Эхний үе дээр онцолно: ПРО."),
  w("B2", "CONVERSATION", "although", "/ɔːlˈðoʊ/", "ол-ДХОУ", "хэдийгээр", "A word that introduces a contrast.", "Although it rained, we went out.", "Хэдийгээр бороо орсон ч бид гарсан.", "al-though", "Хоёр дахь үе дээр онцолно: ДХОУ."),
  w("C1", "CONVERSATION", "ambiguous", "/æmˈbɪɡjuəs/", "эм-БИГ-ью-эс", "хоёрдмол утгатай", "Having more than one possible meaning.", "The answer was ambiguous.", "Хариулт нь хоёрдмол утгатай байсан.", "am-big-u-ous", "Хоёр дахь үе дээр онцолно: БИГ."),
  w("C2", "CONVERSATION", "vulnerability", "/ˌvʌlnərəˈbɪləti/", "вал-нэ-рэ-БИ-лэ-ти", "эмзэг байдал", "The state of being open to harm.", "Honesty needs some vulnerability.", "Шударга байхад бага зэрэг эмзэг байдал хэрэгтэй.", "vul-ner-a-bil-i-ty", "Тав дахь үе дээр онцолно: БИ."),
];

export type SeedSentence = {
  text: string;
  translation: string;
  mnPronunciation: string;
  ipa: string;
  syllableBreakdown: string;
  stressNote: string;
  level: SeedLevel;
  category: SeedCategory;
};

export const SEED_SENTENCES: SeedSentence[] = [
  {
    text: "Hello, how are you?",
    translation: "Сайн уу, чи ямар байна?",
    mnPronunciation: "Хэ-ЛОУ, хау ар ю?",
    ipa: "/həˈloʊ haʊ ɑːr juː/",
    syllableBreakdown: "hel-lo / how / are / you",
    stressNote: "Асуултын төгсгөлд аялга өргөгдөнө.",
    level: "A1",
    category: "CONVERSATION",
  },
  {
    text: "I want to improve my English.",
    translation: "Би англи хэлээ сайжруулахыг хүсэж байна.",
    mnPronunciation: "Ай уонт ту им-ПРУУВ май Инг-лиш.",
    ipa: "/aɪ wɑːnt tə ɪmˈpruːv maɪ ˈɪŋɡlɪʃ/",
    syllableBreakdown: "I / want / to / im-prove / my / Eng-lish",
    stressNote: "improve болон English үгс дээр онцолно.",
    level: "A2",
    category: "CONVERSATION",
  },
  {
    text: "Could you say that again, please?",
    translation: "Түүнийгээ дахиад хэлж өгөөч?",
    mnPronunciation: "Куд ю сэй дэт э-ГЭЙН, плииз?",
    ipa: "/kʊd juː seɪ ðæt əˈɡen pliːz/",
    syllableBreakdown: "Could / you / say / that / a-gain / please",
    stressNote: "again үгийн хоёр дахь үе дээр онцолно.",
    level: "A2",
    category: "TRAVEL",
  },
  {
    text: "I would like to book a table for two.",
    translation: "Би хоёр хүний ширээ захиалахыг хүсэж байна.",
    mnPronunciation: "Ай вуд лайк ту бук э ТЭЙ-бэл фор ту.",
    ipa: "/aɪ wʊd laɪk tə bʊk ə ˈteɪbəl fɔːr tuː/",
    syllableBreakdown: "I / would / like / to / book / a / ta-ble / for / two",
    stressNote: "book болон table үгс дээр онцолно.",
    level: "B1",
    category: "TRAVEL",
  },
  {
    text: "The meeting has been moved to next Monday.",
    translation: "Уулзалт дараагийн даваа гараг руу шилжсэн.",
    mnPronunciation: "Дэ МИИ-тинг хэз биин муувд ту нэкст МАН-дэй.",
    ipa: "/ðə ˈmiːtɪŋ hæz biːn muːvd tə nekst ˈmʌndeɪ/",
    syllableBreakdown: "The / meet-ing / has / been / moved / to / next / Mon-day",
    stressNote: "meeting болон Monday үгс дээр онцолно.",
    level: "B1",
    category: "BUSINESS",
  },
  {
    text: "I have been studying English for three years.",
    translation: "Би англи хэл сурч гурван жил болж байна.",
    mnPronunciation: "Ай хэв биин СТА-ди-инг Инг-лиш фор трий йирз.",
    ipa: "/aɪ hæv biːn ˈstʌdiɪŋ ˈɪŋɡlɪʃ fɔːr θriː jɪərz/",
    syllableBreakdown: "I / have / been / stud-y-ing / Eng-lish / for / three / years",
    stressNote: "studying үгийн эхний үе дээр онцолно.",
    level: "B1",
    category: "EDUCATION",
  },
  {
    text: "Technology has changed the way we communicate.",
    translation: "Технологи бидний харилцах аргыг өөрчилсөн.",
    mnPronunciation: "Тэк-НО-лэ-жи хэз чэйнжд дэ үэй үи кэ-МЬЮ-ни-кэйт.",
    ipa: "/tekˈnɑːlədʒi hæz tʃeɪndʒd ðə weɪ wiː kəˈmjuːnɪkeɪt/",
    syllableBreakdown: "Tech-nol-o-gy / has / changed / the / way / we / com-mu-ni-cate",
    stressNote: "technology үгийн хоёр дахь үе дээр онцолно.",
    level: "B2",
    category: "TECHNOLOGY",
  },
  {
    text: "Despite the heavy rain, the event went ahead.",
    translation: "Их бороо орсон ч арга хэмжээ үргэлжилсэн.",
    mnPronunciation: "ди-СПАЙТ дэ ХЭ-ви рэйн, дэ и-ВЭНТ үэнт э-ХЭД.",
    ipa: "/dɪˈspaɪt ðə ˈhevi reɪn ði ɪˈvent went əˈhed/",
    syllableBreakdown: "De-spite / the / heav-y / rain / the / e-vent / went / a-head",
    stressNote: "despite болон event үгс дээр онцолно.",
    level: "B2",
    category: "IELTS",
  },
  {
    text: "The research suggests a significant link between the two factors.",
    translation: "Судалгаа энэ хоёр хүчин зүйлийн хооронд чухал холбоо байгааг харуулж байна.",
    mnPronunciation: "Дэ ри-СЁРЧ сэг-ДЖЭСТС э сиг-НИ-фи-кэнт линк би-ТҮИИН дэ ту ФЭК-тэрз.",
    ipa: "/ðə rɪˈsɜːrtʃ səɡˈdʒests ə sɪɡˈnɪfɪkənt lɪŋk bɪˈtwiːn ðə tuː ˈfæktərz/",
    syllableBreakdown: "The / re-search / sug-gests / a / sig-nif-i-cant / link / be-tween / the / two / fac-tors",
    stressNote: "significant болон between үгс дээр онцолно.",
    level: "C1",
    category: "ACADEMIC",
  },
  {
    text: "In spite of the setbacks, the team remained optimistic.",
    translation: "Саад бэрхшээл байсан ч баг өөдрөг хэвээр байсан.",
    mnPronunciation: "Ин спайт ов дэ СЭТ-бэкс, дэ тиим ри-МЭЙНД оп-ти-МИС-тик.",
    ipa: "/ɪn spaɪt əv ðə ˈsetbæks ðə tiːm rɪˈmeɪnd ˌɑːptɪˈmɪstɪk/",
    syllableBreakdown: "In / spite / of / the / set-backs / the / team / re-mained / op-ti-mis-tic",
    stressNote: "remained болон optimistic үгс дээр онцолно.",
    level: "C1",
    category: "BUSINESS",
  },
  {
    text: "Had the data been analysed earlier, the conclusion might have differed.",
    translation: "Өгөгдлийг эрт шинжилсэн бол дүгнэлт өөр байж болох байсан.",
    mnPronunciation: "Хэд дэ ДЭЙ-тэ биин Э-нэ-лайзд ЁР-ли-эр, дэ кэн-КЛУУ-жэн майт хэв ДИ-фэрд.",
    ipa: "/hæd ðə ˈdeɪtə biːn ˈænəlaɪzd ˈɜːrliər ðə kənˈkluːʒən maɪt hæv ˈdɪfərd/",
    syllableBreakdown: "Had / the / da-ta / been / an-a-lysed / ear-li-er / the / con-clu-sion / might / have / dif-fered",
    stressNote: "Урвуу нөхцөл өгүүлбэр. Гол онцлол conclusion дээр.",
    level: "C2",
    category: "ACADEMIC",
  },
];
