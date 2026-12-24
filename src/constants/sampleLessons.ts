import type { CreateLessonInput } from '../models';

/**
 * Development-only sample lessons linked to starter courses.
 * Kept separate from production defaults so callers can opt out with includeSampleData: false.
 */
export const DEVELOPMENT_SAMPLE_LESSONS: readonly Required<
  Pick<
    CreateLessonInput,
    | 'id'
    | 'courseId'
    | 'title'
    | 'description'
    | 'content'
    | 'lessonNumber'
    | 'lessonType'
    | 'level'
    | 'estimatedMinutes'
    | 'isPublished'
    | 'sortOrder'
  >
>[] = [
  // Spanish Essentials
  {
    id: 'lesson-es-1-greetings',
    courseId: 'course-es-foundations',
    title: 'Essential Greetings',
    description: 'Learn how to say hello, goodbye, and ask how someone is doing.',
    content:
      'Key Phrases:\n• Hola — Hello\n• Buenos días — Good morning\n• Buenas tardes — Good afternoon\n• Buenas noches — Good evening / good night\n• ¿Cómo estás? — How are you?\n• Muy bien, gracias — Very well, thank you\n• Hasta luego — See you later\n\nTip: Use "¿Cómo está?" with elders or in formal settings.',
    lessonNumber: 1,
    lessonType: 'vocabulary',
    level: 'beginner',
    estimatedMinutes: 15,
    isPublished: true,
    sortOrder: 0,
  },
  {
    id: 'lesson-es-2-introductions',
    courseId: 'course-es-foundations',
    title: 'Introducing Yourself',
    description: 'Share your name, where you are from, and polite responses.',
    content:
      'Key Phrases:\n• Me llamo… — My name is…\n• ¿Cómo te llamas? — What is your name?\n• Soy de… — I am from…\n• Mucho gusto — Nice to meet you\n• Por favor — Please\n• Gracias / De nada — Thank you / You are welcome\n\nPractice: Combine a greeting with your name and hometown.',
    lessonNumber: 2,
    lessonType: 'conversation',
    level: 'beginner',
    estimatedMinutes: 20,
    isPublished: true,
    sortOrder: 1,
  },
  {
    id: 'lesson-es-3-numbers',
    courseId: 'course-es-foundations',
    title: 'Numbers 1 to 20',
    description: 'Count confidently for prices, time, phone numbers, and quantities.',
    content:
      '1 uno · 2 dos · 3 tres · 4 cuatro · 5 cinco\n6 seis · 7 siete · 8 ocho · 9 nueve · 10 diez\n11 once · 12 doce · 13 trece · 14 catorce · 15 quince\n16 dieciséis · 17 diecisiete · 18 dieciocho · 19 diecinueve · 20 veinte\n\nPractice: Say today’s date and a cafe price aloud.',
    lessonNumber: 3,
    lessonType: 'vocabulary',
    level: 'beginner',
    estimatedMinutes: 15,
    isPublished: true,
    sortOrder: 2,
  },
  {
    id: 'lesson-es-4-present-tense',
    courseId: 'course-es-foundations',
    title: 'Basic Present Tense Verbs',
    description: 'Use ser, estar, and regular -ar verbs in everyday sentences.',
    content:
      'Ser (permanent): soy, eres, es, somos, son\nEstar (location/mood): estoy, estás, está, estamos, están\nHablar (to speak): hablo, hablas, habla, hablamos, hablan\n\nExamples:\n• Yo hablo un poco de español.\n• Estoy en casa hoy.',
    lessonNumber: 4,
    lessonType: 'grammar',
    level: 'beginner',
    estimatedMinutes: 25,
    isPublished: true,
    sortOrder: 3,
  },
  // Spanish Everyday Conversation & Travel
  {
    id: 'lesson-es-travel-1-cafe',
    courseId: 'course-es-travel',
    title: 'Ordering at a Café',
    description: 'Order drinks and food politely and ask for the bill.',
    content:
      'Key Phrases:\n• Quisiera un café con leche, por favor. — I would like a latte, please.\n• ¿Tiene mesa para dos? — Do you have a table for two?\n• La cuenta, por favor. — The bill, please.\n• ¿Aceptan tarjeta? — Do you accept card?',
    lessonNumber: 1,
    lessonType: 'conversation',
    level: 'intermediate',
    estimatedMinutes: 25,
    isPublished: true,
    sortOrder: 0,
  },
  {
    id: 'lesson-es-travel-2-directions',
    courseId: 'course-es-travel',
    title: 'Asking for Directions',
    description: 'Navigate streets, metro stations, and landmarks smoothly.',
    content:
      'Key Phrases:\n• ¿Dónde está la estación de tren? — Where is the train station?\n• Siga recto — Go straight ahead\n• Gire a la derecha / izquierda — Turn right / left\n• Está cerca / lejos — It is near / far',
    lessonNumber: 2,
    lessonType: 'listening',
    level: 'intermediate',
    estimatedMinutes: 20,
    isPublished: true,
    sortOrder: 1,
  },
  // French Basics & Pronunciation
  {
    id: 'lesson-fr-1-greetings',
    courseId: 'course-fr-foundations',
    title: 'Bonjour & Polite Expressions',
    description: 'Master French greetings and everyday politeness.',
    content:
      '• Bonjour — Hello / Good day\n• Bonsoir — Good evening\n• Merci beaucoup — Thank you very much\n• S’il vous plaît — Please\n• Excusez-moi — Excuse me\n• Au revoir — Goodbye',
    lessonNumber: 1,
    lessonType: 'vocabulary',
    level: 'beginner',
    estimatedMinutes: 15,
    isPublished: true,
    sortOrder: 0,
  },
  {
    id: 'lesson-fr-2-nasals',
    courseId: 'course-fr-foundations',
    title: 'French Vowel Sounds',
    description: 'Understand silent final consonants and nasal vowels.',
    content:
      'Common nasal patterns:\n• an / en — enfant, dans\n• on — bonjour, maison\n• in / ain — matin, pain\n\nRule of thumb: Final s, t, d, and x are usually silent unless linked to a following vowel.',
    lessonNumber: 2,
    lessonType: 'listening',
    level: 'beginner',
    estimatedMinutes: 20,
    isPublished: true,
    sortOrder: 1,
  },
  {
    id: 'lesson-fr-3-introductions',
    courseId: 'course-fr-foundations',
    title: 'Introducing Yourself in French',
    description: 'Use je m’appelle and être to describe yourself.',
    content:
      '• Je m’appelle… — My name is…\n• Enchanté(e) — Pleased to meet you\n• Je suis étudiant(e). — I am a student.\n• Comment allez-vous ? — How are you? (formal)',
    lessonNumber: 3,
    lessonType: 'conversation',
    level: 'beginner',
    estimatedMinutes: 20,
    isPublished: true,
    sortOrder: 2,
  },
  // German Starter Guide
  {
    id: 'lesson-de-1-greetings',
    courseId: 'course-de-foundations',
    title: 'Greetings & Courtesies',
    description: 'Start with Hallo, Guten Tag, Danke, and Bitte.',
    content:
      '• Hallo — Hello\n• Guten Morgen / Guten Tag / Guten Abend\n• Wie geht es Ihnen? — How are you? (formal)\n• Danke schön — Thank you very much\n• Bitte — Please / You are welcome\n• Tschüss — Bye',
    lessonNumber: 1,
    lessonType: 'vocabulary',
    level: 'beginner',
    estimatedMinutes: 15,
    isPublished: true,
    sortOrder: 0,
  },
  {
    id: 'lesson-de-2-articles',
    courseId: 'course-de-foundations',
    title: 'Articles: der, die, das',
    description: 'Learn German noun genders with practical tips.',
    content:
      'Every German noun is capitalized and has a gender:\n• der (masculine): der Tisch, der Tag\n• die (feminine): die Tür, die Blume\n• das (neuter): das Buch, das Haus\n\nTip: Always memorize each new noun together with its article.',
    lessonNumber: 2,
    lessonType: 'grammar',
    level: 'beginner',
    estimatedMinutes: 25,
    isPublished: true,
    sortOrder: 1,
  },
  {
    id: 'lesson-de-3-word-order',
    courseId: 'course-de-foundations',
    title: 'Simple Sentence Order',
    description: 'Keep the conjugated verb in the second position.',
    content:
      'In German statements, the main verb stands in position 2:\n• Ich lerne Deutsch.\n• Heute lerne ich Deutsch.\n\nNotice how the subject and verb invert when time moves to position 1.',
    lessonNumber: 3,
    lessonType: 'grammar',
    level: 'beginner',
    estimatedMinutes: 20,
    isPublished: true,
    sortOrder: 2,
  },
  // Japanese First Steps
  {
    id: 'lesson-ja-1-greetings',
    courseId: 'course-ja-foundations',
    title: 'Polite Japanese Greetings',
    description: 'Practice daily greetings from morning to night.',
    content:
      '• おはようございます (Ohayō gozaimasu) — Good morning\n• こんにちは (Konnichiwa) — Hello\n• こんばんは (Konbanwa) — Good evening\n• ありがとうございます (Arigatō gozaimasu) — Thank you\n• すみません (Sumimasen) — Excuse me',
    lessonNumber: 1,
    lessonType: 'vocabulary',
    level: 'beginner',
    estimatedMinutes: 15,
    isPublished: true,
    sortOrder: 0,
  },
  {
    id: 'lesson-ja-2-intro',
    courseId: 'course-ja-foundations',
    title: 'Self-Introduction (Jikoshōkai)',
    description: 'Introduce yourself politely in social and classroom settings.',
    content:
      '• はじめまして (Hajimemashite) — Nice to meet you\n• わたしは [name] です (Watashi wa [name] desu) — I am [name]\n• よろしくおねがいします (Yoroshiku onegai shimasu) — Pleased to meet you',
    lessonNumber: 2,
    lessonType: 'conversation',
    level: 'beginner',
    estimatedMinutes: 20,
    isPublished: true,
    sortOrder: 1,
  },
  {
    id: 'lesson-ja-3-particles',
    courseId: 'course-ja-foundations',
    title: 'Core Particles: は, の, か',
    description: 'Build clear Japanese statements and simple questions.',
    content:
      '• は (wa) — topic marker\n• の (no) — possession / linking\n• か (ka) — turns a statement into a question\n\nExample: これは わたしの ほんですか？ — Is this my book?',
    lessonNumber: 3,
    lessonType: 'grammar',
    level: 'beginner',
    estimatedMinutes: 25,
    isPublished: true,
    sortOrder: 2,
  },
  // Spoken Hindi Basics
  {
    id: 'lesson-hi-1-greetings',
    courseId: 'course-hi-foundations',
    title: 'Respectful Greetings',
    description: 'Greet warmly using Namaste and polite daily expressions.',
    content:
      '• नमस्ते (Namaste) — Hello\n• आप कैसे हैं? (Aap kaise hain?) — How are you?\n• मैं ठीक हूँ (Main theek hoon) — I am fine\n• धन्यवाद (Dhanyavaad) — Thank you\n• कृपया (Kripya) — Please',
    lessonNumber: 1,
    lessonType: 'vocabulary',
    level: 'beginner',
    estimatedMinutes: 15,
    isPublished: true,
    sortOrder: 0,
  },
  {
    id: 'lesson-hi-2-intro',
    courseId: 'course-hi-foundations',
    title: 'Introducing Yourself in Hindi',
    description: 'Share your name and ask simple getting-to-know-you questions.',
    content:
      '• मेरा नाम … है (Mera naam … hai) — My name is …\n• आपका नाम क्या है? (Aapka naam kya hai?) — What is your name?\n• आपसे मिलकर खुशी हुई (Aapse milkar khushi hui) — Nice to meet you',
    lessonNumber: 2,
    lessonType: 'conversation',
    level: 'beginner',
    estimatedMinutes: 20,
    isPublished: true,
    sortOrder: 1,
  },
  {
    id: 'lesson-hi-3-numbers',
    courseId: 'course-hi-foundations',
    title: 'Numbers 1 to 10 in Hindi',
    description: 'Count easily for everyday shopping and conversations.',
    content:
      '1 एक (ek) · 2 दो (do) · 3 तीन (teen) · 4 चार (chaar) · 5 पाँच (paanch)\n6 छह (chhah) · 7 सात (saat) · 8 आठ (aath) · 9 नौ (nau) · 10 दस (das)',
    lessonNumber: 3,
    lessonType: 'vocabulary',
    level: 'beginner',
    estimatedMinutes: 15,
    isPublished: true,
    sortOrder: 2,
  },
  // Arabic Foundations
  {
    id: 'lesson-ar-1-greetings',
    courseId: 'course-ar-foundations',
    title: 'Essential Arabic Greetings',
    description: 'Learn warm everyday greetings and polite responses.',
    content:
      '• السلام عليكم (As-salamu alaykum) — Peace be upon you\n• وعليكم السلام (Wa alaykum as-salam) — And upon you peace\n• مرحباً (Marhaban) — Hello\n• شكراً (Shukran) — Thank you\n• عفواً (Afwan) — You are welcome / Excuse me',
    lessonNumber: 1,
    lessonType: 'vocabulary',
    level: 'beginner',
    estimatedMinutes: 15,
    isPublished: true,
    sortOrder: 0,
  },
  {
    id: 'lesson-ar-2-intro',
    courseId: 'course-ar-foundations',
    title: 'Introducing Yourself in Arabic',
    description: 'Say your name and ask someone how they are doing.',
    content:
      '• اسمي… (Ismi…) — My name is…\n• ما اسمك؟ (Ma ismuk?) — What is your name?\n• كيف حالك؟ (Kayfa haluk?) — How are you?\n• تشرفنا (Tasharrafna) — Nice to meet you',
    lessonNumber: 2,
    lessonType: 'conversation',
    level: 'beginner',
    estimatedMinutes: 20,
    isPublished: true,
    sortOrder: 1,
  },
  {
    id: 'lesson-ar-3-direction',
    courseId: 'course-ar-foundations',
    title: 'Right-to-Left Reading Basics',
    description: 'Get comfortable following Arabic script flow from right to left.',
    content:
      'Arabic is written and read from right to left (RTL). Letters connect smoothly inside words and change shape slightly depending on whether they appear at the beginning, middle, or end of a word.',
    lessonNumber: 3,
    lessonType: 'reading',
    level: 'beginner',
    estimatedMinutes: 20,
    isPublished: true,
    sortOrder: 2,
  },
] as const;
