const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

const MEANING_START = 56;
const EXAMPLE_START = 80;
const DECK_NAME = "TOEIC ETS 2026 LC";
const TOPIC_RULES = [
  {
    tag: "finance-accounting",
    keywords: [
      "account",
      "accounting",
      "audit",
      "balance",
      "bank",
      "bill",
      "budget",
      "cash",
      "cost",
      "expense",
      "fee",
      "finance",
      "fund",
      "invoice",
      "payment",
      "profit",
      "purchase order",
      "revenue",
      "salary",
      "tax",
      "tai khoan",
      "ke toan",
      "ngan hang",
      "chi phi",
      "hoa don",
      "thanh toan",
      "doanh thu",
      "loi nhuan",
      "luong",
      "thue"
    ]
  },
  {
    tag: "hr-recruitment",
    keywords: [
      "applicant",
      "candidate",
      "employee",
      "employer",
      "executive",
      "hire",
      "human resources",
      "intern",
      "interview",
      "manager",
      "personnel",
      "promotion",
      "recruit",
      "resign",
      "retirement",
      "staff",
      "supervisor",
      "team",
      "nhan vien",
      "quan ly",
      "tuyen dung",
      "phong van",
      "nhan su",
      "nghi huu"
    ]
  },
  {
    tag: "sales-marketing",
    keywords: [
      "advertis",
      "brand",
      "campaign",
      "client",
      "consumer",
      "customer",
      "discount",
      "launch",
      "market",
      "merchandise",
      "price",
      "product",
      "promotion",
      "retail",
      "sales",
      "service charge",
      "khach hang",
      "thi truong",
      "quang cao",
      "khuyen mai",
      "gia ban",
      "ban le"
    ]
  },
  {
    tag: "office-admin",
    keywords: [
      "assistant",
      "copy",
      "desk",
      "document",
      "file",
      "form",
      "memo",
      "office",
      "paperwork",
      "printer",
      "reception",
      "schedule",
      "secretary",
      "stationery",
      "thu ky",
      "van phong",
      "tai lieu",
      "lich hen",
      "le tan"
    ]
  },
  {
    tag: "meetings-communication",
    keywords: [
      "agenda",
      "announce",
      "announcement",
      "call",
      "chat",
      "conference",
      "conversation",
      "discuss",
      "email",
      "explain",
      "introduction",
      "meeting",
      "minutes",
      "negotiat",
      "notify",
      "phone",
      "presentation",
      "report",
      "seminar",
      "speech",
      "thao luan",
      "thong bao",
      "cuoc hop",
      "thuyet trinh",
      "bao cao"
    ]
  },
  {
    tag: "travel-transport",
    keywords: [
      "airline",
      "airport",
      "arrival",
      "boarding",
      "bus",
      "car",
      "departure",
      "flight",
      "hotel",
      "itinerary",
      "passenger",
      "reservation",
      "route",
      "station",
      "taxi",
      "ticket",
      "tour",
      "train",
      "trip",
      "vacation",
      "du lich",
      "khoi hanh",
      "san bay",
      "khach san",
      "ve xe",
      "hanh khach",
      "dat phong"
    ]
  },
  {
    tag: "logistics-shipping",
    keywords: [
      "cargo",
      "deliver",
      "distribution",
      "freight",
      "inventory",
      "load",
      "logistics",
      "package",
      "shipment",
      "stock",
      "storage",
      "supply",
      "warehouse",
      "van chuyen",
      "giao hang",
      "kho",
      "ton kho",
      "chuoi cung ung"
    ]
  },
  {
    tag: "technology",
    keywords: [
      "app",
      "application",
      "computer",
      "data",
      "database",
      "device",
      "digital",
      "download",
      "hardware",
      "install",
      "internet",
      "network",
      "platform",
      "server",
      "software",
      "system",
      "technology",
      "update",
      "phan mem",
      "du lieu",
      "thiet bi",
      "mang"
    ]
  },
  {
    tag: "manufacturing-facility",
    keywords: [
      "assemble",
      "construction",
      "equipment",
      "factory",
      "fixture",
      "facility",
      "machine",
      "manufactur",
      "plant",
      "production",
      "repair",
      "safety gear",
      "tools",
      "xuong",
      "nha may",
      "thiet bi",
      "lap dat",
      "bao tri",
      "san xuat"
    ]
  },
  {
    tag: "legal-compliance",
    keywords: [
      "agreement",
      "contract",
      "copyright",
      "law",
      "legal",
      "license",
      "policy",
      "regulation",
      "standard",
      "term",
      "dieu khoan",
      "hop dong",
      "phap ly",
      "quy dinh",
      "chinh sach"
    ]
  },
  {
    tag: "hospitality-food",
    keywords: [
      "beverage",
      "breakfast",
      "cafe",
      "catering",
      "dinner",
      "drink",
      "food",
      "lunch",
      "meal",
      "menu",
      "restaurant",
      "tea",
      "coffee",
      "do an",
      "do uong",
      "nha hang",
      "thuc don"
    ]
  },
  {
    tag: "health-safety",
    keywords: [
      "accident",
      "clinic",
      "doctor",
      "emergency",
      "health",
      "hospital",
      "insurance",
      "medical",
      "patient",
      "risk",
      "safety",
      "bao hiem",
      "suc khoe",
      "benh vien",
      "an toan"
    ]
  }
];

