const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

const DECK_NAME = "TOEIC ETS 2026 LC";
const LEGACY_TAG_PATTERNS = [
  /^lc-test-\d{2}$/i,
  /^ets-2026$/i,
  /^toeic(?:-.+)?$/i,
  /^pos-/i,
  /^general$/i
];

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
  const dbPath = path.join(process.env.APPDATA, "vocab-desktop-app", "vocab-app.db");
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA foreign_keys = ON;");

  const deck = db.prepare("SELECT id, name FROM decks WHERE LOWER(name) = LOWER(?) LIMIT 1").get(DECK_NAME);
  if (!deck) {
    throw new Error(`Deck "${DECK_NAME}" not found.`);
  }

  const rows = db
    .prepare(
      `SELECT 
        vi.id, 
        vi.word,
        vi.meaning,
        vi.example,
        vi.note,
        GROUP_CONCAT(vt.tag, ',') AS tags
      FROM vocabulary_items vi
      LEFT JOIN vocabulary_tags vt ON vt.vocabulary_id = vi.id
      WHERE vi.deck_id = ?
      GROUP BY vi.id`
    )
    .all(deck.id);

  const deleteTagsStmt = db.prepare("DELETE FROM vocabulary_tags WHERE vocabulary_id = ?");
  const insertTagStmt = db.prepare("INSERT INTO vocabulary_tags (vocabulary_id, tag) VALUES (?, ?)");

  let removedLegacyTagRows = 0;

  db.exec("BEGIN");
  try {
    for (const row of rows) {
      const oldTags = (row.tags || "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
      const nonLegacyTags = oldTags.filter((tag) => !isLegacyTag(tag));
      const topicTags = buildTopicTags(row);
      const newTags = dedupeTags([...nonLegacyTags, ...topicTags]);
      removedLegacyTagRows += oldTags.length - nonLegacyTags.length;

      deleteTagsStmt.run(row.id);
      for (const tag of newTags) {
        insertTagStmt.run(row.id, tag);
      }
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  const tagStats = db
    .prepare(
      `SELECT vt.tag, COUNT(*) AS c
       FROM vocabulary_tags vt
       JOIN vocabulary_items vi ON vi.id = vt.vocabulary_id
       WHERE vi.deck_id = ?
       GROUP BY vt.tag
       ORDER BY c DESC, vt.tag ASC`
    )
    .all(deck.id);

  db.close();
  console.log(
    JSON.stringify(
      {
        dbPath,
        deckId: deck.id,
        deckName: deck.name,
        updatedWords: rows.length,
        removedLegacyTagRows,
        tagStats
      },
      null,
      2
    )
  );
};

const isLegacyTag = (tag) => LEGACY_TAG_PATTERNS.some((pattern) => pattern.test(tag));

const buildTopicTags = (row) => {
  const text = normalizeForMatch([row.word, row.meaning, row.example, row.note].filter(Boolean).join(" "));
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

const dedupeTags = (tags) => Array.from(new Set(tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean)));

const normalizeForMatch = (value) =>
  String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/\s+/g, " ")
    .trim();

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
