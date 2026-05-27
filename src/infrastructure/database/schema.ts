export const INITIAL_SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS decks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vocabulary_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  deck_id INTEGER NOT NULL,
  word TEXT NOT NULL,
  meaning TEXT NOT NULL,
  level TEXT NOT NULL DEFAULT 'medium',
  phonetic TEXT,
  part_of_speech TEXT,
  example TEXT,
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (deck_id) REFERENCES decks(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_vocabulary_items_deck_id ON vocabulary_items(deck_id);
CREATE INDEX IF NOT EXISTS idx_vocabulary_items_word ON vocabulary_items(word);

CREATE TABLE IF NOT EXISTS vocabulary_tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vocabulary_id INTEGER NOT NULL,
  tag TEXT NOT NULL,
  FOREIGN KEY (vocabulary_id) REFERENCES vocabulary_items(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_vocabulary_tags_vocab_id ON vocabulary_tags(vocabulary_id);
CREATE INDEX IF NOT EXISTS idx_vocabulary_tags_tag ON vocabulary_tags(tag);

CREATE TABLE IF NOT EXISTS review_cards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vocabulary_id INTEGER NOT NULL UNIQUE,
  ease_factor REAL DEFAULT 2.5,
  interval_days INTEGER DEFAULT 1,
  repetition_count INTEGER DEFAULT 0,
  next_review_at TEXT NOT NULL,
  last_reviewed_at TEXT,
  FOREIGN KEY (vocabulary_id) REFERENCES vocabulary_items(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_review_cards_next_review_at ON review_cards(next_review_at);

CREATE TABLE IF NOT EXISTS review_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vocabulary_id INTEGER NOT NULL,
  is_correct INTEGER NOT NULL,
  mode TEXT NOT NULL,
  reviewed_at TEXT NOT NULL,
  FOREIGN KEY (vocabulary_id) REFERENCES vocabulary_items(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_review_logs_reviewed_at ON review_logs(reviewed_at);
CREATE INDEX IF NOT EXISTS idx_review_logs_vocab_id ON review_logs(vocabulary_id);

CREATE TABLE IF NOT EXISTS ai_cache (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vocabulary_id INTEGER NOT NULL,
  prompt_type TEXT NOT NULL,
  response_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (vocabulary_id) REFERENCES vocabulary_items(id) ON DELETE CASCADE,
  UNIQUE(vocabulary_id, prompt_type)
);

CREATE TABLE IF NOT EXISTS ai_general_cache (
  cache_key TEXT PRIMARY KEY,
  response_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
`;
