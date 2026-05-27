import type { PartOfSpeech } from "../shared/types";

export interface Vocabulary {
  id: number;
  deckId: number;
  word: string;
  meaning: string;
  phonetic?: string | null;
  partOfSpeech?: PartOfSpeech | null;
  example?: string | null;
  note?: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}
