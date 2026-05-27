import fs from "node:fs";
import path from "node:path";
import * as XLSX from "xlsx";
import type { BackupPayload, ImportResult, VocabularyInput } from "../../shared/types";

type RowRecord = Record<string, unknown>;

export class FileImportExport {
  parseVocabularyFile(filePath: string, defaultDeckId: number): {
    items: VocabularyInput[];
    result: ImportResult;
  } {
    const workbook = XLSX.readFile(filePath, { raw: false });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      return {
        items: [],
        result: { imported: 0, failed: 0, errors: ["No worksheet found in file."] }
      };
    }

    const worksheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<RowRecord>(worksheet, { defval: "" });

    const items: VocabularyInput[] = [];
    const errors: string[] = [];

    rows.forEach((row, index) => {
      const lineNumber = index + 2;
      const word = getCell(row, ["word", "Word", "term"]);
      const meaning = getCell(row, ["meaning", "Meaning", "vn", "vietnamese"]);
      if (!word || !meaning) {
        errors.push(`Row ${lineNumber}: missing required word or meaning.`);
        return;
      }

      const tagsText = getCell(row, ["tags", "Tags", "tag"]);
      const tags = tagsText
        ? tagsText
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean)
        : [];

      const partOfSpeech = getCell(row, ["partOfSpeech", "part_of_speech", "PartOfSpeech", "type"]).toLowerCase();
      const normalizedPartOfSpeech = normalizePartOfSpeech(partOfSpeech);
      const level = normalizeVocabularyLevel(
        getCell(row, ["level", "Level", "difficulty", "Difficulty"]).toLowerCase()
      );

      items.push({
        deckId: Number(getCell(row, ["deckId", "deck_id"]) || defaultDeckId),
        word,
        meaning,
        level,
        phonetic: getCell(row, ["phonetic", "Phonetic"]),
        partOfSpeech: normalizedPartOfSpeech,
        example: getCell(row, ["example", "Example"]),
        note: getCell(row, ["note", "Note"]),
        tags
      });
    });

    return {
      items,
      result: {
        imported: items.length,
        failed: errors.length,
        errors
      }
    };
  }

  exportBackupFile(filePath: string, payload: BackupPayload): void {
    ensureParentDirectory(filePath);
    fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), "utf-8");
  }

  importBackupFile(filePath: string): BackupPayload {
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw) as BackupPayload;

    if (!parsed.decks || !parsed.vocabularyItems || !parsed.reviewCards || !parsed.reviewLogs) {
      throw new Error("Invalid backup payload structure.");
    }

    return parsed;
  }
}

const getCell = (row: RowRecord, keys: string[]): string => {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null) {
      return String(row[key]).trim();
    }
  }
  return "";
};

const normalizePartOfSpeech = (value: string): VocabularyInput["partOfSpeech"] => {
  if (value === "noun" || value === "verb" || value === "adjective" || value === "adverb") {
    return value;
  }
  return "other";
};

const normalizeVocabularyLevel = (value: string): VocabularyInput["level"] => {
  if (value === "easy" || value === "medium" || value === "hard") {
    return value;
  }
  return "medium";
};

const ensureParentDirectory = (targetPath: string): void => {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
};