const main = () => {
  const sourceFile = findSourceFile();
  if (!sourceFile) {
    throw new Error("Could not find source TOEIC file.");
  }

  const raw = fs.readFileSync(sourceFile, "utf8");
  const lines = raw.split(/\r?\n/).map((line) => line.replace(/\f/g, ""));

  const notesMap = parseNotes(lines);
  const parsedEntries = parseVocabularyRows(lines);
  const mergedEntries = attachNotesAndNormalize(parsedEntries, notesMap);
  const dedupedEntries = dedupeEntries(mergedEntries);

  const dbPath = path.join(process.env.APPDATA, "vocab-desktop-app", "vocab-app.db");
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA foreign_keys = ON;");

  const stats = importIntoDatabase(db, dedupedEntries, sourceFile);
  db.close();

  console.log(JSON.stringify({ sourceFile, dbPath, ...stats }, null, 2));
};

const findSourceFile = () => {
  const file = fs
    .readdirSync(process.cwd())
    .find((name) => name.toLowerCase().includes("toeic-2026") && name.toLowerCase().endsWith(".txt"));
  if (!file) {
    return null;
  }
  return path.join(process.cwd(), file);
};

const parseVocabularyRows = (lines) => {
  const entries = [];
  let current = null;
  let currentTest = "00";
  let inNotesSection = false;

  for (const lineRaw of lines) {
    const line = lineRaw.replace(/\u00a0/g, " ");
    const trimmed = line.trim();
    if (!trimmed) {
      continue;
    }

    const headerMatch = trimmed.match(/TOEIC ETS 2026 Vocabulary List - LC Test\s*(\d+)/i);
    if (headerMatch) {
      currentTest = String(Number(headerMatch[1])).padStart(2, "0");
      inNotesSection = false;
      continue;
    }

    if (trimmed.startsWith("GÓC TỪ VỰNG CHUYÊN SÂU")) {
      if (current) {
        entries.push(finalizeEntry(current));
        current = null;
      }
      inNotesSection = true;
      continue;
    }

    if (trimmed.startsWith("Dấu sao")) {
      inNotesSection = false;
      continue;
    }

    if (trimmed.startsWith("STT Từ vựng")) {
      continue;
    }

    if (inNotesSection) {
      continue;
    }

    if (isVocabularyRowStart(line)) {
      if (current) {
        entries.push(finalizeEntry(current));
      }
      current = parseRowStart(line, currentTest);
      continue;
    }

    if (current) {
      const meaningCont = normalizeCell(line.slice(MEANING_START, EXAMPLE_START));
      const exampleCont = normalizeCell(line.slice(EXAMPLE_START));

      if (meaningCont) {
        current.meaningParts.push(meaningCont);
      }
      if (exampleCont) {
        current.exampleParts.push(exampleCont);
      }
    }
  }

  if (current) {
    entries.push(finalizeEntry(current));
  }

  return entries.filter((entry) => entry.word && entry.meaning);
};

const parseNotes = (lines) => {
  const notes = new Map();
  let inNotesSection = false;
  let lastKey = "";

  for (const lineRaw of lines) {
    const line = lineRaw.replace(/\f/g, "").replace(/\u00a0/g, " ");
    const trimmed = line.trim();

    if (!trimmed) {
      continue;
    }

    if (trimmed.startsWith("GÓC TỪ VỰNG CHUYÊN SÂU")) {
      inNotesSection = true;
      lastKey = "";
      continue;
    }

    if (trimmed.startsWith("Dấu sao") || /TOEIC ETS 2026 Vocabulary List - LC Test/i.test(trimmed)) {
      inNotesSection = false;
      lastKey = "";
      continue;
    }

    if (!inNotesSection) {
      continue;
    }

    const noteMatch = trimmed.match(/^([^:]+):\s*(.+)$/);
    if (noteMatch) {
      const key = normalizeWordForKey(stripPosAndStar(noteMatch[1]));
      const value = noteMatch[2].trim();
      if (key && value) {
        notes.set(key, value);
        lastKey = key;
      }
      continue;
    }

    if (lastKey) {
      const prev = notes.get(lastKey) || "";
      notes.set(lastKey, `${prev} ${trimmed}`.trim());
    }
  }

  return notes;
};

