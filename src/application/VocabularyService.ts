import type { BackupPayload, ImportResult, VocabularyInput, VocabularyItem } from "../shared/types";
import { SQLiteRepository } from "../infrastructure/database/SQLiteRepository";
import { FileImportExport } from "../infrastructure/file/FileImportExport";

export class VocabularyService {
  constructor(
    private readonly repository: SQLiteRepository,
    private readonly fileIO: FileImportExport
  ) {}

  ensureDefaultDeck(): number {
    return this.repository.ensureDefaultDeck();
  }

  listDecks() {
    return this.repository.listDecks();
  }

  createDeck(name: string, description?: string) {
    if (!name.trim()) {
      throw new Error("Deck name is required.");
    }
    return this.repository.createDeck(name, description);
  }

  listVocabulary(filters?: { search?: string; deckId?: number; tag?: string; level?: "easy" | "medium" | "hard" }) {
    return this.repository.listVocabulary(filters);
  }

  getVocabularyById(id: number): VocabularyItem | null {
    return this.repository.getVocabularyById(id);
  }

  listTags(): string[] {
    return this.repository.listTags();
  }

  addVocabulary(input: VocabularyInput): VocabularyItem {
    validateVocabularyInput(input);
    const created = this.repository.createVocabulary(input);
    this.repository.createReviewCard(created.id);
    return created;
  }

  updateVocabulary(id: number, patch: Partial<VocabularyInput>): VocabularyItem {
    if (patch.word !== undefined && !patch.word.trim()) {
      throw new Error("Word cannot be empty.");
    }
    if (patch.meaning !== undefined && !patch.meaning.trim()) {
      throw new Error("Meaning cannot be empty.");
    }
    return this.repository.updateVocabulary(id, patch);
  }

  deleteVocabulary(id: number): void {
    this.repository.deleteVocabulary(id);
  }

  importVocabulary(filePath: string, fallbackDeckId: number): ImportResult {
    const { items, result } = this.fileIO.parseVocabularyFile(filePath, fallbackDeckId);
    for (const item of items) {
      try {
        validateVocabularyInput(item);
        const created = this.repository.createVocabulary(item);
        this.repository.createReviewCard(created.id);
      } catch (error) {
        result.failed += 1;
        result.imported -= 1;
        result.errors.push(
          `Failed to import word "${item.word}": ${
            error instanceof Error ? error.message : "unknown error"
          }`
        );
      }
    }
    return result;
  }

  exportBackup(filePath: string): void {
    const payload = this.repository.exportBackup();
    this.fileIO.exportBackupFile(filePath, payload);
  }

  importBackup(filePath: string): void {
    const payload = this.fileIO.importBackupFile(filePath);
    this.repository.importBackup(payload);
  }

  getBackupPayload(): BackupPayload {
    return this.repository.exportBackup();
  }
}

const validateVocabularyInput = (input: VocabularyInput): void => {
  if (!input.word.trim()) {
    throw new Error("Word is required.");
  }
  if (!input.meaning.trim()) {
    throw new Error("Meaning is required.");
  }
  if (!Number.isInteger(input.deckId) || input.deckId <= 0) {
    throw new Error("Valid deckId is required.");
  }
};
