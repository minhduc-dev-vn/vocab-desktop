import type { DatabaseSync } from "node:sqlite";
import type {
  AIPromptType,
  BackupPayload,
  DashboardStats,
  Deck,
  QuizMode,
  ReviewCard,
  VocabularyLevel,
  VocabularyInput,
  VocabularyItem
} from "../../shared/types";

interface VocabularyRow {
  id: number;
  deck_id: number;
  word: string;
  meaning: string;
  level: string | null;
  phonetic: string | null;
  part_of_speech: string | null;
  example: string | null;
  note: string | null;
  created_at: string;
  updated_at: string;
}

interface DeckRow {
  id: number;
  name: string;
  description: string | null;
  created_at: string;
}

interface ReviewCardRow {
  id: number;
  vocabulary_id: number;
  ease_factor: number;
  interval_days: number;
  repetition_count: number;
  next_review_at: string;
  last_reviewed_at: string | null;
}

interface TagRow {
  vocabulary_id: number;
  tag: string;
}

const AI_CACHE_VERSION = 2;
const nowIso = (): string => new Date().toISOString();

const toVocabularyItem = (row: VocabularyRow, tags: string[]): VocabularyItem => ({
  id: row.id,
  deckId: row.deck_id,
  word: row.word,
  meaning: row.meaning,
  level: normalizeVocabularyLevel(row.level),
  phonetic: row.phonetic,
  partOfSpeech: (row.part_of_speech as VocabularyItem["partOfSpeech"]) ?? null,
  example: row.example,
  note: row.note,
  tags,
  createdAt: row.created_at,
  updatedAt: row.updated_at
});

const toReviewCard = (row: ReviewCardRow): ReviewCard => ({
  id: row.id,
  vocabularyId: row.vocabulary_id,
  easeFactor: row.ease_factor,
  intervalDays: row.interval_days,
  repetitionCount: row.repetition_count,
  nextReviewAt: row.next_review_at,
  lastReviewedAt: row.last_reviewed_at
});

const toDeck = (row: DeckRow): Deck => ({
  id: row.id,
  name: row.name,
  description: row.description,
  createdAt: row.created_at
});

export class SQLiteRepository {
  constructor(private readonly db: DatabaseSync) {}

  ensureDefaultDeck(): number {
    const existing = this.db.prepare("SELECT id FROM decks ORDER BY id LIMIT 1").get() as
      | { id: number }
      | undefined;

    if (existing?.id) {
      return existing.id;
    }

    const createdAt = nowIso();
    const result = this.db
      .prepare("INSERT INTO decks (name, description, created_at) VALUES (?, ?, ?)")
      .run("Default", "Default vocabulary deck", createdAt);

    return Number(result.lastInsertRowid);
  }

  listDecks(): Deck[] {
    const rows = this.db.prepare("SELECT * FROM decks ORDER BY created_at ASC").all() as unknown as DeckRow[];
    return rows.map(toDeck);
  }

  createDeck(name: string, description?: string): Deck {
    const createdAt = nowIso();
    const result = this.db
      .prepare("INSERT INTO decks (name, description, created_at) VALUES (?, ?, ?)")
      .run(name.trim(), description?.trim() || null, createdAt);

    const id = Number(result.lastInsertRowid);
    const row = this.db.prepare("SELECT * FROM decks WHERE id = ?").get(id) as unknown as DeckRow;
    return toDeck(row);
  }