const attachNotesAndNormalize = (entries, notesMap) => {
  return entries.map((entry) => {
    const key = normalizeWordForKey(entry.word);
    const noteFromSection = notesMap.get(key) || "";
    const sourceNote = `Nguồn: TOEIC ETS 2026 LC Test ${entry.testTag}.`;
    const note = [noteFromSection, sourceNote].filter(Boolean).join(" | ");

    const level = resolveLevel(entry.isBasic, Boolean(noteFromSection));

    return {
      ...entry,
      note,
      level,
      tags: buildTags(entry)
    };
  });
};

const dedupeEntries = (entries) => {
  const map = new Map();

  for (const entry of entries) {
    const key = `${normalizeWordForKey(entry.word)}|${entry.meaning.toLowerCase()}`;
    const existing = map.get(key);
    if (!existing) {
      map.set(key, entry);
      continue;
    }

    existing.tags = Array.from(new Set([...existing.tags, ...entry.tags]));
    if (entry.example.length > existing.example.length) {
      existing.example = entry.example;
    }
    if (entry.note && !existing.note.includes(entry.note)) {
      existing.note = `${existing.note} | ${entry.note}`.trim();
    }
    if (existing.level !== "easy" && entry.level === "easy") {
      existing.level = "easy";
    }
    if (existing.level === "medium" && entry.level === "hard") {
      existing.level = "hard";
    }
  }

  return Array.from(map.values());
};

