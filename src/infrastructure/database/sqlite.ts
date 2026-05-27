import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { INITIAL_SCHEMA_SQL } from "./schema";

export class SQLiteDatabase {
  private readonly db: DatabaseSync;

  constructor(databaseFilePath: string) {
    fs.mkdirSync(path.dirname(databaseFilePath), { recursive: true });
    this.db = new DatabaseSync(databaseFilePath);
    this.db.exec("PRAGMA foreign_keys = ON;");
  }

  migrate(): void {
    this.db.exec(INITIAL_SCHEMA_SQL);
    this.ensureVocabularyLevelColumn();
    this.ensureAIGeneralCacheTable();
  }

  get connection(): DatabaseSync {
    return this.db;
  }

  close(): void {
    this.db.close();
  }

  private ensureVocabularyLevelColumn(): void {
    const columns = this.db
      .prepare("PRAGMA table_info(vocabulary_items)")
      .all() as Array<{ name: string }>;
    const hasLevel = columns.some((column) => column.name === "level");
    if (!hasLevel) {
      this.db.exec("ALTER TABLE vocabulary_items ADD COLUMN level TEXT NOT NULL DEFAULT 'medium';");
    }
  }

  private ensureAIGeneralCacheTable(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS ai_general_cache (
        cache_key TEXT PRIMARY KEY,
        response_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);
  }
}