  listVocabulary(filters?: { search?: string; deckId?: number; tag?: string; level?: VocabularyLevel }): VocabularyItem[] {
    const conditions: string[] = [];
    const args: Array<string | number> = [];

    if (filters?.deckId) {
      conditions.push("vi.deck_id = ?");
      args.push(filters.deckId);
    }

    if (filters?.search?.trim()) {
      const q = `%${filters.search.trim().toLowerCase()}%`;
      conditions.push("(LOWER(vi.word) LIKE ? OR LOWER(vi.meaning) LIKE ?)");
      args.push(q, q);
    }

    if (filters?.tag?.trim()) {
      conditions.push(
        "EXISTS (SELECT 1 FROM vocabulary_tags vt WHERE vt.vocabulary_id = vi.id AND LOWER(vt.tag) = LOWER(?))"
      );
      args.push(filters.tag.trim());
    }

    if (filters?.level) {
      conditions.push("LOWER(vi.level) = LOWER(?)");
      args.push(filters.level);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const rows = this.db
      .prepare(`SELECT vi.* FROM vocabulary_items vi ${whereClause} ORDER BY vi.updated_at DESC`)
      .all(...args) as unknown as VocabularyRow[];

    const tagsMap = this.getTagsMap(rows.map((row) => row.id));
    return rows.map((row) => toVocabularyItem(row, tagsMap.get(row.id) ?? []));
  }

  getVocabularyById(id: number): VocabularyItem | null {
    const row = this.db.prepare("SELECT * FROM vocabulary_items WHERE id = ?").get(id) as unknown as
      | VocabularyRow
      | undefined;
    if (!row) {
      return null;
    }

    const tags = this.getTagsMap([id]).get(id) ?? [];
    return toVocabularyItem(row, tags);
  }

  createVocabulary(input: VocabularyInput): VocabularyItem {
    const now = nowIso();
    const cleaned = {
      word: input.word.trim(),
      meaning: input.meaning.trim(),
      level: normalizeVocabularyLevel(input.level),
      phonetic: input.phonetic?.trim() || null,
      partOfSpeech: input.partOfSpeech || null,
      example: input.example?.trim() || null,
      note: input.note?.trim() || null
    };

    const result = this.db
      .prepare(
        `INSERT INTO vocabulary_items
          (deck_id, word, meaning, level, phonetic, part_of_speech, example, note, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        input.deckId,
        cleaned.word,
        cleaned.meaning,
        cleaned.level,
        cleaned.phonetic,
        cleaned.partOfSpeech,
        cleaned.example,
        cleaned.note,
        now,
        now
      );

    const vocabularyId = Number(result.lastInsertRowid);
    const tags = normalizeTags(input.tags ?? []);
    this.replaceTags(vocabularyId, tags);

    const row = this.db
      .prepare("SELECT * FROM vocabulary_items WHERE id = ?")
      .get(vocabularyId) as unknown as VocabularyRow;
    return toVocabularyItem(row, tags);
  }

  updateVocabulary(id: number, patch: Partial<VocabularyInput>): VocabularyItem {
    const existing = this.getVocabularyById(id);
    if (!existing) {
      throw new Error(`Vocabulary item ${id} not found`);
    }

    const nextWord = patch.word?.trim() || existing.word;
    const nextMeaning = patch.meaning?.trim() || existing.meaning;
    const nextLevel = patch.level === undefined ? existing.level : normalizeVocabularyLevel(patch.level);
    const nextPhonetic =
      patch.phonetic === undefined ? (existing.phonetic ?? null) : patch.phonetic.trim() || null;
    const nextPartOfSpeech =
      patch.partOfSpeech === undefined ? existing.partOfSpeech || null : patch.partOfSpeech || null;
    const nextExample =
      patch.example === undefined ? (existing.example ?? null) : patch.example.trim() || null;
    const nextNote = patch.note === undefined ? (existing.note ?? null) : patch.note.trim() || null;
    const updatedAt = nowIso();

    this.db
      .prepare(
        `UPDATE vocabulary_items
         SET word = ?, meaning = ?, level = ?, phonetic = ?, part_of_speech = ?, example = ?, note = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(nextWord, nextMeaning, nextLevel, nextPhonetic, nextPartOfSpeech, nextExample, nextNote, updatedAt, id);

    if (patch.tags) {
      this.replaceTags(id, normalizeTags(patch.tags));
    }

    const updated = this.getVocabularyById(id);
    if (!updated) {
      throw new Error(`Failed to reload vocabulary item ${id}`);
    }
    return updated;
  }

  deleteVocabulary(id: number): void {
    this.db.prepare("DELETE FROM vocabulary_items WHERE id = ?").run(id);
  }

  listTags(): string[] {
    const rows = this.db
      .prepare("SELECT DISTINCT tag FROM vocabulary_tags ORDER BY LOWER(tag) ASC")
      .all() as Array<{ tag: string }>;
    return rows.map((row) => row.tag);
  }

  createReviewCard(vocabularyId: number): ReviewCard {
    const now = nowIso();
    this.db
      .prepare(
        `INSERT OR IGNORE INTO review_cards
          (vocabulary_id, ease_factor, interval_days, repetition_count, next_review_at, last_reviewed_at)
         VALUES (?, 2.5, 1, 0, ?, NULL)`
      )
      .run(vocabularyId, now);

    const row = this.db.prepare("SELECT * FROM review_cards WHERE vocabulary_id = ?").get(vocabularyId) as
      unknown as
      | ReviewCardRow
      | undefined;
    if (!row) {
      throw new Error(`Unable to create review card for vocabulary ${vocabularyId}`);
    }
    return toReviewCard(row);
  }

  getReviewCardByVocabularyId(vocabularyId: number): ReviewCard | null {
    const row = this.db.prepare("SELECT * FROM review_cards WHERE vocabulary_id = ?").get(vocabularyId) as
      unknown as
      | ReviewCardRow
      | undefined;
    return row ? toReviewCard(row) : null;
  }

  updateReviewCard(card: ReviewCard): ReviewCard {
    this.db
      .prepare(
        `UPDATE review_cards
         SET ease_factor = ?, interval_days = ?, repetition_count = ?, next_review_at = ?, last_reviewed_at = ?
         WHERE vocabulary_id = ?`
      )
      .run(
        card.easeFactor,
        card.intervalDays,
        card.repetitionCount,
        card.nextReviewAt,
        card.lastReviewedAt ?? null,
        card.vocabularyId
      );

    const row = this.db.prepare("SELECT * FROM review_cards WHERE vocabulary_id = ?").get(card.vocabularyId) as
      unknown as
      | ReviewCardRow
      | undefined;
    if (!row) {
      throw new Error(`Unable to reload review card for vocabulary ${card.vocabularyId}`);
    }
    return toReviewCard(row);
  }

  getDueVocabulary(limit = 20): VocabularyItem[] {
    const now = nowIso();
    const rows = this.db
      .prepare(
        `SELECT vi.*
         FROM review_cards rc
         INNER JOIN vocabulary_items vi ON vi.id = rc.vocabulary_id
         WHERE rc.next_review_at <= ?
         ORDER BY rc.next_review_at ASC
         LIMIT ?`
      )
      .all(now, limit) as unknown as VocabularyRow[];

    const tagsMap = this.getTagsMap(rows.map((row) => row.id));
    return rows.map((row) => toVocabularyItem(row, tagsMap.get(row.id) ?? []));
  }

  getRandomMeaningsExcluding(vocabularyId: number, count: number): string[] {
    const rows = this.db
      .prepare(
        `SELECT meaning
         FROM vocabulary_items
         WHERE id != ?
         ORDER BY RANDOM()
         LIMIT ?`
      )
      .all(vocabularyId, count) as unknown as Array<{ meaning: string }>;
    return rows.map((row) => row.meaning);
  }

  addReviewLog(vocabularyId: number, isCorrect: boolean, mode: QuizMode): void {
    this.db
      .prepare("INSERT INTO review_logs (vocabulary_id, is_correct, mode, reviewed_at) VALUES (?, ?, ?, ?)")
      .run(vocabularyId, isCorrect ? 1 : 0, mode, nowIso());
  }

  getDashboardStats(): DashboardStats {
    const totalWordsRow = this.db
      .prepare("SELECT COUNT(*) AS count FROM vocabulary_items")
      .get() as unknown as { count: number };
    const dueTodayRow = this.db
      .prepare("SELECT COUNT(*) AS count FROM review_cards WHERE next_review_at <= ?")
      .get(nowIso()) as unknown as { count: number };
    const accuracyRow = this.db
      .prepare(
        "SELECT COALESCE(SUM(is_correct) * 1.0 / NULLIF(COUNT(*), 0), 0) AS accuracy FROM review_logs"
      )
      .get() as unknown as { accuracy: number };

    const activityRows = this.db
      .prepare("SELECT DATE(reviewed_at) AS reviewed_date FROM review_logs GROUP BY DATE(reviewed_at) ORDER BY reviewed_date DESC")
      .all() as unknown as Array<{ reviewed_date: string }>;

    return {
      totalWords: totalWordsRow.count ?? 0,
      dueToday: dueTodayRow.count ?? 0,
      streakDays: calculateStreak(activityRows.map((row) => row.reviewed_date)),
      accuracy: Number((accuracyRow.accuracy * 100).toFixed(1))
    };
  }

  getAICache(vocabularyId: number, promptType: AIPromptType): unknown | null {
    const row = this.db
      .prepare("SELECT response_json FROM ai_cache WHERE vocabulary_id = ? AND prompt_type = ?")
      .get(vocabularyId, promptType) as unknown as { response_json: string } | undefined;
    if (!row) {
      return null;
    }

    try {
      const parsed = JSON.parse(row.response_json) as unknown;
      const wrapped = parsed as { version?: number; payload?: unknown };
      if (wrapped && typeof wrapped === "object" && wrapped.version === AI_CACHE_VERSION) {
        return wrapped.payload ?? null;
      }
      return null;
    } catch {
      return null;
    }
  }

  setAICache(vocabularyId: number, promptType: AIPromptType, response: unknown): void {
    const json = JSON.stringify({
      version: AI_CACHE_VERSION,
      payload: response
    });
    const createdAt = nowIso();
    this.db
      .prepare(
        `INSERT INTO ai_cache (vocabulary_id, prompt_type, response_json, created_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(vocabulary_id, prompt_type)
         DO UPDATE SET response_json = excluded.response_json, created_at = excluded.created_at`
      )
      .run(vocabularyId, promptType, json, createdAt);
  }

  getGeneralAICache(cacheKey: string): unknown | null {
    const key = cacheKey.trim().toLowerCase();
    if (!key) {
      return null;
    }

    const row = this.db
      .prepare("SELECT response_json FROM ai_general_cache WHERE cache_key = ?")
      .get(key) as unknown as { response_json: string } | undefined;
    if (!row) {
      return null;
    }

    try {
      const parsed = JSON.parse(row.response_json) as unknown;
      const wrapped = parsed as { version?: number; payload?: unknown };
      if (wrapped && typeof wrapped === "object" && wrapped.version === AI_CACHE_VERSION) {
        return wrapped.payload ?? null;
      }
      return null;
    } catch {
      return null;
    }
  }

  setGeneralAICache(cacheKey: string, response: unknown): void {
    const key = cacheKey.trim().toLowerCase();
    if (!key) {
      return;
    }

    const json = JSON.stringify({
      version: AI_CACHE_VERSION,
      payload: response
    });
    const createdAt = nowIso();
    this.db
      .prepare(
        `INSERT INTO ai_general_cache (cache_key, response_json, created_at)
         VALUES (?, ?, ?)
         ON CONFLICT(cache_key)
         DO UPDATE SET response_json = excluded.response_json, created_at = excluded.created_at`
      )
      .run(key, json, createdAt);
  }

  exportBackup(): BackupPayload {
    const decks = this.listDecks();
    const vocabularyItems = this.listVocabulary();
    const reviewCards = (this.db.prepare("SELECT * FROM review_cards").all() as unknown as ReviewCardRow[]).map(
      toReviewCard
    );
    const reviewLogs = (this.db.prepare("SELECT * FROM review_logs ORDER BY reviewed_at ASC").all() as unknown as Array<{
      id: number;
      vocabulary_id: number;
      is_correct: number;
      mode: QuizMode;
      reviewed_at: string;
    }>).map((row) => ({
      id: row.id,
      vocabularyId: row.vocabulary_id,
      isCorrect: row.is_correct === 1,
      mode: row.mode,
      reviewedAt: row.reviewed_at
    }));

    return {
      decks,
      vocabularyItems,
      reviewCards,
      reviewLogs,
      exportedAt: nowIso()
    };
  }

  importBackup(payload: BackupPayload): void {
    this.runInTransaction(() => {
      this.db.prepare("DELETE FROM ai_general_cache").run();
      this.db.prepare("DELETE FROM ai_cache").run();
      this.db.prepare("DELETE FROM review_logs").run();
      this.db.prepare("DELETE FROM review_cards").run();
      this.db.prepare("DELETE FROM vocabulary_tags").run();
      this.db.prepare("DELETE FROM vocabulary_items").run();
      this.db.prepare("DELETE FROM decks").run();

      for (const deck of payload.decks) {
        this.db
          .prepare("INSERT INTO decks (id, name, description, created_at) VALUES (?, ?, ?, ?)")
          .run(deck.id, deck.name, deck.description ?? null, deck.createdAt);
      }

      for (const item of payload.vocabularyItems) {
        this.db
          .prepare(
            `INSERT INTO vocabulary_items
             (id, deck_id, word, meaning, level, phonetic, part_of_speech, example, note, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            item.id,
            item.deckId,
            item.word,
            item.meaning,
            normalizeVocabularyLevel(item.level),
            item.phonetic ?? null,
            item.partOfSpeech ?? null,
            item.example ?? null,
            item.note ?? null,
            item.createdAt,
            item.updatedAt
          );

        for (const tag of normalizeTags(item.tags)) {
          this.db.prepare("INSERT INTO vocabulary_tags (vocabulary_id, tag) VALUES (?, ?)").run(item.id, tag);
        }
      }

      for (const card of payload.reviewCards) {
        this.db
          .prepare(
            `INSERT INTO review_cards
             (id, vocabulary_id, ease_factor, interval_days, repetition_count, next_review_at, last_reviewed_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            card.id,
            card.vocabularyId,
            card.easeFactor,
            card.intervalDays,
            card.repetitionCount,
            card.nextReviewAt,
            card.lastReviewedAt ?? null
          );
      }

      for (const log of payload.reviewLogs) {
        this.db
          .prepare("INSERT INTO review_logs (id, vocabulary_id, is_correct, mode, reviewed_at) VALUES (?, ?, ?, ?, ?)")
          .run(log.id, log.vocabularyId, log.isCorrect ? 1 : 0, log.mode, log.reviewedAt);
      }
    });
  }

  private replaceTags(vocabularyId: number, tags: string[]): void {
    this.runInTransaction(() => {
      this.db.prepare("DELETE FROM vocabulary_tags WHERE vocabulary_id = ?").run(vocabularyId);
      for (const tag of tags) {
        this.db.prepare("INSERT INTO vocabulary_tags (vocabulary_id, tag) VALUES (?, ?)").run(vocabularyId, tag);
      }
    });
  }

  private getTagsMap(vocabularyIds: number[]): Map<number, string[]> {
    const map = new Map<number, string[]>();
    if (vocabularyIds.length === 0) {
      return map;
    }

    const placeholders = vocabularyIds.map(() => "?").join(", ");
    const rows = this.db
      .prepare(`SELECT vocabulary_id, tag FROM vocabulary_tags WHERE vocabulary_id IN (${placeholders})`)
      .all(...vocabularyIds) as unknown as TagRow[];

    for (const row of rows) {
      const tags = map.get(row.vocabulary_id) ?? [];
      tags.push(row.tag);
      map.set(row.vocabulary_id, tags);
    }

    return map;
  }

  private runInTransaction(action: () => void): void {
    this.db.exec("BEGIN");
    try {
      action();
      this.db.exec("COMMIT");
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }
}

const normalizeTags = (tags: string[]): string[] => {
  const set = new Set<string>();
  for (const tag of tags) {
    const normalized = tag.trim();
    if (!normalized) {
      continue;
    }
    set.add(normalized);
  }
  return [...set];
};

const normalizeVocabularyLevel = (value: unknown): VocabularyLevel => {
  if (value === "easy" || value === "medium" || value === "hard") {
    return value;
  }
  return "medium";
};

const calculateStreak = (reviewDatesDesc: string[]): number => {
  if (reviewDatesDesc.length === 0) {
    return 0;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let streak = 0;
  let cursor = new Date(today);

  for (const dateText of reviewDatesDesc) {
    const reviewedDate = new Date(dateText);
    reviewedDate.setHours(0, 0, 0, 0);

    const diffDays = Math.round((cursor.getTime() - reviewedDate.getTime()) / 86_400_000);
    if (diffDays === 0) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
      continue;
    }

    if (diffDays === 1 && streak === 0) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 2);
      continue;
    }

    break;
  }

  return streak;
};