const importIntoDatabase = (db, entries, sourceFile) => {
  const deckId = ensureDeck(db, DECK_NAME);
  const now = new Date().toISOString();

  const existingRows = db
    .prepare("SELECT id, LOWER(word) AS word, LOWER(meaning) AS meaning FROM vocabulary_items WHERE deck_id = ?")
    .all(deckId);
  const existingMap = new Map(existingRows.map((row) => [`${row.word}|${row.meaning}`, row.id]));

  let inserted = 0;
  let skipped = 0;

  db.exec("BEGIN");
  try {
    const insertVocabStmt = db.prepare(
      `INSERT INTO vocabulary_items
      (deck_id, word, meaning, level, phonetic, part_of_speech, example, note, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertTagStmt = db.prepare("INSERT INTO vocabulary_tags (vocabulary_id, tag) VALUES (?, ?)");
    const insertReviewStmt = db.prepare(
      `INSERT OR IGNORE INTO review_cards
      (vocabulary_id, ease_factor, interval_days, repetition_count, next_review_at, last_reviewed_at)
      VALUES (?, 2.5, 1, 0, ?, NULL)`
    );

    for (const entry of entries) {
      const key = `${entry.word.toLowerCase()}|${entry.meaning.toLowerCase()}`;
      if (existingMap.has(key)) {
        skipped += 1;
        continue;
      }

      const result = insertVocabStmt.run(
        deckId,
        entry.word,
        entry.meaning,
        entry.level,
        entry.phonetic || null,
        entry.partOfSpeech || "other",
        entry.example || null,
        entry.note || null,
        now,
        now
      );
      const vocabularyId = Number(result.lastInsertRowid);
      inserted += 1;

      for (const tag of entry.tags) {
        insertTagStmt.run(vocabularyId, tag);
      }
      insertReviewStmt.run(vocabularyId, now);
    }

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  const totalInDeck = db.prepare("SELECT COUNT(*) AS count FROM vocabulary_items WHERE deck_id = ?").get(deckId).count;

  return {
    importedEntries: entries.length,
    inserted,
    skippedExisting: skipped,
    deckId,
    deckName: DECK_NAME,
    totalInDeck,
    source: path.basename(sourceFile)
  };
};

const ensureDeck = (db, deckName) => {
  const existing = db.prepare("SELECT id FROM decks WHERE LOWER(name) = LOWER(?) LIMIT 1").get(deckName);
  if (existing?.id) {
    return existing.id;
  }
  const createdAt = new Date().toISOString();
  const result = db
    .prepare("INSERT INTO decks (name, description, created_at) VALUES (?, ?, ?)")
    .run(deckName, "Imported from TOEIC ETS 2026 LC vocabulary list", createdAt);
  return Number(result.lastInsertRowid);
};

const isVocabularyRowStart = (line) => /^\s*\d{1,3}\s+.+\/[^/]+\/.*/.test(line);

const parseRowStart = (line, testTag) => {
  const trimmedPrefix = line.match(/^\s*(\d{1,3})\s+(.*)$/);
  if (!trimmedPrefix) {
    throw new Error(`Cannot parse row: ${line}`);
  }

  const stt = Number(trimmedPrefix[1]);
  const content = trimmedPrefix[2];
  const firstSlash = content.indexOf("/");
  const secondSlash = content.indexOf("/", firstSlash + 1);
  if (firstSlash < 0 || secondSlash <= firstSlash) {
    throw new Error(`Cannot parse phonetic section: ${line}`);
  }

  const rawWordPos = content.slice(0, firstSlash).trim();
  const phonetic = content.slice(firstSlash, secondSlash + 1).trim();
  const parsedWord = parseWordAndPos(rawWordPos);

  const meaning = normalizeCell(line.slice(MEANING_START, EXAMPLE_START));
  const example = normalizeCell(line.slice(EXAMPLE_START));

  return {
    stt,
    testTag,
    word: parsedWord.word,
    partOfSpeech: parsedWord.partOfSpeech,
    phonetic,
    isBasic: parsedWord.isBasic,
    meaningParts: meaning ? [meaning] : [],
    exampleParts: example ? [example] : []
  };
};

const finalizeEntry = (entry) => ({
  stt: entry.stt,
  testTag: entry.testTag,
  word: normalizeSpace(entry.word),
  partOfSpeech: entry.partOfSpeech,
  phonetic: normalizeSpace(entry.phonetic),
  meaning: normalizeSpace(entry.meaningParts.join(" ")),
  example: normalizeSpace(entry.exampleParts.join(" ")),
  isBasic: entry.isBasic
});

const parseWordAndPos = (rawWordPos) => {
  const wordPos = normalizeSpace(rawWordPos);
  const posMatch = wordPos.match(/\(([^)]+)\)\s*$/);
  const posRaw = posMatch ? posMatch[1].trim().toLowerCase() : "";
  const wordWithMarkers = posMatch ? wordPos.slice(0, posMatch.index).trim() : wordPos;
  const isBasic = wordWithMarkers.includes("*");
  const word = stripPosAndStar(wordWithMarkers);

  return {
    word,
    isBasic,
    partOfSpeech: mapPartOfSpeech(posRaw)
  };
};

const stripPosAndStar = (value) =>
  normalizeSpace(value)
    .replace(/\(([^)]+)\)\s*$/g, "")
    .replace(/\*/g, "")
    .trim();

const mapPartOfSpeech = (raw) => {
  const normalized = raw.toLowerCase();
  const tokens = normalized
    .split(/[\/,\s]+/)
    .map((token) => token.trim())
    .filter(Boolean);

  if (tokens.includes("v") || tokens.includes("verb")) {
    return "verb";
  }
  if (tokens.includes("n") || tokens.includes("noun")) {
    return "noun";
  }
  if (tokens.includes("adj") || tokens.includes("adjective")) {
    return "adjective";
  }
  if (tokens.includes("adv") || tokens.includes("adverb")) {
    return "adverb";
  }
  return "other";
};

const resolveLevel = (isBasic, hasDeepNote) => {
  if (isBasic) {
    return "easy";
  }
  if (hasDeepNote) {
    return "hard";
  }
  return "medium";
};

const buildTags = (entry) => {
  const text = normalizeForMatch([entry.word, entry.meaning, entry.example, entry.note].filter(Boolean).join(" "));
  const matched = [];

  for (const rule of TOPIC_RULES) {
    if (rule.keywords.some((keyword) => text.includes(keyword))) {
      matched.push(rule.tag);
    }
    if (matched.length >= 2) {
      break;
    }
  }

  if (matched.length === 0) {
    matched.push("business-daily");
  }

  return matched;
};

const normalizeCell = (value) => normalizeSpace(value || "");

const normalizeWordForKey = (word) =>
  normalizeSpace(word)
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, "")
    .trim();

const normalizeSpace = (value) =>
  String(value || "")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;!?])/g, "$1")
    .trim();

const normalizeForMatch = (value) =>
  normalizeSpace(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
